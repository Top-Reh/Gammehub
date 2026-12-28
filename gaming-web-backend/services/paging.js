// Lists that load a page at a time ("infinite scroll"). The client sends the cursor of the last item it has:
// "<time in milliseconds>_<id>", and gets the items after it in the same order (newest first).
import mongoose from 'mongoose';

export const CURSOR_RE = /^\d{1,15}_[a-f0-9]{24}$/i;

export const cursorOf = (time, id) => `${new Date(time).getTime()}_${id}`;

// Filter for the items after `cursor`, newest first by `field` then by id (so items with the same time
// are never skipped or shown twice). An empty filter without a cursor.
export function after(cursor, field) {
  if (!cursor) return {};
  const [ms, id] = cursor.split('_');
  const time = new Date(Number(ms));
  const _id = new mongoose.Types.ObjectId(id);
  return { $or: [{ [field]: { $lt: time } }, { [field]: time, _id: { $lt: _id } }] };
}
