/**
 * A QR code for a web address, as rows of dark and light squares.
 * One fixed size (version 5, error correction L) holds 106 bytes, which is plenty for a certificate link.
 */
const SIZE = 37;
const DATA = 108;
const CHECK = 26;

function checkBytes(data: number[]): number[] {
  const exp: number[] = [];
  const log: number[] = [];
  for (let i = 0, x = 1; i < 255; i += 1) {
    exp[i] = x;
    log[x] = i;
    x = x & 128 ? (x << 1) ^ 0x11d : x << 1;
  }
  const times = (a: number, b: number): number => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  let divisor = [1];
  for (let i = 0; i < CHECK; i += 1) {
    const next = [...divisor, 0];
    divisor.forEach((value, at) => (next[at + 1] ^= times(value, exp[i])));
    divisor = next;
  }
  const rest = [...data, ...Array<number>(CHECK).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const lead = rest[i];
    divisor.forEach((value, at) => (rest[i + at] ^= times(value, lead)));
  }
  return rest.slice(data.length);
}

/** Null when the address is too long to fit. */
export function qrSquares(address: string): boolean[][] | null {
  const bytes = [...new TextEncoder().encode(address)];
  if (bytes.length > DATA - 2) return null;
  const bits: number[] = [];
  const push = (value: number, count: number): void => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((value >> i) & 1);
  };
  push(4, 4);
  push(bytes.length, 8);
  bytes.forEach((byte) => push(byte, 8));
  push(0, Math.min(4, DATA * 8 - bits.length));
  const data = Array.from({ length: Math.ceil(bits.length / 8) }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join('').padEnd(8, '0'), 2));
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad);
  const stream = [...data, ...checkBytes(data)].flatMap((byte) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1));

  const grid: (boolean | undefined)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(undefined));
  const rings = (row: number, column: number, reach: number, isDark: (distance: number) => boolean): void => {
    for (let r = -reach; r <= reach; r += 1)
      for (let c = -reach; c <= reach; c += 1) if (grid[row + r] && column + c >= 0 && column + c < SIZE) grid[row + r][column + c] = isDark(Math.max(Math.abs(r), Math.abs(c)));
  };
  for (const [row, column] of [[3, 3], [3, SIZE - 4], [SIZE - 4, 3]]) rings(row, column, 4, (d) => d !== 2 && d !== 4);
  rings(30, 30, 2, (d) => d !== 1);
  for (let i = 8; i < SIZE - 8; i += 1) grid[6][i] = grid[i][6] = i % 2 === 0;

  // Which error level and mask are in use: L and mask 0, with its own check bits.
  const format = 0b111011111000100;
  for (let i = 0; i < 15; i += 1) {
    const dark = ((format >> i) & 1) === 1;
    if (i < 6) grid[i][8] = dark;
    else if (i < 8) grid[i + 1][8] = dark;
    else if (i === 8) grid[8][7] = dark;
    else grid[8][14 - i] = dark;
    if (i < 8) grid[8][SIZE - 1 - i] = dark;
    else grid[SIZE - 15 + i][8] = dark;
  }
  grid[SIZE - 8][8] = true;

  let next = 0;
  for (let right = SIZE - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let step = 0; step < SIZE; step += 1) {
      const row = up ? SIZE - 1 - step : step;
      for (const column of [right, right - 1]) {
        if (grid[row][column] !== undefined) continue;
        grid[row][column] = Boolean(stream[next] ?? 0) !== ((row + column) % 2 === 0);
        next += 1;
      }
    }
  }
  return grid.map((row) => row.map(Boolean));
}
