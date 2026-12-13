import { DRAW_TILE } from "../config/constants.js";
import { drawMazeTile, drawEnemyBody, drawPlayerBody } from "./rendering.js?core";
import { DEFENSE_COLUMNS, DEFENSE_ROWS, DEFENSE_TYPES, defenseTowerStats, canPlaceDefense, isDefensePath, getDefensePath, getDefenseLevel } from "./towerDefense.js";

export const DEFENSE_CANVAS_WIDTH = 900;
export const DEFENSE_CANVAS_HEIGHT = 600;
const TILE = DEFENSE_CANVAS_WIDTH / DEFENSE_COLUMNS;
const TAU = Math.PI * 2;
const artwork = new WeakMap(), terrain = new WeakMap();
const THEMES = {
  city: { metal: "#45535e", light: "#a9b5bd", dark: "#202b35", path: "#343e47", edge: "#687781", mark: "#c1b99a", accent: "#a9c6c7" },
  space: { metal: "#354c68", light: "#a9c9df", dark: "#122139", path: "#2c4057", edge: "#729bb7", mark: "#b0d8ec", accent: "#83c9ef" },
  jungle: { metal: "#4f5b40", light: "#a8b37c", dark: "#253526", path: "#65563b", edge: "#3c4931", mark: "#c9b780", accent: "#91bd66" },
  medieval: { metal: "#655d50", light: "#c1b69a", dark: "#35312d", path: "#6c6252", edge: "#9c8c70", mark: "#dfcca1", accent: "#c3ae78" },
};
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const noise = (x, y, salt = 0) => {
  let n = Math.imul(x + 73, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(salt + 3, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
function circle(ctx, x, y, radius, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function polygon(ctx, points, fill, stroke) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function regular(sides, radius, x = 0, y = 0, angle = -Math.PI / 2) {
  return Array.from({ length: sides }, (_, i) => [x + Math.cos(angle + i * TAU / sides) * radius, y + Math.sin(angle + i * TAU / sides) * radius]);
}
function line(ctx, points, color, width = 1) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}

/** Original maze tile and actor artwork remains the foundation of every map. */
function defenseArtwork(game) {
  const level = getDefenseLevel(game), end = getDefensePath(game).at(-1);
  let world = artwork.get(game);
  if (!world || world.level.themeKey !== level.themeKey) {
    world = { width: DEFENSE_COLUMNS * 2, height: DEFENSE_ROWS * 2,
      level: { themeKey: level.themeKey }, grid: Array.from({ length: DEFENSE_ROWS * 2 }, () => Array(DEFENSE_COLUMNS * 2).fill(0)),
      player: { x: Math.max(.5, end.x - .5), y: Math.max(.5, end.y - 1.25), radius: .23, facing: Math.PI, weapon: "fists", powerUps: {} }, time: 0 };
    for (const { x, y } of level.blocked) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) world.grid[y * 2 + dy][x * 2 + dx] = 1;
    artwork.set(game, world);
  }
  world.time = game.time;
  return world;
}
function pathLine(ctx, path, color, width) {
  ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p.x * TILE, p.y * TILE) : ctx.moveTo(p.x * TILE, p.y * TILE));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
}
function drawSpaceGround(ctx, world) {
  ctx.fillStyle = "#020817"; ctx.fillRect(0, 0, DEFENSE_CANVAS_WIDTH, DEFENSE_CANVAS_HEIGHT);
  const nebula = ctx.createRadialGradient(640, 100, 10, 510, 210, 530);
  nebula.addColorStop(0, "#2c19503d"); nebula.addColorStop(.55, "#162d4d25"); nebula.addColorStop(1, "#02081700");
  ctx.fillStyle = nebula; ctx.fillRect(0, 0, DEFENSE_CANVAS_WIDTH, DEFENSE_CANVAS_HEIGHT);
  for (let i = 0; i < 220; i++) {
    const x = noise(i, 3) * DEFENSE_CANVAS_WIDTH, y = noise(i, 7) * DEFENSE_CANVAS_HEIGHT, bright = noise(i, 11);
    ctx.fillStyle = bright > .85 ? "#cfdeffc9" : "#6a82ad65"; const size = bright > .92 ? 2 : 1; ctx.fillRect(x, y, size, size);
  }
  const scale = TILE / (DRAW_TILE * 2);
  for (let y = 0; y < DEFENSE_ROWS; y++) for (let x = 0; x < DEFENSE_COLUMNS; x++) {
    const px = x * TILE, py = y * TILE;
    const pad = [[px + 7, py + 4], [px + 36, py + 3], [px + 46, py + 14], [px + 44, py + 39], [px + 33, py + 46], [px + 8, py + 43], [px + 3, py + 26]];
    polygon(ctx, pad.map(([a, b]) => [a + 2, b + 4]), "#0009");
    ctx.save(); polygon(ctx, pad); ctx.clip(); ctx.scale(scale, scale);
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) drawMazeTile(ctx, world, x * 2 + dx, y * 2 + dy, (x * 2 + dx) * DRAW_TILE, (y * 2 + dy) * DRAW_TILE);
    ctx.restore();
    ctx.lineWidth = 1; polygon(ctx, pad, "#15284334", "#6d84934d");
    line(ctx, [[px + 8, py + 43], [px + 33, py + 46], [px + 44, py + 39]], "#101c35", 3);
  }
}
function drawTerrain(ctx, world, game) {
  const level = getDefenseLevel(game), palette = THEMES[level.themeKey], path = getDefensePath(game);
  ctx.clearRect(0, 0, DEFENSE_CANVAS_WIDTH, DEFENSE_CANVAS_HEIGHT);
  if (level.themeKey === "space") drawSpaceGround(ctx, world);
  else {
    const artScale = TILE / (DRAW_TILE * 2);
    ctx.save(); ctx.scale(artScale, artScale);
    for (let y = 0; y < world.height; y++) for (let x = 0; x < world.width; x++) drawMazeTile(ctx, world, x, y, x * DRAW_TILE, y * DRAW_TILE);
    ctx.restore();
  }
  for (let y = 0; y < DEFENSE_ROWS; y++) for (let x = 0; x < DEFENSE_COLUMNS; x++) {
    if (isDefensePath(x, y, game)) continue;
    ctx.strokeStyle = `${palette.light}0b`; ctx.lineWidth = 1; ctx.strokeRect(x * TILE + .5, y * TILE + .5, TILE - 1, TILE - 1);
    if (noise(x, y, 1) > .56 && level.themeKey !== "space") {
      const px = (x + noise(x, y, 2) * .6 + .2) * TILE, py = (y + noise(x, y, 3) * .6 + .2) * TILE;
      if (level.themeKey === "jungle") line(ctx, [[px - 4, py + 2], [px, py - 4], [px + 3, py + 1]], "#5a783b65", 1.5);
      else { line(ctx, [[px - 6, py + 4], [px - 2, py], [px + 4, py + 1], [px + 6, py - 3]], "#12182050", 1); ctx.fillStyle = `${palette.light}28`; ctx.fillRect(px + 6, py + 3, 3, 2); }
    }
  }
  // The four maze palettes carry through to the route's edges and markings.
  pathLine(ctx, path, "#0006", 43); pathLine(ctx, path, palette.edge, 37); pathLine(ctx, path, palette.dark, 33);
  ctx.save(); ctx.globalAlpha = .84; pathLine(ctx, path, palette.path, 29); ctx.restore();
  ctx.save(); ctx.setLineDash([4, 14]); pathLine(ctx, path, `${palette.mark}62`, 1.5); ctx.restore();
  for (let i = 3; i < path.length - 2; i += 6) {
    const p = path[i], next = path[i + 1], angle = Math.atan2(next.y - p.y, next.x - p.x);
    ctx.save(); ctx.translate(p.x * TILE, p.y * TILE); ctx.rotate(angle); line(ctx, [[-3, -5], [2, 0], [-3, 5]], `${palette.mark}b0`, 1.5); ctx.restore();
  }
  ctx.lineWidth = 1;
  for (const p of level.blocked) {
    const x = (p.x + .5) * TILE, y = (p.y + .5) * TILE;
    if (level.themeKey === "jungle") {
      ellipse(ctx, x + 3, y + 17, 28, 13, "#0a180973");
      for (let i = 0; i < 7; i++) { const angle = i * TAU / 7; circle(ctx, x + Math.cos(angle) * 13, y - 5 + Math.sin(angle) * 13, 12, i % 2 ? "#345b29" : "#456f2e", "#203d2455"); }
      circle(ctx, x - 2, y - 8, 12, "#527d36"); line(ctx, [[x - 8, y + 20], [x, y + 9], [x + 9, y + 18]], "#765532", 4);
    } else {
      polygon(ctx, [[x - 20, y + 18], [x + 16, y + 21], [x + 23, y + 15], [x - 15, y + 12]], "#0005");
      for (let i = 0; i < 3; i++) { ctx.fillStyle = `${palette.light}45`; ctx.fillRect(x - 17 + i * 12, y - 12 + (i % 2) * 8, 8, 3); }
    }
  }
  const start = path[0], end = path.at(-1);
  ctx.lineWidth = 1.5;
  for (const [p, color] of [[start, "#9c4159"], [end, palette.edge]]) {
    const x = p.x * TILE, y = p.y * TILE;
    polygon(ctx, regular(8, 25, x + 2, y + 5), "#0008"); polygon(ctx, regular(8, 24, x, y), palette.dark, color);
    ctx.lineWidth = 2; polygon(ctx, regular(8, 19, x, y), null, `${color}70`);
  }
  ctx.save(); ctx.translate(start.x * TILE, start.y * TILE); ctx.rotate(Math.atan2(path[1].y - start.y, path[1].x - start.x));
  for (const offset of [-7, 2]) line(ctx, [[offset - 3, -7], [offset + 3, 0], [offset - 3, 7]], "#f293a6", 2.5); ctx.restore();
}
function drawCachedTerrain(ctx, world, game) {
  const matrix = ctx.getTransform?.();
  const ratio = matrix ? clamp(Math.max(Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d)), 1, 2) : 1;
  let cached = terrain.get(world);
  if (!cached || cached.ratio !== ratio) {
    let canvas;
    try {
      const width = Math.round(DEFENSE_CANVAS_WIDTH * ratio), height = Math.round(DEFENSE_CANVAS_HEIGHT * ratio);
      if (typeof OffscreenCanvas === "function") canvas = new OffscreenCanvas(width, height);
      else if (typeof document !== "undefined" && document.createElement) { canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; }
      const context = canvas?.getContext("2d");
      if (context) {
        const time = world.time;
        try { world.time = 0; context.scale(ratio, ratio); drawTerrain(context, world, game); }
        finally { world.time = time; }
        cached = { canvas, ratio }; terrain.set(world, cached);
      }
    } catch { /* Minimal native canvases draw the same terrain directly. */ }
  }
  if (cached?.ratio === ratio) ctx.drawImage(cached.canvas, 0, 0, DEFENSE_CANVAS_WIDTH, DEFENSE_CANVAS_HEIGHT); else drawTerrain(ctx, world, game);
}

/** Identical silhouettes are used for battlefield machines and shop icons. */
function drawMachine(ctx, tower, palette, time, firing = 0) {
  const color = DEFENSE_TYPES[tower.type]?.color || "#a78bfa", tier = clamp(tower.level || 1, 1, 6);
  const angle = Number(tower.angle) || 0, recoil = firing * 2;
  ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.lineWidth = 1;
  ellipse(ctx, 2, 12, 23, 11, "#0007"); polygon(ctx, regular(8, 20, 0, 3), palette.dark, "#0009");
  polygon(ctx, regular(8, 18, 0, -1), palette.metal, palette.light); polygon(ctx, regular(8, 14, 0, -2), palette.dark, `${color}80`);
  if (tier >= 3) for (const side of [-1, 1]) { polygon(ctx, [[side * 13, 9], [side * 23, 11], [side * 22, 16], [side * 10, 12]], palette.metal, palette.dark); line(ctx, [[side * 16, 11], [side * 20, 12]], color, 2); }
  if (tier >= 5) { ctx.lineWidth = 2; polygon(ctx, regular(8, 17, 0, -2), null, `${color}b0`); }
  const barrel = (length, y = 0, width = 5) => {
    ctx.fillStyle = palette.dark; ctx.fillRect(1 - recoil, y - width / 2 - 1, length, width + 2);
    ctx.fillStyle = palette.light; ctx.fillRect(2 - recoil, y - width / 2, length - 2, width);
    ctx.fillStyle = color; ctx.fillRect(length - 4 - recoil, y - width / 2, 3, width);
    if (firing > .15) polygon(ctx, [[length - recoil, y - 3], [length + 6 * firing - recoil, y], [length - recoil, y + 3]], "#fff0c1");
  };
  ctx.save(); ctx.translate(0, -4);
  switch (tower.type) {
    case "rapidFire":
      ctx.rotate(angle); barrel(24, -4, 4); barrel(24, 4, 4); polygon(ctx, [[-9, -9], [8, -9], [12, 0], [8, 9], [-9, 9]], palette.metal, color); line(ctx, [[-5, -5], [3, -5]], palette.light, 2); break;
    case "precision":
      ctx.rotate(angle); barrel(29, 0, 4); ctx.fillStyle = palette.metal; ctx.fillRect(-11, -7, 18, 14); line(ctx, [[-4, -10], [10, -10]], color, 4); circle(ctx, 9, -10, 2, "#edf7ff"); break;
    case "demolition":
      ctx.rotate(angle); ctx.fillStyle = palette.metal; ctx.fillRect(-10, -10, 20, 20); circle(ctx, 4 - recoil, -2, 10, palette.light, palette.dark); circle(ctx, 5 - recoil, -3, 6, palette.dark, color); circle(ctx, 5 - recoil, -3, 2 + firing * 3, firing ? color : "#111b26"); break;
    case "scattershot":
      ctx.rotate(angle); for (const a of [-.34, 0, .34]) { ctx.save(); ctx.rotate(a); barrel(23, 0, 4); ctx.restore(); } polygon(ctx, regular(6, 10), palette.metal, color); break;
    case "overcharge":
      line(ctx, [[0, 10], [0, -15]], palette.light, 6); for (const y of [1, -5, -11]) { ellipse(ctx, 0, y, 10, 3.2, palette.metal); line(ctx, [[-8, y], [8, y]], color, 1.5); } circle(ctx, 0, -16, 6, color, "#fff6c2"); line(ctx, [[-1, -21], [5, -16], [-3, -12]], "#fff5b1", 1.5); break;
    case "frost":
      for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * TAU / 6); line(ctx, [[0, 0], [0, -16]], color, 3); line(ctx, [[-4, -11], [0, -7], [4, -11]], "#d3f8ff", 1.5); ctx.restore(); } polygon(ctx, regular(6, 7), "#d7fbff", color); break;
    case "berserk":
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(time * .7 + i * TAU / 3); polygon(ctx, [[3, -4], [17, -11], [16, 3], [5, 7]], color, "#ffc0b2"); ctx.restore(); } circle(ctx, 0, 0, 7, palette.dark, palette.light); break;
    case "sonar":
      ctx.rotate(-.5); line(ctx, [[-9, 12], [0, -1], [9, 12]], palette.light, 3); ctx.beginPath(); ctx.arc(0, -6, 13, .12, Math.PI - .12); ctx.fillStyle = palette.metal; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); line(ctx, [[0, 5], [0, -15]], color, 2); circle(ctx, 0, -16, 2.5, "#b1fff0"); break;
    case "bounty":
      ctx.fillStyle = palette.metal; ctx.fillRect(-13, -11, 26, 25); ctx.strokeStyle = color; ctx.strokeRect(-13, -11, 26, 25); ctx.fillStyle = palette.dark; ctx.fillRect(-8, -7, 16, 12); circle(ctx, 0, -1, 6, color, "#ffe7b9"); line(ctx, [[-3, -1], [3, -1]], "#503a2d", 1.5); for (const x of [-7, 0, 7]) circle(ctx, x, 9, 1.5, color); break;
    case "regen":
      polygon(ctx, [[-12, -7], [-7, -13], [7, -13], [12, -7], [12, 11], [-12, 11]], palette.metal, palette.light); ctx.fillStyle = color; ctx.fillRect(-8, -5, 16, 5); ctx.fillRect(-2.5, -10, 5, 15); circle(ctx, 0, -19, 3.5, "#c1ffe3", color); line(ctx, [[0, -15], [0, -11]], palette.light, 2); break;
    case "shield":
      polygon(ctx, [[0, -20], [14, -13], [12, 5], [0, 16], [-12, 5], [-14, -13]], palette.light, color); polygon(ctx, [[0, -16], [10, -11], [8, 3], [0, 11], [-8, 3], [-10, -11]], palette.dark, "#b9d9ff"); line(ctx, [[0, -12], [0, 6]], color, 3); break;
    case "juggernaut":
      ctx.rotate(angle + Math.PI / 2); line(ctx, [[0, 12], [0, -14 + recoil]], palette.light, 6); polygon(ctx, [[-15, -17 + recoil], [15, -17 + recoil], [17, -7 + recoil], [-17, -7 + recoil]], palette.metal, color); line(ctx, [[-10, -14 + recoil], [10, -14 + recoil]], color, 2); break;
    case "breaker":
      ctx.rotate(angle); barrel(20, 0, 9); polygon(ctx, [[8, -10], [26 - recoil, 0], [8, 10], [12, 0]], color, palette.light); polygon(ctx, [[-12, -9], [5, -9], [8, 9], [-12, 9]], palette.metal, palette.light); break;
    case "haste":
      ctx.rotate(angle); barrel(24, -5, 3); barrel(24, 5, 3); polygon(ctx, [[-12, -10], [2, -7], [8, 0], [2, 7], [-12, 10]], palette.metal, color); line(ctx, [[-8, -5], [-3, 0], [-8, 5]], color, 2); break;
    case "magnet":
      ctx.rotate(angle); ctx.strokeStyle = palette.light; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-2, 0, 11, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); line(ctx, [[-2, -11], [12, -11]], color, 7); line(ctx, [[-2, 11], [12, 11]], "#d7c2ff", 7); circle(ctx, 0, 0, 3, color); break;
    case "pierce":
      ctx.rotate(angle); line(ctx, [[-8, -7], [27 - recoil, -7]], palette.light, 4); line(ctx, [[-8, 7], [27 - recoil, 7]], palette.light, 4); line(ctx, [[-6, 0], [29 - recoil, 0]], color, 3); ctx.fillStyle = palette.metal; ctx.fillRect(-11, -10, 14, 20); circle(ctx, -4, 0, 3, color); break;
    case "vampirism":
      polygon(ctx, [[0, -19], [14, -6], [11, 10], [0, 15], [-11, 10], [-14, -6]], "#511f34", color); polygon(ctx, [[0, -13], [7, -2], [0, 6], [-7, -2]], color, "#ffb5b5"); polygon(ctx, [[-8, 3], [-3, 3], [-5, 13]], "#ffe3db"); polygon(ctx, [[3, 3], [8, 3], [5, 13]], "#ffe3db"); break;
    case "longArms":
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(time * .3 + firing * .8 + i * TAU / 3); line(ctx, [[0, 0], [16, -6], [21, 2]], palette.light, 4); polygon(ctx, [[14, -11], [25, -5], [22, 6], [18, -3]], color, "#e9d5ff"); ctx.restore(); } circle(ctx, 0, 0, 7, palette.metal, color); break;
    case "ammoSurge":
      ctx.rotate(angle); for (const y of [-8, 0, 8]) { ctx.fillStyle = palette.dark; ctx.fillRect(-5 - recoil, y - 3.5, 27, 7); ctx.fillStyle = palette.light; ctx.fillRect(-3 - recoil, y - 2.5, 22, 5); circle(ctx, 19 - recoil, y, 2, color); } line(ctx, [[-10, -12], [-10, 12]], color, 4); break;
    case "phaseWalk":
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(0, -2, 15, side < 0 ? Math.PI * .6 : -Math.PI * .4, side < 0 ? Math.PI * 1.4 : Math.PI * .4); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke(); } polygon(ctx, [[0, -17], [8, -2], [0, 13], [-8, -2]], "#c7d2fe", color); circle(ctx, 0, -2, 4, palette.dark); break;
    default: circle(ctx, 0, 0, 10, color, palette.light);
  }
  ctx.restore();
  for (let i = 0; i < tier; i++) { ctx.fillStyle = color; ctx.fillRect(-10 + i * 4, 18, 2.5, 3); }
}

export function drawDefensePowerIcon(ctx, type) {
  ctx.clearRect(0, 0, 44, 44); ctx.save(); ctx.translate(22, 24); ctx.scale(.74, .74);
  drawMachine(ctx, { type, level: 1, angle: -.6, cooldown: 0 }, THEMES.city, 0); ctx.restore();
}
function drawCore(ctx, game, end, palette) {
  const x = end.x * TILE, y = end.y * TILE, pulse = .7 + Math.sin(game.time * 2) * .12;
  const edgeRoom = Math.min(x, y, DEFENSE_CANVAS_WIDTH - x, DEFENSE_CANVAS_HEIGHT - y);
  ctx.save(); ctx.translate(x, y); ellipse(ctx, 3, 14, 23, 12, "#0008");
  for (const side of [-1, 1]) polygon(ctx, [[side * 6, 1], [side * 21, 5], [side * 21, 15], [side * 10, 18]], palette.metal, palette.light);
  ctx.lineWidth = 1; ctx.shadowColor = palette.accent; ctx.shadowBlur = 10 * pulse;
  polygon(ctx, [[0, -22], [16, -12], [0, -2], [-16, -12]], "#dceaf0", palette.accent);
  polygon(ctx, [[-16, -12], [0, -2], [0, 19], [-16, 9]], palette.metal, palette.accent);
  polygon(ctx, [[0, -2], [16, -12], [16, 9], [0, 19]], palette.dark, palette.accent);
  ctx.shadowBlur = 0; line(ctx, [[0, -15], [0, 11]], `${palette.accent}b0`, 2);
  const color = game.lives <= 5 ? "#fb7185" : game.lives <= 10 ? "#facc15" : "#8fcb98";
  for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + i * TAU / 20; ctx.beginPath(); ctx.arc(0, 0, Math.min(29, edgeRoom - 2), a + .03, a + .23); ctx.strokeStyle = i < game.lives ? color : "#202d3d"; ctx.lineWidth = 2.5; ctx.stroke(); }
  if (game.coreShield > 0) { ctx.lineWidth = 2; polygon(ctx, regular(6, Math.min(34, edgeRoom - 1)), "#60a5fa0c", "#93c5fdad"); }
  ctx.restore();
}
function drawEnemy(ctx, world, enemy) {
  const x = enemy.x * TILE, y = enemy.y * TILE, radius = Math.max(7, enemy.radius * TILE * .8);
  if (enemy.slow < 1) { ellipse(ctx, x, y + 3, radius + 5, radius * .6, "#67e8f92b"); for (const side of [-1, 1]) polygon(ctx, [[x + side * radius, y + 5], [x + side * (radius + 3), y - 2], [x + side * (radius + 6), y + 8]], "#a5f3fc8c"); }
  if (enemy.kind === "warden") circle(ctx, x, y, TILE * 2.2, null, "#a78bfa24");
  if (enemy.vulnerability > 0) { ctx.lineWidth = 1.5; circle(ctx, x, y, radius + 7, null, "#2dd4bf9c"); }
  if (enemy.protected) { ctx.lineWidth = 1.5; polygon(ctx, regular(6, radius + 5, x, y), "#a78bfa0c", "#bca7f9b0"); }
  ctx.save(); ctx.translate(x, y); ctx.scale(TILE / DRAW_TILE, TILE / DRAW_TILE); drawEnemyBody(ctx, world, { ...enemy, awake: true }, 0, 0); ctx.restore();
  if (enemy.armorBreak > 0) { line(ctx, [[x - radius - 2, y - 5], [x - radius - 4, y + 3], [x - radius, y + 7]], "#fb923c", 2); line(ctx, [[x + radius + 2, y - 7], [x + radius + 5, y], [x + radius + 1, y + 4]], "#fb923c", 2); }
  if (enemy.phaseTime > 0) for (let i = 0; i < 3; i++) { const fx = x - 7 + i * 7, h = 5 + Math.sin(world.time * 8 + i) * 2; polygon(ctx, [[fx - 2, y + radius], [fx, y + radius - h], [fx + 3, y + radius]], "#a5b4fcc9"); }
  if (enemy.stunned > 0) for (let i = 0; i < 3; i++) { const a = world.time * 4 + i * TAU / 3; circle(ctx, x + Math.cos(a) * 9, y - radius - 5 + Math.sin(a) * 3, 1.7, "#ffe4a6"); }
  if (enemy.veteran || enemy.boss || enemy.elite) { ctx.lineWidth = enemy.boss ? 2 : 1; circle(ctx, x, y, radius + 5, null, enemy.boss ? "#ddd6fe" : enemy.elite ? "#fbbf24a0" : "#f8fafc80"); }
  if (enemy.hp < enemy.maxHp || enemy.boss) {
    const width = enemy.boss ? 36 : 26, health = clamp(enemy.hp / Math.max(1, enemy.maxHp), 0, 1), by = y - radius - 10;
    ctx.fillStyle = "#020617dd"; ctx.fillRect(x - width / 2 - 1, by - 1, width + 2, 6); ctx.fillStyle = "#243141"; ctx.fillRect(x - width / 2, by, width, 4);
    ctx.fillStyle = health < .3 ? "#fb7185" : enemy.slow < 1 ? "#67e8f9" : "#83d59a"; ctx.fillRect(x - width / 2, by, width * health, 4);
  }
}
function drawRange(ctx, tower, selected = false) {
  const stats = defenseTowerStats(tower); if (!stats.range) return;
  ctx.lineWidth = selected ? 1.5 : 1; circle(ctx, tower.x * TILE, tower.y * TILE, stats.range * TILE, `${stats.color}${selected ? "10" : "06"}`);
  ctx.save(); ctx.setLineDash(selected ? [5, 4] : [2, 9]); circle(ctx, tower.x * TILE, tower.y * TILE, stats.range * TILE, null, `${stats.color}${selected ? "90" : "24"}`); ctx.restore();
}

export function drawDefenseGame(ctx, game, hover, placingType) {
  ctx.save(); ctx.clearRect(0, 0, DEFENSE_CANVAS_WIDTH, DEFENSE_CANVAS_HEIGHT);
  const world = defenseArtwork(game), level = getDefenseLevel(game), path = getDefensePath(game), palette = THEMES[level.themeKey];
  drawCachedTerrain(ctx, world, game);
  const activeHover = game.paused ? null : hover;
  const selected = game.towers.find((tower) => tower.id === game.selectedId);
  const ghost = activeHover && DEFENSE_TYPES[placingType] && !game.towers.some((tower) => Math.floor(tower.x) === activeHover.x && Math.floor(tower.y) === activeHover.y) ? { x: activeHover.x + .5, y: activeHover.y + .5, type: placingType, level: 1, angle: -.6 } : null;
  for (const tower of game.towers) if (["frost", "berserk", "sonar", "bounty"].includes(tower.type) && tower !== selected) drawRange(ctx, tower);
  if (ghost || selected) drawRange(ctx, ghost || selected, true);
  for (const enemy of game.enemies) ellipse(ctx, enemy.x * TILE + 2, enemy.y * TILE + 6, Math.max(8, enemy.radius * TILE), Math.max(4, enemy.radius * TILE * .43), "#0006");
  drawCore(ctx, game, path.at(-1), palette);
  const actors = [...game.towers.map((tower) => ({ y: tower.y, tower })), ...game.enemies.map((enemy) => ({ y: enemy.y, enemy })), { y: world.player.y, player: true }].sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    if (actor.enemy) drawEnemy(ctx, world, actor.enemy);
    else if (actor.player) { ctx.save(); ctx.translate(world.player.x * TILE, world.player.y * TILE); ctx.scale(TILE / DRAW_TILE, TILE / DRAW_TILE); drawPlayerBody(ctx, world, 0, 0); ctx.restore(); }
    else {
      const tower = actor.tower, stats = defenseTowerStats(tower);
      const firing = stats.damage > 0 && stats.cooldown > 0 && tower.cooldown > 0 && tower.cooldown <= stats.cooldown ? clamp(1 - (stats.cooldown - tower.cooldown) / .12, 0, 1) : 0;
      ctx.save(); ctx.translate(tower.x * TILE, tower.y * TILE - 2); drawMachine(ctx, tower, palette, game.time, firing); ctx.restore();
      if (tower === selected) { ctx.lineWidth = 1.5; polygon(ctx, regular(8, 25, tower.x * TILE, tower.y * TILE), null, "#f8fafcd0"); }
    }
  }
  for (const effect of game.effects) {
    ctx.save(); ctx.globalAlpha = clamp(effect.ttl / effect.maxTtl, 0, 1); ctx.lineCap = "round";
    if (effect.type === "beam") { const points = [[effect.x * TILE, effect.y * TILE - 4], [effect.x2 * TILE, effect.y2 * TILE]]; line(ctx, points, `${effect.color}36`, 7); line(ctx, points, effect.color, 2.5); line(ctx, points, "#fff4dc", .8); }
    else { const phase = 1 - effect.ttl / effect.maxTtl, radius = effect.radius * TILE * (.3 + phase); ctx.lineWidth = 2; circle(ctx, effect.x * TILE, effect.y * TILE, radius, `${effect.color}25`, effect.color); ctx.lineWidth = 1; circle(ctx, effect.x * TILE, effect.y * TILE, radius * .7, null, `${effect.color}80`); }
    ctx.restore();
  }
  if (activeHover && !["defeat", "victory"].includes(game.status)) {
    const occupied = game.towers.some((tower) => Math.floor(tower.x) === activeHover.x && Math.floor(tower.y) === activeHover.y), blocked = !occupied && canPlaceDefense(game, placingType, activeHover.x, activeHover.y);
    if (ghost && !blocked) { ctx.save(); ctx.globalAlpha = .52; ctx.translate(ghost.x * TILE, ghost.y * TILE - 2); drawMachine(ctx, ghost, palette, game.time); ctx.restore(); }
    ctx.strokeStyle = occupied ? "#f8fafc" : blocked ? "#fb7185" : "#86efac"; ctx.lineWidth = 2; ctx.strokeRect(activeHover.x * TILE + 3, activeHover.y * TILE + 3, TILE - 6, TILE - 6);
  }
  ctx.restore();
}
