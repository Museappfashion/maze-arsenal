import { clamp } from "../utils/math.js";
import { WINTER_LEVELS } from "./winterLevels.js";
import { createWinterTerrain } from "./winterTerrain.js";

const PLAYER_WIDTH = 28;
const PLAYER_HEIGHT = 38;
const GRAVITY = 1140;
const JUMP_SPEED = 506;
const RUN_SPEED = 225;
const COOLING_PER_SECOND = 3.6;
const TORCH_HEAT_PER_SECOND = 13;
const BALL_RADIUS = 11;
const SNOWBALL_CHILL = 20;
const COUNTER_DRIFT_DISTANCE = 40;
const SHOT_WARNING = 0.75;

function nextGust(time, random) {
  return { at: time + 5.5 + random() * 3.5, direction: random() < 0.5 ? -1 : 1, active: false };
}

export function createWinterClimb(random = Math.random, levelNumber = 1) {
  const level = WINTER_LEVELS[levelNumber - 1] ?? WINTER_LEVELS[0];
  const terrain = createWinterTerrain(random, level);
  return {
    ...terrain,
    level,
    random,
    time: 0,
    status: "playing",
    temperature: 46,
    torchTime: 0,
    jumpBuffer: 0,
    coyoteTime: 0,
    notice: "",
    noticeUntil: 0,
    hitUntil: 0,
    player: { x: terrain.startX, y: terrain.startY, vx: 0, vy: 0, width: PLAYER_WIDTH, height: PLAYER_HEIGHT, facing: 1, grounded: true },
    gust: nextGust(0, random),
    snowDrift: 0,
    shot: { at: level.shotInterval + 0.4, side: 0, followup: false },
    balls: [],
    highPoint: terrain.startY,
  };
}

// The renderer and the snowball launcher must agree on the current view,
// including when the player rotates a phone during a warning.
export function winterCamera(world, { width = 800, height = 500 } = {}) {
  const scale = Math.min(width / 475, height / 280, 1.25) || 1;
  const viewWidth = width / scale;
  const viewHeight = height / scale;
  return {
    scale, width: viewWidth, height: viewHeight,
    x: viewWidth >= world.width ? (world.width - viewWidth) / 2
      : clamp(world.player.x - viewWidth / 2, 0, world.width - viewWidth),
    y: Math.min(Math.max(0, world.player.y - viewHeight * 0.65), world.height - viewHeight),
  };
}

function updateWind(world, dt, jumping) {
  const { gust, level, time, player } = world;
  if (gust.active && time >= gust.at + level.gustSeconds) {
    world.gust = nextGust(time, world.random);
  } else if (!gust.active && time >= gust.at && player.grounded && !jumping) {
    // Start sudden gusts on firm footing. A jump already in progress should
    // not become impossible halfway across a gap.
    const ledge = world.ledges.find(p => p.strength > 0 && !p.brittle && p.y === player.y &&
      player.x + player.width / 2 > p.x && player.x - player.width / 2 < p.x + p.width);
    if (ledge) {
      const offset = player.x - ledge.x;
      const room = gust.direction > 0 ? ledge.width - offset : offset;
      if (room < COUNTER_DRIFT_DISTANCE + 18 && room < ledge.width / 2) gust.direction *= -1;
      gust.at = time;
      gust.active = true;
    }
  }
  const wind = world.gust.active ? world.gust.direction : 0;
  world.snowDrift += wind * 360 * dt;
  return wind;
}

function showNotice(world, text) {
  world.notice = text;
  world.noticeUntil = world.time + 1.8;
}

export function dropWinterTorch(world) {
  if (world.status !== "playing" || world.torchTime <= 0) return false;
  world.torchTime = 0;
  showNotice(world, "Torch dropped");
  return true;
}

function movePlayer(world, dt, input, wind) {
  const { player } = world;
  const direction = Number(Boolean(input.right)) - Number(Boolean(input.left));
  let targetSpeed = direction * RUN_SPEED;
  if (wind) {
    // Even a full counter-steer leaves a small downwind drift.
    const drift = COUNTER_DRIFT_DISTANCE / world.level.gustSeconds;
    const speed = direction === -wind ? drift : direction === wind ? RUN_SPEED + 65 : 100;
    targetSpeed = wind * speed;
    player.vx = wind * Math.max(drift, wind * player.vx);
  }
  const acceleration = player.grounded ? 1850 : 1300;
  player.vx += clamp(targetSpeed - player.vx, -acceleration * dt, acceleration * dt);
  if (direction) player.facing = direction;

  world.jumpBuffer = input.jump ? 0.14 : Math.max(0, world.jumpBuffer - dt);
  world.coyoteTime = player.grounded ? 0.1 : Math.max(0, world.coyoteTime - dt);
  if (world.jumpBuffer > 0 && world.coyoteTime > 0) {
    player.vy = -JUMP_SPEED;
    world.jumpBuffer = 0;
    world.coyoteTime = 0;
  }

  // Resolve each axis against the full slab. Sliding up an outside edge is
  // legal, but the player must clear the lip before moving onto its top.
  const half = player.width / 2;
  const oldX = player.x;
  const oldY = player.y;
  let x = clamp(oldX + player.vx * dt, half, world.width - half);
  for (const ledge of world.ledges) {
    if (ledge.strength <= 0 || oldY <= ledge.y || oldY - player.height >= ledge.y + ledge.depth) continue;
    if (oldX + half <= ledge.x && x + half > ledge.x) {
      x = ledge.x - half;
      player.vx = 0;
    } else if (oldX - half >= ledge.x + ledge.width && x - half < ledge.x + ledge.width) {
      x = ledge.x + ledge.width + half;
      player.vx = 0;
    }
  }
  player.x = x;
  player.vy += GRAVITY * dt;
  let y = oldY + player.vy * dt;
  player.grounded = false;
  for (const ledge of world.ledges) {
    if (ledge.strength <= 0 || x + half <= ledge.x || x - half >= ledge.x + ledge.width) continue;
    const bottom = ledge.y + ledge.depth;
    if (oldY <= ledge.y && y >= ledge.y) {
      y = ledge.y;
      player.vy = 0;
      player.grounded = true;
    } else if (oldY - player.height >= bottom && y - player.height <= bottom) {
      y = bottom + player.height;
      player.vy = 0;
    }
  }
  player.y = y;
  world.highPoint = Math.min(world.highPoint, player.y);
}

function updateTemperature(world, dt, wind) {
  const { player } = world;
  const wasLit = world.torchTime > 0;
  const torchSeconds = Math.min(world.torchTime, dt);
  const cooling = COOLING_PER_SECOND + (wind ? world.level.windChill ?? 0 : 0);
  world.temperature += TORCH_HEAT_PER_SECOND * torchSeconds - cooling * dt;
  world.torchTime -= torchSeconds;
  if (world.torchTime < 1e-8) world.torchTime = 0;
  if (wasLit && !world.torchTime) showNotice(world, "Torch burned out");

  if (world.torchTime === 0) {
    const torch = world.torches.find(item => !item.collected &&
      Math.abs(item.x - player.x) <= 23 && Math.abs(item.y - player.y) <= 15);
    if (torch) {
      torch.collected = true;
      world.torchTime = world.level.torchSeconds;
      showNotice(world, "Torch lit · drop it if you get too warm");
    }
  }
}

function meltIce(world, dt) {
  const { player, temperature } = world;
  const warmth = clamp((temperature - 30) / 70, 0, 1);
  for (const ledge of world.ledges) {
    if (!ledge.ice || ledge.permanent || ledge.strength === 0) continue;
    const onIce = player.grounded && player.y === ledge.y &&
      player.x + player.width / 2 > ledge.x && player.x - player.width / 2 < ledge.x + ledge.width;
    if (onIce && ledge.brittle && ledge.crackLeft == null) {
      ledge.crackLeft = world.level.crackSeconds;
      ledge.crackX = clamp(player.x - ledge.x, 10, ledge.width - 10);
    }
    // Once a fracture starts it keeps spreading even after the player jumps away.
    if (ledge.crackLeft != null) {
      ledge.crackLeft = Math.max(0, ledge.crackLeft - dt);
      if (ledge.crackLeft < 1e-8) ledge.strength = 0;
    }
    const verticalDistance = Math.abs(player.y - ledge.y);
    if (verticalDistance <= 88 && player.x >= ledge.x - 52 && player.x <= ledge.x + ledge.width + 52) {
      const heatTransfer = warmth * warmth * 0.68 * (1 - verticalDistance / 108);
      ledge.strength = Math.max(0, ledge.strength - (heatTransfer + (onIce ? 0.07 : 0)) * dt);
    }
    if (ledge.strength > 0) continue;
    world.torches = world.torches.filter(torch => torch.ledge !== ledge);
    if (onIce) {
      player.grounded = false;
      world.coyoteTime = 0.1;
      if (!ledge.brittle) showNotice(world, "The ice gave way");
    }
  }
}

export function snowballOrigin(world, camera) {
  const x = world.shot.side < 0 ? camera.x - 36 : camera.x + camera.width + 36;
  return { x, y: world.player.y - world.player.height };
}

function launchSnowball(world, viewport) {
  const { shot, time, player, random } = world;
  if (time < shot.at - SHOT_WARNING) return;
  const camera = winterCamera(world, viewport);
  if (!shot.side) {
    // Don't launch from the near edge when the player is against a world boundary.
    const offset = player.x - camera.x;
    shot.side = offset < 165 ? 1 : camera.width - offset < 165 ? -1 : random() < 0.5 ? -1 : 1;
  }
  if (time < shot.at) return;
  const { x, y } = snowballOrigin(world, camera);
  // Lead a moving climber at release, then leave the trajectory ballistic.
  const flight = clamp(Math.abs(player.x - x) / 445, 0.67, 1.38) * (0.94 + random() * 0.12);
  const lead = flight * 0.78;
  const targetX = clamp(player.x + player.vx * lead, 0, world.width);
  const targetY = player.y - player.height * 0.61 + clamp(player.vy * 0.09, -25, 18);
  // Cap the arc on wide screens so it keeps the same clearance under overhead ice.
  const gravity = Math.min(350, 240 / (flight * flight));
  world.balls.push({
    x, y, vx: (targetX - x) / flight,
    vy: (targetY - y) / flight - gravity * flight / 2,
    gravity, life: flight + 1.5,
  });
  const followup = Boolean(world.level.volleys && !shot.followup);
  const delay = followup ? 1.1 : world.level.shotInterval + (random() - 0.5) * 0.6;
  world.shot = { at: time + delay, side: 0, followup };
}

function updateSnowballs(world, dt) {
  const { player } = world;
  world.balls = world.balls.filter(ball => {
    const oldY = ball.y;
    ball.life -= dt;
    ball.vy += ball.gravity * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.life <= 0 || ball.y > world.height) return false;

    const nearX = clamp(ball.x, player.x - player.width / 2, player.x + player.width / 2);
    const nearY = clamp(ball.y, player.y - player.height, player.y);
    if (Math.hypot(ball.x - nearX, ball.y - nearY) <= BALL_RADIUS) {
      if (world.time >= world.hitUntil) {
        world.temperature -= SNOWBALL_CHILL;
        world.hitUntil = world.time + 0.7;
        showNotice(world, `Snowball hit · −${SNOWBALL_CHILL} heat`);
      }
      return false;
    }

    return !world.ledges.some(ledge => ledge.strength > 0 &&
      ball.x >= ledge.x && ball.x <= ledge.x + ledge.width &&
      oldY + BALL_RADIUS <= ledge.y && ball.y + BALL_RADIUS >= ledge.y);
  });
}

export function stepWinterClimb(world, dt, input = {}, viewport) {
  if (world.status !== "playing" || !Number.isFinite(dt) || dt <= 0) return;
  // Bound a stalled frame so physics never jumps through a ledge.
  const seconds = Math.min(dt, 1 / 30);
  world.time += seconds;
  const wind = updateWind(world, seconds, input.jump || world.jumpBuffer > 0);
  movePlayer(world, seconds, input, wind);
  updateTemperature(world, seconds, wind);
  meltIce(world, seconds);
  updateSnowballs(world, seconds);
  launchSnowball(world, viewport);

  world.temperature = clamp(world.temperature, 0, 100);
  if (world.temperature === 0) world.status = "frozen";
  else if (world.temperature === 100) world.status = "overheated";
  else if (world.player.y > world.height + 45) world.status = "fell";
  else if (world.player.grounded && world.player.y === world.shelter.y &&
      Math.abs(world.player.x - world.shelter.x) < 23) world.status = "sheltered";
}

export function readWinterClimb(world) {
  return {
    level: world.level,
    time: world.time,
    temperature: Math.round(world.temperature),
    torchTime: world.torchTime,
    status: world.status,
    progress: clamp((world.startY - world.highPoint) / (world.startY - world.shelter.y), 0, 1),
    gustDirection: world.gust.active ? world.gust.direction : 0,
    gustActive: Boolean(world.gust.active),
    notice: world.time < world.noticeUntil ? world.notice : "",
  };
}
