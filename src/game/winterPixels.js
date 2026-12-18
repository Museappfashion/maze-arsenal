// All locations use the same small grid. Paint whole pixels, including the
// stepped edges of the roof, snow courses and character silhouettes.
export function pixelBrush(ctx) {
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  function line(x, y, x2, y2, color, thickness = 1) {
    const steps = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y))) || 1;
    for (let i = 0; i <= steps; i++) {
      rect(x + (x2 - x) * i / steps, y + (y2 - y) * i / steps, thickness, thickness, color);
    }
  }
  function oval(x, y, w, h, color) {
    for (let row = 0; row < h; row++) {
      const inset = Math.round(w / 2 * (1 - Math.sqrt(1 - ((2 * row + 1) / h - 1) ** 2)));
      rect(x + inset, y + row, w - 2 * inset, 1, color);
    }
  }
  function light(x, y, radius, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + "00");
    rect(x - radius, y - radius, radius * 2, radius * 2, glow);
  }
  function sprite(x, y, rows, palette) {
    rows.forEach((row, i) => {
      for (let j = 0; j < row.length;) {
        const ink = row[j];
        let end = j + 1;
        while (row[end] === ink) end++;
        if (palette[ink]) rect(x + j, y + i, end - j, 1, palette[ink]);
        j = end;
      }
    });
  }
  return { rect, line, oval, light, sprite };
}

// Draw each building once at native resolution. Scaling the completed tile
// prevents seams between rows at fractional camera zooms on mobile screens.
const buildings = new Map();
function building(ctx, key, width, height, paint, x, y, scaleX, scaleY) {
  let tile = buildings.get(key);
  if (!tile) {
    tile = document.createElement("canvas");
    tile.width = width;
    tile.height = height;
    const ink = tile.getContext("2d");
    ink.translate(width / 2, height - 2);
    paint(ink);
    buildings.set(key, tile);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, x - width / 2 * scaleX, y - (height - 2) * scaleY, width * scaleX, height * scaleY);
  ctx.restore();
}

export function drawIgloo(ctx, hut, occupied) {
  building(ctx, occupied ? "interior" : "igloo", 52, 34, ink => paintIgloo(ink, occupied),
    hut.x, hut.y, Math.min(hut.width / 50, 2.2), 2);
}

function paintIgloo(ctx, occupied) {
  const { rect, oval } = pixelBrush(ctx);
  // Snow blocks follow the curve, with staggered joints and reflected light.
  const courses = [
    [8, 11, 13, 15, 16], [17, 18, 19, 19, 20], [20, 21, 21, 22, 22],
    [22, 23, 23, 23, 23], [23, 23, 23, 23, 23], [23, 23, 23, 23, 23],
  ];
  courses.forEach((widths, index) => {
    const y = -30 + index * 5;
    widths.forEach((half, dy) => {
      rect(-half, y + dy, 2 * half, 1, dy === 4 ? "#79aace" : "#d0eefe");
      rect(-half + 1, y + dy, half + 4 - index * 2, 1, dy === 4 ? "#acd5e9" : "#f3fdff");
      rect(half - 4 - index, y + dy, 4 + index, 1, dy === 4 ? "#608ebe" : "#9bc8e6");
      rect(half - 2, y + dy, 2, 1, "#729cca");
      if (index === 0 || !dy) rect(-half, y + dy, half + 3, 1, "#ffffff");
    });
    for (let joint = index % 2 ? -16 : -21; joint < widths[0] - 1; joint += 10) {
      if (joint <= -widths[0]) continue;
      rect(joint, y, 1, 4, joint < 0 ? "#a9d4e9" : "#86b7d5");
      rect(joint + 1, y + 1, 1, 3, "#ffffff99");
    }
  });
  oval(-25, -4, 50, 5, "#c2e7fc");
  oval(-24, -5, 13, 4, "#f3fbff");
  oval(11, -5, 12, 3, "#dcf5ff");
  // Crossing the threshold reveals the bare interior of the dome.
  const half = occupied ? 18 : 9;
  const top = occupied ? -26 : -20;
  for (let dy = 0; dy < -top; dy++) {
    const edge = dy < half ? Math.round(Math.sqrt(half ** 2 - (half - dy - 0.5) ** 2)) : half;
    rect(-edge - 3, top + dy, 2 * edge + 6, 1, "#83b3d7");
    rect(-edge - 3, top + dy, edge + 5, 1, "#f1fbff");
    if (dy < 3) continue;
    const inner = dy < half + 2 ? Math.floor(Math.sqrt(half ** 2 - (half - dy + 2) ** 2)) : half;
    rect(-inner, top + dy, inner * 2, 1, occupied ? "#254666" : "#152f50");
    rect(-inner, top + dy, 2, 1, "#48769b");
  }
  for (let y = -5; y > top + half; y -= 5) {
    rect(-half - 3, y, 3, 1, "#a2d1e9");
    rect(half, y, 3, 1, "#5d88b9");
  }
  rect(-half, -2, half * 2, 2, "#6895b6");
  rect(-half - 1, -1, half * 2 + 2, 1, "#d4f6ff");
}

export function drawSummitCabin(ctx, { x, y }, upper) {
  building(ctx, upper ? "cabin" : "lodge", 66, 56, ink => paintSummitCabin(ink, upper), x, y, 2, 2);
}

function paintSummitCabin(ctx, upper) {
  const { rect, line, light } = pixelBrush(ctx);
  const dark = "#301e2a";
  rect(-24, -34, 48, 34, dark);
  for (let i = 0; i < 8; i++) {
    rect(-23, -32 + i * 4, 46, 3, upper ? "#86513b" : "#984a30");
    rect(-23, -32 + i * 4, 46, 1, "#d68a51");
  }
  rect(11, -50, 7, 17, dark);
  rect(12, -49, 5, 14, "#956253");
  rect(10, -51, 9, 2, "#d6eeff");
  for (let i = 0; i <= 30; i++) {
    const roof = -52 + Math.floor(i * 0.74);
    for (const side of [-1, 1]) {
      rect(i * side, roof, 1, -25 - roof, dark);
      rect(i * side, roof, 1, 6, "#cde8fb");
      rect(i * side, roof, 1, 3, "#f4fbff");
      rect(i * side, roof + 7, 1, 2, "#9b573c");
    }
  }
  for (const offset of [-16, 16]) {
    rect(offset - 5, -22, 11, 13, dark);
    rect(offset - 4, -21, 9, 10, "#ffcd76");
    rect(offset, -21, 1, 10, "#995034");
    rect(offset - 4, -17, 9, 1, "#995034");
    rect(offset - 6, -10, 13, 2, "#e1f5ff");
    light(offset, -15, 15, "#ff9d3e6b");
  }
  rect(-8, -23, 16, 23, "#351c26");
  rect(-6, -21, 12, 21, "#ffb65a");
  rect(-5, -20, 10, 20, "#ffe9a5");
  line(-9, -24, 9, -24, "#dfaa64");
  rect(-3, -35, 7, 6, "#f4ad58");
  rect(0, -35, 1, 6, dark);
  light(0, -7, 28, "#ffb44b75");
}
