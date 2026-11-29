export default function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}
