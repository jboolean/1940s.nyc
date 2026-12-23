import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  type Group,
} from 'three';
import { windows } from '../data/window-stock.json';
import {
  placeCells,
  STOCK_PICTURE,
  type StockKind,
} from '../src/windowStock.ts';
import { stockMaterials } from './materials.ts';

const kinds = windows.map(({ kind }) => kind as StockKind);
const cells = placeCells(kinds);
const byKind = Map.groupBy(cells, (_, index) => kinds[index]!);

/** Keeps the neighbouring cell out of the picture's edges. */
const EDGE_PIXELS = 3;
/** Old panes never lie quite flat, so each shows another bit of sky. */
const TILT = 0.05;
const DARKER_TOP = 0.72;

type Pane = { left: number; right: number; bottom: number; top: number };
type Material = keyof typeof stockMaterials;

/** Collects the photographed windows and doors of one front into one mesh. */
export class Glazing {
  #parts = new Map<
    Material,
    { position: number[]; normal: number[]; uv: number[]; color: number[] }
  >();
  #random: () => number;

  constructor(random: () => number) {
    this.#random = random;
  }

  /** `turn` steps through the kind's pictures, so that neighbours differ. */
  add(
    kind: StockKind,
    { left, right, bottom, top }: Pane,
    out: number,
    turn = Math.floor(this.#random() * 1000),
    color = '#ffffff'
  ) {
    const choices = byKind.get(kind)!;
    const { x, y, width, height } = choices[turn % choices.length]!;
    const isFlipped = this.#random() < 0.5 && !this.#hasWords(kind);
    let [u1, u2] = [
      (x + EDGE_PIXELS) / STOCK_PICTURE.width,
      (x + width - EDGE_PIXELS) / STOCK_PICTURE.width,
    ];
    if (isFlipped) [u1, u2] = [u2, u1];
    const [v1, v2] = [
      1 - (y + height - EDGE_PIXELS) / STOCK_PICTURE.height,
      1 - (y + EDGE_PIXELS) / STOCK_PICTURE.height,
    ];
    const name = kind === 'garage-door' ? 'wood' : 'glass';
    const part = this.#parts.get(name) ?? {
      position: [],
      normal: [],
      uv: [],
      color: [],
    };
    this.#parts.set(name, part);
    const light = 0.8 + this.#random() * 0.5;
    const { r, g, b } = new Color(color).multiplyScalar(light);
    const tilt = [this.#random() - 0.5, this.#random() - 0.5].map(
      (share) => share * 2 * TILT
    );
    for (const [atRight, atTop] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      part.position.push(atRight ? right : left, atTop ? top : bottom, out);
      part.normal.push(tilt[0]!, tilt[1]!, 1);
      part.uv.push(atRight ? u2 : u1, atTop ? v2 : v1);
      const shade = atTop ? DARKER_TOP : 1;
      part.color.push(r * shade, g * shade, b * shade);
    }
  }

  /** Shop windows have cards in them, which must not read backwards. */
  #hasWords(kind: StockKind) {
    return kind !== 'window' && kind !== 'loft-window';
  }

  addTo(group: Group) {
    for (const [name, { position, normal, uv, color }] of this.#parts) {
      const geometry = new BufferGeometry();
      geometry.setAttribute(
        'position',
        new Float32BufferAttribute(position, 3)
      );
      geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
      geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      geometry.setAttribute('color', new Float32BufferAttribute(color, 3));
      const mesh = new Mesh(geometry, stockMaterials[name]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}
