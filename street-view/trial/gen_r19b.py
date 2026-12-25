def head(extra=''):
    return f'''import type {{ Kit }} from '../page.ts';
import type {{ Photo }} from '../projector.ts';
import {{ arched, block, house, maker, type Spot }} from '../parts.ts';
import {{ at, body{extra} }} from '../row.ts';
'''
def photo(seen, a, b, A, B, C=None):
    s = f'''const seen = (px: number, py: number): [number, number] => [{seen}];
const poly = (p: number[][]) => p.map(([x, y]) => seen(x, y));
const rect = (a: number, b: number, c: number, d: number) => poly([[a, c], [b, c], [b, d], [a, d]]);
export const photos: Photo[] = [
'''
    for p in (A, B):
        if p is None: continue
        ident, start, H, q, masks, levels = p
        pairs = ', '.join(f'at({x}, {y}, 0, {u}, {v})' for (x, y), (u, v) in zip([(0,0),(0,H),(7.6,H),(7.6,0)], q))
        s += f"  {{\n    id: '{ident}',\n    start: {start},\n    pairs: [{pairs}],\n    masks: [{masks}],\n    levels: {levels},\n  }},\n"
    return s + '];\n'
def common(TOP, parts='box, slab, run, reveal, face, sash'):
    return f'''
const h = maker();
const {{ openings, {parts} }} = h;
const W = 7.6;
const TOP = {TOP};
'''
def windows(rows):
    return f'''// The windows behind the fire escape, which the photo cannot give: [x0, x1, foot, top, arched, shade, blind, glass].
for (const [a, b, foot, top, round, shade, blind, glass] of {rows}) {{
  const hole = round ? arched(a, b, foot, top - (b - a) / 2, top) : block([a, b], [foot, top]);
  openings.push(hole);
  reveal(hole, [-0.22, 0]);
  sash([a, b], [foot, top], -0.22, {{ shade, blind, glass, wood: 165 }});
  box([a - 0.08, b + 0.08], [foot - 0.14, foot], [0, 0.12]);
}}
'''
def escape(L, R, floors, grey, ladders):
    s = f'''
// The fire escape.
const iron = {{ hidden: true, tint: {grey} }};
const bar = (x: Spot, y: Spot, z: Spot) => box(x, y, z, iron);
const [L, R] = [{L}, {R}];
const OUT = 0.8;
const FLOORS = {floors};
for (const y of FLOORS) {{
  for (let z = 0.08; z < OUT; z += 0.14) bar([L, R], [y - 0.03, y], [z, z + 0.05]);
  bar([L, R], [y - 0.12, y - 0.07], [OUT - 0.04, OUT]);
  for (const up of [-0.03, 0.9]) {{
    bar([L, R], [y + up, y + up + 0.04], [OUT - 0.03, OUT]);
    for (const x of [L, R - 0.03]) bar([x, x + 0.03], [y + up, y + up + 0.04], [0, OUT]);
  }}
  for (let x = L; x < R; x += 0.17) bar([x, x + 0.018], [y, y + 0.92], [OUT - 0.02, OUT - 0.005]);
  for (const x of [L + 0.1, R - 0.15]) run([[0, y - 0.65], [0.06, y - 0.65], [OUT - 0.1, y - 0.1], [OUT - 0.22, y - 0.1]], [x, x + 0.04], iron);
}}
for (let i = 1; i < FLOORS.length; i++) {{
  const [low, high] = [FLOORS[i - 1], FLOORS[i]];
  const [foot, head] = [{L + 1.9:.2f}, {L + 0.65:.2f}];
  for (const z of [0.3, 0.72]) {{
    slab([[foot, low], [foot + 0.12, low], [head + 0.12, high], [head, high]], [z, z + 0.04], iron);
    slab([[foot, low + 0.8], [foot + 0.04, low + 0.8], [head + 0.04, high + 0.8], [head, high + 0.8]], [z, z + 0.03], iron);
  }}
  for (let k = 1; k < 11; k++) {{
    const x = foot + ((head - foot) * k) / 11;
    const y = low + ((high - low) * k) / 11;
    bar([x - 0.06, x + 0.18], [y - 0.02, y + 0.015], [0.3, 0.76]);
  }}
}}
'''
    for a, b, y0, y1 in ladders:
        s += f'''for (const x of [{a}, {b}]) bar([x, x + 0.04], [{y0}, {y1}], [OUT + 0.02, OUT + 0.06]);
for (let y = {y0 + 0.15}; y < {y1}; y += 0.3) bar([{a}, {b}], [y, y + 0.025], [OUT + 0.025, OUT + 0.05]);
'''
    return s
def cornice(C):
    return f'''
// The bracketed cornice.
const C = {C};
run([[0, C + 1.12], [0.45, C + 1.15], [0.48, C + 1.28], [0.6, C + 1.4], [0.6, C + 1.48], [0, C + 1.5]], [0, W]);
box([0, W], [C + 0.95, C + 1.12], [0, 0.14]);
box([0, W], [C - 0.02, C + 0.1], [0, 0.12]);
for (let i = 0; i < 6; i++) {{
  const x = 0.14 + (i * (W - 0.28)) / 5;
  run([[0, C], [0.14, C + 0.05], [0.18, C + 0.65], [0.4, C + 0.9], [0.45, C + 1.15], [0, C + 1.15]], [x - 0.1, x + 0.1]);
}}
'''
def tail(top):
    return f'''
face(block([0, W], [0, {top}]), 0, {{}}, openings);
body(h, W, {top});

export const build = (kit: Kit) => house(kit, h, photos);
'''
def save(n, s):
    open(f'trial/r19b-1581-{n}/model.ts', 'w').write(s)

# ---- house 1
masks1 = '''
      poly([[0, 0], [325, 0], [325, 30], [75, 95], [0, 125]]),
      poly([[400, 0], [1100, 0], [1100, 800], [990, 800], [720, 690], [730, 372], [405, 45]]),
      // The front fire escape, the rear one, lights, post, board, cars and people.
      rect(138, 250, 275, 305), rect(140, 385, 278, 440), rect(140, 510, 275, 575), rect(112, 672, 280, 718),
      poly([[160, 300], [185, 300], [250, 420], [225, 425]]), poly([[160, 436], [185, 436], [250, 555], [225, 560]]),
      rect(160, 575, 232, 750), rect(660, 450, 722, 760),
      rect(146, 550, 192, 600), rect(255, 545, 282, 915), poly([[280, 885], [320, 930], [320, 1025], [240, 1025], [240, 930]]),
      rect(588, 845, 1080, 930), rect(478, 848, 532, 920),
    '''
s = head(', corner') + "import { CylinderGeometry } from 'three';\n" + photo('245 + px / 1.457, 184 + py / 1.457', 0, 0,
    ('nynyma_rec0040_1_01581_0001', '[31.1, 1.5, 35.5]', 16.2, [(309,808),(305,298),(504,254),(505,808)], masks1, '[106, 251]'), None) + common(16.2)
s += windows('''[
  [0.75, 1.52, 12.75, 14.9, 1, 0.45, 170, 70], [2.45, 3.22, 12.75, 14.9, 1, 0.6, 185, 80], [4.1, 4.87, 12.75, 14.9, 1, 0.7, 180, 75],
  [0.8, 1.55, 10.0, 11.65, 0, 0.3, 150, 70], [2.5, 3.2, 10.0, 11.65, 0, 0.4, 140, 75], [4.15, 4.9, 10.0, 11.65, 0, 0.7, 190, 90],
  [0.8, 1.55, 7.15, 8.85, 0, 0.5, 170, 80], [2.5, 3.2, 7.15, 8.85, 0, 0.4, 160, 75], [4.15, 4.9, 7.15, 8.85, 0, 0.6, 185, 85],
  [0.8, 1.55, 4.3, 6.0, 0, 0.4, 150, 55], [2.5, 3.2, 4.3, 6.0, 0, 0.3, 140, 60], [4.15, 4.9, 4.3, 6.0, 0, 0.55, 165, 70],
]''')
s += escape(1.95, 5.6, '[4.15, 7.0, 9.85, 12.7]', 85, [(2.0, 2.45, 3.2, 7.0)])
s += cornice(16.1)
s += '''
// The pent roof over the shopfront.
const PENT: Spot[] = [[0, 4.15], [0.7, 3.25], [0.7, 3.08], [0.64, 3.08], [0.64, 3.2], [0, 3.95]];
run(PENT, [0, W + 0.6]);

// The corner turret: corbel, shaft, rings and cap.
const turret = (r0: number, r1: number, y0: number, y1: number) => h.add(new CylinderGeometry(r1, r0, y1 - y0, 20).translate(W - 0.08, (y0 + y1) / 2, 0.02));
turret(0.05, 0.48, 8.7, 9.75);
turret(0.48, 0.48, 9.75, 9.92);
turret(0.31, 0.31, 9.92, 16.3);
for (const y of [12.6, 14.8]) turret(0.37, 0.37, y, y + 0.2);
turret(0.33, 0.68, 16.3, 17.25);
turret(0.72, 0.72, 17.25, 17.65);
turret(0.45, 0.45, 17.65, 18.0);

// The 84th Street side. Its heights are read off its ruler, which falls away to the far end.
const D = 16;
const fall = (x: number) => 1 - 0.0122 * x;
corner(h, 'right', W, (wall) => {
  wall.face([[0, 0], [D, 0], [D, 17.6 * fall(D)], [0, 17.6]], 0, {}, []);
  const slope = (x0: number, x1: number, y0: number, y1: number, z: number) =>
    wall.slab([[x0, y0 * fall(x0)], [x1, y0 * fall(x1)], [x1, y1 * fall(x1)], [x0, y1 * fall(x0)]], [0, z]);
  // Cornice and its brackets.
  slope(0, D, 17.25, 17.6, 0.55);
  slope(0, D, 17.05, 17.25, 0.3);
  for (let x = 0.7; x < D; x += 1.27) slope(x, x + 0.18, 16.1, 17.05, 0.35);
  // The two gables above the cornice.
  for (const [a, b, up] of [[4.0, 6.4, 1.0], [9.4, 11.7, 1.1]])
    wall.slab([[a, 17.55 * fall(a)], [b, 17.55 * fall(b)], [(a + b) / 2, 17.55 * fall((a + b) / 2) + up]], [0, 0.3]);
  // String courses and the pent roof at the corner.
  slope(0, D, 9.75, 9.95, 0.1);
  slope(0, D, 12.4, 12.6, 0.1);
  wall.run(PENT, [0, 1.7]);
  // The rear fire escape.
  const iron = { hidden: true, tint: 70 };
  const [L, R] = [12.9, 15.5];
  for (const y of [5.7, 8.0, 10.3]) {
    wall.box([L, R], [y - 0.1, y], [0, 0.8], iron);
    wall.box([L, R], [y + 0.85, y + 0.9], [0.77, 0.8], iron);
    for (const x of [L, R - 0.03]) wall.box([x, x + 0.03], [y + 0.85, y + 0.9], [0, 0.8], iron);
    for (let x = L; x < R; x += 0.2) wall.box([x, x + 0.02], [y, y + 0.9], [0.77, 0.79], iron);
  }
  for (const y of [5.7, 8.0])
    for (const z of [0.3, 0.7]) wall.slab([[14.6, y], [14.75, y], [13.75, y + 2.3], [13.6, y + 2.3]], [z, z + 0.04], iron);
  for (const x of [14.2, 14.65]) wall.box([x, x + 0.04], [3.4, 5.7], [0.78, 0.82], iron);
});

face(block([0, W], [0, 17.6]), 0, {}, openings);
body(h, W, 17.6, D, 'right');

export const build = (kit: Kit) => house(kit, h, photos);
'''
save(1, s)

# ---- house 2
m2 = '''
      poly([[0, -20], [800, -20], [590, 10], [0, 140]]),
      // The fire escape.
      rect(226, 325, 470, 445), rect(226, 540, 470, 650), rect(226, 765, 470, 845), rect(222, 985, 488, 1090),
      poly([[355, 420], [405, 410], [300, 610], [260, 600]]), poly([[355, 630], [405, 620], [300, 830], [260, 820]]),
      rect(226, 840, 285, 1095), rect(375, 830, 450, 1140),
      // People, car and the flag pole.
      rect(115, 1240, 265, 1365), rect(305, 1240, 370, 1345), rect(385, 1230, 545, 1500), poly([[520, 1370], [724, 1260], [724, 1500], [480, 1500]]),
      rect(90, 60, 122, 195),
    '''
s = head() + photo('555 + px / 1.816, 103 + py / 1.816', 0, 0,
    ('nynyma_rec0040_1_01581_0003', '[15.7, 1.7, 35.7]', 17.1, [(616,843),(615,229),(891,173),(894,849)], m2, '[18, 254]'),
    ('nynyma_rec0040_1_01581_0002', '[25.6, 1.1, 33.9]', 17.1, [(496.6,814.5),(493.3,270.9),(711,208.3),(713.6,818.1)],
     'rect(0, 1000, 0, 200), rect(535, 650, 315, 680), rect(525, 660, 530, 680), rect(575, 595, 760, 815), rect(590, 645, 815, 905)', '[31, 255]')) + common(17.1)
# The second photo's masks are in its own units.
s = s.replace('rect(0, 1000, 0, 200), rect(535, 650, 315, 680), rect(525, 660, 530, 680), rect(575, 595, 760, 815), rect(590, 645, 815, 905)',
  '[[0, 0], [1000, 0], [1000, 200], [0, 200]], [[535, 315], [650, 315], [650, 680], [535, 680]], [[575, 760], [595, 760], [595, 815], [575, 815]], [[590, 815], [645, 815], [645, 905], [590, 905]]')
s += windows('''[
  [2.55, 3.35, 13.65, 15.9, 1, 0.7, 200, 75], [4.4, 5.22, 13.65, 15.9, 1, 0.45, 190, 70],
  [2.5, 3.3, 10.55, 12.4, 0, 0.3, 140, 75], [4.4, 5.2, 10.55, 12.4, 0, 0.6, 165, 70],
  [2.5, 3.3, 7.5, 9.35, 0, 0.35, 150, 80], [4.4, 5.2, 7.5, 9.35, 0, 0.5, 175, 80],
  [2.5, 3.3, 4.25, 6.2, 0, 0.55, 150, 55], [4.4, 5.2, 4.25, 6.2, 0, 0.4, 170, 45],
]''')
s += escape(2.15, 5.75, '[4.1, 7.35, 10.4, 13.45]', 175, [(2.1, 2.6, 3.3, 7.35), (4.65, 5.15, 2.9, 7.35)])
s += cornice(17.05) + tail(18.5)
save(2, s)

# ---- house 3
def quads(rs):
    return ', '.join(f'[[{a}, {c}], [{b}, {c}], [{b}, {d}], [{a}, {d}]]' for a, b, c, d in rs)
m3 = '''
      poly([[0, -20], [700, -20], [545, 10], [105, 115], [105, 480], [0, 500]]),
      // The fire escape.
      rect(208, 340, 430, 450), rect(208, 560, 428, 670), rect(205, 770, 428, 885), rect(200, 985, 450, 1062),
      poly([[340, 410], [380, 400], [285, 600], [250, 590]]), poly([[340, 630], [380, 620], [285, 800], [245, 790]]),
      poly([[330, 840], [360, 830], [285, 1000], [255, 995]]), rect(340, 825, 400, 1110),
      // Car and man.
      rect(0, 190, 1250, 1400), rect(445, 500, 1280, 1400),
    '''
s = head() + photo('329 + px / 1.9634, 159 + py / 1.9634', 0, 0,
    ('nynyma_rec0040_1_01581_0003', '[23, 1.6, 37.6]', 17.7, [(389,840),(389,272),(615,229),(616,843)], m3, '[36, 254]'),
    ('nynyma_rec0040_1_01581_0004', '[11, 1.7, 34.6]', 17.7, [(649,787.1),(635.5,106.2),(942,41.9),(952.4,785.8)],
     quads([(0,1000,0,30),(580,780,735,830)]), '[14, 254]')) + common(17.7)
s += windows('''[
  [2.55, 3.35, 14.0, 16.25, 1, 0.6, 190, 75], [4.35, 5.15, 14.0, 16.25, 1, 0.3, 170, 65],
  [2.45, 3.3, 10.85, 12.7, 0, 0.45, 160, 75], [4.3, 5.15, 10.85, 12.7, 0, 0.65, 185, 80],
  [2.45, 3.3, 7.75, 9.6, 0, 0.3, 150, 70], [4.3, 5.15, 7.75, 9.6, 0, 0.55, 170, 80],
  [2.45, 3.3, 4.4, 6.45, 0, 0.5, 150, 70], [4.3, 5.15, 4.4, 6.45, 0, 0.6, 180, 80],
]''')
s += escape(2.0, 5.8, '[4.35, 7.6, 10.6, 13.6]', 90, [(4.55, 5.0, 3.6, 7.6)])
s += cornice(17.65)
s += '''
// The wide striped awning, with its hanging cheeks, and the small one over a window.
run([[0, 3.45], [1.3, 2.15], [1.3, 1.82], [1.27, 1.82], [1.27, 2.12], [0, 3.39]], [0.05, 7.55]);
for (const x of [0.05, 7.52]) run([[0, 3.42], [1.3, 2.12], [1.3, 1.85], [0, 2.9]], [x, x + 0.03]);
run([[0, 6.45], [0.65, 5.2], [0.65, 5.0], [0.62, 5.0], [0.62, 5.18], [0, 6.38]], [0.5, 1.6]);
''' + tail(19.1)
save(3, s)

# ---- house 4
m4 = '''
      poly([[-20, -20], [760, -20], [610, 40], [0, 180]]),
      // Car, man, pram and the board.
      rect(505, 760, 1280, 1405), rect(190, 265, 1260, 1405), rect(155, 215, 1270, 1345), rect(385, 500, 1330, 1500),
    '''
s = head() + photo('324 + px / 1.9868, 118 + py / 1.9868', 0, 0,
    ('nynyma_rec0040_1_01581_0004', '[22.2, 1, 32.1]', 15, [(385,790),(384,243),(637,188),(638,793)], m4, '[36, 255]'),
    ('nynyma_rec0040_1_01581_0003', '[31.4, 1.3, 33.6]', 15, [(187,840.5),(196.9,375.6),(389.1,338.7),(382.8,846.7)],
     quads([(0,1000,0,320),(262,425,798,880),(0,52,800,865),(148,196,810,862)]), '[39, 255]')) + common(15, 'box, run, face')
s += '''
// The bracketed cornice.
run([[0, 15.85], [0.45, 15.9], [0.55, 16.1], [0.55, 16.18], [0, 16.2]], [0, W]);
box([0, W], [14.95, 15.15], [0, 0.14]);
for (const x of [0.13, 3.8, 7.47]) run([[0, 14.7], [0.2, 14.85], [0.3, 15.5], [0.55, 15.85], [0.6, 16.2], [0, 16.2]], [x - 0.13, x + 0.13]);
for (const x of [1.95, 5.6]) run([[0, 15.05], [0.14, 15.15], [0.22, 15.85], [0, 15.85]], [x - 0.1, x + 0.1]);

// The dairy's awning.
run([[0, 3.1], [1.1, 1.95], [1.1, 1.65], [1.07, 1.65], [1.07, 1.92], [0, 3.04]], [3.9, 7.35]);
for (const x of [3.9, 7.32]) run([[0, 3.07], [1.1, 1.92], [1.1, 1.68], [0, 2.6]], [x, x + 0.03]);
// The signboards and the hanging board.
box([0, W], [3.2, 3.62], [0, 0.12]);
box([0.82, 0.9], [3.0, 4.05], [0.15, 0.85], { hidden: true, tint: 215 });
''' + tail(16.15)
s = s.replace('import { arched, block, house, maker, type Spot }', 'import { block, house, maker }')
save(4, s)
