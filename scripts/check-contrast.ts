interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(input: string): Rgba {
  const trimmed = input.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    const full =
      hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const match = trimmed.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(",").map((p) => Number(p.trim()));
    return {
      r: parts[0],
      g: parts[1],
      b: parts[2],
      a: parts[3] ?? 1,
    };
  }
  throw new Error(`Unsupported color format: ${input}`);
}

function composite(fg: Rgba, bg: Rgba): Rgba {
  return {
    r: fg.a * fg.r + (1 - fg.a) * bg.r,
    g: fg.a * fg.g + (1 - fg.a) * bg.g,
    b: fg.a * fg.b + (1 - fg.a) * bg.b,
    a: 1,
  };
}

function luminance(color: Rgba): number {
  const channels = [color.r, color.g, color.b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgInput: string, ...bgStack: string[]): number {
  let bg = parseColor(bgStack[0]);
  for (let i = 1; i < bgStack.length; i++) {
    bg = composite(parseColor(bgStack[i]), bg);
  }
  const fg = composite(parseColor(fgInput), bg);
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const pairs: Array<{ name: string; fg: string; bg: string[] }> = [
  { name: "--ink on --canvas", fg: "#18181b", bg: ["#ffffff"] },
  { name: "--ink on --surface-sidebar", fg: "#18181b", bg: ["#fafafa"] },
  { name: "--ink on --surface-muted", fg: "#18181b", bg: ["#f4f4f5"] },
  { name: "--body on --canvas", fg: "#3f3f46", bg: ["#ffffff"] },
  { name: "--muted on --canvas", fg: "#6b7280", bg: ["#ffffff"] },
  { name: "--muted on --surface-sidebar", fg: "#6b7280", bg: ["#fafafa"] },
  { name: "--placeholder on --canvas", fg: "#71717a", bg: ["#ffffff"] },
  { name: "white on --primary", fg: "#ffffff", bg: ["#27272a"] },
  { name: "white on --danger", fg: "#ffffff", bg: ["#b91c1c"] },
  { name: "--positive on --positive-tint", fg: "#15803d", bg: ["#ecfdf3"] },
  { name: "--danger on --danger-tint", fg: "#b91c1c", bg: ["#fef2f2"] },
  { name: "Dev banner amber text on yellow", fg: "#713f12", bg: ["#fef9c3"] },
];

let failed = 0;
for (const pair of pairs) {
  const ratio = contrastRatio(pair.fg, ...pair.bg);
  const pass = ratio >= 4.5;
  if (!pass) failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"} (${ratio.toFixed(2)}:1) ${pair.name}`);
}

if (failed > 0) {
  console.error(`${failed} color pair(s) failed the 4.5:1 WCAG AA floor.`);
  process.exit(1);
}
console.log(`All ${pairs.length} color pairs pass >= 4.5:1.`);
