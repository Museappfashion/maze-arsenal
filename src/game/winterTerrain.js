const WIDTH = 1240;
const DEPTH = 16;
// Keep overlapping platforms above the full jump arc, including the
// climber's head and slab depth. Upper slopes need a second leap.
const LOWER = { step: 87, maxRise: 94, minGap: 36, maxGap: 84, headroom: 168, jitter: 3 };
const UPPER = { step: 145, maxRise: 155, minGap: 66, maxGap: 120, headroom: 280, jitter: 5 };

function platform(x, y, width) {
  return { x, y, width, depth: DEPTH, strength: 1, ice: true, permanent: true, brittle: false, crackLeft: null };
}

function gap(a, b) {
  return Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
}

export function createWinterTerrain(random, level) {
  const int = (min, max) => min + Math.floor(random() * (max - min + 1));
  const { step, maxRise, minGap, maxGap, headroom, jitter } = level.boots ? UPPER : LOWER;
  const startX = int(500, WIDTH - 500);
  const startY = 140 + step * level.steps;
  const base = platform(startX - 80, startY, 160);
  const rows = [[base]];
  const ledges = [base];
  const narrow = level.scattered;
  const widthFor = () => narrow ? int(75, 138) : int(105, 154);
  const fits = q => q.x >= 16 && q.x + q.width <= WIDTH - 16 &&
    ledges.every(p => Math.abs(p.y - q.y) >= headroom || gap(p, q) >= minGap);

  // Lay out a continuous path first. Reversals make space for a second way
  // up, while the minimum horizontal gap lets the player clear each lip.
  for (let i = 1; i <= level.steps; i++) {
    const prev = rows[i - 1][0];
    const y = i === 1 ? startY - int(step - 6, step + 4)
      : int(Math.max(prev.y - maxRise, startY - i * step - jitter),
        Math.min(rows[i - 2][0].y - headroom, startY - i * step + jitter));
    const width = i === level.steps ? 154 : widthFor();
    let next;
    if (i === 2) {
      next = platform(startX - 64 + int(-8, 8), y, 128);
    } else {
      const space = minGap + (i === 1 ? int(0, 12) : narrow && i % 2 === 0 ? int(29, 44) : int(2, 24));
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
    if (lower.y - upper.y > 2 * maxRise) return;
    for (const side of [-1, 1]) {
      const a = side > 0 ? lower.x + lower.width : -lower.x;
      const b = side > 0 ? upper.x + upper.width : -upper.x;
      const min = Math.max(a, b) + minGap;
      const max = Math.min(a, b) + maxGap;
      if (max < min) continue;
      const edge = int(min, max);
      const width = widthFor();
      const y = i === 1 ? rows[1][0].y : int(lower.y - maxRise, upper.y + maxRise);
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
  // Reserve an existing main-route landing, never the summit or a torch.
  const igloos = [];
  const spacing = () => level.boots ? int(7, 11) : int(9, 13);
  for (let row = spacing(); row < level.steps - 3; row += spacing()) {
    if (torches.some(torch => torch.ledge === ledges[row])) row++;
    const ledge = ledges[row];
    ledge.permanent = true;
    ledge.brittle = false;
    igloos.push({ x: ledge.x + ledge.width / 2, y: ledge.y, width: ledge.width });
  }
  return {
    width: WIDTH,
    height: startY + 80,
    startX,
    startY,
    ledges,
    torches,
    igloos,
    shelter: { x: summit.x + summit.width / 2, y: summit.y },
  };
}
