import type { FrontPose, Point } from './camera.ts';
import type { HangingSign } from './hangingSigns.ts';
import type { GroundGrid } from './ground.ts';
import type { House } from './houses.ts';
import type { Box, FrontLayout } from './frontLayout.ts';
import type { ColorBasis, FrontColors } from './palette.ts';
import type { PlanPoint } from './planMath.ts';
import type { ItemType, Lettering } from './frontMarks.ts';
import type { BuildingRecord } from './schema.ts';

/** What the kit needs, beside the layout, to build a front in 3D. */
export type Look = {
  colors: FrontColors;
  material: string;
  painted: boolean;
  windowHead: 'flat' | 'arched' | 'hooded';
  panes: number;
  cornice: 'none' | 'simple' | 'bracketed';
  shopfront: boolean;
  /** Whether an iron fence stands before the front. */
  fence: boolean;
  /** How the signs in the photo are lettered. */
  lettering: Lettering[];
  /** Set for the sheds along the river. */
  isPier?: boolean;
};

export type SceneSign = Omit<HangingSign, 'corners' | 'isWallLeft'> & {
  id: string;
};

/** What the browser loads for one block. Metres, x east and z south. */
export type SceneFront = {
  /** Names the front's pictures, for example `59-31-dey`. */
  id: string;
  /** Null for a bare side wall. */
  street: string | null;
  left: PlanPoint;
  right: PlanPoint;
  normal: PlanPoint;
  layout: FrontLayout;
  /** Set where no source shows the signs in the layout. */
  signBasis?: 'invented';
  /** Set where the front was measured in its photo. */
  photo: {
    layout: FrontLayout;
    /** The photo of the outside steps, seen from its own camera. */
    stoop: { pose: FrontPose; crop: Box } | null;
    /** Shares of the front's surface, from 0 to 1. */
    own: number;
    drawn: number;
    /** The wall's true top, from left to right, where it is not level. */
    crown?: Point[] | null;
    /** Photos that it was put together from, the main one first. */
    from?: string[];
  } | null;
  /** Signs that hang out over the sidewalk, each with its own picture. */
  hanging?: SceneSign[];
  /**
   * The share of the wall that some photo shows well, from 0 to 1. Under
   * HOPELESS in src/sight.ts, a front with a photo cannot be rescued by code.
   */
  shownWell?: number;
  /** The photo of it is an image model's picture, partly invented. */
  restored?: boolean;
};

export type SceneBuilding = {
  block: number;
  lots: number[];
  address: string | null;
  status: BuildingRecord['status'];
  photo: string | null;
  height: number;
  rings: PlanPoint[][];
  look: Look;
  colorBasis: ColorBasis;
  /** Details for the panel, each with how it is known. */
  facts: { label: string; value: string; basis: string }[];
  /** Where the photographer's lens was, and which way it pointed. */
  camera: {
    position: [number, number, number];
    direction: [number, number, number];
  } | null;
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
  look: Look;
  /** Invented fronts, where it faces the block. */
  fronts: SceneFront[];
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
  /** Buildings across the street: invented, apart from outline and height. */
  masses: SceneMass[];
  items: SceneItem[];
};
