import { startPart } from './goldberg-machine.mjs';

const part = (material, ...points) => ({ id: material, material, points });

// Each station has its own simulation, so one demonstration cannot trigger its neighbor.
export const stations = {
  wood: [startPart([-0.27, 1.39, -1.8]), part('wood', [-0.35, 1.13, -1.8], [0.35, 0.91, -1.8])],
  rubber: [startPart([-0.12, 1.43, -1.8]), part('rubber', [-0.36, 0.91, -1.8], [0.36, 0.91, -1.8])],
  pad: [startPart([0, 1.42, -1.8]), part('pad', [0, 0.94, -1.8])],
  funnel: [startPart([0.115, 1.42, -1.8]), part('funnel', [0, 1.04, -1.8])],
  launcher: [startPart([-0.19, 1.37, -1.8]), part('wood', [-0.29, 1.1, -1.8], [0.34, 0.91, -1.8])],
  domino: [startPart([-0.36, 1.45, -1.8]), part('domino', [-0.32, 1.02, -1.8], [0.32, 1.02, -1.8])],
  mass: [part('mass', [-0.04, 1.44, -1.8]), part('gate', [0, 0.99, -1.8])],
  lever: [startPart([-0.17, 1.44, -1.8]), part('lever', [0, 1.04, -1.8])],
  gate: [startPart([-0.04, 1.43, -1.8]), part('gate', [0, 0.94, -1.8])],
  swing: [startPart([0, 1.13, -1.8]), part('swing', [0, 0.85, -1.8])],
  flag: [startPart([0, 1.38, -1.8]), part('flag', [0, 0.86, -1.8])],
  bucket: [startPart([0, 1.19, -1.86]), part('marble', [0, 1.66, -1.74]), part('bucket', [0, 0.94, -1.8])],
  stamp: [startPart([0, 1.37, -1.8]), part('stamp', [0, 0.92, -1.8])],
};
