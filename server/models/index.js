import mongoose from 'mongoose';
import { priorities, categories, severities, environments, statuses } from '../config/domain.js';
const { Schema } = mongoose;
const ref = (model, required = true) => ({ type: Schema.Types.ObjectId, ref: model, required });
const choice = (values) => ({ type: String, enum: values, required: true });
const userSchema = new Schema({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { ...choice(['Admin', 'Developer']), default: 'Developer' },
  isActive: { type: Boolean, default: true }, tokenVersion: { type: Number, default: 0, select: false },
}, { timestamps: true });
const incidentSchema = new Schema({
  incidentNumber: { type: String, unique: true, required: true },
  title: { type: String, required: true }, description: { type: String, required: true },
  category: choice(categories), priority: choice(priorities), priorityRank: { type: Number, required: true, select: false },
  severity: choice(severities), environment: choice(environments),
  status: { ...choice(statuses), default: 'Open' },
  affectedService: String, reproductionSteps: String, resolutionNotes: String,
  reportedBy: ref('User'), assignedTo: { ...ref('User', false), default: null },
  resolvedAt: { type: Date, default: null },
}, { timestamps: true, optimisticConcurrency: true });
incidentSchema.index({ createdAt: -1 });
incidentSchema.index({ assignedTo: 1, createdAt: -1 });
incidentSchema.index({ priorityRank: 1, createdAt: -1 });
incidentSchema.index({ status: 1, createdAt: -1 });
incidentSchema.index({ category: 1, createdAt: -1 });
const commentSchema = new Schema({
  incidentId: ref('Incident'), authorId: ref('User'), message: { type: String, required: true },
}, { timestamps: true });
commentSchema.index({ incidentId: 1, createdAt: -1 });
const activitySchema = new Schema({
  incidentId: ref('Incident'), userId: ref('User'), action: String,
  previousValue: Schema.Types.Mixed, newValue: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });
activitySchema.index({ incidentId: 1, createdAt: -1 });
export const User = mongoose.model('User', userSchema);
export const Incident = mongoose.model('Incident', incidentSchema);
export const Comment = mongoose.model('Comment', commentSchema);
export const Activity = mongoose.model('ActivityLog', activitySchema);
export const Counter = mongoose.model('Counter', new Schema({ _id: String, value: Number }));
