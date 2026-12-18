import { clamp } from "../utils/math.js";

export const RUN_SPEED = 225;

export function endWinterBoost(world) {
  if (!world.boostUntil) return;
  // Count five seconds of active play after a burst ends, even if interrupted.
  world.boostReadyAt = Math.min(world.time, world.boostUntil) + 5;
  world.boostUntil = 0;
}

export function updateBoost(world, input, direction) {
  if (world.level.boots !== "speedy") return false;
  if (!input.down) world.boostUsed = false;
  const reversed = world.boostDirection * direction < 0;
  if (world.boostUntil > 0 && (world.time + 1e-8 >= world.boostUntil || reversed)) {
    endWinterBoost(world);
    world.player.vx = clamp(world.player.vx, -RUN_SPEED, RUN_SPEED);
    if (reversed) {
      world.boostUsed = Boolean(input.down);
      return false;
    }
  }
  // One activation per Down press, with either order of the two inputs.
  if (input.down && !world.boostUsed && (direction || input.jump || input.jumpHeld)) {
    world.boostUsed = true;
    if (!world.boostUntil && world.time + 1e-8 >= world.boostReadyAt) {
      world.boostDirection = direction || Math.sign(world.player.vx);
      world.boostUntil = world.time + 2;
      world.player.vx = world.player.vx * direction < 0 ? 0 : world.player.vx * 2;
    }
  }
  // A jump straight up leaves the first horizontal direction open.
  if (world.boostUntil && !world.boostDirection) world.boostDirection = direction;
  return world.boostUntil > 0;
}
