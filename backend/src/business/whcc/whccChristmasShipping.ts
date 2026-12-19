// From WHCC's holiday guidelines, https://www.whcc.com/ordering/holiday-guidelines. Update each year.

export const CHRISTMAS_SEASON_STARTS_AT = new Date('2026-12-08T00:00:00-06:00');
export const CHRISTMAS_SEASON_ENDS_AT = new Date(
  '2026-12-25T23:59:59.999-06:00'
);

type ChristmasTier = 'standard' | 'oneDay';

// Keyed by WHCC product ref. WHCC's cutoff is the end of the last order day, Central time.
export const LAST_ORDER_AT: Partial<
  Record<string, Record<ChristmasTier, Date>>
> = {
  'photo-print': {
    standard: new Date('2026-12-16T23:59:59.999-06:00'),
    oneDay: new Date('2026-12-21T23:59:59.999-06:00'),
  },
  'framed-print': {
    standard: new Date('2026-12-15T23:59:59.999-06:00'),
    oneDay: new Date('2026-12-19T23:59:59.999-06:00'),
  },
};

// The guidelines do not list Expedited, so it has the Economy deadline. Other priorities are never marked.
const TIER_BY_PRIORITY: Partial<Record<string, ChristmasTier>> = {
  dropship_lowest_cost: 'standard',
  dropship_expedited: 'standard',
  dropship_one_day_standard: 'oneDay',
  dropship_one_day_priority: 'oneDay',
};

export const BY_CHRISTMAS_SUFFIX = ' (by Christmas)';
export const NOT_GUARANTEED_BY_CHRISTMAS_SUFFIX =
  ' (not guaranteed by Christmas)';

export function withChristmasDeadline(
  label: string,
  priority: string,
  productRefs: string[],
  now: Date
): string {
  const tier = TIER_BY_PRIORITY[priority];
  if (
    !tier ||
    !productRefs.length ||
    now < CHRISTMAS_SEASON_STARTS_AT ||
    now > CHRISTMAS_SEASON_ENDS_AT
  ) {
    return label;
  }
  const lastOrderDates = productRefs.map((ref) => LAST_ORDER_AT[ref]?.[tier]);
  if (!lastOrderDates.every((d): d is Date => d !== undefined)) {
    return label;
  }
  return lastOrderDates.every((d) => now <= d)
    ? label + BY_CHRISTMAS_SUFFIX
    : label + NOT_GUARANTEED_BY_CHRISTMAS_SUFFIX;
}
