import { seeded } from './seed.ts';

/** What a shop sells, which settles its sign and the goods in its windows. */
export type Trade =
  'radio' | 'hardware' | 'food' | 'lunch' | 'general' | 'vacant';

const WORDS: [Trade, RegExp][] = [
  ['radio', /RADIO|TUBE|SOUND|ELECTRIC|CAMERA|CINE/i],
  ['hardware', /HARDWARE|TOOL|PAINT|SUPPLIES|MACHIN|TWINE|CUTLERY|BICYCLE/i],
  ['lunch', /LUNCH|RESTAURANT|COFFEE|GRILL|\bBAR\b|DINER|BEER/i],
  ['food', /MEAT|FRUIT|GROCER|MARKET|BUTTER|BAKERY|DELICATESSEN|FISH/i],
  ['vacant', /TO LET|FOR RENT/i],
];

/** Reads the trade off a sign. */
export const tradeOf = (text: string): Trade =>
  WORDS.find(([, words]) => words.test(text))?.[0] ?? 'general';

/**
 * Signs for invented shops. Each only says what is sold, as many real signs
 * did, so that none can be the name of a real firm.
 */
const SIGNS: Record<Trade, string[]> = {
  radio: [
    'RADIO PARTS',
    'RADIOS · TUBES',
    'RADIO SUPPLIES',
    'RADIO REPAIRS',
    'ELECTRICAL SUPPLIES',
    'SOUND EQUIPMENT',
    'SETS · TUBES · PARTS',
    'ELECTRIC FIXTURES',
  ],
  hardware: [
    'HARDWARE',
    'TOOLS & HARDWARE',
    'PAINTS · HARDWARE',
    'MILL SUPPLIES',
    'CUTLERY',
    'PAPER & TWINE',
    'MACHINISTS TOOLS',
  ],
  food: [
    'MEATS · POULTRY',
    'FRUITS & VEGETABLES',
    'GROCERY',
    'BUTTER & EGGS',
    'DELICATESSEN',
    'BAKERY',
  ],
  lunch: ['LUNCH', 'LUNCHEONETTE', 'COFFEE POT', 'RESTAURANT', 'BAR & GRILL'],
  general: [
    'TAILOR',
    'CLEANING & DYEING',
    'SHOE REPAIRING',
    'CIGARS · STATIONERY',
    'BARBER SHOP',
    'HAND LAUNDRY',
    'DRUGS',
    'PRINTING',
  ],
  vacant: ['TO LET'],
};

const EMPTY_SHARE = 0.08;
/** Not every shop is of the street's usual trade. */
const OTHER_TRADE_SHARE = 0.35;
const UNLETTERED_SHARE = 0.25;

/** Whatever the signs on a block's real fronts say most, it says most too. */
export const inventSign = (key: string, realSigns: string[]) => {
  const pick = <T>(choices: T[], detail: string) =>
    choices[Math.floor(seeded(key, detail) * choices.length)]!;
  if (seeded(key, 'vacant') < EMPTY_SHARE) return pick(SIGNS.vacant, 'sign');
  if (seeded(key, 'lettered') < UNLETTERED_SHARE) return '';
  const isOther =
    realSigns.length === 0 || seeded(key, 'trade') < OTHER_TRADE_SHARE;
  const trade = isOther
    ? pick<Trade>(['hardware', 'food', 'lunch', 'general', 'general'], 'other')
    : tradeOf(pick(realSigns, 'real'));
  return pick(SIGNS[trade], 'sign');
};
