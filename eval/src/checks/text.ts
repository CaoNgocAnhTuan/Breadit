// The number format and the aligned table of the check output.

export function f6(x: number | null): string {
  return x === null ? "n/a" : x.toFixed(6);
}

export function table(header: string[], rows: string[][]): string[] {
  const width = header.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] as string).length)));
  const line = (cells: string[]): string => "  " + cells.map((c, i) => c.padStart(width[i] as number)).join("  ");
  return [line(header), ...rows.map(line)];
}
