// Keep the steepest jumps within reach even when the game is running at 30 fps.
const MAX_RISE = 94;
const START_Y = 1050;
const STEPS = 12;
const RISE = 76;
const WIDTH = 1060;

function platform(center, y, width, ice) {
  return { x: Math.round(center - width / 2), y, width, ice, strength: 1 };
}

function gap(a, b) {
  return Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
}

function canJump(from, to) {
  const rise = from.y - to.y;
  return rise > 0 && rise <= MAX_RISE && gap(from, to) <= (rise < 50 ? 116 : 85);
}

function connectedPlatforms(platforms, base, summit) {
  // Keep a branch only if it can be entered from below and climbed all the way out.
  const sorted = [...platforms].sort((a, b) => b.y - a.y);
  const fromBase = new Set([base]);
  const toSummit = new Set([summit]);
  for (const ledge of sorted) {
    if (sorted.some(p => fromBase.has(p) && canJump(p, ledge))) fromBase.add(ledge);
  }
  for (const ledge of sorted.reverse()) {
    if (sorted.some(p => toSummit.has(p) && canJump(ledge, p))) toSummit.add(ledge);
  }
  return platforms.filter(p => fromBase.has(p) && toSummit.has(p));
}

export function createWinterTerrain(random) {
  const int = (min, max) => min + Math.floor(random() * (max - min + 1));
  const startX = int(440, WIDTH - 440);
  const base = platform(startX, START_Y, 216, false);
  const platforms = [base];

  // Start with a fork and one guaranteed route. Random gaps and widths leave
  // enough runway to reach each next ledge from a standing start near the edge.
  const firstSide = random() < 0.5 ? -1 : 1;
  for (const side of [firstSide, -firstSide]) {
    platforms.push(platform(startX + side * int(120, 158), START_Y - int(68, 90), int(92, 156), true));
  }
  let current = platform(startX + int(-14, 14), START_Y - int(144, 160), int(112, 164), random() < 0.75);
  platforms.push(current);
  for (let step = 3; step <= STEPS; step++) {
    const last = step === STEPS;
    const width = last ? 176 : int(84, 162);
    const y = START_Y - step * RISE + (last ? 0 : int(-9, 9));
    const gapSize = int(4, 63);
    let right = random() < 0.5;
    if (current.x - gapSize - width < 16) right = true;
    if (current.x + current.width + gapSize + width > WIDTH - 16) right = false;
    const x = right ? current.x + current.width + gapSize : current.x - gapSize - width;
    current = platform(x + width / 2, y, width, !last && random() < 0.78);
    platforms.push(current);
  }
  const summit = current;

  // Scatter extra options freely on both axes, keeping space for the hanging ice.
  for (let attempt = 0; attempt < 850; attempt++) {
    const width = int(72, 164);
    const x = int(16, WIDTH - width - 16);
    const y = int(summit.y + 12, base.y - 12);
    const ledge = platform(x + width / 2, y, width, random() < 0.75);
    if (platforms.some(p => Math.abs(p.y - y) < 62 && gap(p, ledge) < 44)) continue;
    platforms.push(ledge);
  }
  const ledges = connectedPlatforms(platforms, base, summit);
  const torches = [];
  for (const ledge of ledges) {
    if (ledge === base || ledge.y < summit.y + 104) continue;
    const x = ledge.x + ledge.width / 2;
    if (torches.some(t => Math.abs(t.y - ledge.y) < 190 && Math.abs(t.x - x) < 240)) continue;
    torches.push({ x, y: ledge.y, ledge });
  }
  return {
    width: WIDTH,
    height: START_Y + 80,
    startX,
    startY: START_Y,
    ledges,
    torches,
    shelter: { x: summit.x + summit.width / 2, y: summit.y },
  };
}
