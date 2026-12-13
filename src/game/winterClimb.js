import { clamp } from "../utils/math.js";

const WIDTH = 1520;
const HEIGHT = 1120;
const START_Y = 1040;
const PLAYER_WIDTH = 28;
const PLAYER_HEIGHT = 38;
const GRAVITY = 1140;
const JUMP_SPEED = 506;
const RUN_SPEED = 225;
const TORCH_SECONDS = 5;
const COOLING_PER_SECOND = 2.3;
const TORCH_HEAT_PER_SECOND = 13;
const BALL_RADIUS = 11;
const BALL_GRAVITY = 350;
const AIM_SECONDS = 0.72;

// The route rises to the right, then switches back toward the shelter.
const LEDGES = [
  [0, START_Y, 364, false],
  [262, 952, 172, true],
  [474, 874, 146, true],
  [664, 796, 164, false],
  [868, 712, 142, true],
  [1042, 628, 138, false],
  [1210, 548, 155, true],
  [1058, 466, 129, true],
  [872, 388, 152, false],
  [698, 306, 141, true],
  [538, 222, 126, true],
  [382, 140, 128, false],
  [178, 140, 174, false],
];

export function createWinterClimb() {
  return {
    width: WIDTH,
    height: HEIGHT,
    time: 0,
    status: "playing",
    temperature: 46,
    torchTime: 0,
    jumpBuffer: 0,
    coyoteTime: 0,
    notice: "",
    noticeUntil: 0,
    hitUntil: 0,
    player: { x: 106, y: START_Y, vx: 0, vy: 0, width: PLAYER_WIDTH, height: PLAYER_HEIGHT, facing: 1, grounded: true },
    ledges: LEDGES.map(([x, y, width, ice]) => ({ x, y, width, ice, strength: 1 })),
    torches: [
      { x: 336, y: 952 },
      { x: 954, y: 712 },
      { x: 927, y: 388 },
    ],
    throwers: [
      { x: 769, y: 796, readyAt: 1.6, interval: 3.2 },
      { x: 1129, y: 628, readyAt: 2.5, interval: 3.5 },
      { x: 979, y: 388, readyAt: 3.4, interval: 3.1 },
      { x: 448, y: 140, readyAt: 4.4, interval: 3.4 },
    ].map(thrower => ({ ...thrower, releaseAt: 0, target: null })),
    balls: [],
    shelter: { x: 254, y: 140 },
    highPoint: START_Y,
  };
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

function movePlayer(world, dt, input) {
  const { player } = world;
  const direction = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const targetSpeed = direction * RUN_SPEED;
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
    if (onIce && ledge.strength === 0) {
      player.grounded = false;
      world.coyoteTime = 0.1;
      showNotice(world, "The ice gave way");
    }
  }
}

function throwIceBalls(world) {
  const { player } = world;
  for (const thrower of world.throwers) {
    const y = thrower.y - 39;
    if (thrower.target) {
      if (world.time < thrower.releaseAt) continue;
      const { x: targetX, y: targetY } = thrower.target;
      const x = thrower.x + Math.sign(targetX - thrower.x) * 19;
      const flight = clamp(Math.hypot(targetX - x, targetY - y) / 345, 0.3, 1);
      world.balls.push({
        x, y, vx: (targetX - x) / flight,
        vy: (targetY - y - BALL_GRAVITY * flight ** 2 / 2) / flight,
        life: 2.5,
      });
      thrower.target = null;
      thrower.readyAt = world.time + thrower.interval;
      continue;
    }

    const targetY = player.y - player.height / 2;
    if (world.time < thrower.readyAt || Math.abs(targetY - y) > 200 ||
        Math.hypot(player.x - thrower.x, targetY - y) > 345) continue;
    thrower.target = { x: clamp(player.x + 0.18 * player.vx, 0, world.width), y: targetY };
    thrower.releaseAt = world.time + AIM_SECONDS;
  }
}

function updateIceBalls(world, dt) {
  const { player } = world;
  world.balls = world.balls.filter(ball => {
    const oldY = ball.y;
    ball.life -= dt;
    ball.vy += BALL_GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.life <= 0 || ball.x < -30 || ball.x > world.width + 30 || ball.y > world.height) return false;

    const nearX = clamp(ball.x, player.x - player.width / 2, player.x + player.width / 2);
    const nearY = clamp(ball.y, player.y - player.height, player.y);
    if (Math.hypot(ball.x - nearX, ball.y - nearY) <= BALL_RADIUS) {
      if (world.time >= world.hitUntil) {
        world.temperature -= 13;
        world.hitUntil = world.time + 0.7;
        showNotice(world, "Ice ball hit · temperature dropped");
      }
      return false;
    }

    return !world.ledges.some(ledge => ledge.strength > 0 &&
      ball.x >= ledge.x && ball.x <= ledge.x + ledge.width &&
      oldY + BALL_RADIUS <= ledge.y && ball.y + BALL_RADIUS >= ledge.y);
  });
}

export function stepWinterClimb(world, dt, input = {}) {
  if (world.status !== "playing" || !Number.isFinite(dt) || dt <= 0) return;
  // Bound a stalled frame so physics never jumps through a ledge.
  const seconds = Math.min(dt, 1 / 30);
  world.time += seconds;
  movePlayer(world, seconds, input);
  updateTemperature(world, seconds);
  meltIce(world, seconds);
  throwIceBalls(world);
  updateIceBalls(world, seconds);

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
    progress: clamp((START_Y - world.highPoint) / (START_Y - world.shelter.y), 0, 1),
    notice: world.time < world.noticeUntil ? world.notice : "",
  };
}
