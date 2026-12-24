import {
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { magnified } from './lens.ts';
import type { PlanPoint } from '../src/planMath.ts';
import type { HeightAt } from './still.ts';

export type Mode = 'step' | 'walk';

const EYE = 1.6;
const LOOK_SPEED = 0.0028;
const TURN_SPEED = 1.6;
const WALK_SPEED = 3.2;
const RUN = 2.5;
const MAX_PITCH = 1.3;
const STEP_SECONDS = 0.7;
const STEP_REACH = 26;
const STEP_CONE = Math.cos((50 * Math.PI) / 180);
const CLICK_PIXELS = 5;
const RING_COUNT = 40;

/** Free walking and stepping between places, sharing one camera. */
export const makeMovement = (
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  onClick: (event: PointerEvent) => void
) => {
  const keys = new Set<string>();
  const markers = new Group();
  const material = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const ring = new RingGeometry(0.42, 0.55, RING_COUNT).rotateX(-Math.PI / 2);
  let mode: Mode = 'step';
  let places: PlanPoint[] = [];
  let heightAt: HeightAt = () => 0;
  let canStand: (point: PlanPoint) => boolean = () => true;
  let yaw = 0;
  let pitch = 0;
  let glide: { from: Vector3; to: Vector3; elapsed: number } | null = null;
  let drag: { x: number; y: number; moved: number } | null = null;

  /** A long lens turns slower, so that the street stays under the pointer. */
  const lookSpeed = () => LOOK_SPEED / magnified(camera.fov);
  const aim = () => camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const heading = (offset = 0) =>
    new Vector3(-Math.sin(yaw + offset), 0, -Math.cos(yaw + offset));

  const glideTo = ([x, z]: PlanPoint) => {
    glide = {
      from: camera.position.clone(),
      to: new Vector3(x, heightAt(x, z) + EYE, z),
      elapsed: 0,
    };
  };
  const step = (offset: number) => {
    if (glide) return;
    const direction = heading(offset);
    const { x, z } = camera.position;
    const next = places
      .map((place) => {
        const away = Math.hypot(place[0] - x, place[1] - z);
        const along =
          ((place[0] - x) * direction.x + (place[1] - z) * direction.z) /
          (away || 1);
        return { place, away, along };
      })
      .filter(
        ({ away, along }) =>
          away > 1.5 && away < STEP_REACH && along > STEP_CONE
      )
      .toSorted((a, b) => a.away / a.along ** 3 - b.away / b.along ** 3)[0];
    if (next) glideTo(next.place);
  };

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, moved: 0 };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    drag = {
      x: event.clientX,
      y: event.clientY,
      moved: drag.moved + Math.abs(dx) + Math.abs(dy),
    };
    yaw += dx * lookSpeed();
    pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + dy * lookSpeed()));
    aim();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drag && drag.moved < CLICK_PIXELS) onClick(event);
    drag = null;
  });
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key.startsWith('Arrow')) event.preventDefault();
    if (mode === 'step' && !event.repeat) {
      if (['ArrowUp', 'KeyW'].includes(event.code)) step(0);
      if (['ArrowDown', 'KeyS'].includes(event.code)) step(Math.PI);
      if (event.code === 'KeyA') step(Math.PI / 2);
      if (event.code === 'KeyD') step(-Math.PI / 2);
    }
    keys.add(event.code);
  });
  window.addEventListener('keyup', ({ code }) => keys.delete(code));
  window.addEventListener('blur', () => keys.clear());

  const nearest = ([x, z]: PlanPoint) =>
    places.toSorted(
      (a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)
    )[0]!;

  return {
    markers,
    get mode() {
      return mode;
    },
    setBlock: (
      nextPlaces: PlanPoint[],
      ground: typeof canStand,
      heights: HeightAt
    ) => {
      heightAt = heights;
      places = nextPlaces;
      canStand = ground;
      glide = null;
      markers.clear();
      for (const [x, z] of places) {
        const marker = new Mesh(ring, material);
        marker.position.set(x, heightAt(x, z) + 0.03, z);
        markers.add(marker);
      }
    },
    setMode: (next: Mode) => {
      mode = next;
      markers.visible = mode === 'step';
      if (mode === 'step')
        glideTo(nearest([camera.position.x, camera.position.z]));
      else glide = null;
    },
    /** Steps to the place nearest a clicked spot on the ground. */
    stepTo: (point: PlanPoint) => glideTo(nearest(point)),
    stand: (position: Vector3, direction: Vector3) => {
      camera.position.copy(position);
      yaw = Math.atan2(-direction.x, -direction.z);
      pitch = Math.asin(direction.y / direction.length());
      aim();
    },
    update: (seconds: number) => {
      const turn =
        Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'));
      if (turn !== 0) {
        yaw += turn * TURN_SPEED * seconds;
        aim();
      }
      if (glide) {
        glide.elapsed += seconds;
        const share = Math.min(1, glide.elapsed / STEP_SECONDS);
        const eased = share * share * (3 - 2 * share);
        camera.position.lerpVectors(glide.from, glide.to, eased);
        if (share === 1) glide = null;
        return;
      }
      if (mode !== 'walk') return;
      const forward =
        Number(keys.has('KeyW') || keys.has('ArrowUp')) -
        Number(keys.has('KeyS') || keys.has('ArrowDown'));
      const left = Number(keys.has('KeyA')) - Number(keys.has('KeyD'));
      if (forward === 0 && left === 0) return;
      const running = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const move = heading()
        .multiplyScalar(forward)
        .add(heading(Math.PI / 2).multiplyScalar(left))
        .normalize()
        .multiplyScalar(WALK_SPEED * (running ? RUN : 1) * seconds);
      const { x, z } = camera.position;
      // Tried one axis at a time, so that a walker slides along walls.
      if (canStand([x + move.x, z])) camera.position.x += move.x;
      if (canStand([camera.position.x, z + move.z]))
        camera.position.z += move.z;
      camera.position.y = heightAt(camera.position.x, camera.position.z) + EYE;
    },
  };
};
