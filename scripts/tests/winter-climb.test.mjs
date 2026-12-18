import assert from "node:assert/strict";
import test from "node:test";
import { createWinterClimb, dropWinterTorch, readWinterClimb, stepWinterClimb, useIceWater, winterCamera } from "../../src/game/winterClimb.js";
import { WINTER_LEVELS } from "../../src/game/winterLevels.js";

const FRAME = 1 / 60;

function climb(seed = 1, levelNumber = 1) {
  return createWinterClimb(() => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }, levelNumber);
}

function advance(world, seconds, input, viewport) {
  const frames = Math.round(seconds / FRAME);
  for (let frame = 0; frame < frames; frame++) stepWinterClimb(world, FRAME, input, viewport);
}

test("snow drains 3.6 heat per second and either temperature extreme ends the run", () => {
  const cold = climb();
  cold.shot.at = Infinity;
  cold.gust.at = Infinity;
  advance(cold, 3);
  assert.ok(Math.abs(cold.temperature - 35.2) < 1e-6);
  assert.equal(cold.status, "playing");
  advance(cold, 10);
  assert.equal(cold.status, "frozen");
  assert.equal(cold.temperature, 0);

  const hot = climb();
  hot.temperature = 96;
  hot.torchTime = 3;
  advance(hot, 0.5);
  assert.equal(hot.status, "overheated");
  assert.equal(hot.temperature, 100);

  const endedAt = hot.time;
  advance(hot, 1, { right: true, jump: true });
  assert.equal(hot.time, endedAt);
});

test("the first torch warms for 2.4 seconds and can be dropped early", () => {
  const world = climb();
  const torch = world.torches[0];
  world.player.x = torch.x;
  world.player.y = torch.y;
  world.temperature = 26;
  advance(world, FRAME);
  assert.equal(torch.collected, true);
  assert.equal(world.torchTime, 2.4);
  advance(world, 2.4 - FRAME);
  assert.ok(world.torchTime > 0 && world.torchTime < 0.02);
  advance(world, FRAME);
  assert.equal(world.torchTime, 0);
  assert.ok(Math.abs(world.temperature - (26 + 2.4 * 14 - world.time * 3.6)) < 1e-6);
  assert.match(readWinterClimb(world).notice, /burned out/);

  world.torchTime = 2;
  const temperature = world.temperature;
  assert.equal(dropWinterTorch(world), true);
  assert.equal(dropWinterTorch(world), false);
  advance(world, 0.2);
  assert.ok(world.temperature < temperature);
});

test("ice underfoot melts faster at higher temperatures and can collapse", () => {
  const standOnIce = temperature => {
    const world = climb();
    const ledge = world.ledges.find(p => p.ice && !p.permanent);
    world.player.x = ledge.x + 20;
    world.player.y = ledge.y;
    world.temperature = temperature;
    world.torches = [];
    return { world, ledge };
  };
  const cold = standOnIce(24);
  const hot = standOnIce(94);
  advance(cold.world, 1);
  advance(hot.world, 1);
  assert.ok(hot.ledge.strength < cold.ledge.strength - 0.45);
  assert.equal(hot.world.ledges.find(p => p.ice && p.y < 500).strength, 1, "distant ice stays intact");
  advance(hot.world, 1.1);
  assert.equal(hot.ledge.strength, 0);
  assert.ok(hot.world.player.y > hot.ledge.y, "collapsed ledges no longer catch the player");
});

test("an uncollected torch disappears with the ice beneath it", () => {
  const world = climb();
  const torch = world.torches[0];
  torch.ledge.strength = 0.0001;
  world.player.x = torch.ledge.x + 8;
  world.player.y = torch.y;
  stepWinterClimb(world, FRAME);
  assert.equal(torch.ledge.strength, 0);
  assert.ok(!world.torches.includes(torch));
  assert.equal(world.torchTime, 0);
});

test("snowballs launch offscreen without a warning from either side after rotation", () => {
  const portrait = { width: 320, height: 380 };
  for (const viewport of [portrait, { width: 667, height: 204 }, { width: 1920, height: 960 }]) {
    for (const side of [-1, 1]) {
      const world = climb();
      // Clear the flight path for this hit check. Angled throws can hit intervening ice.
      world.ledges = [world.ledges[0]];
      world.random = () => side < 0 ? 0.4 : 0.6;
      advance(world, world.shot.at - 0.35, {}, portrait);
      assert.equal(world.shot.side, undefined);
      assert.equal(readWinterClimb(world).notice, "");
      assert.equal(world.balls.length, 0);
      for (let i = 0; i < 30 && !world.balls.length; i++) stepWinterClimb(world, FRAME, {}, viewport);
      assert.equal(world.balls.length, 1);
      const ball = world.balls[0];
      const camera = winterCamera(world, viewport);
      assert.ok(side < 0 ? ball.x + 11 < camera.x : ball.x - 11 > camera.x + camera.width);
      assert.ok(ball.vx * side < 0);
      advance(world, 0.25, {}, viewport);
      assert.ok(ball.x > camera.x && ball.x < camera.x + camera.width);
      advance(world, 1.25, {}, viewport);
      assert.equal(world.balls.length, 0);
      assert.match(readWinterClimb(world).notice, /Snowball hit/);
      assert.ok(Math.abs(world.temperature - (46 - 3.6 * world.time - 20)) < 1e-6);
    }
  }
});

test("snowballs lead moving targets, vary flight times and never home after release", () => {
  const viewport = { width: 320, height: 380 };
  function fire(direction, roll) {
    const world = climb();
    world.shot.at = 0;
    world.random = () => roll;
    world.player.vx = direction * 225;
    stepWinterClimb(world, FRAME, { right: direction > 0, left: direction < 0 }, viewport);
    const ball = world.balls[0];
    const duration = ball.life - 1.5;
    const lead = ball.x + ball.vx * duration - world.player.x;
    assert.ok(lead * direction > duration * 0.9 * Math.abs(world.player.vx));
    const speed = ball.vx;
    advance(world, 0.18, { left: direction > 0, right: direction < 0 }, viewport);
    assert.equal(ball.vx, speed);
    return duration;
  }
  assert.ok(fire(1, 0.1) < fire(-1, 0.9));
});

test("the player can dodge a snowball by jumping after it launches", () => {
  const world = climb();
  const viewport = { width: 320, height: 380 };
  advance(world, world.shot.at + 0.3, {}, viewport);
  assert.equal(world.balls.length, 1);
  stepWinterClimb(world, FRAME, { jump: true }, viewport);
  advance(world, 1, {}, viewport);
  assert.equal(world.hitUntil, 0);
  assert.ok(world.temperature > 28);
});

test("gusts start without warning and still push against full opposing input", () => {
  for (const direction of [-1, 1]) {
    const world = climb();
    world.gust = { at: 1.5, direction };
    const counter = { left: direction > 0, right: direction < 0 };
    assert.equal(readWinterClimb(world).gustDirection, 0);
    advance(world, 1.2);
    assert.equal(readWinterClimb(world).gustDirection, 0);
    assert.equal(readWinterClimb(world).gustActive, false);
    assert.equal(world.snowDrift, 0);
    assert.equal(world.player.x, world.startX);
    advance(world, 0.32, counter);
    assert.ok(readWinterClimb(world).gustActive);
    assert.equal(readWinterClimb(world).gustDirection, direction);
    assert.equal(readWinterClimb(world).notice, "");
    const start = world.player.x;
    advance(world, 1, counter);
    const drift = (world.player.x - start) * direction;
    assert.ok(drift > 15 && drift < 25);
    advance(world, 0.8, counter);
    assert.ok(readWinterClimb(world).gustActive);
    advance(world, 0.45, counter);
    assert.ok(direction * world.player.vx < 0);
    assert.equal(readWinterClimb(world).gustDirection, 0);
    assert.ok(world.gust.at > world.time + 5);
  }
});

test("a solid underside stops a jumping player, and melted ice no longer blocks the jump", () => {
  for (const fps of [30, 60, 120]) {
    const world = climb();
    const { player, startY, startX } = world;
    const slab = { x: startX - 60, y: startY - 86, width: 120, depth: 16, ice: true, strength: 1 };
    world.ledges = [world.ledges[0], slab];
    const ceiling = slab.y + slab.depth + player.height;
    let highest = startY;
    for (let frame = 0; frame < fps; frame++) {
      stepWinterClimb(world, 1 / fps, { jump: frame === 0 });
      highest = Math.min(highest, player.y);
    }
    assert.equal(highest, ceiling);
    assert.equal(player.y, startY);
    assert.ok(player.grounded);

    slab.strength = 0;
    stepWinterClimb(world, 1 / fps, { jump: true });
    advance(world, 0.4);
    assert.ok(player.y < slab.y);
  }
});

test("ice carries momentum after release and counter-steering brakes the slide", () => {
  for (const direction of [-1, 1]) {
    const coasting = climb();
    const braking = climb();
    coasting.player.vx = braking.player.vx = direction * 225;
    advance(coasting, 0.15);
    advance(braking, 0.15, { left: direction > 0, right: direction < 0 });
    assert.ok(coasting.player.vx * direction > 140);
    assert.ok(braking.player.vx * direction < 45);
    advance(coasting, 0.4);
    assert.equal(coasting.player.vx, 0);
    const slide = (coasting.player.x - coasting.startX) * direction;
    assert.ok(slide > 45 && slide < 55);
  }
});

test("solid platform sides block horizontal movement from either direction", () => {
  for (const direction of [-1, 1]) {
    const world = climb();
    const { player, startX, startY } = world;
    const slab = { x: startX + (direction > 0 ? 48 : -108), y: startY - 32, width: 60, depth: 16, strength: 1 };
    world.ledges = [world.ledges[0], slab];
    advance(world, 0.6, { left: direction < 0, right: direction > 0 });
    assert.equal(player.x, startX + direction * (48 - player.width / 2));
    assert.ok(player.grounded);
  }
});

test("cracks pause while airborne and away, then resume when the player lands back on the ice", () => {
  for (const level of [2, 7, 10]) {
    const world = climb(7, level);
    const ledge = world.ledges.find(p => p.brittle);
    assert.ok(ledge.ice);
    world.torches = [];
    world.temperature = 30;
    world.player.x = ledge.x + ledge.width / 2;
    world.player.y = ledge.y - 12;
    world.player.grounded = false;
    advance(world, 0.05);
    assert.equal(ledge.crackLeft, null);
    advance(world, 0.15);
    assert.ok(ledge.crackLeft > world.level.crackSeconds - 0.1);
    assert.equal(readWinterClimb(world).notice, "");
    assert.equal(ledge.crackX, ledge.width / 2);
    const { crackLeft, strength } = ledge;
    world.shot.at = Infinity;
    world.gust.at = Infinity;
    world.temperature = 90;
    stepWinterClimb(world, FRAME, { jump: true });
    advance(world, 0.25);
    assert.ok(!world.player.grounded);
    assert.equal(ledge.crackLeft, crackLeft);
    assert.equal(ledge.strength, strength);
    Object.assign(world.player, { x: world.startX, y: world.startY, vy: 0 });
    advance(world, world.level.crackSeconds + 0.2);
    assert.equal(ledge.crackLeft, crackLeft);
    assert.equal(ledge.strength, strength);
    world.temperature = 30;
    Object.assign(world.player, { x: ledge.x + ledge.width / 2, y: ledge.y });
    advance(world, ledge.crackLeft - 0.1);
    assert.ok(ledge.strength > 0);
    advance(world, 0.12);
    assert.equal(ledge.strength, 0);
    assert.equal(world.player.grounded, false);
  }
});

test("cracking ice drops a player who waits on it too long", () => {
  const world = climb(3, 10);
  const ledge = world.ledges.find(p => p.brittle);
  world.torches = [];
  Object.assign(world.player, { x: ledge.x + ledge.width / 2, y: ledge.y });
  advance(world, world.level.crackSeconds - FRAME);
  assert.ok(world.player.grounded);
  advance(world, 0.1);
  assert.equal(ledge.strength, 0);
  assert.ok(!world.player.grounded && world.player.y > ledge.y);
  assert.equal(readWinterClimb(world).notice, "");
});

test("ten climbs introduce quick-burning torches, long gusts, volleys and extra wind chill", () => {
  assert.equal(WINTER_LEVELS.length, 10);
  assert.equal(new Set(WINTER_LEVELS.map(l => l.name)).size, 10);
  for (const [index, level] of WINTER_LEVELS.entries()) {
    const world = climb(8, index + 1);
    assert.equal(world.level.number, index + 1);
    assert.equal(world.ledges.some(p => p.brittle), index >= 1);
    const torch = world.torches[0];
    world.player.x = torch.x;
    world.player.y = torch.y;
    world.shot.at = Infinity;
    advance(world, FRAME);
    const duration = [2.4, 2.4, 2, 2, 2, 2, 1.6, 1.6, 1.2, 1.2][index];
    assert.equal(world.torchTime, duration);
    advance(world, duration);
    assert.equal(world.torchTime, 0);

    const storm = climb(4, level.number);
    storm.gust = { at: 0, direction: 1 };
    storm.shot.at = Infinity;
    assert.ok(level.gustSeconds >= 2);
    advance(storm, 1, { left: true });
    assert.ok(Math.abs(storm.temperature - (index >= 7 ? 40.4 : 42.4)) < 1e-6);
    advance(storm, level.gustSeconds - 1.05, { left: true });
    assert.ok(readWinterClimb(storm).gustActive);
    advance(storm, 0.1, { left: true });
    assert.equal(readWinterClimb(storm).gustActive, false);

    const volley = climb(91, level.number);
    assert.ok(volley.shot.at < 3);
    advance(volley, volley.shot.at + FRAME);
    const delay = volley.shot.at - volley.time;
    assert.ok(delay < 2.31);
    assert.equal(delay < 1.2, level.number >= 5);
    advance(volley, delay - 0.3);
    assert.equal(volley.shot.side, undefined);
    advance(volley, 0.32);
    assert.ok(volley.shot.at - volley.time > 1.25, "a pause separates pairs");
  }
});

function gap(a, b) {
  return Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
}

function canReach(from, to, level) {
  const rise = from.y - to.y;
  const space = gap(from, to);
  if (level.boots) return rise > 112 && rise <= 155 && space >= 66 && space <= 120;
  return rise > 0 && rise <= 94 && space >= 36 && space <= 84;
}

test("every mountain and playable ascent is at least five times as tall, with ice under every landing", () => {
  const previousRises = [8, 8, 9, 10, 10, 11, 11, 12, 12, 14];
  for (const [index, oldSteps] of previousRises.entries()) {
    const world = climb(17, index + 1);
    assert.ok(world.height >= 5 * (oldSteps * 87 + 220));
    assert.ok(world.startY - world.shelter.y >= 5 * (oldSteps * 87 + 3));
    assert.ok(world.ledges.every(p => p.ice));
    assert.ok(world.ledges[0].permanent);
    assert.ok(world.ledges.find(p => p.y === world.shelter.y).permanent);
  }
});

test("sparser alternate ledges and torch pickups leave the main ascent intact", () => {
  for (const level of WINTER_LEVELS) {
    let ledgeCount = 0;
    let torchCount = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { ledges, torches } = climb(seed, level.number);
      ledgeCount += ledges.length;
      torchCount += torches.length;
      let previous = 0;
      for (let i = 1; i <= level.steps; i++) {
        assert.ok(canReach(ledges[i - 1], ledges[i], level));
        if (torches.some(torch => torch.ledge === ledges[i])) previous = i;
        assert.ok(i - previous <= (level.number >= 7 ? 3 : 4));
      }
    }
    assert.ok(ledgeCount / 20 < level.steps * 1.5);
    assert.ok(torchCount / 20 < level.steps * (level.number >= 7 ? 0.7 : 0.5));
  }
});

test("random routes have clear takeoffs, alternate paths, and no isolated platforms", () => {
  for (const { number } of WINTER_LEVELS) {
    const runs = Array.from({ length: 40 }, (_, seed) => climb(Math.imul(seed, 0x9e3779b1), number));
    for (const key of ["x", "y", "width"]) {
      assert.ok(new Set(runs.map(w => w.ledges[1][key])).size > 5);
    }
    for (const { ledges, torches, startY, shelter, width, level } of runs) {
      const base = ledges.find(p => p.y === startY);
      const choices = ledges.filter(p => canReach(base, p, level));
      assert.ok(choices.some(p => p.x < base.x) && choices.some(p => p.x > base.x + base.width));
      for (const p of ledges) {
        assert.ok(p.x >= 0 && p.x + p.width <= width);
        assert.ok(p === base || ledges.some(q => canReach(q, p, level)));
        assert.ok(p.y === shelter.y || ledges.some(q => canReach(p, q, level)));
        assert.ok(ledges.every(q => p === q || Math.abs(p.y - q.y) >= (level.boots ? 280 : 168) || gap(p, q) >= (level.boots ? 66 : 36)));
      }
      for (const t of torches) assert.ok(ledges.some(p => p.y === t.y && t.x > p.x && t.x < p.x + p.width));
    }
  }
});

// React to visible shots and active gusts only, using ordinary movement inputs.
function climbWithControls(world, fps) {
  const player = world.player;
  const speedy = world.level.boots === "speedy";
  const canBoost = () => speedy && world.avalanche && !world.boostUntil && world.time >= world.boostReadyAt;
  const center = p => p.x + p.width / 2;
  function steer(x, jump = false) {
    const limit = speedy && !world.gust.active ? 91 : 76;
    if (world.temperature > limit && !dropWinterTorch(world)) useIceWater(world);
    const stop = player.x + player.vx * Math.abs(player.vx) / (player.grounded ? 2500 : 2600);
    stepWinterClimb(world, 1 / fps, { left: stop > x + 2, right: stop < x - 2, jump, down: canBoost() && jump && !player.grounded });
  }
  let current = world.ledges[0];
  while (current.y !== world.shelter.y && world.status === "playing") {
    const next = world.ledges.find(p => canReach(current, p, world.level));
    const x = center(next);
    const approach = x - Math.sign(x - center(current)) * (world.level.boots ? 202 : 90);
    const takeoff = Math.max(current.x + 14, Math.min(current.x + current.width - 14, approach));
    for (let i = 0; i < fps * 6 && world.status === "playing"; i++) {
      const { gustActive, gustDirection, stunTime } = readWinterClimb(world);
      if (stunTime > 0) steer(player.x);
      else if (gustActive) {
        const incoming = world.balls.some(ball => {
          const eta = (player.x - ball.x) / (ball.vx - player.vx);
          if (eta < 0.2 || eta > 0.38) return false;
          const height = player.y - (ball.y + ball.vy * eta + 0.5 * ball.gravity * eta ** 2);
          return height > 0 && height < 60;
        });
        steer(player.x - 100 * gustDirection, incoming && player.grounded);
      } else if (!player.grounded) steer(center(current));
      else if (world.avalanche && world.avalanche.y < player.y && !world.avalanche.hit) {
        // Wait out the falling front under cover or sprint to an open landing.
        const { spans, y } = world.avalanche;
        const covered = px => spans.some(s => s.left < px + 18 && s.right > px - 18);
        const spots = [player.x, center(current), current.x + 12, current.x + current.width - 12];
        const safe = spots.find(px => !covered(px) || world.ledges.some(p => p.strength &&
          p.x + 14 <= px && p.x + p.width - 14 >= px && p.y > y && p.y < player.y));
        if (safe != null) steer(safe);
        else if (!covered(x)) break;
        else steer(center(current));
      }
      else if (world.temperature < (speedy ? 84 : 68) && !world.torchTime &&
          world.torches.some(t => t.ledge === current && !t.collected)) steer(center(current));
      else if (!canBoost() && Math.abs(player.x - takeoff) > 6) steer(takeoff);
      else break;
    }
    steer(x, true);
    for (let i = 0; i < fps * 1.5 && !player.grounded && world.status === "playing"; i++) {
      steer(x, world.airJump && player.vy >= (canBoost() ? -220 : -114));
    }
    if (player.y !== next.y) {
      if (world.time >= 360 || world.status !== "playing") return false;
      for (let i = 0; i < fps * 2 && !player.grounded && world.status === "playing"; i++) steer(center(current));
      const landed = world.ledges.find(p => p.strength && player.y === p.y && player.x > p.x - 14 && player.x < p.x + p.width + 14);
      if (!landed) return false;
      current = landed;
      continue;
    }
    current = next;
  }
  for (let i = 0; i < fps && world.status === "playing"; i++) steer(world.shelter.x);
  return world.status === "sheltered" && readWinterClimb(world).progress === 1;
}

test("solid-platform layouts support a full climb at 30 and 60 fps on every level", () => {
  for (const { number } of WINTER_LEVELS) {
    for (const fps of [30, 60]) {
      for (let seed = 1; seed <= 20; seed++) {
        const world = climb(seed, number);
        world.gust.at = Infinity;
        world.avalancheAt = Infinity;
        world.shot.at = Infinity;
        assert.ok(climbWithControls(world, fps), `level ${number}, seed ${seed}, ${fps} fps`);
      }
    }
  }
});

test("every shelter can be reached with all weather and ice hazards enabled", () => {
  for (const { number } of WINTER_LEVELS) {
    for (const fps of [30, 60]) {
      const attempts = Array.from({ length: 20 }, (_, i) => climbWithControls(climb(i + 1, number), fps));
      assert.ok(attempts.includes(true), `level ${number} at ${fps} fps`);
      if (number === 1) assert.ok(attempts.every(Boolean), "the introduction is forgiving");
    }
  }
});

test("throws vary in height and angle on both sides and solid ice can shield the player", () => {
  for (const side of [0.1, 0.9]) {
    const shots = [0.02, 0.6, 0.97].map(height => {
      const world = climb(2, 7);
      const rolls = [side, height];
      world.random = () => rolls.shift() ?? 0.5;
      world.shot.at = 0;
      stepWinterClimb(world, FRAME);
      const [shot] = world.balls;
      assert.equal(Math.sign(shot.vx), side < 0.5 ? 1 : -1);
      return { y: shot.y - world.player.y, slope: shot.vy / Math.abs(shot.vx) };
    });
    assert.ok(shots[0].y < -120 && shots[2].y > 0);
    assert.ok(shots[0].slope > 0 && shots[2].slope < 0);
    assert.equal(new Set(shots.map(s => s.slope)).size, 3);
  }

  const world = climb();
  world.balls.push({ x: world.player.x, y: world.player.y + 30, vx: 0, vy: -350, gravity: 200, life: 1 });
  advance(world, 0.25);
  assert.equal(world.balls.length, 0);
  assert.equal(world.hitUntil, 0);
});

test("levels 4–10 grant exactly one midair jump, refreshed on landing", () => {
  for (const { number } of WINTER_LEVELS) {
    const world = climb(9, number);
    assert.equal(world.level.boots, number <= 3 ? null : number <= 6 ? "spring" : "speedy");
    stepWinterClimb(world, FRAME, { jump: true });
    advance(world, 0.4);
    assert.ok(world.startY - world.player.y < 113);
    stepWinterClimb(world, FRAME, { jump: true });
    assert.equal(world.airJump, false);
    assert.equal(world.player.vy < -450, number >= 4);
    advance(world, 0.22);
    assert.equal(world.startY - world.player.y > 155, number >= 4);
    const vy = world.player.vy;
    stepWinterClimb(world, FRAME, { jump: true });
    assert.ok(world.player.vy > vy, "a third press cannot launch another jump");
    advance(world, 1.0);
    assert.equal(world.player.grounded, true);
    assert.equal(world.airJump, number >= 4);
  }
});

function practiceSlope(level = 7) {
  const world = climb(8, level);
  world.shot.at = Infinity;
  world.gust.at = Infinity;
  world.torches = [];
  world.ledges = [{ ...world.ledges[0], x: 0, width: world.width }];
  world.player.x = 90;
  return world;
}

test("a two-second boost needs a chord and is followed by five silent seconds", () => {
  const early = practiceSlope(6);
  advance(early, 0.3, { down: true, right: true });
  assert.equal(early.player.vx, 225);
  assert.equal(early.boostUntil, 0);

  const world = practiceSlope();
  advance(world, 0.4, { down: true });
  assert.equal(world.boostUntil, 0);
  assert.equal(world.player.x, 90);
  const held = { right: true, down: true };
  stepWinterClimb(world, FRAME, held);
  assert.ok(Math.abs(readWinterClimb(world).boostTime - 2) < 1e-8);
  advance(world, 2 - FRAME, held);
  assert.equal(world.player.vx, 450);
  stepWinterClimb(world, FRAME, held);
  assert.equal(world.player.vx, 225);
  const end = world.time;
  assert.ok(Math.abs(world.boostReadyAt - end - 5) < 1e-8);
  stepWinterClimb(world, FRAME);
  stepWinterClimb(world, FRAME, held);
  assert.equal(world.player.vx, 225);
  assert.equal(readWinterClimb(world).boostTime, 0);
  assert.equal(readWinterClimb(world).notice, "");
  advance(world, 5 - 4 * FRAME);
  stepWinterClimb(world, FRAME, held);
  assert.equal(world.boostUntil, 0);
  advance(world, 0.2, held);
  assert.equal(world.boostUntil, 0, "a press during the delay is not queued");
  stepWinterClimb(world, FRAME, { right: true });
  stepWinterClimb(world, FRAME, held);
  assert.equal(world.player.vx, 450);
  assert.ok(Math.abs(readWinterClimb(world).boostTime - 2) < 1e-8);
});

test("Down works with a jump in either order, and turning ends the burst immediately", () => {
  for (const jumpFirst of [false, true]) {
    const world = practiceSlope();
    world.player.x = 620;
    stepWinterClimb(world, FRAME, { jump: jumpFirst, down: !jumpFirst });
    assert.equal(world.boostUntil, 0);
    stepWinterClimb(world, FRAME, { down: true, jump: !jumpFirst, jumpHeld: jumpFirst });
    assert.ok(world.boostUntil > 0);
    advance(world, 0.25, { left: true, down: true });
    assert.equal(world.player.vx, -450);
    stepWinterClimb(world, FRAME, { right: true, down: true });
    assert.equal(world.boostUntil, 0);
    assert.ok(Math.abs(world.player.vx) <= 225);
    assert.ok(Math.abs(world.boostReadyAt - world.time - 5) < 1e-8);
    advance(world, 0.4, { right: true, down: true });
    assert.equal(world.player.vx, 225);
  }
});

test("wide avalanches start on level 7, fall through gaps and leave deposits only on exposed ice", () => {
  for (const { number } of WINTER_LEVELS) {
    const world = climb(3, number);
    assert.equal(Number.isFinite(world.avalancheAt), number >= 7);
    if (number < 7) continue;
    world.avalancheAt = 0;
    stepWinterClimb(world, FRAME);
    const camera = winterCamera(world);
    const [{ left, right }] = world.avalanche.spans;
    assert.ok(right - left >= camera.width * 0.4 - 1e-6);
    assert.ok(world.avalanche.y <= camera.y);
  }
  const world = practiceSlope();
  const { startY } = world;
  const ledge = (x, rise, width) => ({ ...world.ledges[0], x, y: startY - rise, width });
  const roof = ledge(52, 100, 76);
  const floor = ledge(30, 0, 125);
  world.ledges = [floor, roof];
  world.avalanche = { y: startY - 101, speed: 190, spans: [{ left: 0, right: 240 }], hit: false };
  stepWinterClimb(world, FRAME);
  assert.deepEqual(roof.snow, [{ left: 52, right: 128 }]);
  assert.deepEqual(world.avalanche.spans, [{ left: 0, right: 52 }, { left: 128, right: 240 }]);
  advance(world, 0.55);
  assert.equal(world.stunUntil, 0, "the overhang protects the climber");
  assert.deepEqual(floor.snow, [{ left: 30, right: 52 }, { left: 128, right: 155 }]);
  assert.deepEqual(world.avalanche.spans, [{ left: 0, right: 30 }, { left: 155, right: 240 }]);
  advance(world, 1.5);
  assert.equal(world.avalanche, null);
  assert.ok(world.avalancheAt > world.time);
  assert.deepEqual(roof.snow, [{ left: 52, right: 128 }], "settled snow stays in place");
});

test("an avalanche chills once, extinguishes the torch and locks steering, boost and jump for two seconds", () => {
  const world = practiceSlope();
  world.torchTime = 1;
  world.temperature = 80;
  world.avalanche = {
    y: world.player.y - world.player.height - 1, speed: 240, spans: [{ left: 0, right: 320 }], hit: false,
  };
  stepWinterClimb(world, FRAME, { down: true, right: true });
  assert.ok(Math.abs(world.temperature - (80 - 20 + FRAME * (14 - 3.6))) < 1e-6);
  assert.equal(world.torchTime, 0);
  assert.equal(world.boostUntil, 0);
  assert.equal(readWinterClimb(world).stunTime, 2);
  const { x, y } = world.player;
  world.torches.push({ x, y, ledge: world.ledges[0] });
  const input = { jump: true, left: true, down: true };
  advance(world, 2 - FRAME, input);
  assert.equal(world.player.x, x);
  assert.equal(world.player.y, y);
  assert.equal(world.torchTime, 0);
  assert.equal(world.boostUntil, 0);
  assert.ok(world.temperature > 52 && world.temperature < 54, "no repeat hit from the same snow");
  stepWinterClimb(world, FRAME, input);
  assert.ok(world.player.x < x && world.player.y < y);
  assert.equal(world.boostUntil, 0, "the boost interrupted by the avalanche is still cooling down");
  assert.equal(world.torchTime, 1.6);
});

test("C cools by ten on every press, including consecutive presses within a frame", () => {
  for (const level of [1, 3, 4, 7, 10]) {
    const world = climb(14, level);
    world.temperature = 99;
    world.torchTime = 1;
    for (let i = 1; i < 10; i++) {
      assert.equal(useIceWater(world), true);
      assert.equal(world.temperature, 99 - 10 * i);
    }
    assert.equal(world.time, 0);
    assert.equal(world.torchTime, 1);
    assert.equal(useIceWater(world), true);
    assert.equal(world.temperature, 0);
    assert.equal(world.status, "frozen");
    assert.equal(useIceWater(world), false);
  }
});

test("igloos occupy scattered safe ledges without a torch, away from the start and finish", () => {
  for (const { number, steps } of WINTER_LEVELS) {
    for (let seed = 1; seed <= 25; seed++) {
      const world = climb(seed, number);
      let prev = 0;
      assert.ok(world.igloos.length >= 3);
      for (const hut of world.igloos) {
        const row = world.ledges.findIndex(p => p.y === hut.y && p.x + p.width / 2 === hut.x);
        const min = number >= 4 ? 7 : 9;
        assert.ok(row - prev >= min && row - prev <= min + 5);
        assert.ok(row < steps - 1);
        assert.ok(world.ledges[row].permanent && !world.ledges[row].brittle);
        assert.ok(world.torches.every(t => t.ledge !== world.ledges[row]));
        prev = row;
      }
    }
  }
});

test("walking into an empty igloo warms to 99 once and water still works inside", () => {
  const world = climb(9);
  world.shot.at = Infinity;
  world.gust.at = Infinity;
  const hut = world.igloos[0];
  Object.assign(world.player, { x: hut.x, y: hut.y - 25, grounded: false });
  stepWinterClimb(world, FRAME);
  assert.equal(world.insideIgloo, null);
  assert.ok(world.temperature < 46);
  Object.assign(world.player, { x: hut.x - 22, y: hut.y, vx: 200, grounded: true });
  world.torchTime = 2;
  advance(world, 2 * FRAME, { right: true });
  assert.equal(world.insideIgloo, hut);
  assert.equal(world.temperature, 99);
  assert.equal(world.torchTime, 0);
  world.player.vx = 0;
  useIceWater(world);
  advance(world, 1);
  assert.ok(Math.abs(world.temperature - 85.4) < 1e-6);
  advance(world, 0.26, { right: true });
  assert.equal(world.insideIgloo, null);
  world.player.vx = 0;
  advance(world, 0.20, { left: true });
  assert.equal(world.insideIgloo, hut);
  assert.ok(world.temperature > 98 && world.temperature <= 99);
});
