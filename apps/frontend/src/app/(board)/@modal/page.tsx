// Next.js keeps the last window of this slot when the new address has no page in it.
// These two pages give every address one, so Compose closes on a page change.
export default function NoWindow() {
  return null;
}
