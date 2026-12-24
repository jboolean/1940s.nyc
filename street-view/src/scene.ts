import type { GroundGrid } from './ground.ts';
import type { House } from './houses.ts';
import type { ColorBasis } from './palette.ts';
import type { PlanPoint } from './planMath.ts';
import type { ItemType } from './photoThings.ts';
import type { BuildingRecord } from './schema.ts';

/** What the browser loads for one block. Metres, x east and z south. */
export type SceneFront = {
  /** For example `621-44-perry`; houses.json names it. */
  id: string;
  street: string;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
};

export type SceneBuilding = {
  block: number;
  lots: number[];
  address: string | null;
  status: BuildingRecord['status'];
  photo: string | null;
  height: number;
  rings: PlanPoint[][];
  /** Of the wall, which a model's grey picture is toned with. */
  color: string;
  colorBasis: ColorBasis;
  /** Details for the panel, each with how it is known. */
  facts: { label: string; value: string; basis: string }[];
  /** The lines where it meets its streets. */
  fronts: SceneFront[];
  /** Not in scene.json: see withHouses in src/houses.ts. */
  house?: House;
};

export type SceneStreet = {
  name: string;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  width: number;
  sidewalk: number;
  paving: 'block' | 'asphalt';
  elevatedRailway: boolean;
};

export type SceneMass = {
  ring: PlanPoint[];
  height: number;
  /** A shed over the water, with a slip beside it. */
  isPier?: boolean;
};

/** Something on the street that photos show, on the map. */
export type SceneItem = {
  /** The placement in placements.jsonl. Missing until the block is saved. */
  id?: string;
  type: ItemType;
  what: string;
  at: PlanPoint;
  /** The way the street runs there. */
  along: PlanPoint;
  side: 'near' | 'far' | null;
  /** Lots whose photos show it. */
  lots: number[];
  /** Street names on a lamp or a corner post. */
  signs?: StreetSign[];
};

export type StreetSign = {
  name: string;
  crossing: string;
  /** Along that street, away from the crossing: the way the plate sticks out. */
  out: PlanPoint;
  /** The way traffic goes, if a photo shows that it goes one way. */
  toward: PlanPoint | null;
};

export type Scene = {
  block: number;
  /** How high the ground lies. Buildings and objects are placed on it. */
  ground: GroundGrid;
  /** The street lines around each part of the block. */
  parts: PlanPoint[][];
  streets: SceneStreet[];
  buildings: SceneBuilding[];
  /** Buildings across the street, only as outline and height. */
  masses: SceneMass[];
  items: SceneItem[];
};
