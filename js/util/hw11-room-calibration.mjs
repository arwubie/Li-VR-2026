// Personal tracking calibration must never be broadcast to other users.
export const ALIGNMENT_KEY = 'hw11-room-alignment-v1';
export const validAlignment = m => Array.isArray(m) && m.length === 16 && m.every(Number.isFinite)
   && Math.abs(m[3]) < 1e-6 && Math.abs(m[7]) < 1e-6 && Math.abs(m[11]) < 1e-6
   && Math.abs(m[15] - 1) < 1e-6
   && Math.abs(m[4]) < 1e-6 && Math.abs(m[5] - 1) < 1e-6 && Math.abs(m[6]) < 1e-6
   && Math.abs(m[1]) < 1e-6 && Math.abs(m[9]) < 1e-6
   && Math.abs(m[0]*m[0] + m[2]*m[2] - 1) < 1e-4
   && Math.abs(m[8] + m[2]) < 1e-4 && Math.abs(m[10] - m[0]) < 1e-4;
export function saveAlignment(storage, matrix) {
   if (!validAlignment(matrix)) throw new Error('Invalid room transform');
   storage.setItem(ALIGNMENT_KEY, JSON.stringify({ version: 1, matrix }));
}
export function loadAlignment(storage) {
   const value = JSON.parse(storage.getItem(ALIGNMENT_KEY) || 'null');
   if (value?.version !== 1 || !validAlignment(value.matrix)) return null;
   return value.matrix.slice();
}

// Pivot about the room centre (the scene's framework origin), so turning never
// snaps the room to the controller midpoint. Translation follows room E/S axes.
export function nudgeAlignment(matrix, left, right, fine, dt, settings) {
   const axis = v => !Number.isFinite(v) || Math.abs(v) <= settings.deadzone ? 0
      : Math.sign(v) * (Math.min(1, Math.abs(v)) - settings.deadzone) / (1 - settings.deadzone);
   const x = axis(left?.x), z = axis(left?.y), yaw = axis(right?.x), y = -axis(right?.y);
   if (!(x || z || yaw || y)) return null;
   const seconds = Math.max(0, Math.min(.05, Number.isFinite(dt) ? dt : 0));
   if (!seconds) return null;
   const m = matrix.slice(), distance = seconds * (fine ? settings.fineMoveSpeed : settings.moveSpeed);
   m[12] += distance * (x * matrix[0] + z * matrix[8]);
   m[14] += distance * (x * matrix[2] + z * matrix[10]);
   m[13] += seconds * y * (fine ? settings.fineHeightSpeed : settings.heightSpeed);
   const angle = seconds * yaw * (fine ? settings.fineYawSpeed : settings.yawSpeed);
   const c = Math.cos(angle), s = Math.sin(angle);
   for (const i of [0, 2]) {
      m[i] = c * matrix[i] - s * matrix[i+8];
      m[i+8] = s * matrix[i] + c * matrix[i+8];
   }
   return m;
}
