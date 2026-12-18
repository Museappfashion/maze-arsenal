import { pixelBrush } from "./winterPixels.js";

// Sprites share the same inks. The scarf, cap and coat match the tiny
// climbing figure on the mountain. Each row represents a single pixel.
const INKS = {
  "#": "#201b2b", b: "#402636", d: "#70382e", s: "#9e5138", c: "#db7450",
  f: "#ee9e64", F: "#ffd092", h: "#ffe4ae", w: "#fff1ca", g: "#c2bda7",
  a: "#829298", z: "#46536b", n: "#293047", r: "#9f3040", R: "#d94636",
  o: "#f06c35", O: "#ff9b42", y: "#ffc550", Y: "#ffe989", t: "#1d4745",
  u: "#267267", v: "#429887", V: "#76c69b", i: "#63dfea", I: "#defdff",
};

const CLIMBER = [
  "         #####",
  "        #hYyy#",
  "        #YyyO#",
  "         #OO######",
  "        ##RRRooooR##",
  "       #rRRRRoRooRRR#",
  "      #rrRrRRRRRRRRoR#",
  "      #rRRrRRRrRRRRRo#",
  "      #rrRrRRRrRRRRRRR#",
  "     ##rrrRRRRRRRRRRRR#",
  "    #rRRoooooooOOOOOOoR#",
  "    #rRRRRRRRRRRRRRRRRR#",
  "    #rrRRRRRRRRRRRRRRrr#",
  "     ##bbdbbccccccccc##",
  "      #bbbdbcfFFFFssF#",
  "      #bbbbcffFFFFFFF#",
  "      #bbcfccfFFFFF#F#",
  "      #bbcFfcfFFFFF#FF#",
  "      #bbcfcffFFFFFFFf#",
  "       #bccccffccFFFf#",
  "     ###bssccfffFFFFf#",
  "    #OOO##ssccfffccf#",
  "   #yOOoOOyyyyYYYYYy#",
  " ##Oyo#OOOyyyyyyyyyy#",
  "#d##oO#oooOOOyyyyOOo#",
  "#ss#OOO#RRoooOOOooR#",
  "#ds#oOo#rrrooooo#ooR#",
  "#ds#oR#oOOOooooo#oOo#",
  "#bb###RoOOOooooo#ooo#",
  "#ds#rRRoOOOooRRo#RoR#",
  "#ds#rRRooooRoooo#ooR#",
  "#db#rrRoooRRoRRR#RRr#",
  " ##b#bbbbrRRoooo#ooR#",
  "    #nzzn#RRRooo#oRr#",
  "    #nznn#rRRRRR#Rrr#",
  "     ####bbbbbbbbbbb#",
  "      #nzzzznn#nzzz#",
  "      #nnnzzn##nnzz#",
  "      #nnzzzn# #nnz#",
];

const KEEPER = [
  "          ########",
  "        ##uvvvvvvv##",
  "       #uuvvvVvvVvuu#",
  "      #tuuuvvuvvuvvvu#",
  "      #ttuuvvuvvuvvuut#",
  "     #ttuuvvvuvvuvvuuut#",
  "     #tuuuvvvuvvuvvuuut#",
  "    #tuuuvvvvVVVVvvvvvut#",
  "    #uvVvvvVvvvvvuuuuuut#",
  "    #vuvuvuvuvuvuuututut#",
  "    #tututututututtttttt#",
  "     #gwwFFFffcccgwwgga#",
  "     #ffFwwwwwFfcghwwga#",
  "     #ffFFcccFFfcghwwgg#",
  "     #fF#FFFFFffcghwwga#",
  "    #ccf#FFFFfffcggwgga#",
  "   #cffcFFFFccfffgacgga#",
  "   #fccffccfffccgghwgga#",
  "    #ssgggwwwgggwhwwgga#",
  "   #ghhwwwwwggwwwgwggga#",
  "  #gwwwwgggwwwwwwwwwgga##",
  "   #gggbbbgggggwwwwgga#du#",
  "    #ggwwwwwhwwwwwggga#uvv#",
  "    #gwgwwwwwwgwgggga#uuvv#",
  "     #ggwwghwwggggga#uutuu#",
  "     #gwgwwwwggggaa#tuutuu#",
  "      #ggggwwgggga#vtttuuu#",
  "      #ggawwgggga#uvtuvvuu#",
  "      #r#gaagga##uvutuvuutt#",
  "     #urR##aga#uvvuutvvuutt#",
  "     #urRRy###uuvuuutuuuut#",
  "     #tRRRydutuuuuuttttttt#",
  "     #bbbbbyybbbbbbb#dddb#",
  "     #ddbddYYdddddbb#fffc#",
  "     #utRrbddttttttt#ffc#",
  "     #ttRrbutuuuuuutb###",
  "     #ttrrbttttttttttt#",
  "     ##################",
  "      #nnnzzn# #nzzzzn#",
  "      #nnnzzn# #nnnzzn#",
  "      #nnnzzn# #nnnzzn#",
];

const FLASK = [
  "   ###",
  "   sOs",
  "   #I#",
  "  #Iii#",
  " #Iwwii#",
  " #Iiiiv#",
  " #Iivvu#",
  " #Iviiv#",
  "  #####",
];

function boots(brush, x, y, gear) {
  const palette = {
    ...INKS,
    A: gear === "speedy" ? "#85f5d2" : gear ? "#ffe389" : "#b76b3f",
    B: gear === "speedy" ? "#2fa798" : gear ? "#dc812e" : "#864128",
    C: gear === "speedy" ? "#1b5558" : gear ? "#9a4930" : "#4c2a27",
  };
  for (const dx of [0, 9]) {
    brush.sprite(x + dx, y, [
      "#BAAAB#",
      "#CBBAA#",
      "#CBAAB###",
      "#CBBAABBB#",
      "#CCCCCCCCC#",
      " #########",
    ], palette);
    if (gear === "speedy") {
      brush.sprite(x + dx - 3, y, ["IiiI", " IIi", "  Ii"], INKS);
    }
  }
}

function drawPerson(ctx, x, y, keeper, scene) {
  const { last, level, tick, climberSpeaking } = scene;
  const { oval, rect, sprite } = pixelBrush(ctx);
  const clothes = level === 1 ? null : level === 3 ? (last ? "spring" : null) : (last ? "speedy" : "spring");
  oval(x - 31, y - 3, 62, 8, level === 1 ? "#50639962" : "#20182892");
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(2, 2);
  const pose = keeper ? KEEPER : CLIMBER;
  const lift = (tick + (keeper ? 9 : 0)) % 30 < 12 ? 1 : 0;
  const top = -pose.length - 5 - lift;
  const offset = keeper ? -15 : -14;
  sprite(offset, top, pose, INKS);
  const talking = keeper !== climberSpeaking && tick < 26 && tick % 4 < 2;
  if (keeper) {
    ctx.save();
    ctx.scale(-1, 1);
    boots(pixelBrush(ctx), -7, -6, null);
    ctx.restore();
    // An outstretched mitten holds the flask during the last exchange.
    sprite(-17, top + 24, [
      "      ###", " ### #uuu#", "#fffc#uvut#", "#fcff#uuut#", " #cc#tuuut#", "  ###tttt#", "     ####",
    ], INKS);
    if (level === 1 && last) sprite(-19, top + 16, FLASK, INKS);
    if (talking) rect(-8, top + 22, 3, 1, INKS.d);
    if ((tick + 6) % 37 === 0) rect(-7, top + 14, 1, 2, INKS.f);
  } else {
    boots(pixelBrush(ctx), -8, -6, clothes);
    rect(4, top + 20, 3, talking ? 2 : 1, INKS.b);
    if (tick % 42 === 32) rect(5, top + 16, 1, 2, INKS.f);
  }
  ctx.restore();
}

export function drawConversation(ctx, x, y, scene) {
  const spacing = scene.level === 1 ? 51 : 46;
  drawPerson(ctx, x - spacing, y, false, scene);
  drawPerson(ctx, x + spacing, y, true, scene);
}
