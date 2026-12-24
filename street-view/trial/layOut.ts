/** Finds a place in one picture for every piece of a model. */

export type Place = { x: number; y: number; scale: number };
export type ToPlace = {
  /** Pixels. */
  width: number;
  height: number;
  scale: number;
  /** Calls back for points that it covers; without this it is a full box. */
  covers?: (use: (x: number, y: number) => void) => void;
};

/** Pieces lie on a raster this coarse, which also suits the compression. */
const CELL = 4;

export const layOut = (
  pieces: ToPlace[],
  { width, pad, taken = 0 }: { width: number; pad: number; taken?: number }
): { places: Place[]; size: [number, number] } => {
  const across = Math.floor(width / CELL);
  const isTaken: Uint8Array[] = [];
  const rowAt = (y: number) => (isTaken[y] ??= new Uint8Array(across));
  for (let y = 0; y < Math.ceil(taken / CELL); y += 1)
    rowAt(y).fill(1, 0, Math.ceil(taken / CELL));
  const places: Place[] = [];
  /** Where a search for a piece of this height starts: all below is full. */
  const starts = new Map<number, number>();
  const order = pieces
    .map((_, index) => index)
    .sort((a, b) => pieces[b]!.height - pieces[a]!.height);
  for (const index of order) {
    const { width: wide, height: high, scale, covers } = pieces[index]!;
    const columns = Math.ceil((wide + 2 * pad) / CELL);
    const rows = Math.ceil((high + 2 * pad) / CELL);
    if (columns > across) throw new Error('A piece is wider than the picture');
    const cells = new Set<number>();
    if (covers) {
      covers((x, y) => {
        for (const dx of [0, 2 * pad])
          for (const dy of [0, 2 * pad])
            cells.add(
              Math.min(rows - 1, Math.floor((y + dy) / CELL)) * columns +
                Math.min(columns - 1, Math.floor((x + dx) / CELL))
            );
      });
    } else {
      for (let at = 0; at < rows * columns; at += 1) cells.add(at);
    }
    // Edges first: they meet something soonest.
    const list = [...cells]
      .map((cell) => [cell % columns, Math.floor(cell / columns)] as const)
      .sort(
        (a, b) =>
          Number(b[0] === 0 || b[0] === columns - 1) -
          Number(a[0] === 0 || a[0] === columns - 1)
      );
    const kind = covers ? -1 : rows * 1000 + columns;
    const find = () => {
      for (let y = starts.get(kind) ?? 0; ; y += 1)
        for (let x = 0; x + columns <= across; x += 1)
          if (list.every(([dx, dy]) => !rowAt(y + dy)[x + dx])) return [x, y];
    };
    const [x, y] = find() as [number, number];
    if (!covers) starts.set(kind, y);
    for (const [dx, dy] of list) rowAt(y + dy)[x + dx] = 1;
    places[index] = { x: x * CELL + pad, y: y * CELL + pad, scale };
  }
  const used = isTaken.findLastIndex((row) => row.some(Boolean)) + 1;
  return { places, size: [width, used * CELL] };
};
