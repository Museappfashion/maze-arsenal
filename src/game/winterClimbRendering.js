import { clamp } from "../utils/math.js";
import { snowballOrigin, winterCamera } from "./winterClimb.js";

function shape(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, width, height, camera, world) {
  const { time, snowDrift, gust } = world;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#08162e");
  sky.addColorStop(0.66, "#1a4360");
  sky.addColorStop(1, "#326578");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const moonX = width * 0.75 - camera.x * 0.024;
  const moonY = height * 0.2;
  const moonlight = ctx.createRadialGradient(moonX, moonY, 9, moonX, moonY, 74);
  moonlight.addColorStop(0, "#b5f1ff50");
  moonlight.addColorStop(1, "#b5f1ff00");
  circle(ctx, moonX, moonY, 74, moonlight);
  circle(ctx, moonX, moonY, clamp(height * 0.074, 13, 26), "#e0f5ff");

  for (let index = 0; index < 42; index++) {
    const x = (index * 173.3) % width;
    const y = (index * 29.73) % (height * 0.52);
    circle(ctx, x, y, index % 5 ? 0.55 : 1.15, index % 3 ? "#d9eeff78" : "#ffffffb0");
  }

  for (let index = -1; index < Math.ceil(width / 168) + 1; index++) {
    const x = index * 168 - ((camera.x * 0.12) % 168);
    const summit = height * (0.43 + ((index + 7) % 4) * 0.055);
    shape(ctx, [[x - 180, height], [x + 72, summit], [x + 280, height]], "#285472");
    shape(ctx, [[x + 26, summit + 47], [x + 72, summit], [x + 115, summit + 45],
      [x + 91, summit + 36], [x + 77, summit + 47], [x + 62, summit + 32]], "#6895aa");
  }

  for (let index = -1; index < Math.ceil(width / 52) + 1; index++) {
    const x = index * 52 - ((camera.x * 0.28) % 52);
    const baseY = height + 9;
    const treeHeight = height * (0.16 + ((index + 11) % 5) * 0.034);
    for (let branch = 0; branch < 3; branch++) {
      const tip = baseY - treeHeight + branch * treeHeight * 0.23;
      const spread = 15 + branch * 6;
      shape(ctx, [[x, tip], [x + spread, tip + treeHeight * 0.55],
        [x - spread, tip + treeHeight * 0.55]], "#102d46");
    }
  }

  const wind = time >= gust.at ? gust.direction : 0;
  const span = width + 100;
  ctx.strokeStyle = "#c6f0ff80";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let index = 0; index < 78; index++) {
    const depth = 0.7 + (index % 5) * 0.14;
    const offset = index * 103.7 + (time * 12 + snowDrift) * depth - camera.x * 0.04;
    const x = ((offset % span) + span) % span - 50;
    const y = (index * 57.9 + time * (22 + index % 13)) % height;
    if (wind && index % 3 === 0) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - wind * 24, y - 5, x - wind * 52 * depth, y - 3);
    } else {
      ctx.moveTo(x + depth, y);
      ctx.arc(x, y, depth, 0, Math.PI * 2);
    }
  }
  ctx.stroke();
}

function drawLedge(ctx, ledge, time) {
  const { x, y, width, ice, strength } = ledge;
  if (!ice) {
    shape(ctx, [[x, y], [x + width, y], [x + width - 9, y + 27],
      [x + width * 0.63, y + 37], [x + width * 0.22, y + 30],
      [x + 9, y + 24]], "#10283e");
    ctx.fillStyle = "#395d75";
    ctx.fillRect(x + 4, y + 4, width - 8, 9);
    ctx.fillStyle = "#e0f6fc";
    ctx.fillRect(x, y, width, 6);
    return;
  }

  const thickness = 6 + strength * 13;
  const iceColor = ctx.createLinearGradient(0, y, 0, y + thickness + 29);
  iceColor.addColorStop(0, "#9ce6fd");
  iceColor.addColorStop(0.38, "#419fbc");
  iceColor.addColorStop(1, "#1f557b");
  ctx.fillStyle = iceColor;
  ctx.fillRect(x, y, width, thickness);
  const count = Math.floor(width / 20);
  for (let i = 0; i < count; i++) {
    const baseX = x + i * width / count;
    const length = (12 + (i * 19) % 27) * strength;
    shape(ctx, [[baseX, y + thickness - 2], [baseX + 17, y + thickness - 2],
      [baseX + 6 + i % 4, y + thickness + length]], i % 2 ? "#498faf" : "#82d6eb");
    if (strength < 0.65 && i % 3 === 1) {
      const drop = (time * 52 + i * 11) % 36;
      circle(ctx, baseX + 8, y + thickness + length + drop, 1.5, "#90e5f2");
    }
  }
  ctx.fillStyle = "#e1fbff";
  ctx.fillRect(x, y, width, 4);

  if (strength < 0.58) {
    ctx.strokeStyle = "#125674";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 26; i < width - 10; i += 31) {
      ctx.moveTo(x + i, y + 2);
      ctx.lineTo(x + i - 5, y + 8);
      ctx.lineTo(x + i + 2, y + 12);
    }
    ctx.stroke();
  }
}

function drawTorch(ctx, x, y, time) {
  const flame = 3 * Math.sin(time * 17 + x);
  const glow = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, 42);
  glow.addColorStop(0, "#ffc56b74");
  glow.addColorStop(1, "#ffc56b00");
  circle(ctx, x, y - 18, 42, glow);
  ctx.fillStyle = "#8b5c37";
  ctx.fillRect(x - 2, y - 17, 4, 18);
  shape(ctx, [[x - 8, y - 22], [x + 1, y - 40 + flame], [x + 8, y - 24],
    [x + 5, y - 16], [x - 4, y - 16]], "#ff9d43");
  shape(ctx, [[x - 4, y - 21], [x + 1, y - 32 + flame], [x + 4, y - 22],
    [x + 1, y - 17]], "#fff6b8");
}

function drawShelter(ctx, { x, y }) {
  const glow = ctx.createRadialGradient(x, y - 25, 8, x, y - 25, 89);
  glow.addColorStop(0, "#ffcd844b");
  glow.addColorStop(1, "#ffcd8400");
  circle(ctx, x, y - 24, 89, glow);
  ctx.fillStyle = "#754e40";
  ctx.fillRect(x - 47, y - 68, 94, 68);
  ctx.fillStyle = "#ad7555";
  for (let i = 1; i < 6; i++) ctx.fillRect(x - 46, y - i * 11, 92, 2);
  shape(ctx, [[x - 61, y - 63], [x, y - 108], [x + 61, y - 63]], "#c6e6ee");
  shape(ctx, [[x - 51, y - 63], [x, y - 98], [x + 51, y - 63]], "#3d3545");
  ctx.fillStyle = "#402c36";
  ctx.fillRect(x - 14, y - 43, 28, 43);
  ctx.fillStyle = "#ffe2a6";
  ctx.fillRect(x - 11, y - 40, 22, 40);
  ctx.fillRect(x + 24, y - 49, 14, 15);
  ctx.fillRect(x - 38, y - 49, 14, 15);
}

function drawSnowballWarning(ctx, world, camera) {
  const { side, at } = world.shot;
  if (!side) return;
  const { y } = snowballOrigin(world, camera);
  // Face in from the same edge the shot will cross, at a readable size on phones.
  const size = Math.max(1, 1 / camera.scale);
  const x = camera.x + (side < 0 ? 0 : camera.width) - side * 21 * size;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-side * size, size);
  circle(ctx, 0, 0, 16 + 2 * Math.sin((at - world.time) * 16), "#ffb56a60");
  circle(ctx, 0, 0, 14, "#ffc27d");
  circle(ctx, 0, 0, 12, "#182f4a");
  circle(ctx, -1, 0, 7, "#b2eefa");
  circle(ctx, -3, -2, 3, "#ffffff");
  shape(ctx, [[16, -7], [25, 0], [16, 7], [19, 0]], "#ffcf90");
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const { player, time, torchTime, hitUntil } = world;
  const stride = player.grounded ? Math.sin(time * 24) * Math.min(7, Math.abs(player.vx) / 24) : 5;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.facing, 1);
  if (time < hitUntil && Math.floor(time * 30) % 2) ctx.globalAlpha = 0.66;
  ctx.strokeStyle = "#172339";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -13);
  ctx.lineTo(-5 + stride, -3);
  ctx.moveTo(4, -13);
  ctx.lineTo(5 - stride, -3);
  ctx.stroke();
  shape(ctx, [[-9, -32], [9, -32], [12, -13], [-11, -13]], "#dc825e");
  shape(ctx, [[-9, -28], [-18 - stride, -28], [-14 - stride, -33], [8, -33],
    [9, -27]], "#ffb770");
  circle(ctx, 2, -36, 8, "#f4c5a3");
  shape(ctx, [[-7, -36], [-5, -45], [6, -46], [11, -39], [11, -36]], "#b95d57");
  circle(ctx, 6, -36, 1.3, "#152539");
  ctx.restore();
  if (torchTime > 0) drawTorch(ctx, player.x + player.facing * 16, player.y - 15, time);
}

export function drawWinterClimb(ctx, world, width, height) {
  const camera = winterCamera(world, { width, height });
  const { width: viewWidth, height: viewHeight, scale } = camera;
  const visible = (x, y, size = 110) => x + size >= camera.x && x - size <= camera.x + viewWidth &&
    y + size >= camera.y && y - size <= camera.y + viewHeight;

  drawSky(ctx, width, height, camera, world);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-camera.x, -camera.y);
  for (const ledge of world.ledges) {
    if (ledge.strength > 0 && visible(ledge.x + ledge.width / 2, ledge.y, ledge.width / 2 + 50)) drawLedge(ctx, ledge, world.time);
  }
  if (visible(world.shelter.x, world.shelter.y, 135)) drawShelter(ctx, world.shelter);
  for (const torch of world.torches) {
    if (!torch.collected && visible(torch.x, torch.y)) drawTorch(ctx, torch.x, torch.y - 4, world.time);
  }
  for (const ball of world.balls) {
    circle(ctx, ball.x - ball.vx * 0.06, ball.y - ball.vy * 0.06, 6, "#91d9ff65");
    circle(ctx, ball.x, ball.y, 11, "#b2eefa");
    circle(ctx, ball.x - 3, ball.y - 3, 4, "#f1fcff");
  }
  drawPlayer(ctx, world);
  drawSnowballWarning(ctx, world, camera);
  ctx.restore();
}
