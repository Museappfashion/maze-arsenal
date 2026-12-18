import { clamp } from "../utils/math.js";
import { winterCamera } from "./winterClimb.js";

// The climb goes from blue twilight through a violet sunset to polar night.
// Each row gives the sky, horizon, distant ridge and snowcap colors.
const WINTER_SKIES = [
  ["#08162e", "#285c76", "#285472", "#6895aa"],
  ["#0c1d39", "#386f88", "#2b5974", "#7cacc1"],
  ["#171b43", "#526f9c", "#36557c", "#859cc6"],
  ["#22193f", "#866b94", "#4c537a", "#ad9bbb"],
  ["#301d46", "#b67686", "#5c486c", "#d4a7ae"],
  ["#1b163e", "#775885", "#443d6a", "#a48cbd"],
  ["#0f1336", "#46568a", "#303e70", "#7d8fbe"],
  ["#071831", "#28637e", "#224564", "#6596ad"],
  ["#07172d", "#24616a", "#1c4256", "#63939e"],
  ["#070f24", "#2f456e", "#1e3555", "#7584a9"],
];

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

function drawAurora(ctx, width, height, time, level) {
  const sway = Math.sin(time * 0.2) * height * 0.028;
  const glow = ctx.createLinearGradient(0, 0, 0, height * 0.46);
  glow.addColorStop(0, "#8084fb00");
  glow.addColorStop(0.5, "#7ae8df21");
  glow.addColorStop(1, "#77fed200");
  ctx.beginPath();
  ctx.moveTo(0, height * 0.33);
  ctx.bezierCurveTo(width * 0.29, height * 0.03 + sway, width * 0.47, height * 0.49, width, height * 0.11 - sway);
  ctx.lineTo(width, 0);
  ctx.lineTo(0, 0);
  ctx.fillStyle = glow;
  ctx.fill();
  if (level >= 9) {
    ctx.beginPath();
    ctx.moveTo(0, height * 0.38 + sway);
    ctx.bezierCurveTo(width * 0.42, height * 0.5, width * 0.62, height * 0.09 - sway, width, height * 0.23);
    ctx.lineTo(width, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
  }
}

function drawSky(ctx, width, height, camera, world) {
  const { time, snowDrift, gust } = world;
  const level = world.level?.number ?? 1;
  const [zenith, horizon, ridge, snowcap] = WINTER_SKIES[level - 1];
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, zenith);
  sky.addColorStop(0.82, horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (level >= 7) drawAurora(ctx, width, height, time, level);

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
    shape(ctx, [[x - 180, height], [x + 72, summit], [x + 280, height]], ridge);
    shape(ctx, [[x + 72, summit], [x + 280, height], [x + 117, height],
      [x + 66, summit + 62], [x + 81, summit + 41]], "#05163035");
    shape(ctx, [[x + 26, summit + 47], [x + 72, summit], [x + 115, summit + 45],
      [x + 91, summit + 36], [x + 77, summit + 47], [x + 62, summit + 32]], snowcap);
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

  const wind = gust.active ? gust.direction : 0;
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

// Grow connected fissures away from the impact. The geometry stays fixed
// between frames so the cracks spread without flickering.
function drawFractures(ctx, ledge, damage) {
  const { x, y, width, depth, crackX = width / 2 } = ledge;
  const reach = damage * (width + 8);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, depth);
  ctx.clip();
  ctx.translate(x + crackX, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-4, 6);
  ctx.lineTo(2, 10);
  ctx.lineTo(-3, depth);
  for (const sign of [-1, 1]) {
    let dx = 0;
    let dy = 8;
    ctx.moveTo(-1, dy);
    for (let i = 0; dx < reach; i++) {
      const step = 7 + (i * 7 + x) % 8;
      const fraction = Math.min(1, (reach - dx) / step);
      const endY = i % 2 ? 11 + (i + x) % 4 : 3 + (i + y) % 4;
      dx += fraction * step;
      dy += (endY - dy) * fraction;
      ctx.lineTo(sign * dx, dy);
      const branch = clamp((reach - dx) / 14, 0, 1);
      if (branch > 0) {
        const tip = i % 2 ? depth : 0;
        ctx.lineTo(sign * (dx + 4 * branch), dy + (tip - dy) * branch);
        ctx.moveTo(sign * dx, dy);
      }
    }
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#efffffbb";
  ctx.lineWidth = 2.8 + damage * 2;
  ctx.stroke();
  ctx.strokeStyle = "#12294c";
  ctx.lineWidth = 1.1 + damage * 2;
  ctx.stroke();
  ctx.restore();
}

function drawLedge(ctx, ledge, world) {
  const { x, y, width, permanent, strength, brittle, crackLeft, depth = 16 } = ledge;
  const { time } = world;
  const bottom = y + depth;
  const iceColor = ctx.createLinearGradient(0, y, 0, bottom);
  iceColor.addColorStop(0, brittle ? "#f2ddff" : permanent ? "#deffff" : "#9ce6fd");
  iceColor.addColorStop(1, brittle ? "#9564d9" : permanent ? "#6395d4" : "#328bab");
  ctx.fillStyle = iceColor;
  ctx.fillRect(x, y, width, depth);
  for (let i = 8; i < width - 19; i += 30) {
    shape(ctx, [[x + i, bottom], [x + i + 8, y + 3], [x + i + 19, y + 3]], "#f5ffff50");
  }
  const count = Math.floor(width / 20);
  for (let i = 0; i < count; i++) {
    const baseX = x + (i + 0.5) * width / count;
    const length = (5 + (i * 7 + x) % 12) * strength;
    const tipColor = brittle ? (i % 2 ? "#966cce" : "#c798f7") : (i % 2 ? "#498faf" : "#82d6eb");
    shape(ctx, [[baseX - 8, bottom - 1], [baseX + 8, bottom - 1],
      [baseX - 2 + i % 4, bottom + length]], tipColor);
    if (strength < 0.65 && i % 3 === 1) {
      const drop = (time * 52 + i * 11) % 36;
      circle(ctx, baseX, bottom + length + drop, 1.5, "#90e5f2");
    }
  }
  ctx.fillStyle = brittle ? "#f8efff" : "#e1fbff";
  ctx.fillRect(x, y, width, 4);

  if (brittle && crackLeft != null) {
    const progress = 1 - crackLeft / world.level.crackSeconds;
    drawFractures(ctx, ledge, 0.08 + 0.92 * progress);
  } else if (strength < 0.58) {
    drawFractures(ctx, ledge, 1 - strength / 0.58);
  }
  for (const { left, right } of ledge.snow ?? []) {
    const w = right - left;
    ctx.fillStyle = "#b6d9ff";
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.quadraticCurveTo(left + w * 0.15, y - 15, left + w * 0.42, y - 10);
    ctx.quadraticCurveTo(right - w * 0.14, y - 18, right, y);
    ctx.fill();
    ctx.fillStyle = "#f6fbff";
    ctx.beginPath();
    ctx.ellipse(left + w / 2, y - 5, w / 2, Math.min(w / 2, 6), 0, 0, 2 * Math.PI);
    ctx.fill();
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

function drawPlayer(ctx, world) {
  const { player, time, torchTime, hitUntil } = world;
  const stride = player.grounded ? Math.sin(time * 24) * Math.min(7, Math.abs(player.vx) / 24) : 5;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.scale(player.facing, 1);
  if (world.boostUntil > time) {
    for (let i = 0; i < 4; i++) {
      const length = 24 + (time * 95 + i * 13) % 30;
      shape(ctx, [[-7, -6 - i * 6], [-length, -5 - i * 6], [-10, -3 - i * 6]], "#8fffeaab");
    }
  }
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
  if (world.level.boots) {
    for (const foot of [-5 + stride, 5 - stride]) {
      ctx.fillStyle = world.level.boots === "speedy" ? "#4ad4c2" : "#efac40";
      ctx.fillRect(foot - 4, -9, 8, 7);
      ctx.fillRect(foot - 4, -5, 12, 5);
      ctx.fillStyle = world.airJump ? "#fff9be" : "#29425c";
      ctx.fillRect(foot - 4, -3, 12, 2);
    }
  }
  shape(ctx, [[-9, -32], [9, -32], [12, -13], [-11, -13]], "#dc825e");
  shape(ctx, [[-9, -28], [-18 - stride, -28], [-14 - stride, -33], [8, -33],
    [9, -27]], "#ffb770");
  circle(ctx, 2, -36, 8, "#f4c5a3");
  shape(ctx, [[-7, -36], [-5, -45], [6, -46], [11, -39], [11, -36]], "#b95d57");
  circle(ctx, 6, -36, 1.3, "#152539");
  if (world.stunUntil > time) {
    shape(ctx, [[-19, 0], [-22, -28], [-10, -49], [12, -45], [21, -20], [16, 0]], "#98defdbd");
    shape(ctx, [[-19, 0], [-22, -28], [-10, -49], [-13, -23]], "#e0fcff");
    shape(ctx, [[-14, -5], [10, -39], [16, -30]], "#edffffaf");
  }
  ctx.restore();
  if (torchTime > 0) drawTorch(ctx, player.x + player.facing * 16, player.y - 15, time);
}

function drawAvalanche(ctx, { y, spans }, time) {
  const snow = ctx.createLinearGradient(0, y - 94, 0, y);
  snow.addColorStop(0, "#d9f6ff00");
  snow.addColorStop(0.8, "#e5f6fff2");
  snow.addColorStop(1, "#b4dafa");
  for (const { left, right } of spans) {
    ctx.save();
    const edge = Math.min(20, (right - left) / 2);
    ctx.beginPath();
    ctx.moveTo(left + edge, y - 115);
    ctx.quadraticCurveTo(left - edge, y, left + edge, y);
    ctx.lineTo(right - edge, y);
    ctx.quadraticCurveTo(right + edge, y, right - edge, y - 115);
    ctx.clip();
    ctx.fillStyle = snow;
    ctx.fillRect(left, y - 94, right - left, 75);
    for (let i = Math.floor(left / 14); i <= Math.ceil(right / 14); i++) {
      const x = i * 14;
      const crest = y - 18 - 4 * Math.sin(i * 1.2 + time * 6);
      const radius = 14 + 3 * Math.sin(i + time * 5);
      circle(ctx, x, crest, radius, "#b6daf4");
      circle(ctx, x - 2, crest - 6, radius + 1, "#f3fcff");
      circle(ctx, x + 8, crest - 16, radius - 6, "#ffffff");
      for (let j = 0; j < 3; j++) {
        const lift = (i * 37 + j * 19 + time * 83) % 85;
        circle(ctx, x + 6 * Math.sin(i + lift / 13), y - 24 - lift, 1.5 + j, "#ffffffb3");
      }
    }
    ctx.restore();
  }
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
    if (ledge.strength > 0 && visible(ledge.x + ledge.width / 2, ledge.y, ledge.width / 2 + 50)) drawLedge(ctx, ledge, world);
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
  if (world.avalanche) drawAvalanche(ctx, world.avalanche, world.time);
  ctx.restore();
}
