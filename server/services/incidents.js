import mongoose from 'mongoose';
import { Activity, Comment, Counter, Incident, User } from '../models/index.js';
import { priorities, transitions } from '../config/domain.js';
import { fail } from '../utils/http.js';

const people = [{ path: 'reportedBy', select: 'name' }, { path: 'assignedTo', select: 'name' }];
const editableFields = ['title', 'description', 'priority', 'category', 'severity', 'environment', 'affectedService', 'reproductionSteps'];
const isAdmin = user => user.role === 'Admin';
const owns = (id, user) => Boolean(id?.equals(user._id));

export async function getIncident(id, session) {
  const incident = await Incident.findById(id).session(session ?? null);
  if (!incident) fail(404, 'Incident not found');
  return incident;
}

export async function detail(id) {
  return (await getIncident(id)).populate(people);
}

export async function list({ search, priority, category, status, assignee, sort, page = 1, limit = 10 }, user) {
  const filter = {};
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (assignee) filter.assignedTo = assignee === 'me' ? user._id : assignee === 'unassigned' ? null : assignee;
  if (search) {
    const safe = [...search].map(char => '\\^$.*+?()[]{}|'.includes(char) ? '\\' + char : char).join('');
    filter.$or = ['title', 'incidentNumber', 'affectedService'].map(field => ({ [field]: { $regex: safe, $options: 'i' } }));
  }
  const order = sort === 'priority' ? { priorityRank: 1, createdAt: -1, _id: -1 }
    : sort === 'oldest' ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const [items, total] = await Promise.all([
    Incident.find(filter).sort(order).skip((page - 1) * limit).limit(limit).populate(people).lean(),
    Incident.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

function record(incident, user, action, session, previousValue, newValue) {
  return Activity.create([{ incidentId: incident._id, userId: user._id, action, previousValue, newValue }], { session });
}

export async function create(input, user) {
  // Reserve numbers outside the transaction to avoid first-upsert races on transaction retry.
  await Counter.updateOne({ _id: 'incident' }, { $setOnInsert: { value: 0 } }, { upsert: true }).catch(error => {
    if (error.code !== 11000) throw error;
  });
  const sequence = await Counter.findByIdAndUpdate('incident', { $inc: { value: 1 } }, { new: true });
  const incidentNumber = 'INC-' + String(sequence.value).padStart(4, '0');
  const incident = await mongoose.connection.transaction(async session => {
    const fields = Object.fromEntries(editableFields.filter(field => field in input).map(field => [field, input[field]]));
    const [created] = await Incident.create([{
      ...fields, incidentNumber, priorityRank: priorities.indexOf(fields.priority), reportedBy: user._id,
    }], { session });
    await record(created, user, 'Created', session, undefined, 'Open');
    return created;
  });
  return detail(incident._id);
}

export async function update(id, input, user, kind) {
  await mongoose.connection.transaction(async session => {
    const incident = await getIncident(id, session);
    let previous, next, action;
    if (kind === 'details') {
      if (!isAdmin(user) && !owns(incident.reportedBy, user)) fail(403, 'Only the reporter or an administrator can edit details');
      next = Object.fromEntries(editableFields.filter(field => field in input && incident[field] !== input[field]).map(field => [field, input[field]]));
      if (!Object.keys(next).length) return;
      previous = Object.fromEntries(Object.keys(next).map(field => [field, incident[field] ?? null]));
      incident.set(next);
      incident.priorityRank = priorities.indexOf(incident.priority);
      action = 'Updated';
    } else if (kind === 'status') {
      if (!isAdmin(user) && !owns(incident.assignedTo, user)) fail(403, 'Only the assignee or an administrator can change status');
      previous = incident.status;
      next = input.status;
      if (!transitions[previous].includes(next)) fail(400, 'That status transition is not allowed');
      incident.status = next;
      if (next === 'Resolved') {
        incident.resolvedAt = new Date();
        incident.resolutionNotes = input.resolutionNotes ?? '';
      } else if (next === 'In Progress') {
        incident.resolvedAt = null;
        incident.resolutionNotes = '';
      }
      action = next === 'Resolved' ? 'Resolved' : previous === 'Resolved' && next === 'In Progress' ? 'Reopened' : 'Status changed';
    } else {
      previous = incident.assignedTo;
      next = input.assignedTo;
      if (String(previous) === String(next)) return;
      if (next) {
        // A write to the assignee serializes assignment against role and account changes.
        const assignee = await User.findOneAndUpdate(
          { _id: next, isActive: true, role: 'Developer' }, { $inc: { __v: 1 } }, { session },
        );
        if (!assignee) fail(400, 'Choose an active developer');
      }
      incident.assignedTo = next;
      action = next ? 'Assigned' : 'Unassigned';
    }
    await incident.save({ session });
    await record(incident, user, action, session, previous, next);
  });
  return detail(id);
}

export async function remove(id) {
  await mongoose.connection.transaction(async session => {
    if (!(await Incident.deleteOne({ _id: id }).session(session)).deletedCount) fail(404, 'Incident not found');
    await Comment.deleteMany({ incidentId: id }).session(session);
    await Activity.deleteMany({ incidentId: id }).session(session);
  });
}

export async function addComment(id, message, user) {
  const comment = await mongoose.connection.transaction(async session => {
    const incident = await Incident.findByIdAndUpdate(id, { $inc: { __v: 1 } }, { session, timestamps: false });
    if (!incident) fail(404, 'Incident not found');
    const [created] = await Comment.create([{ incidentId: id, authorId: user._id, message }], { session });
    return created;
  });
  return Comment.findById(comment._id).populate('authorId', 'name');
}
