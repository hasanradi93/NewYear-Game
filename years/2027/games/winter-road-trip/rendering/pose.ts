import { Euler, Matrix4, Quaternion, Vector3 } from 'three';

const spot = new Vector3();
const size = new Vector3();
const turn = new Quaternion();
const angles = new Euler(0, 0, 0, 'YXZ');
const matrix = new Matrix4();

/** Place, turn and stretch of one animated copy. The same matrix is reused, so read it before the next call. */
export function pose(x: number, y: number, d: number, facing: number, tip = 0, lean = 0, scale = 1, tall = 1): Matrix4 {
  const wide = tall > 0.05 ? scale / Math.sqrt(tall) : scale;
  return matrix.compose(spot.set(x, y, -d), turn.setFromEuler(angles.set(tip, facing, lean)), size.set(Math.min(wide, scale * 1.6), scale * tall, Math.min(wide, scale * 1.6)));
}
