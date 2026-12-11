export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function ok(res, data, message = 'Success', status = 200) {
  return res.status(status).json({ success: true, message, data });
}
