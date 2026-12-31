import { clamp, damp } from '@shared/utilities/math';
import { Group, Mesh, type ShaderMaterial } from 'three';
import { createDog, type Ride } from './dog';
import type { Shapes } from '../rendering/models';
import { spring } from './spring';
import { toyMaterial } from '../rendering/toy-material';
import type { World } from '../rendering/world';

const WHEELS = [[-0.87, -1], [0.87, -1], [-0.87, 1], [0.87, 1]] as const;
const RADIUS = 0.42;
const GRAVITY = 15;

/** The state other parts of the game read. */
export interface Car {
  readonly root: Group;
  x: number;
  /** Height above the road while jumping. */
  y: number;
  d: number;
  speed: number;
  /** Direction of the nose: 0 looks along the road. */
  yaw: number;
  /** Extra turn for spins and the final slide. */
  twist: number;
  readonly flying: boolean;
  /** Steer towards this place on the road. */
  aim: number;
  /** 1 is full speed. A bump makes it smaller for a moment. */
  pace: number;
  /** Lose speed after a bump. 0.5 is half as fast. */
  slow(pace: number): void;
  /** Drive over something of this height, for example a ramp. */
  ride(height: number): void;
  /** Throw the car into the air. */
  jump(power: number): void;
  /** A knock: the body dips and the gift swings. */
  shake(power: number, side: number): void;
  /** Put a heap of snow on the gift for a while. */
  wearSnow(seconds: number): void;
  update(dt: number, time: number): void;
  /** Called when the wheels touch the road again, with the speed of the fall. */
  onLand: (fall: number) => void;
}

export function createCar(world: World, shapes: Shapes): Car {
  const paint = toyMaterial(world, { shine: 0.2, gloss: 0.6 });
  const fur = toyMaterial(world, { shine: 0.16 });
  const cloth = toyMaterial(world, { flutter: true });
  const part = (name: keyof Shapes, parent: Group, material: ShaderMaterial = paint): Mesh => {
    const mesh = new Mesh(shapes[name], material);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  const root = new Group();
  const cabin = new Group();
  const cargo = new Group();
  const dog = createDog(shapes, fur, cloth);
  root.add(cabin);
  cabin.add(cargo, dog.root);
  part('body', cabin);
  part('gift', cargo, fur);
  cargo.scale.setScalar(0.92);
  const hat = part('hat', cargo, fur);
  cargo.position.set(0, 1.9, 0.36);
  const wheels = WHEELS.map(([x, z]) => {
    const wheel = part('wheel', root);
    wheel.position.set(x, RADIUS, z);
    wheel.rotation.order = 'YXZ';
    return wheel;
  });

  const roll = spring(130, 9);
  const pitch = spring(150, 10);
  const lift = spring(190, 11);
  const sway = spring(70, 4.2);
  const nod = spring(80, 4.6);
  const squash = spring(170, 9);
  const springs = [roll, pitch, lift, sway, nod, squash];
  const ride: Ride = { pace: 0, yaw: 0, sway: 0, lift: 0, flying: false };
  let sideSpeed = 0;
  let fall = 0;
  let snow = 0;
  let cap = 0;
  let turned = 0;
  let landed = true;
  let climbing = false;
  let tilt = 0;

  const car: Car = {
    root,
    x: 0,
    y: 0,
    d: 0,
    speed: 0,
    yaw: 0,
    twist: 0,
    aim: 0,
    pace: 1,
    onLand: () => undefined,
    get flying() {
      return car.y > 0.05;
    },
    slow(pace) {
      car.pace = Math.min(car.pace, pace);
    },
    ride(height) {
      if (!landed) return;
      car.y = height;
      climbing = height > 0;
    },
    jump(power) {
      fall = -power;
      landed = false;
      climbing = false;
      nod.speed += 2.4;
      pitch.speed += 1.6;
    },
    shake(power, side) {
      lift.speed -= power * 2.2;
      pitch.speed += power * 1.3;
      roll.speed += side * power * 1.6;
      sway.speed += side * power * 2.6;
      nod.speed -= power * 2.8;
      squash.speed += power * 2;
    },
    wearSnow(seconds) {
      snow = seconds;
    },
    update(dt, time) {
      car.pace = Math.min(1, car.pace + dt * 0.75);
      steer(dt);
      if (!landed) {
        fall += GRAVITY * dt;
        car.y -= fall * dt;
        if (car.y <= 0) {
          car.y = 0;
          landed = true;
          lift.speed -= fall * 0.5;
          squash.speed += fall * 0.75;
          nod.speed -= fall * 0.6;
          car.onLand(fall);
        }
      }
      move(dt, time);
    },
  };

  const steer = (dt: number): void => {
    const wanted = clamp((car.aim - car.x) * 5.2, -7.2, 7.2) * clamp(car.speed / 7);
    const before = sideSpeed;
    sideSpeed = damp(sideSpeed, wanted, landed ? 9 : 2.5, dt);
    const push = (sideSpeed - before) / Math.max(dt, 0.001);
    car.x += sideSpeed * dt;
    car.yaw = damp(car.yaw, -Math.atan2(sideSpeed, Math.max(car.speed, 5)) * 1.15, 14, dt);
    roll.target = clamp(push * 0.0042, -0.16, 0.16);
    sway.target = clamp(push * 0.0065, -0.22, 0.22);
  };

  /** Everything loose keeps moving a little after the car. */
  const move = (dt: number, time: number): void => {
    const pace = clamp(car.speed / 14);
    for (const part of springs) part.step(dt);
    const hum = Math.sin(time * 41) * 0.006 + Math.sin(time * 9.3) * 0.012 * pace + Math.sin(time * 14.1 + 1) * 0.008 * pace;
    root.position.set(car.x, car.y, -car.d);
    tilt = damp(tilt, landed ? (climbing ? 0.3 : 0) : clamp(-fall * 0.035, -0.26, 0.3), landed && !climbing ? 16 : 9, dt);
    root.rotation.set(tilt, car.yaw + car.twist, 0, 'YXZ');
    cabin.position.y = Math.max(-0.16, lift.value) + hum;
    cabin.rotation.set(pitch.value * 0.5, 0, roll.value + Math.sin(time * 7.7) * 0.008 * pace);
    const flat = clamp(squash.value, -0.16, 0.16);
    cabin.scale.set(1 + flat * 0.5, 1 - flat, 1 + flat * 0.4);
    cargo.rotation.set(clamp(nod.value * 0.5, -0.22, 0.22), 0, clamp(sway.value, -0.3, 0.3) + Math.sin(time * 6.1) * 0.014 * pace);
    cargo.position.y = 1.9 + Math.max(0, landed ? 0 : 0.08 + fall * 0.01) + Math.abs(nod.value) * 0.05;
    turned += (car.speed / RADIUS) * dt;
    wheels.forEach((wheel, index) => {
      wheel.rotation.x = -turned;
      wheel.rotation.y = index < 2 ? clamp(car.yaw * 1.6, -0.5, 0.5) : 0;
      wheel.position.y = RADIUS - (landed ? 0 : 0.1);
    });
    ride.pace = pace;
    ride.yaw = car.yaw;
    ride.sway = sway.value;
    ride.lift = lift.value;
    ride.flying = !landed;
    dog.update(dt, time, ride);
    snow = Math.max(0, snow - dt);
    cap = damp(cap, snow > 0 ? 1 : 0, snow > 0 ? 16 : 5, dt);
    hat.visible = cap > 0.02;
    hat.scale.set(0.9 + cap * 0.1, Math.max(0.01, cap), 0.9 + cap * 0.1);
  };

  return car;
}
