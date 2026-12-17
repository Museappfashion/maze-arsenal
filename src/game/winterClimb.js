import { clamp } from "../utils/math.js";
import { createWinterTerrain } from "./winterTerrain.js";

const PLAYER_WIDTH = 28;
const PLAYER_HEIGHT = 38;
const GRAVITY = 1140;
const JUMP_SPEED = 506;
const RUN_SPEED = 225;
export const TORCH_SECONDS = 3;
const COOLING_PER_SECOND = 3.6;
const TORCH_HEAT_PER_SECOND = 13;
const BALL_RADIUS = 11;
const SNOWBALL_CHILL = 20;
const GUST_WARNING = 1.1;
const GUST_DURATION = 1.15;
const GUST_DRIFT = 20;
const SHOT_WARNING = 0.75;

function nextGust(time, random) {
  return { at: time + 5.5 + random() * 3.5, direction: random() < 0.5 ? -1 : 1 };
}

export function createWinterClimb(random = Math.random) {
  const terrain = createWinterTerrain(random);
  return {
    ...terrain,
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
    shot: { at: 3.4, side: 0 },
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

function updateWind(world, dt) {
  if (world.time >= world.gust.at + GUST_DURATION) world.gust = nextGust(world.time, world.random);
  const wind = world.time >= world.gust.at ? world.gust.direction : 0;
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
    const speed = direction === -wind ? GUST_DRIFT : direction === wind ? RUN_SPEED + 65 : 100;
    targetSpeed = wind * speed;
    player.vx = wind * Math.max(GUST_DRIFT, wind * player.vx);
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

  const oldY = player.y;
  const half = player.width / 2;
  player.x = clamp(player.x + player.vx * dt, half, world.width - half);
  player.vy += GRAVITY * dt;
  player.y += player.vy * dt;
  player.grounded = false;

  if (player.vy > 0) {
    let landing = null;
    for (const ledge of world.ledges) {
      if (ledge.strength <= 0 || oldY > ledge.y || player.y < ledge.y) continue;
      if (player.x + half <= ledge.x || player.x - half >= ledge.x + ledge.width) continue;
      if (!landing || ledge.y < landing.y) landing = ledge;
    }
    if (landing) {
      player.y = landing.y;
      player.vy = 0;
      player.grounded = true;
    }
  }
  world.highPoint = Math.min(world.highPoint, player.y);
}

function updateTemperature(world, dt) {
  const { player } = world;
  const wasLit = world.torchTime > 0;
  const torchSeconds = Math.min(world.torchTime, dt);
  world.temperature += TORCH_HEAT_PER_SECOND * torchSeconds - COOLING_PER_SECOND * dt;
  world.torchTime -= torchSeconds;
  if (world.torchTime < 1e-8) world.torchTime = 0;
  if (wasLit && !world.torchTime) showNotice(world, "Torch burned out");

  if (world.torchTime === 0) {
    const torch = world.torches.find(item => !item.collected &&
      Math.abs(item.x - player.x) <= 23 && Math.abs(item.y - player.y) <= 15);
    if (torch) {
      torch.collected = true;
      world.torchTime = TORCH_SECONDS;
      showNotice(world, "Torch lit · drop it if you get too warm");
    }
  }
}

function meltIce(world, dt) {
  const { player, temperature } = world;
  const warmth = clamp((temperature - 30) / 70, 0, 1);
  for (const ledge of world.ledges) {
    if (!ledge.ice || ledge.strength === 0) continue;
    if (player.x < ledge.x - 52 || player.x > ledge.x + ledge.width + 52) continue;
    const verticalDistance = Math.abs(player.y - ledge.y);
    if (verticalDistance > 88) continue;
    const onIce = player.grounded && player.y === ledge.y;
    const heatTransfer = warmth * warmth * 0.68 * (1 - verticalDistance / 108);
    const meltRate = heatTransfer + (onIce ? 0.07 : 0);
    ledge.strength = Math.max(0, ledge.strength - meltRate * dt);
    if (ledge.strength > 0) continue;
    world.torches = world.torches.filter(torch => torch.ledge !== ledge);
    if (onIce) {
      player.grounded = false;
      world.coyoteTime = 0.1;
      showNotice(world, "The ice gave way");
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
  const targetX = player.x + player.vx * 0.15;
  const targetY = player.y - player.height / 2;
  const flight = clamp(Math.abs(targetX - x) / 405, 0.76, 1.55);
  // Cap the arc on wide screens so it keeps the same clearance under overhead ice.
  const gravity = Math.min(350, 240 / (flight * flight));
  world.balls.push({
    x, y, vx: (targetX - x) / flight,
    vy: (targetY - y) / flight - gravity * flight / 2,
    gravity, life: flight + 1.5,
  });
  world.shot = { at: time + 3.1 + random() * 1.6, side: 0 };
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
  const wind = updateWind(world, seconds);
  movePlayer(world, seconds, input, wind);
  updateTemperature(world, seconds);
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
    time: world.time,
    temperature: Math.round(world.temperature),
    torchTime: world.torchTime,
    status: world.status,
    progress: clamp((world.startY - world.highPoint) / (world.startY - world.shelter.y), 0, 1),
    gustDirection: world.time >= world.gust.at - GUST_WARNING ? world.gust.direction : 0,
    gustActive: world.time >= world.gust.at,
    notice: world.time < world.noticeUntil ? world.notice : "",
  };
}
