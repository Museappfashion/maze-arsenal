// Optional native Canvas2D pixel QA for the real Vite renderer. Install a
// native Canvas package separately; game dependencies stay unchanged.
// GAME_CANVAS_MODULE_PATH=/absolute/path/to/@napi-rs/canvas/index.js \
// GAME_BASELINE_RENDERER_PATH=/absolute/path/to/old/towerDefenseRenderer.js \
// node scripts/tests/tower-defense-rendering.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const { createCanvas } = await import(process.env.GAME_CANVAS_MODULE_PATH || "@napi-rs/canvas");
const out = process.env.GAME_SCREENSHOT_DIR || "/tmp/mist-td-graphics-qa";
const baselinePath = process.env.GAME_BASELINE_RENDERER_PATH;
const baselineOnly = process.env.GAME_RENDERING_BASELINE_ONLY === "1";
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const hash = value => createHash("sha256").update(value).digest("hex");
const rendererPath = `${projectRoot}/src/game/towerDefenseRenderer.js`;
const rendererSourceHash = hash(await readFile(rendererPath));
await mkdir(out, { recursive: true });

let baselineSource;
if (baselinePath) baselineSource = (await readFile(baselinePath, "utf8"))
  .replace(/(["'])\.\.\/config\//g, "$1/src/config/")
  .replace(/(["'])\.\//g, "$1/src/game/");
const baselineId = "virtual:td-before-renderer";
const previousDocument = globalThis.document;
const previousOffscreen = globalThis.OffscreenCanvas;
const offscreenAllocations = [];
globalThis.OffscreenCanvas = class { constructor(width, height) { offscreenAllocations.push({ width, height }); return createCanvas(width, height); } };
globalThis.document = { createElement(tag) { assert.equal(tag, "canvas"); return createCanvas(1, 1); } };

const server = await createServer({
  root: projectRoot,
  cacheDir: "/tmp/mist-td-native-render-vite-cache",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom", optimizeDeps: { noDiscovery: true, include: [] },
  plugins: baselineSource ? [{
    name: "td-native-baseline", enforce: "pre",
    resolveId(id) { if (id === baselineId) return `\0${id}`; },
    load(id) { if (id === `\0${baselineId}`) return baselineSource; },
  }] : [],
});

try {
  const engine = await server.ssrLoadModule("/src/game/towerDefense.js");
  const currentRenderer = await server.ssrLoadModule("/src/game/towerDefenseRenderer.js");
  const beforeRenderer = baselineSource ? await server.ssrLoadModule(baselineId) : null;
  const activeRenderer = baselineOnly && beforeRenderer ? beforeRenderer : currentRenderer;
  const width = activeRenderer.DEFENSE_CANVAS_WIDTH, height = activeRenderer.DEFENSE_CANVAS_HEIGHT;
  const tile = width / engine.DEFENSE_COLUMNS;
  const keys = Object.keys(engine.DEFENSE_TYPES);
  assert.equal(keys.length, 20, "all twenty powerup defenses are represented");
  const results = [];
  const themeHashes = new Set();
  const beforeThemeHashes = new Set();
  const mapSheet = createCanvas(width * 2, (height + 30) * 2), sheetContext = mapSheet.getContext("2d");
  const beforeSheet = beforeRenderer && !baselineOnly ? createCanvas(width * 2, (height + 30) * 2) : null;
  const beforeContext = beforeSheet?.getContext("2d");

  function fixture(levelKey) {
    const game = engine.createDefenseGame(levelKey);
    game.energy = 1000000;
    const candidates = [];
    for (const parity of [1, 0]) for (let y = 1; y < engine.DEFENSE_ROWS - 1; y += 2) for (let x = 1 + parity; x < engine.DEFENSE_COLUMNS - 1; x += 2) candidates.push({ x, y });
    for (let index = 0; index < keys.length; index++) {
      const type = keys[index], cell = candidates.find(({ x, y }) => !engine.canPlaceDefense(game, type, x, y));
      assert.ok(cell, `${levelKey}: legal fixture space for ${type}`);
      assert.equal(engine.placeDefense(game, type, cell.x, cell.y), true);
      const tower = game.towers.at(-1);
      tower.level = 1 + index % engine.DEFENSE_MAX_LEVEL;
      tower.angle = index * Math.PI / 5;
      tower.cooldown = engine.defenseTowerStats(tower).cooldown * .2;
      tower.damageBoost = index % 3 === 0 ? .2 : 0;
    }
    game.status = "running"; game.wave = 29; game.time = 4.25; game.lives = 15;
    game.coreShield = 5; game.queue = []; game.spawnIn = 100;
    game.selectedId = game.towers.find(tower => tower.type === "precision").id;
    const kinds = ["skitter", "scout", "crawler", "charger", "spitter", "brute", "warden"];
    game.enemies = Array.from({ length: 16 }, (_, index) => {
      const kind = kinds[index % kinds.length], distance = .6 + index * 2;
      const stats = engine.defenseEnemyStats(kind, game.wave, index);
      return { id: game.nextId++, kind, ...stats, ...engine.defensePosition(distance, game), distance,
        hp: stats.hp * (index % 3 === 0 ? .64 : 1), slow: index % 4 === 0 ? .6 : 1,
        vulnerability: index === 5 ? .15 : 0, phaseTime: index === 8 ? 1 : 0,
        armorBreak: index === 10 ? .18 : 0, protected: index === 11 };
    });
    game.effects = game.towers.slice(0, 5).map((tower, index) => ({ type: "beam", x: tower.x, y: tower.y,
      x2: game.enemies[index * 2].x, y2: game.enemies[index * 2].y, color: engine.DEFENSE_TYPES[tower.type].color, ttl: .11, maxTtl: .16 }));
    game.effects.push({ type: "blast", x: game.enemies[7].x, y: game.enemies[7].y, radius: 1.05, color: "#fb923c", ttl: .19, maxTtl: .35 });
    return game;
  }
  function render(renderer, game) {
    const canvas = createCanvas(width, height);
    renderer.drawDefenseGame(canvas.getContext("2d"), game, null, "rapidFire");
    return canvas;
  }
  function addToSheet(context, canvas, index, label) {
    const x = index % 2 * width, y = Math.floor(index / 2) * (height + 30);
    context.fillStyle = "#020617"; context.fillRect(x, y, width, height + 30);
    context.drawImage(canvas, x, y + 30);
    context.fillStyle = "#e2e8f0"; context.font = "bold 16px sans-serif"; context.fillText(label, x + 12, y + 21);
  }
  for (const [index, [key, level]] of Object.entries(engine.DEFENSE_LEVELS).entries()) {
    const game = fixture(key), beforeState = JSON.stringify(game);
    const canvas = render(activeRenderer, game), png = canvas.toBuffer("image/png");
    assert.equal(JSON.stringify(game), beforeState, `${key}: drawing does not alter the simulation`);
    assert.ok(png.equals(render(activeRenderer, game).toBuffer("image/png")), `${key}: fixed time produces stable pixels`);
    const name = baselineOnly ? "before" : "after";
    await writeFile(`${out}/${key}-${name}.png`, png);
    themeHashes.add(hash(png)); addToSheet(sheetContext, canvas, index, `${level.title} · ${name}`);
    if (!baselineOnly) {
      // Gate outlines must stay near the half-tile hardware. A forgotten
      // context width after route strokes turns the gate into a large blob.
      const empty = engine.createDefenseGame(key), gate = engine.getDefensePath(empty)[0];
      const hardware = render(activeRenderer, empty).getContext("2d");
      const [red, green, blue] = hardware.getImageData(Math.round(gate.x * tile), Math.round(gate.y * tile - 34), 1, 1).data;
      assert.ok(!(red > green * 1.7 && red > blue * 1.3), `${key}: spawn gate stroke cannot spread into the terrain outside its tile`);
      const allocationsBeforeRetina = offscreenAllocations.length;
      const retina = createCanvas(width * 2, height * 2), context = retina.getContext("2d"); context.scale(2, 2);
      activeRenderer.drawDefenseGame(context, game, null, "rapidFire");
      const transform = context.getTransform();
      assert.deepEqual([transform.a, transform.b, transform.c, transform.d, transform.e, transform.f], [2, 0, 0, 2, 0, 0], `${key}: board drawing preserves the caller's retina transform`);
      assert.ok(offscreenAllocations.slice(allocationsBeforeRetina).some(size => size.width === width * 2 && size.height === height * 2), `${key}: cached terrain is rebuilt at full retina resolution`);
      assert.ok(context.getImageData(width * 2 - 1, height * 2 - 1, 1, 1).data[3] > 0, `${key}: the retina board covers the full logical viewport`);
      assert.ok(render(activeRenderer, game).toBuffer("image/png").equals(png), `${key}: switching the terrain cache back to 1x preserves the original frame`);
      assert.equal(JSON.stringify(game), beforeState, `${key}: cache density changes never alter the simulation`);
      if (key === "space") await writeFile(`${out}/space-after-retina.png`, retina.toBuffer("image/png"));
    }
    let beforeHash;
    if (beforeRenderer && !baselineOnly) {
      const old = render(beforeRenderer, game), oldPng = old.toBuffer("image/png"); beforeHash = hash(oldPng);
      assert.equal(JSON.stringify(game), beforeState, `${key}: baseline drawing is also read only`);
      await writeFile(`${out}/${key}-before.png`, oldPng);
      beforeThemeHashes.add(beforeHash); addToSheet(beforeContext, old, index, `${level.title} · before`);
      assert.notEqual(hash(png), beforeHash, `${key}: improved artwork visibly changes the board`);
    }
    game.paused = true;
    const pausedState = JSON.stringify(game), pausedTime = game.time;
    assert.equal(engine.stepDefense(game, .25), 0);
    const paused = render(activeRenderer, game);
    assert.equal(JSON.stringify(game), pausedState, `${key}: paused drawing and simulation preserve all state`);
    assert.equal(game.time, pausedTime);
    assert.ok(paused.toBuffer("image/png").equals(png), `${key}: pause preserves the same board frame`);
    if (key === "space" && !baselineOnly) {
      const css = await readFile(`${projectRoot}/src/styles/towerDefense.css`, "utf8");
      const shade = /\.td-pause-shade\s*\{[^}]*background:\s*([^;]+);/.exec(css)?.[1];
      assert.ok(shade, "pause has a plain CSS shade");
      const context = paused.getContext("2d"); context.fillStyle = shade; context.fillRect(0, 0, width, height);
      await writeFile(`${out}/space-paused-shade.png`, paused.toBuffer("image/png"));
    }
    game.paused = false;
    const context = canvas.getContext("2d"), durations = [];
    for (let frame = 0; frame < 8; frame++) {
      const started = performance.now(); activeRenderer.drawDefenseGame(context, game, null, "rapidFire"); durations.push(performance.now() - started);
    }
    assert.equal(game.time, pausedTime); assert.ok(durations.every(Number.isFinite));
    const sorted = [...durations].sort((a, b) => a - b);
    results.push({ key, title: level.title, towers: game.towers.length, enemies: game.enemies.length, frameHash: hash(png), beforeHash,
      warmMeanMs: durations.reduce((a, b) => a + b, 0) / durations.length, warmMedianMs: sorted[Math.floor(sorted.length / 2)], warmMaxMs: sorted.at(-1) });
  }
  assert.equal(themeHashes.size, 4, "four level themes have distinct board artwork");
  if (beforeThemeHashes.size) assert.equal(beforeThemeHashes.size, 4);
  await writeFile(`${out}/maps-${baselineOnly ? "before" : "after"}.png`, mapSheet.toBuffer("image/png"));
  if (beforeSheet) await writeFile(`${out}/maps-before.png`, beforeSheet.toBuffer("image/png"));

  const iconSheet = createCanvas(800, 600), iconsContext = iconSheet.getContext("2d"), iconHashes = new Set();
  iconsContext.fillStyle = "#020617"; iconsContext.fillRect(0, 0, 800, 600);
  for (const [index, type] of keys.entries()) {
    const icon = createCanvas(44, 44), context = icon.getContext("2d");
    activeRenderer.drawDefensePowerIcon(context, type);
    const png = icon.toBuffer("image/png"); iconHashes.add(hash(png));
    assert.ok(context.getImageData(0, 0, 44, 44).data.some((value, at) => at % 4 === 3 && value > 0), `${type}: visible icon`);
    activeRenderer.drawDefensePowerIcon(context, type); assert.ok(icon.toBuffer("image/png").equals(png), `${type}: fixed icon is stable`);
    const retina = createCanvas(88, 88), retinaContext = retina.getContext("2d"); retinaContext.scale(2, 2);
    const transform = context => { const matrix = context.getTransform(); return [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]; };
    const beforeTransform = transform(retinaContext);
    activeRenderer.drawDefensePowerIcon(retinaContext, type);
    assert.deepEqual(transform(retinaContext), beforeTransform, `${type}: icon drawing preserves the caller's retina transform`);
    const retinaPixels = retinaContext.getImageData(0, 0, 88, 88).data;
    assert.ok(retinaPixels.some((value, at) => at % 4 === 3 && value > 0 && Math.floor(at / 4) % 88 >= 44), `${type}: the logical 44px icon fills the 88px retina canvas`);
    const x = index % 5 * 160, y = Math.floor(index / 5) * 150;
    iconsContext.drawImage(retina, x + 36, y + 10, 88, 88);
    iconsContext.fillStyle = "#e2e8f0"; iconsContext.font = "bold 14px sans-serif"; iconsContext.textAlign = "center";
    iconsContext.fillText(engine.DEFENSE_TYPES[type].label, x + 80, y + 122, 152);
  }
  await writeFile(`${out}/icons-${baselineOnly ? "before" : "after"}.png`, iconSheet.toBuffer("image/png"));
  if (!baselineOnly) assert.equal(iconHashes.size, 20, "each defense has a distinct shop icon");
  const summary = { status: "PASS", verification: "Native Canvas2D, not a browser. Paused shade PNG composites the actual CSS shade over the unchanged rendered frame.",
    baselineOnly, baselinePath: baselinePath || null, rendererSourceHash, iconCount: keys.length, distinctIconCount: iconHashes.size, results, out };
  assert.equal(hash(await readFile(rendererPath)), rendererSourceHash, "renderer source stays unchanged during verification");
  await writeFile(`${out}/rendering-${baselineOnly ? "before" : "after"}.json`, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary));
} finally {
  await server.close();
  if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
  if (previousOffscreen === undefined) delete globalThis.OffscreenCanvas; else globalThis.OffscreenCanvas = previousOffscreen;
}
