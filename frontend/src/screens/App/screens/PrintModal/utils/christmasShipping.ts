// Midnight in New York, which is always on Eastern Standard Time (-05:00) in December.
export const CHRISTMAS_NOTE_START = new Date('2026-12-08T00:00:00-05:00');
export const CHRISTMAS_SHIPPING_DEADLINE = new Date(
  '2026-12-22T00:00:00-05:00'
);
export const CHRISTMAS_NOTE_END = new Date('2026-12-26T00:00:00-05:00');

export const ORDER_FOR_CHRISTMAS_NOTE =
  'Please place your order with one day shipping for delivery by Christmas';
export const CHRISTMAS_DEADLINE_PASSED_NOTE =
  'The deadline for guaranteed delivery by Christmas has passed';

export function getChristmasShippingNote(now: Date): string | null {
  if (now < CHRISTMAS_NOTE_START || now >= CHRISTMAS_NOTE_END) return null;
  return now < CHRISTMAS_SHIPPING_DEADLINE
    ? ORDER_FOR_CHRISTMAS_NOTE
    : CHRISTMAS_DEADLINE_PASSED_NOTE;
}
