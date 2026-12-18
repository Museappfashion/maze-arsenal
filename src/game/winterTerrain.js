const WIDTH = 1240;
const STEP = 87;
const MAX_RISE = 94;
const MIN_GAP = 36;
const MAX_GAP = 84;
const DEPTH = 16;
// A full jump rises just under 113 units. Leave room for the 38-unit player
// and the underside of a solid slab wherever two platforms overlap.
const HEADROOM = 168;

function platform(x, y, width) {
  return { x, y, width, depth: DEPTH, strength: 1, ice: true, permanent: true, brittle: false, crackLeft: null };
}

function gap(a, b) {
  return Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
}

export function createWinterTerrain(random, level) {
  const int = (min, max) => min + Math.floor(random() * (max - min + 1));
  const startX = int(500, WIDTH - 500);
  const startY = 140 + STEP * level.steps;
  const base = platform(startX - 80, startY, 160);
  const rows = [[base]];
  const ledges = [base];
  const narrow = level.scattered;
  const widthFor = () => narrow ? int(75, 138) : int(105, 154);
  const fits = q => q.x >= 16 && q.x + q.width <= WIDTH - 16 &&
    ledges.every(p => Math.abs(p.y - q.y) >= HEADROOM || gap(p, q) >= MIN_GAP);

  // Lay out a continuous path first. Reversals make space for a second way
  // up, while the minimum horizontal gap lets the player clear each lip.
  for (let i = 1; i <= level.steps; i++) {
    const prev = rows[i - 1][0];
    const y = i === 1 ? startY - int(81, 91)
      : int(Math.max(prev.y - MAX_RISE, startY - i * STEP - 3),
        Math.min(rows[i - 2][0].y - HEADROOM, startY - i * STEP + 3));
    const width = i === level.steps ? 154 : widthFor();
    let next;
    if (i === 2) {
      next = platform(startX - 64 + int(-8, 8), y, 128);
    } else {
      const space = i === 1 ? int(36, 48) : narrow && i % 2 === 0 ? int(65, 80) : int(38, 60);
      let right = random() < 0.5;
      if (i > 2 && i % 3 === 2) right = prev.x < rows[i - 2][0].x;
      const beside = toRight => platform(toRight ? prev.x + prev.width + space : prev.x - space - width, y, width);
      next = beside(right);
      if (!fits(next)) next = beside(!right);
    }
    rows.push([next]);
    ledges.push(next);
  }
  const summit = rows[level.steps][0];

  // Mirror the horizontal coordinates for leftward jumps. The new edge
  // must lie within jumping range of both the lower and upper landings.
  function addBranches(i, lower, upper) {
    if (lower.y - upper.y > 2 * MAX_RISE) return;
    for (const side of [-1, 1]) {
      const a = side > 0 ? lower.x + lower.width : -lower.x;
      const b = side > 0 ? upper.x + upper.width : -upper.x;
      const min = Math.max(a, b) + MIN_GAP;
      const max = Math.min(a, b) + MAX_GAP;
      if (max < min) continue;
      const edge = int(min, max);
      const width = widthFor();
      const y = i === 1 ? rows[1][0].y : int(lower.y - MAX_RISE, upper.y + MAX_RISE);
      const ledge = platform(side > 0 ? edge : -edge - width, y, width);
      if (!fits(ledge)) continue;
      ledges.push(ledge);
      rows[i].push(ledge);
    }
  }

  // Preserve both opening jumps. Add occasional detours without stacking
  // extra branches on top of each other or removing any required jump.
  for (let i = 1; i < level.steps; i++) {
    if (i === 1 || random() < 0.58) addBranches(i, rows[i - 1][0], rows[i + 1][0]);
  }

  const torches = [];
  const torchSpacing = level.number >= 7 ? 2 : 3;
  // The shortest burns leave less room for a long gap between pickups.
  const extraGapChance = level.torchSeconds <= 1.2 ? 0.15 : 0.5;
  let nextTorch = 1;
  const crackSpacing = level.number >= 7 ? 3 : 4;
  for (let i = 1; i < level.steps; i++) {
    for (const [branch, ledge] of rows[i].entries()) {
      const brittle = !!level.crackSeconds && (i + branch) % crackSpacing === 2;
      ledge.brittle = brittle;
      ledge.permanent = !brittle && i !== 1 && (i + branch) % 3 === 0;
      if (i === nextTorch) {
        torches.push({ x: ledge.x + ledge.width / 2, y: ledge.y, ledge });
      }
    }
    if (i === nextTorch) nextTorch += torchSpacing + (random() < extraGapChance ? 1 : 0);
  }
  return {
    width: WIDTH,
    height: startY + 80,
    startX,
    startY,
    ledges,
    torches,
    shelter: { x: summit.x + summit.width / 2, y: summit.y },
  };
}
