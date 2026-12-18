import { drawConversation } from "./winterCharacters.js";
import { pixelBrush } from "./winterPixels.js";
import { drawCabin } from "./winterCabin.js";

function pine(brush, x, y, size, near) {
  const { rect } = brush;
  const shadow = near ? "#17293c" : "#3c5976";
  const needles = near ? "#285164" : "#557494";
  const snow = near ? "#c6e6f6" : "#97b5d1";
  rect(x - 2, y - size, 4, size, shadow);
  for (let tier = 0; tier < 5; tier++) {
    const width = Math.floor(size * (0.1 + tier * 0.035));
    const top = y - size + Math.floor(size * tier * 0.14);
    for (let i = 0; i < width; i++) {
      const overhang = Math.floor(i / 4) * 2;
      const dy = Math.floor(i * 1.1 + overhang);
      rect(x - i, top + dy, i * 2 + 1, 5, shadow);
      rect(x - i, top + dy, i + 1, 3, needles);
      rect(x + i, top + dy, 2, 2, needles);
    }
    for (let i = 0; i < width; i += 2) {
      const dy = Math.floor(i * 0.9 + Math.floor(i / 4) * 2);
      rect(x - i, top + dy, 4, 3, snow);
      rect(x + i, top + dy, 3, 3, "#7597b3");
      if (i % 6 === 0) rect(x - i, top + dy + 1, 2, 4, "#e8f5ff");
    }
  }
}

function mountain(brush, x, top, height, near) {
  const { rect } = brush;
  const lit = near ? "#94a7ca" : "#b7bbd6";
  const rock = near ? "#4d5e8c" : "#7a88ae";
  const shade = near ? "#364c77" : "#687ea6";
  for (let i = 0; i < height; i++) {
    const y = top + i;
    const left = x - Math.floor(i * 1.12 + Math.sin(i * 0.28) * 1.6 + (i > 35 ? 6 : 0));
    const right = x + Math.floor(i * 1.25 + Math.sin(i * 0.4) * 1.2 + (i > 25 ? 5 : 0));
    const ridge = x - Math.round(i * 0.23 + Math.sin(i * 0.22) * 2);
    rect(left, y, right - left + 1, 1, rock);
    rect(left, y, ridge - left + 1, 1, lit);
    rect(ridge, y, Math.round(i * 0.47), 1, shade);
    const cap = i < height * 0.29;
    if (cap || i < height * 0.58) {
      rect(left, y, cap ? ridge - left + 1 : Math.floor((height * 0.58 - i) * 0.61), 1, "#fff0d5");
      rect(ridge, y, cap ? right - ridge + 1 : Math.floor((height * 0.58 - i) * 0.28), 1, "#d4d9eb");
    }
    if (i > 12 && i < height * 0.8) {
      rect(x - Math.round(0.61 * i), y, Math.ceil(i / 10), 1, "#fff2de");
      rect(x + Math.round(0.7 * i), y, Math.ceil(i / 9), 1, "#98accb");
    }
  }
}

function trailhead(ctx, brush, scene) {
  const { rect, oval, line, light } = brush;
  const { width, height } = ctx.canvas;
  const cx = Math.floor(width / 2);
  const floor = Math.floor(height / 2) + 38;
  const sky = ctx.createLinearGradient(0, floor - 165, 0, floor);
  sky.addColorStop(0, "#293960");
  sky.addColorStop(0.33, "#807fa6");
  sky.addColorStop(0.61, "#f39e8c");
  sky.addColorStop(0.77, "#ffcd90");
  sky.addColorStop(1, "#fae2b4");
  rect(0, 0, width, height, sky);
  light(cx - 77, floor - 92, 68, "#ffcd7880");
  oval(cx - 94, floor - 109, 34, 34, "#fff5cc");
  for (let i = 0; i < 26; i++) {
    const x = (i * 79) % (width + 80) - 52;
    const y = floor - 119 + (i * 27 % 55);
    rect(x, y, 17 + i % 6 * 6, 1, "#ffe2b689");
    rect(x + 12, y - 2, 9 + i % 6 * 3, 2, "#ffd1ab85");
  }
  for (let x = -75; x < width + 95; x += 105) {
    const h = 72 + Math.abs(x * 7 % 35);
    mountain(brush, x, floor - h, h, false);
  }
  mountain(brush, cx + 79, floor - 95, 96, true);
  mountain(brush, cx + 2, floor - 130, 132, true);
  for (let x = -6; x < width + 10; x += 9) {
    const slope = Math.min(1, Math.abs(x - cx) / 210);
    pine(brush, x, floor + 1, 12 + Math.floor(slope * 46) + Math.abs(x * 17 % 21), false);
  }
  rect(0, floor - 5, width, height - floor + 5, "#c0d4ed");
  for (let x = -3; x < width + 12; x += 4) {
    const depth = Math.round(6 * Math.sin(x / 24) + 4 * Math.cos(x / 55));
    rect(x, floor - 11 + depth, 4, 24, "#e3eaf6");
    rect(x, floor - 11 + depth, 4, 4, "#fff6e0");
    rect(x, floor + 13 + depth, 4, 4, "#90b1d2");
  }
  for (let i = 0; i < 60; i++) {
    const y = floor + 4 + ((i * 37) % (height - floor));
    rect((i * 83) % width, y, 3 + i % 13, 2, i % 2 ? "#e8f3fc" : "#9bb7d4");
  }
  for (const side of [-1, 1]) {
    for (let dx = 111; dx < cx + 44; dx += 36) {
      pine(brush, cx + side * dx, floor + 3, 72 + (dx * 11 + side * 13) % 64, true);
    }
    const railX = cx + 98 * side;
    for (let y = 9; y < 33; y += 16) {
      line(railX, floor - y, cx + side * (cx + 3), floor - y + 8, "#593945", 5);
      line(railX, floor - y - 1, cx + side * (cx + 3), floor - y + 7, "#f1faff", 2);
    }
    for (let d = 98; d < cx + 5; d += 47) {
      const px = cx + side * d;
      rect(px - 4, floor - 37, 8, 46, "#452c38");
      rect(px - 3, floor - 37, 3, 44, "#a76846");
      rect(px - 5, floor - 38, 10, 3, "#e8faff");
      oval(px - 12, floor + 4, 25, 6, "#dee9fa");
    }
  }
  // A trail marker points up the pass behind the two travelers.
  const signX = cx + 101;
  rect(signX - 3, floor - 77, 6, 78, "#3e2732");
  rect(signX - 1, floor - 76, 2, 76, "#ba7550");
  rect(signX - 18, floor - 69, 34, 15, "#432b39");
  rect(signX - 17, floor - 68, 32, 12, "#a75a39");
  rect(signX - 19, floor - 70, 36, 3, "#eff7ff");
  line(signX - 10, floor - 62, signX + 8, floor - 62, "#ffd875", 2);
  line(signX + 5, floor - 65, signX + 9, floor - 61, "#ffd875", 2);
  line(signX + 5, floor - 58, signX + 9, floor - 62, "#ffd875", 2);
  const feet = floor + 33;
  oval(cx - 99, feet - 14, 194, 27, "#e1edf7");
  for (let i = 0; i < 12; i++) {
    rect(cx - 54 - i * 9, feet + 10 + i * 5 + (i % 2) * 3, 7, 3, "#7998be");
  }
  drawConversation(ctx, cx, feet, scene);
  for (let i = 0; i < 74; i++) {
    const x = (i * 73 + scene.tick * (1 + i % 2)) % width;
    const y = (i * 47 + scene.tick * (1 + i % 3)) % height;
    rect(x, y, 1 + i % 2, 1 + i % 2, "#fffef5b5");
  }
}

export function drawWinterScene(ctx, scene) {
  ctx.imageSmoothingEnabled = false;
  const brush = pixelBrush(ctx);
  if (scene.level === 1) trailhead(ctx, brush, scene);
  else drawCabin(ctx, brush, scene);
}
