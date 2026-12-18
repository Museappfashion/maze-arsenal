import { endWinterBoost } from "./winterBoots.js";

const CHILL = 20;
const STUN = 2;

export function nextAvalanche(time, random) {
  return time + 11 + random() * 6;
}

function release(world, camera) {
  const visibleLeft = Math.max(0, camera.x);
  const visibleRight = Math.min(world.width, camera.x + camera.width);
  const span = visibleRight - visibleLeft;
  const width = span * (0.4 + world.random() * 0.16);
  // Favor either side of the visible slope, leaving a lane to escape.
  const margin = span * world.random() * 0.09;
  const left = world.random() < 0.5 ? visibleLeft + margin : visibleRight - width - margin;
  return {
    y: camera.y - 4,
    speed: camera.height * 0.39,
    spans: [{ left, right: left + width }],
    hit: false,
  };
}

function deposit(ledge, left, right) {
  // Merge overlapping deposits so repeated slides don't accumulate objects.
  const remaining = [];
  for (const patch of ledge.snow ?? []) {
    if (patch.right < left || patch.left > right) remaining.push(patch);
    else {
      left = Math.min(left, patch.left);
      right = Math.max(right, patch.right);
    }
  }
  ledge.snow = [...remaining, { left, right }];
}

function strike(world) {
  world.avalanche.hit = true;
  world.temperature -= CHILL;
  world.stunUntil = world.time + STUN;
  world.hitUntil = world.stunUntil;
  world.torchTime = 0;
  world.jumpBuffer = 0;
  endWinterBoost(world);
  world.player.vx = 0;
  world.player.vy = Math.max(0, world.player.vy);
  world.notice = `Avalanche · −${CHILL} heat`;
  world.noticeUntil = world.stunUntil;
}

export function updateAvalanche(world, dt, camera) {
  if (!world.avalanche && world.time >= world.avalancheAt && world.player.grounded && !world.gust.active) {
    world.avalanche = release(world, camera);
  }
  const slide = world.avalanche;
  if (!slide) return;
  const { player } = world;
  const before = slide.y;
  slide.speed += 95 * dt;
  slide.y += slide.speed * dt;

  // Sweep from top to bottom. Only the snow directly above a ledge stops.
  // A climber underneath an overhang is safe from that part of the slide.
  const surfaces = world.ledges.filter(p => p.strength > 0 && before < p.y && slide.y >= p.y);
  if (!slide.hit && before <= player.y && slide.y >= player.y - player.height) {
    surfaces.push({ y: player.y - player.height, player: true });
  }
  surfaces.sort((a, b) => a.y - b.y);
  for (const surface of surfaces) {
    if (surface.player) {
      if (slide.spans.some(s => s.left < player.x + player.width / 2 && s.right > player.x - player.width / 2)) {
        strike(world);
      }
      continue;
    }
    const falling = [];
    for (const span of slide.spans) {
      const left = Math.max(span.left, surface.x);
      const right = Math.min(span.right, surface.x + surface.width);
      if (left >= right) falling.push(span);
      else {
        deposit(surface, left, right);
        if (span.left < left) falling.push({ left: span.left, right: left });
        if (span.right > right) falling.push({ left: right, right: span.right });
      }
    }
    slide.spans = falling;
  }
  if (!slide.spans.length || slide.y > camera.y + camera.height + 120) {
    world.avalanche = null;
    world.avalancheAt = nextAvalanche(world.time, world.random);
  }
}
