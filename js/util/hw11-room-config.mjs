// All lengths are metres. Only the rectangular living/sleeping room is modeled.
// Origin: inside NW floor corner. +X east, +Y up, +Z south (north is -Z).
export const ROOM = {
   width: (15 * 12 + 10) * .0254 + .65, // provisional: retract west side by 10 cm after fit check
   // Preserve the previously aligned east wall while extending westward.
   // The original plan width was 4.826 m; this correction awaits tape measurement.
   eastWallX: (15 * 12 + 10) * .0254 / 2,
   depth: 10 * 12 * .0254 + .25, // provisional: retract south side by another 5 cm
   northWallZ: -10 * 12 * .0254 / 2, // preserve the already aligned north wall
   height: 2.94, // provisional: user requests ceiling +20 cm with the floor already aligned
   floorOffsetY: 0, // keep the calibrated floor fixed
   calibration: {
      deadzone: .18,
      moveSpeed: .25, fineMoveSpeed: .04, // metres/second
      yawSpeed: Math.PI / 9, fineYawSpeed: Math.PI / 60,
      heightSpeed: .12, fineHeightSpeed: .02,
   },
   // Positions below are estimates from the screenshot, NOT tape measurements.
   // x,z are footprint centres; size is [east-west, north-south]. No furniture heights.
   furniture: [
      { id: 'bed', label: 'BED (estimated)', size: [1.85, 1.35], x: .925, z: .675 },
      { id: 'desk', label: 'DESK (estimated)', size: [1.46, .56], x: 2.46, southInset: 0 },
      { id: 'chair', label: 'CHAIR (estimated)', size: [.40, .42], x: 2.47, z: 2.14 },
      { id: 'bookcase', label: 'BOOKCASE (estimated)', size: [.73, .35], x: .365, southInset: .06 },
   ],
   debug: { footprintY: .015, wallOpacity: .10, edgeRadius: .006, markerY: 2.77 },
   test: {
      // A configurable floor-relative test height; NOT a measured desktop height.
      deskMarkerY: .70,
   },
};
export const footprint = (f, room = ROOM) => ({
   ...f, z: f.southInset === undefined ? f.z : room.depth - f.southInset - f.size[1] / 2,
});
export const walls = (r = ROOM) => [
   { name: 'NORTH / BED', p: [r.width/2, r.height/2, 0], yaw: 0, width: r.width },
   { name: 'EAST', p: [r.width, r.height/2, r.depth/2], yaw: -Math.PI/2, width: r.depth },
   { name: 'SOUTH / DESK', p: [r.width/2, r.height/2, r.depth], yaw: Math.PI, width: r.width },
   { name: 'WEST / BED + BOOKCASE', p: [0, r.height/2, r.depth/2], yaw: Math.PI/2, width: r.depth },
];
