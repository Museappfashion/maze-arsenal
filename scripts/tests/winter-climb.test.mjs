import assert from "node:assert/strict";
import test from "node:test";
import { createWinterClimb, dropWinterTorch, readWinterClimb, stepWinterClimb } from "../../src/game/winterClimb.js";

const FRAME = 1 / 60;

function advance(world, seconds, input) {
  const frames = Math.round(seconds / FRAME);
  for (let frame = 0; frame < frames; frame++) stepWinterClimb(world, FRAME, input);
}

test("temperature drains over time and reaching either extreme ends the run", () => {
  const cold = createWinterClimb();
  advance(cold, 3);
  assert.ok(cold.temperature < 46);
  assert.equal(cold.status, "playing");
  advance(cold, 30);
  assert.equal(cold.status, "frozen");
  assert.equal(cold.temperature, 0);

  const hot = createWinterClimb();
  hot.temperature = 96;
  hot.torchTime = 3;
  advance(hot, 0.5);
  assert.equal(hot.status, "overheated");
  assert.equal(hot.temperature, 100);

  const endedAt = hot.time;
  advance(hot, 1, { right: true, jump: true });
  assert.equal(hot.time, endedAt);
});

test("a collected torch warms for five seconds and dropping it restores cooling", () => {
  const world = createWinterClimb();
  const torch = world.torches[0];
  world.player.x = torch.x;
  world.player.y = torch.y;
  world.temperature = 26;
  advance(world, FRAME);
  assert.equal(torch.collected, true);
  assert.equal(world.torchTime, 5);
  advance(world, 1);
  assert.ok(world.temperature > 35);
  assert.ok(world.torchTime > 3.9 && world.torchTime < 4.1);
  advance(world, 4.1);
  assert.equal(world.torchTime, 0);
  assert.match(readWinterClimb(world).notice, /burned out/);

  world.torchTime = 4;
  const temperature = world.temperature;
  assert.equal(dropWinterTorch(world), true);
  assert.equal(dropWinterTorch(world), false);
  advance(world, 1);
  assert.ok(world.temperature < temperature);
});

test("nearby icicles melt faster at higher temperatures and can collapse", () => {
  const standOnIce = (temperature) => {
    const world = createWinterClimb();
    const ledge = world.ledges[1];
    world.player.x = ledge.x + 20;
    world.player.y = ledge.y;
    world.temperature = temperature;
    world.torches = [];
    return world;
  };
  const cold = standOnIce(24);
  const hot = standOnIce(94);
  advance(cold, 1);
  advance(hot, 1);
  assert.ok(hot.ledges[1].strength < cold.ledges[1].strength - 0.45);
  assert.equal(hot.ledges[6].strength, 1, "distant ice stays intact");
  advance(hot, 1.1);
  assert.equal(hot.ledges[1].strength, 0);
  assert.ok(hot.player.y > hot.ledges[1].y, "collapsed ledges no longer catch the player");
});

test("a nearby thrower telegraphs its throw before an ice ball can chill the player", () => {
  const world = createWinterClimb();
  world.throwers = [{ x: 230, y: world.player.y, readyAt: 0, interval: 3, target: null, releaseAt: 0 }];
  advance(world, 0.5);
  assert.ok(world.throwers[0].target);
  assert.equal(world.balls.length, 0);
  advance(world, 0.3);
  assert.equal(world.balls.length, 1);
  advance(world, 0.55);
  assert.ok(world.temperature < 32);
  assert.match(readWinterClimb(world).notice, /Ice ball hit/);
  assert.equal(world.balls.length, 0);
});

test("the full ascent is reachable using movement and jumps, including the switchback", () => {
  const world = createWinterClimb();
  const targets = [336, 534, 740, 942, 1100, 1280, 1098, 937, 766, 601, 439, 269];
  function tick(input) {
    if (world.temperature > 78) dropWinterTorch(world);
    stepWinterClimb(world, FRAME, input);
  }
  function moveTo(x, jump = false) {
    const direction = Math.sign(x - world.player.x);
    const input = { left: direction < 0, right: direction > 0 };
    tick({ ...input, jump });
    for (let frame = 0; frame < 160 && world.status === "playing" && direction * (x - world.player.x) > 4; frame++) {
      tick(input);
    }
  }

  for (const [index, target] of targets.entries()) {
    const current = world.ledges[index];
    const takeoff = index === 0 ? 272 : target > world.player.x ? current.x + current.width - 26 : current.x + 26;
    moveTo(takeoff);
    moveTo(target, true);
    for (let frame = 0; frame < 62 && !world.player.grounded && world.status === "playing"; frame++) tick();
    assert.equal(world.player.y, world.ledges[index + 1].y, `landed safely on ledge ${index + 1}`);
  }
  assert.equal(world.status, "sheltered");
  assert.equal(readWinterClimb(world).progress, 1);
});
