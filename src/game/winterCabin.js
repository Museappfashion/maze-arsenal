import { drawConversation } from "./winterCharacters.js";

const INK = "#201722";
const WOOD = "#693325";
const EDGE = "#d58745";

function woodwork(ctx, brush, floor, center, upper) {
  const { width, height } = ctx.canvas;
  const { rect, line } = brush;
  rect(0, 0, width, floor, "#3b2023");
  for (let i = 0; i < floor / 12; i++) {
    const y = floor - 12 - i * 12;
    rect(0, y, width, 10, upper ? "#542c26" : "#643029");
    rect(0, y, width, 2, upper ? "#81412e" : "#88412d");
    rect(0, y + 8, width, 2, "#4c2525");
    for (let j = -1; j < width / 67; j++) {
      const x = j * 67 + Math.abs(i * 23 + j * 19) % 40;
      rect(x, y + 3, 23 + i % 11, 1, "#9a523433");
      rect(x + 17, y + 6, 36, 1, "#361c2388");
      rect(x + 5, y + 4, 5, 2, "#482126");
    }
  }
  rect(0, floor, width, height - floor, "#81422c");
  for (let x = center - width * 2; x < width * 2; x += 33) {
    line(x, floor, x + (x - center) * 1.3, height, "#482323", 2);
  }
  let index = 0;
  for (let y = floor; y < height; y += 8 + index * 3) {
    rect(0, y, width, 2, "#4c2423");
    rect(0, y + 2, width, 1, "#b56237");
    for (let i = 0; i <= width / 23; i++) {
      const x = i * 23 + Math.abs(index * 13 + i * 7) % 14;
      rect(x, y + 4 + i * 5 % (5 + index * 3), 4 + i % 11, 1, "#54222375");
      rect(x - 4, y + 4 + (i * 4 + 3) % (4 + index * 3), 8, 1, "#dd814130");
    }
    index++;
  }
  rect(0, floor - 10, width, 12, INK);
  rect(0, floor - 8, width, 6, "#542723");
  rect(0, floor - 8, width, 1, "#a64f2e");
  const compact = width / height < 1.25;
  for (const sign of [-1, 1]) {
    const post = center + sign * (compact ? 125 : 207);
    line(post - 4, floor - 57, post - sign * 60, floor - 127, "#301921", 11);
    line(post - 2, floor - 57, post - sign * 60, floor - 127, "#693123", 5);
    rect(post - 9, 0, 18, floor + 4, "#2d1820");
    rect(post - 6, 0, 11, floor + 1, "#5c2a22");
    rect(post - 5, 0, 3, floor, "#85422b");
    for (const y of [floor - 109, floor - 30]) {
      rect(post - 8, y, 16, 8, "#33202b");
      rect(post - 4, y + 2, 2, 2, "#be8051");
      rect(post + 2, y + 2, 2, 2, "#be8051");
    }
  }
  rect(0, 0, width, floor - 118, "#261822");
  rect(0, floor - 132, width, 12, "#562726");
  rect(0, floor - 128, width, 3, "#703225");
  rect(0, floor - 121, width, 1, "#ab5a38");
}

function windowView(brush, x, y, upper, tick) {
  const { rect, oval, line } = brush;
  rect(x - 53, y - 5, 106, 79, INK);
  rect(x - 50, y - 3, 100, 74, EDGE);
  rect(x - 48, y - 1, 96, 70, "#281927");
  rect(x - 45, y + 2, 90, 64, upper ? "#252655" : "#213c61");
  oval(x + 13, y + 9, 13, 13, "#ffe6b4");
  for (let i = -45; i < 45; i++) {
    const peak = y + 25 + Math.min(Math.abs(i + 17), Math.abs(i - 25) + 8);
    rect(x + i, peak, 1, y + 65 - peak, "#576c9e");
    rect(x + i, peak, 1, 3 + (i < -17 ? 6 : 1), "#c0dfef");
  }
  for (let i = 0; i < 7; i++) {
    const tree = x - 36 + i * 12;
    const base = y + 62;
    const tip = base - 15 - (i * 17) % 21;
    rect(tree, tip, 2, base - tip, "#173548");
    for (let tier = 0; tier < 4; tier++) {
      const l = 3 + tier;
      const h = tip + 4 + tier * 5;
      line(tree, h - 4, tree - l, h, "#142d44", 2);
      line(tree, h - 4, tree + l, h, "#142d44", 2);
      rect(tree - l, h - 2, l, 1, "#b2d8e6");
    }
  }
  rect(x - 45, y + 60, 90, 6, "#c8e5f2");
  for (let i = 0; i < 40; i++) {
    rect(x - 44 + (i * 31 + Math.floor(tick / 3)) % 87, y + 3 + (i * 19 + tick) % 56, 1, 1, "#f1f9ff");
  }
  for (const dx of [-16, 15]) {
    rect(x + dx, y, 4, 67, "#3a202a");
    rect(x + dx + 3, y + 1, 1, 66, "#b16b41");
  }
  rect(x - 45, y + 31, 90, 4, "#311e28");
  rect(x - 45, y + 31, 90, 1, "#945039");
  for (const sign of [-1, 1]) {
    const edge = x + 49 * sign;
    for (let j = 0; j < 70; j++) {
      const w = Math.round(j < 42 ? 21 - j / 3 : 7 + (j - 42) / 4);
      rect(edge - (sign === -1 ? 5 : w), y - 4 + j, w + 5, 1, upper ? "#234042" : "#742231");
      rect(edge - sign * Math.floor(w * 0.64), y - 4 + j, 3, 1, upper ? "#31615b" : "#a53833");
      rect(edge - sign * w, y - 4 + j, 1, 1, upper ? "#588572" : "#d3583e");
    }
    rect(edge - 8, y + 35, 16, 4, "#e39147");
  }
  rect(x - 57, y - 9, 114, 5, INK);
  rect(x - 55, y - 8, 110, 2, "#a56337");
  rect(x - 57, y + 67, 114, 7, INK);
  rect(x - 55, y + 68, 110, 3, EDGE);
}

function flame(brush, x, y, size, tick) {
  const { rect, line } = brush;
  for (let i = 0; i < size; i++) {
    const w = Math.max(1, Math.floor((size - i) * 0.3));
    const center = x + Math.round((i / size) * 3 * Math.sin(i / 5 + tick));
    rect(center - w, y - i, w * 2, 1, "#ff6d27");
    if (i < size * 0.8) rect(center - w + 1, y - i, w + 1, 1, "#ffbd28");
  }
  line(x, y, x - 1, y - size * 0.4, "#fff6a8", 2);
}

function fireplace(brush, x, floor, upper, tick) {
  const { rect, oval, line, light } = brush;
  const base = floor + 4;
  const stones = ["#865549", "#694341", "#77504a", "#916052", "#77453c"];
  rect(x - 53, base - 89, 106, 90, "#362129");
  for (let i = 0; i * 11 < base; i++) {
    const half = i < 8 ? 52 : 37;
    const y = base - (i + 1) * 11;
    let left = -half;
    for (let j = 0; left < half; j++) {
      const right = Math.min(half, left + 15 + (i * 5 + j * 7) % 15);
      if (right - left >= 4) {
        rect(x + left, y, right - left - 1, 10, stones[(i * 3 + j * 2) % 5]);
        rect(x + left + 2, y, right - left - 4, 1, "#b67c5d");
        rect(x + left, y + 7, right - left - 1, 3, "#49272b66");
        rect(x + left + 2, y + 4, 2, 1, "#ca866343");
      }
      left = right;
    }
  }
  rect(x - 60, base - 90, 120, 12, INK);
  rect(x - 58, base - 88, 116, 7, "#874329");
  rect(x - 59, base - 89, 118, 2, "#d5833e");
  rect(x - 55, base - 83, 110, 1, "#532422");
  if (!upper) {
    oval(x - 16, base - 125, 33, 33, "#402025");
    oval(x - 14, base - 123, 29, 29, "#af6330");
    oval(x - 11, base - 120, 23, 23, "#ffe09b");
    line(x, base - 109, x - 6, base - 113, "#4a2723", 2);
    line(x, base - 109, x + 4, base - 117, "#4a2723", 2);
    for (const i of [-9, 9]) rect(x + i, base - 109, 2, 2, WOOD);
  }
  for (let dy = 0; dy < 65; dy++) {
    const w = dy < 27 ? Math.floor(Math.sqrt(1 - (1 - dy / 27) ** 2) * 33) : 33;
    rect(x - w - 3, base - 65 + dy, 2 * w + 6, 1, "#382129");
    rect(x - w, base - 65 + dy, 2 * w, 1, "#20151e");
  }
  for (const dx of [-13, 0, 12]) {
    flame(brush, x + dx, base - 8, 24 + Math.round(6 * Math.cos(tick + dx)) + (dx ? 0 : 10), tick + dx);
  }
  for (let i = 0; i < 10; i++) {
    rect(x - 24 + (i * 19 + tick) % 49, base - 10 - (i * 11 + tick * 3) % 42, 1, 2, "#ffbf4e");
  }
  line(x - 19, base - 10, x + 18, base - 5, "#603027", 5);
  line(x - 20, base - 5, x + 19, base - 12, "#421f26", 5);
  line(x - 20, base - 5, x + 19, base - 12, "#d76825");
  if (upper) {
    rect(x, base - 73, 2, 21, "#846253");
    for (const sign of [-1, 1]) line(x, base - 54, x + sign * 17, base - 37, "#958476", 2);
    oval(x - 18, base - 45, 37, 27, "#181521");
    rect(x - 18, base - 38, 37, 10, "#242131");
    rect(x - 20, base - 40, 41, 4, "#635254");
    rect(x - 17, base - 39, 35, 2, "#ce6c2d");
    rect(x - 16, base - 35, 2, 7, "#7e665e");
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 15; i++) {
        const dy = (tick + i) % 21;
        rect(x + j * 7 - 7 + 2 * Math.sin(dy * 0.48 + tick / 4), base - 41 - dy, 2, 1, "#f7dfbb79");
      }
    }
  }
  for (const dx of [-45, 38, 46]) {
    rect(x + dx, base - 100, 4, 10, "#ffcf83");
    flame(brush, x + dx + 2, base - 101, 4 + tick % 2, tick);
    light(x + dx, base - 100, 18, "#f99d366a");
  }
  rect(x - 59, base - 2, 118, 8, "#3c2327");
  rect(x - 58, base - 2, 116, 3, "#ae6f4c");
  light(x, base - 19, 67 + 2 * Math.sin(tick), "#ff862f69");
  light(x, base - 6, 36, "#ff971c6b");
}

function chair(brush, x, y) {
  const { rect } = brush;
  rect(x - 15, y - 6, 30, 8, INK);
  rect(x - 13, y - 5, 26, 4, "#b45830");
  for (const dx of [-12, 9]) {
    rect(x + dx - 1, y - 32, 6, 49, INK);
    rect(x + dx, y - 31, 3, 47, "#a9572e");
    rect(x + dx, y - 31, 1, 45, "#d38745");
    rect(x + dx, y - 32, 4, 2, "#ffd17a");
  }
  for (const dx of [-4, 2]) {
    rect(x + dx - 1, y - 24, 5, 20, INK);
    rect(x + dx, y - 24, 3, 20, "#97472a");
  }
  rect(x - 13, y - 32, 27, 10, INK);
  rect(x - 11, y - 31, 23, 7, "#b95f32");
  rect(x - 10, y - 31, 21, 2, "#f3a452");
  rect(x - 12, y - 11, 25, 6, "#472123");
  rect(x - 11, y - 10, 23, 3, "#a74e29");
  rect(x - 1, y - 28, 3, 3, "#773126");
}

function dining(brush, x, y, compact, upper, tick) {
  const { rect, oval, light } = brush;
  const spacing = compact ? 39 : 48;
  const half = spacing + (compact ? 23 : 29);
  const seats = [x - spacing, x, x + spacing];
  oval(x - half - 5, y + 31, half * 2 + 10, 25, "#2b162286");
  // Three seats behind the table and three in front of it.
  seats.forEach(cx => chair(brush, cx, y - 2));
  for (const side of [-1, 1]) {
    const leg = x + side * (half - 6);
    rect(leg - 5, y + 4, 10, 37, INK);
    rect(leg - 3, y + 4, 6, 35, WOOD);
    rect(leg - 3, y + 5, 2, 33, EDGE);
  }
  for (let row = 0; row < 21; row++) {
    const w = half - 7 + Math.floor(row * 0.5);
    rect(x - w, y - 12 + row, w * 2, 1, row % 6 === 0 ? "#733321" : "#d07a39");
    if (row % 6 === 1) rect(x - w + 1, y - 12 + row, w * 2 - 2, 1, "#f5a251");
  }
  rect(x - half - 3, y + 8, half * 2 + 6, 10, INK);
  rect(x - half - 1, y + 9, half * 2 + 2, 6, "#8d4126");
  rect(x - half - 1, y + 8, half * 2 + 2, 2, "#ffb65b");
  const runner = x - Math.floor(spacing / 2);
  rect(runner - 8, y - 11, 17, 34, upper ? "#185557" : "#992330");
  for (const dx of [-6, 5]) rect(runner + dx, y - 11, 2, 33, "#efa546");
  for (let i = -8; i <= 8; i += 3) rect(runner + i, y + 22, 1, 4, "#efb65e");
  rect(runner - 5, y - 4, 10, 3, INK);
  rect(runner - 2, y - 14, 4, 10, "#ffdb83");
  flame(brush, runner, y - 15, tick % 3 + 5, tick);
  light(runner, y - 16, 27, "#ffb33384");
  for (const dx of [-spacing, spacing]) {
    oval(x + dx - 7, y - 4, 15, 5, "#843422");
    rect(x + dx - 4, y - 11, 9, 9, "#ffe7b0");
    rect(x + dx - 3, y - 10, 7, 2, WOOD);
    rect(x + dx + 4, y - 9, 4, 5, "#ffca7e");
    rect(x + dx + 4, y - 8, 3, 3, "#864027");
  }
  seats.forEach(cx => chair(brush, cx, y + 35));
}

function supplies(brush, x, y, upper) {
  const { rect, oval } = brush;
  rect(x - 52, y, 104, 7, INK);
  rect(x - 51, y + 1, 102, 3, EDGE);
  for (let i = 0; i < 6; i++) {
    const dx = x - 42 + i * 16;
    const size = 9 + i * 7 % 11;
    rect(dx - 6, y - size, 12, size, INK);
    rect(dx - 5, y - size + 1, 10, size - 2, ["#b5522f", "#32655a", "#986735"][i % 3]);
    rect(dx - 3, y - size - 4, 6, 5, WOOD);
    rect(dx - 4, y - size - 5, 8, 2, "#be8550");
    rect(dx - 4, y - size + 2, 1, size - 5, "#ffedc15e");
    rect(dx - 2, y - 7, 6, 4, "#edbe7e");
  }
  for (let i = -1; i < 2; i++) {
    const dx = x + 28 * i;
    rect(dx - 1, y + 6, 3, 16, "#c48146");
    if (upper) {
      oval(dx - 10, y + 17, 21, 21, "#342335");
      oval(dx - 9, y + 18, 19, 19, "#c56c36");
      oval(dx - 7, y + 19, 16, 16, "#803623");
      rect(dx - 6, y + 31, 5, 2, "#ffb255");
    } else {
      for (let j = -2; j <= 2; j++) {
        oval(dx + j * 3 - 2, y + 16 + Math.abs(j) * 2, 6, 14 - Math.abs(j) * 3, j % 2 ? "#657243" : "#3c5536");
      }
    }
  }
}

export function drawCabin(ctx, brush, scene) {
  const { width, height } = ctx.canvas;
  const { level, tick } = scene;
  const { rect, oval, line, light } = brush;
  const compact = width / height < 1.25;
  const upper = level === 6;
  const sign = upper ? -1 : 1;
  const cx = Math.floor(width / 2);
  const floor = Math.floor(height / 2) + (compact ? -6 : 26);
  const hearthX = cx + sign * (compact ? 62 : 140);
  const tableX = cx - sign * (compact ? 65 : 125);
  const pairX = cx + sign * (compact ? 0 : 61);
  const feet = floor + (compact ? 126 : 58);
  woodwork(ctx, brush, floor, cx, upper);
  windowView(brush, tableX, floor - (upper ? 98 : 103), upper, tick);
  if (!compact) supplies(brush, cx, floor - 77, upper);
  fireplace(brush, hearthX, floor, upper, tick);
  oval(pairX - 112, feet - 34, 224, 54, "#321b23");
  oval(pairX - 109, feet - 33, 218, 50, upper ? "#23525a" : "#8c2631");
  for (let i = -8; i <= 8; i++) {
    const dy = Math.floor(21 * Math.sqrt(1 - (i / 9) ** 2));
    for (const side of [-1, 1]) {
      const x = pairX + i * 11;
      const y = feet - 9 + dy * side;
      line(x - 4, y, x, y + 2, "#ca7742");
      line(x, y + 2, x + 4, y, "#edab5f");
    }
  }
  dining(brush, tableX, floor + (compact ? -1 : 6), compact, upper, tick);
  if (!compact) {
    // A ceiling lamp and a stack of split logs beside the hearth.
    const lampX = cx - 19 * sign;
    rect(lampX - 1, 0, 2, floor - 116, INK);
    rect(lampX - 7, floor - 117, 14, 17, "#351d24");
    rect(lampX - 5, floor - 115, 10, 13, "#f09232");
    rect(lampX - 2, floor - 111, 4, 9, "#fff3ac");
    rect(lampX - 10, floor - 118, 20, 3, INK);
    light(lampX, floor - 108, 41, "#ffb83569");
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4 - row; col++) {
        const x = hearthX + sign * 40 + col * 10 + row * 5 - 18;
        const y = floor + 6 - row * 8;
        oval(x, y, 11, 10, INK);
        oval(x + 1, y + 1, 9, 8, "#b06434");
        oval(x + 3, y + 3, 5, 4, WOOD);
      }
    }
  }
  drawConversation(ctx, pairX, feet, scene);
}
