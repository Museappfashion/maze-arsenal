// src/features/runtimeEnhancements.js
import {
  activateStoredPowerUp,
  getActivePowerUps,
  getStoredPowerUps,
} from "../game/gameplay.js";
import {
  getLabyrinthTimeRemaining,
} from "../game/labyrinth.js";
import {
  getDiscoveredPercent,
} from "../game/maze.js";
import {
  isLevelUnlocked,
  recordLevelCompletion,
} from "../services/progression.js";
import {
  getExitPointerDirection,
  POINTER_DIRECTION_COUNT,
} from "./exitPointer.js";

const ROOT_ID = "mist-maze-runtime-hud";
const STYLE_ID = "mist-maze-runtime-styles";
const UPDATE_MS = 50;

function getWorld() {
  return globalThis.__mistMazeWorld ?? null;
}

function getCanvas() {
  return document.querySelector(".maze-game-root .maze-frame > canvas");
}

function ensureRoot() {
  let root = document.getElementById(ROOT_ID);

  if (root) {
    return root;
  }

  root = document.createElement("div");
  root.id = ROOT_ID;
  root.style.position = "fixed";
  root.style.zIndex = "9990";
  root.style.pointerEvents = "none";
  root.style.fontFamily =
    'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  document.body.append(root);

  return root;
}

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .touch-mobile #${ROOT_ID} [data-mist-exit-direction] {
      top: var(--mobile-top) !important;
      right: var(--mobile-pointer-right, var(--mobile-right));
      left: auto !important;
      width: 44px !important;
      height: 44px !important;
      transform: none !important;
    }

    .touch-mobile #${ROOT_ID} [data-mist-exit-direction] svg {
      width: 100%;
      height: 100%;
    }

    .mist-mobile-active-powers {
      position: absolute;
      bottom: calc(var(--mobile-bottom) + 120px);
      left: var(--mobile-left);
      max-width: 44%;
      padding: 6px 8px;
      border-radius: 8px;
      background: rgba(2, 6, 23, 0.84);
    }

    @media (orientation: portrait) {
      .mist-mobile-active-powers {
        bottom: calc(var(--mobile-bottom) + 162px);
      }
    }

    @keyframes mist-play-again-pulse {
      0%, 100% {
        transform: translateY(0) scale(1);
        filter: saturate(1);
      }
      50% {
        transform: translateY(-2px) scale(1.025);
        filter: saturate(1.18);
      }
    }

    .mist-play-again-button {
      animation: mist-play-again-pulse 1.8s ease-in-out infinite;
    }

    .mist-play-again-button:hover {
      filter: saturate(1.25) brightness(1.06) !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .mist-play-again-button {
        animation: none;
      }
    }

    .mist-locked-level {
      position: relative !important;
    }

    .mist-locked-level > :not(.mist-lock-overlay) {
      filter: saturate(.48) brightness(.72);
    }

    .mist-lock-overlay {
      position: absolute;
      inset: 0;
      z-index: 30;
      overflow: hidden;
      border-radius: inherit;
      background: rgba(2, 6, 23, .2);
      pointer-events: none;
    }

    .mist-chain {
      position: absolute;
      left: -15%;
      top: 48%;
      width: 130%;
      height: 32px;
      transform-origin: center;
      overflow: visible;
      filter: drop-shadow(0 3px 3px rgba(0,0,0,.8));
    }

    .mist-chain-a { transform: rotate(32deg); }
    .mist-chain-b { transform: rotate(-32deg); }

    .mist-city-preview {
      position: absolute;
      inset: 0;
      z-index: 8;
      overflow: hidden;
      pointer-events: none;
      background:
        linear-gradient(to top, rgba(78,83,88,.65), transparent 54%),
        linear-gradient(180deg, #454b50 0%, #71767b 38%, #555b60 100%);
    }

    .mist-city-preview::before {
      content: "";
      position: absolute;
      left: -4%;
      right: -4%;
      bottom: 19%;
      height: 58%;
      background:
        linear-gradient(90deg,
          #24282c 0 13%, transparent 13% 16%,
          #34393e 16% 31%, transparent 31% 35%,
          #1f2327 35% 49%, transparent 49% 53%,
          #30353a 53% 72%, transparent 72% 76%,
          #24292d 76% 100%);
      clip-path: polygon(
        0 28%, 11% 28%, 11% 7%, 25% 7%,
        25% 20%, 40% 20%, 40% 0,
        52% 0, 52% 24%, 67% 24%,
        67% 12%, 84% 12%, 84% 31%, 100% 31%,
        100% 100%, 0 100%
      );
      box-shadow: 0 -10px 30px rgba(0,0,0,.28);
    }

    .mist-city-preview::after {
      content: "";
      position: absolute;
      inset: 0;
      background:
        repeating-linear-gradient(
          90deg,
          transparent 0 21px,
          rgba(250,204,21,.18) 21px 25px,
          transparent 25px 49px
        ),
        linear-gradient(
          180deg,
          rgba(230,233,235,.42),
          rgba(180,184,188,.1) 48%,
          rgba(150,154,158,.42)
        );
      opacity: .68;
      mix-blend-mode: screen;
    }

    .mist-city-road {
      position: absolute;
      z-index: 9;
      left: 30%;
      right: 30%;
      bottom: -12%;
      height: 48%;
      transform: perspective(180px) rotateX(58deg);
      transform-origin: bottom;
      background:
        linear-gradient(
          90deg,
          transparent 48%,
          rgba(250,204,21,.65) 48% 52%,
          transparent 52%
        ),
        #22272b;
      box-shadow: 0 0 32px rgba(200,204,208,.24);
    }

    .mist-legendary-text {
      color: #facc15 !important;
      text-shadow: 0 0 12px rgba(250,204,21,.55);
    }
  `;
  document.head.append(style);
}

function levelKeyFromCard(card) {
  const number =
    card.querySelector(".level-choice-number")
      ?.textContent?.trim() ?? "";

  if (/LEVEL\s*0/i.test(number)) {
    return "level0";
  }

  if (/LEVEL\s*1/i.test(number)) {
    return "level1";
  }

  if (/LEVEL\s*2/i.test(number)) {
    return "level2";
  }

  if (/LEVEL\s*3/i.test(number)) {
    return "level3";
  }

  const text = card.textContent ?? "";

  if (/LABYRINTH/i.test(text)) {
    return "labyrinth";
  }

  return null;
}

function ensureCityPreview(card) {
  if (card.querySelector(".mist-city-preview")) {
    return;
  }

  const preview =
    card.querySelector(".level-preview-wrap");

  if (!preview) {
    return;
  }

  const city = document.createElement("div");
  city.className = "mist-city-preview";

  const road = document.createElement("div");
  road.className = "mist-city-road";

  preview.style.position = "relative";
  preview.append(city, road);
}

function ensureLockOverlay(card) {
  if (card.querySelector(".mist-lock-overlay")) {
    return;
  }

  const overlay = document.createElement("div");
  overlay.className = "mist-lock-overlay";
  overlay.setAttribute("aria-hidden", "true");
  // Open oval links alternate with narrow, edge-on links. Drawing the front
  // right arc last makes the connector visibly pass through each white link.
  const links = Array.from({ length: 14 }, (_, index) => {
    const x = index * 48 - 12;
    return `
      <g fill="none" stroke-linecap="round">
        <rect x="${x}" y="6" width="38" height="24" rx="12" stroke="#334155" stroke-width="7" />
        <rect x="${x}" y="6" width="38" height="24" rx="12" stroke="#f8fafc" stroke-width="4.5" />
        <ellipse cx="${x + 43}" cy="18" rx="15" ry="4" stroke="#334155" stroke-width="6" />
        <ellipse cx="${x + 43}" cy="18" rx="15" ry="4" stroke="#e2e8f0" stroke-width="3.5" />
        <path d="M${x + 30} 7 A12 12 0 0 1 ${x + 38} 18" stroke="#334155" stroke-width="7" />
        <path d="M${x + 30} 7 A12 12 0 0 1 ${x + 38} 18" stroke="#fff" stroke-width="4.5" />
      </g>`;
  }).join("");
  overlay.innerHTML = `
    <svg class="mist-chain mist-chain-a" viewBox="0 0 660 36" preserveAspectRatio="xMidYMid slice">${links}</svg>
    <svg class="mist-chain mist-chain-b" viewBox="0 0 660 36" preserveAspectRatio="xMidYMid slice">${links}</svg>
  `;
  card.append(overlay);
}

function removeLockOverlay(card) {
  card
    .querySelector(".mist-lock-overlay")
    ?.remove();
}

function decorateLevelCards() {
  for (
    const card of document.querySelectorAll(".level-choice")
  ) {
    const levelKey = levelKeyFromCard(card);

    if (!levelKey) {
      continue;
    }

    if (levelKey === "level0") {
      ensureCityPreview(card);
    }

    const unlocked = isLevelUnlocked(levelKey);

    card.classList.toggle(
      "mist-locked-level",
      !unlocked,
    );
    card.setAttribute(
      "aria-disabled",
      unlocked ? "false" : "true",
    );

    if (unlocked) {
      removeLockOverlay(card);
    } else {
      ensureLockOverlay(card);
    }
  }
}

function interceptLockedLevel(event) {
  const card = event.target.closest?.(".level-choice");

  if (!card) {
    return;
  }

  const levelKey = levelKeyFromCard(card);

  if (
    levelKey &&
    !isLevelUnlocked(levelKey)
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function patchWeaponHotkeyBadge(world) {
  if (
    !world?.player?.asherMode ||
    world.labyrinthMode
  ) {
    return;
  }

  for (const heading of document.querySelectorAll("h2")) {
    if (heading.textContent?.trim() !== "Weapons") {
      continue;
    }

    const section = heading.closest("section");
    const buttons = section
      ? [...section.querySelectorAll("button")]
      : [];

    const swordButton = buttons.find((button) =>
      /Sword Gun/i.test(button.textContent ?? ""),
    );

    if (!swordButton) {
      continue;
    }

    const badge = [...swordButton.querySelectorAll("div")]
      .find((element) =>
        ["•", "0"].includes(
          element.textContent?.trim(),
        ),
      );

    if (badge) {
      badge.textContent = "0";
    }
  }
}

function patchChargeBasedActivePowerUps(world) {
  if (!world || world.labyrinthMode) {
    return;
  }

  const persistentLabels = new Map();

  for (const [key, state] of Object.entries(
    world.player?.powerUps ?? {},
  )) {
    if (!state?.legendary) {
      continue;
    }

    if (key === "breaker") {
      persistentLabels.set(
        "Wall Breaker",
        `${Math.max(0, state.charges ?? 0)} uses`,
      );
      continue;
    }

    if (key === "demolition") {
      persistentLabels.set(
        "Demolition",
        `${Math.max(0, state.charges ?? 0)} uses`,
      );
      continue;
    }

    if (key === "regen") {
      persistentLabels.set(
        "Regeneration",
        `${Math.ceil(
          Math.max(0, state.legendaryHealRemaining ?? 0),
        )} HP`,
      );
    }
  }

  if (!persistentLabels.size) {
    return;
  }

  for (const heading of document.querySelectorAll("h2")) {
    if (heading.textContent?.trim() !== "Active Power-ups") {
      continue;
    }

    const section = heading.closest("section");

    if (!section) {
      continue;
    }

    for (const row of section.querySelectorAll("div")) {
      const text = row.textContent ?? "";

      for (const [label, remaining] of persistentLabels) {
        if (!text.includes(label)) {
          continue;
        }

        const candidates = [...row.querySelectorAll("div")]
          .filter((element) =>
            /(?:Infinity|\d+\.\d+)s/.test(
              element.textContent?.trim() ?? "",
            ),
          );

        const timer = candidates.at(-1);

        if (timer) {
          timer.textContent = remaining;
        }
      }
    }
  }
}

function patchDesktopPowerHolder() {
  for (const heading of document.querySelectorAll("h2")) {
    if (
      heading.textContent?.trim() !==
      "Power-up Holder"
    ) {
      continue;
    }

    const section = heading.closest("section");

    if (!section) {
      continue;
    }

    const labels = [...section.querySelectorAll("span")];
    const maxLabel = labels.find(
      (span) =>
        span.textContent?.trim() === "MAX 2",
    );

    if (maxLabel) {
      maxLabel.textContent = "MAX 3";
    }

    for (const paragraph of section.querySelectorAll("p")) {
      if (/both slots/i.test(paragraph.textContent ?? "")) {
        paragraph.textContent = (paragraph.textContent ?? "")
          .replace(/both slots/gi, "all three slots")
          .replace(/2 slots/gi, "3 slots");
      }
    }

    const grid = [...section.querySelectorAll("div")]
      .find(
        (div) =>
          div.children.length >= 3 &&
          [...div.children].every(
            (child) => child.tagName === "BUTTON",
          ),
      );

    if (!grid) {
      continue;
    }

    grid.style.gridTemplateColumns =
      "repeat(3, minmax(0, 1fr))";

    const hotkeys = ["Z", "X", "C"];

    [...grid.children].forEach((button, index) => {
      const candidates = [...button.querySelectorAll("span")];
      const keyBadge = candidates.find(
        (span) =>
          ["Z", "X"].includes(
            span.textContent?.trim(),
          ),
      );

      if (keyBadge && hotkeys[index]) {
        keyBadge.textContent = hotkeys[index];
      }
    });
  }
}

function patchTouchPowerSlot(world) {
  const container =
    document.querySelector(".touch-power-buttons");

  if (
    !container ||
    world?.labyrinthMode
  ) {
    return;
  }

  let button =
    container.querySelector(
      '[data-mist-power-slot="2"]',
    );

  if (!button) {
    button = document.createElement("button");
    button.type = "button";
    button.className =
      "touch-action-button touch-power-button";
    button.dataset.mistPowerSlot = "2";
    button.setAttribute(
      "aria-label",
      "Use power-up slot 3",
    );
    button.textContent = "P3";
    button.addEventListener("click", () => {
      const currentWorld = getWorld();

      if (currentWorld) {
        activateStoredPowerUp(
          currentWorld,
          2,
        );
      }
    });
    container.append(button);
  }

  button.disabled =
    !world?.player?.powerUpSlots?.[2];
}

function handleKeyboardPowerSlot(event) {
  if (
    event.repeat ||
    event.defaultPrevented ||
    String(event.key).toLowerCase() !== "c"
  ) {
    return;
  }

  const target = event.target;

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable
  ) {
    return;
  }

  const world = getWorld();

  if (
    !world ||
    world.labyrinthMode ||
    world.controllerPaused ||
    world.gameOver ||
    world.victory
  ) {
    return;
  }

  event.preventDefault();
  activateStoredPowerUp(world, 2);
}

function formatTimer(seconds) {
  const safe = Math.max(
    0,
    Math.ceil(Number(seconds) || 0),
  );
  const minutes =
    String(Math.floor(safe / 60))
      .padStart(2, "0");
  const remaining =
    String(safe % 60)
      .padStart(2, "0");

  return `${minutes}:${remaining}`;
}

function timerSecond(world) {
  return Math.max(
    0,
    Math.ceil(
      getLabyrinthTimeRemaining(world),
    ),
  );
}

function queueTimerTick(world, second, state) {
  if (
    !world.labyrinthMode ||
    world.gameOver ||
    world.victory
  ) {
    state.timerWorld = world;
    state.lastTimerSecond = null;
    return;
  }

  if (state.timerWorld !== world) {
    state.timerWorld = world;
    state.lastTimerSecond = second;
    return;
  }

  if (state.lastTimerSecond === null) {
    state.lastTimerSecond = second;
    return;
  }

  if (state.lastTimerSecond === second) {
    return;
  }

  state.lastTimerSecond = second;
  world.audioEvents ??= [];

  if (world.audioEvents.length < 48) {
    world.audioEvents.push({
      type: "labyrinthTick",
      second,
    });
  }
}

function timerHtml(world, second) {
  if (
    world.mobileView ||
    !world.labyrinthMode ||
    world.gameOver ||
    world.victory
  ) {
    return "";
  }

  return `
    <div style="
      position:absolute;
      top:16px;
      right:18px;
      color:#ff3434;
      font-family:SFMono-Regular,Consolas,Liberation Mono,monospace;
      font-size:28px;
      font-weight:300;
      font-variant-numeric:tabular-nums;
      line-height:1;
      letter-spacing:.035em;
      opacity:.96;
      white-space:nowrap;
    ">${formatTimer(second)}</div>
  `;
}

function exitPointerHtml(world, state) {
  if (
    world.gameOver ||
    world.victory ||
    !world.exit ||
    !world.player ||
    globalThis.__mistMazePointerEnabled === false ||
    world.exitPointerOn === false ||
    world.pointerGuideEnabled === false
  ) {
    state.pointerIndex = null;
    return "";
  }

  if (state.pointerViewMode !== world.viewMode) {
    state.pointerIndex = null;
    state.pointerViewMode = world.viewMode;
  }
  const selectedIndex = getExitPointerDirection(world, state.pointerIndex);
  state.pointerIndex = selectedIndex;
  if (selectedIndex === null) return "";
  const directionDegrees = selectedIndex * 22.5;
  const spokes = Array.from(
    { length: POINTER_DIRECTION_COUNT },
    (_, index) => {
      const selected = index === selectedIndex;

      return `
        <line
          x1="${selected ? 42 : 51}"
          y1="40"
          x2="65"
          y2="40"
          transform="rotate(${index * 22.5} 40 40)"
          stroke="${selected ? "#e0f2fe" : "rgba(125,211,252,.28)"}"
          stroke-width="${selected ? 4 : 1.25}"
          stroke-linecap="round"
          ${selected ? 'filter="url(#mist-pointer-glow)"' : ""}
        />
      `;
    },
  ).join("");

  return `
    <div
      role="img"
      aria-label="Exit direction ${selectedIndex + 1} of 16"
      data-mist-exit-direction="${selectedIndex}"
      title="${world.viewMode === "3d" ? "Exit relative to your view; up means ahead" : "Exit direction on the maze"}"
      style="
        position:absolute;
        top:8px;
        left:50%;
        width:80px;
        height:80px;
        transform:translateX(-50%);
        pointer-events:none;
        filter:drop-shadow(0 3px 9px rgba(0,0,0,.75));
      "
    >
      <svg
        viewBox="0 0 80 80"
        width="80"
        height="80"
        aria-hidden="true"
      >
        <defs>
          <filter id="mist-pointer-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="31"
          fill="rgba(2,6,23,.86)"
          stroke="rgba(125,211,252,.5)"
          stroke-width="1"
        />
        ${spokes}
        <g transform="rotate(${directionDegrees} 40 40)">
          <path
            d="M72 40 L62 34 L62 46 Z"
            fill="#67e8f9"
            stroke="#e0f2fe"
            stroke-width="1"
            filter="url(#mist-pointer-glow)"
          />
        </g>
        <circle cx="40" cy="40" r="2.5" fill="#f8fafc" />
      </svg>
    </div>
  `;
}

function powerHudHtml(world) {
  if (world.viewMode !== "3d") {
    return "";
  }

  const stored = getStoredPowerUps(world);
  const active = getActivePowerUps(world);

  if (world.labyrinthMode) {
    if (world.mobileView) return "";

    const lightCount =
      Object.values(
        world.labyrinth?.ownedLights ?? {},
      ).filter(Boolean).length;

    return `
      <section style="
        position:absolute;
        top:54px;
        right:12px;
        width:205px;
        padding:9px 10px;
        border:1px solid rgba(167,139,250,.25);
        border-radius:10px;
        background:rgba(2,6,23,.78);
        color:#cbd5e1;
        font-size:9px;
        backdrop-filter:blur(4px);
      ">
        <strong style="color:#ddd6fe">LABYRINTH POWER</strong>
        <div style="margin-top:5px">
          LIGHTS ${lightCount} · BREAKERS ${
            world.labyrinth?.breakerCharges ?? 0
          }/10
        </div>
      </section>
    `;
  }

  const slotHtml = [0, 1, 2]
    .map((index) => {
      const power = stored[index];
      const legendary = power?.legendary;

      return `
        <div style="
          padding:6px;
          border-radius:7px;
          border:1px solid ${
            legendary
              ? "rgba(250,204,21,.8)"
              : power
                ? `${power.color}66`
                : "rgba(148,163,184,.14)"
          };
          background:rgba(15,23,42,.65);
          min-width:0;
        ">
          <strong style="
            color:${
              legendary
                ? "#facc15"
                : power?.color ?? "#64748b"
            };
            font-size:8px;
          ">${["Z", "X", "C"][index]}</strong>
          <div style="
            color:${power ? "#f8fafc" : "#64748b"};
            font-size:8px;
            overflow:hidden;
            text-overflow:ellipsis;
            white-space:nowrap;
          ">${power?.label ?? "Empty"}</div>
        </div>
      `;
    })
    .join("");

  const activeHtml = active.length
    ? active
        .map(
          (power) => `
            <div style="
              display:flex;
              justify-content:space-between;
              gap:6px;
              color:${power.legendary ? "#facc15" : "#cbd5e1"};
              font-size:8px;
            ">
              <span>${power.label}</span>
              <strong>${
                power.key === "regen" &&
                power.legendary &&
                Number.isFinite(power.healingRemaining)
                  ? `${Math.ceil(power.healingRemaining)} HP`
                  : Number.isFinite(power.remaining)
                    ? `${power.remaining.toFixed(1)}s`
                    : `${power.charges ?? "∞"} uses`
              }</strong>
            </div>
          `,
        )
        .join("")
    : '<div style="color:#64748b;font-size:8px">No active power-up</div>';

  if (world.mobileView) {
    return active.length ? `<div class="mist-mobile-active-powers">${activeHtml}</div>` : "";
  }

  return `
    <section style="
      position:absolute;
      top:70px;
      right:12px;
      width:220px;
      padding:9px;
      border:1px solid rgba(167,139,250,.25);
      border-radius:10px;
      background:rgba(2,6,23,.8);
      backdrop-filter:blur(4px);
    ">
      <div style="
        color:#ddd6fe;
        font-size:8px;
        font-weight:950;
        letter-spacing:.12em;
      ">POWER-UPS · Z / X / C</div>
      <div style="
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:5px;
        margin-top:6px;
      ">${slotHtml}</div>
      <div style="
        display:grid;
        gap:3px;
        margin-top:6px;
      ">${activeHtml}</div>
    </section>
  `;
}

function findButton(labels) {
  const normalized =
    labels.map(
      (label) => label.toUpperCase(),
    );

  return [...document.querySelectorAll("button")]
    .find((button) => {
      const text =
        button.textContent
          ?.trim()
          .toUpperCase() ?? "";

      return normalized.some(
        (label) =>
          text.includes(label),
      );
    });
}

function openThreeDSettings() {
  const gear =
    document.querySelector(".three-d-gear-only, .mobile-settings-gear");

  if (
    gear &&
    gear.getAttribute("aria-expanded") !== "true"
  ) {
    gear.click();
  }
}

function clickRestartControl() {
  const button = findButton(["START NEW MAZE"]);

  if (button) {
    button.click();
    return;
  }

  openThreeDSettings();

  window.setTimeout(
    () =>
      findButton(["START NEW MAZE"])?.click(),
    0,
  );
}

function clickMenuControl() {
  const button =
    findButton([
      "LEVEL MENU",
      "CHOOSE ANOTHER LEVEL",
    ]) ?? document.querySelector('.mobile-hud-actions [aria-label="Level menu"]');

  if (button) {
    button.click();
    return;
  }

  openThreeDSettings();

  window.setTimeout(
    () =>
      findButton([
        "LEVEL MENU",
        "CHOOSE ANOTHER LEVEL",
      ])?.click(),
    0,
  );
}

function getRemainingExitDistancePercent(world) {
  const startX =
    (world.start?.x ?? 1) + 0.5;
  const startY =
    (world.start?.y ?? 1) + 0.5;
  const exitX = world.exit
    ? world.exit.x + 0.5
    : startX;
  const exitY = world.exit
    ? world.exit.y + 0.5
    : startY;
  const initialDistance =
    Math.hypot(
      exitX - startX,
      exitY - startY,
    );

  if (world.victory || initialDistance <= 0.001) {
    return 0;
  }

  const remainingDistance =
    Math.hypot(
      exitX - world.player.x,
      exitY - world.player.y,
    );

  return Math.round(
    Math.max(
      0,
      Math.min(
        1,
        remainingDistance / initialDistance,
      ),
    ) * 100,
  );
}

function endStatsHtml(world) {
  const stats = [
    [
      "Enemies killed",
      Math.max(0, Math.floor(Number(world.kills) || 0)),
    ],
    [
      "Maze discovered",
      `${getDiscoveredPercent(world)}%`,
    ],
    [
      "Distance to exit",
      `${getRemainingExitDistancePercent(world)}%`,
    ],
  ];

  return stats
    .map(
      ([label, value]) => `
        <span style="
          display:inline-flex;
          align-items:baseline;
          gap:5px;
          color:#94a3b8;
          font-size:11px;
          line-height:1.35;
          white-space:nowrap;
        ">
          <span style="
            color:#64748b;
            font-size:9px;
            font-weight:850;
            letter-spacing:.08em;
            text-transform:uppercase;
          ">${label}</span>
          <strong style="
            color:#e2e8f0;
            font-size:12px;
            font-weight:900;
          ">${value}</strong>
        </span>
      `,
    )
    .join("");
}

function endOverlayHtml(world, state) {
  if (
    (!world.gameOver && !world.victory) ||
    state.hiddenTerminalWorld === world
  ) {
    return "";
  }

  return `
    <div style="
      position:absolute;
      inset:0;
      display:grid;
      place-items:center;
      pointer-events:none;
    ">
      <div style="
        display:grid;
        justify-items:center;
        gap:12px;
        margin-top:112px;
      ">
        <div
          role="status"
          aria-label="Run statistics"
          style="
            display:flex;
            flex-wrap:wrap;
            justify-content:center;
            gap:7px 16px;
            max-width:94%;
            padding:0 8px;
            text-shadow:0 2px 8px rgba(0,0,0,.9);
          "
        >${endStatsHtml(world)}</div>
        <button
          type="button"
          data-mist-action="restart"
          class="mist-play-again-button"
          style="
            min-width:270px;
            padding:17px 30px;
            border:2px solid rgba(255,255,255,.92);
            border-radius:16px;
            background:linear-gradient(135deg,#facc15,#67e8f9 52%,#22d3ee);
            color:#04111d;
            font:inherit;
            font-size:18px;
            font-weight:950;
            letter-spacing:.075em;
            cursor:pointer;
            pointer-events:auto;
            box-shadow:0 0 30px rgba(34,211,238,.75),0 0 58px rgba(250,204,21,.34);
          "
        >PLAY AGAIN</button>
        <button
          type="button"
          data-mist-action="menu"
          style="
            min-width:170px;
            padding:9px 14px;
            border:1px solid rgba(148,163,184,.25);
            border-radius:11px;
            background:rgba(15,23,42,.74);
            color:#94a3b8;
            font:inherit;
            font-size:11px;
            font-weight:800;
            cursor:pointer;
            pointer-events:auto;
          "
        >MAIN MENU</button>
      </div>
    </div>
  `;
}

function bindOverlayActions(root, world, state) {
  root
    .querySelector('[data-mist-action="restart"]')
    ?.addEventListener(
      "click",
      () => {
        state.hiddenTerminalWorld = world;
        state.lastMarkup = "";
        root.innerHTML = "";
        document.exitPointerLock?.();
        clickRestartControl();
      },
      { once: true },
    );

  root
    .querySelector('[data-mist-action="menu"]')
    ?.addEventListener(
      "click",
      () => {
        state.hiddenTerminalWorld = world;
        state.lastMarkup = "";
        root.innerHTML = "";
        document.exitPointerLock?.();
        clickMenuControl();
      },
      { once: true },
    );
}

function processVictory(world, state) {
  if (
    !world.victory ||
    world.labyrinthMode ||
    state.progressWorlds.has(world)
  ) {
    return;
  }

  state.progressWorlds.add(world);
  recordLevelCompletion(world.level.key);
  decorateLevelCards();
}

function updateOverlay(root, state) {
  decorateLevelCards();
  patchDesktopPowerHolder();

  const world = getWorld();

  patchTouchPowerSlot(world);
  patchWeaponHotkeyBadge(world);
  patchChargeBasedActivePowerUps(world);

  if (world) {
    processVictory(world, state);
  }

  const canvas = getCanvas();

  if (!world || !canvas) {
    root.style.display = "none";
    return;
  }

  if (state.world !== world) {
    state.world = world;
    state.hiddenTerminalWorld = null;
    state.lastMarkup = "";
    state.pointerIndex = null;
    state.pointerViewMode = world.viewMode;
    state.timerWorld = world;
    state.lastTimerSecond =
      world.labyrinthMode
        ? timerSecond(world)
        : null;
  }

  const rect = canvas.getBoundingClientRect();

  if (
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    root.style.display = "none";
    return;
  }

  root.style.display = "block";
  const container = world.mobileView ? canvas.parentElement : document.body;
  if (root.parentElement !== container) container.append(root);
  root.style.position = world.mobileView ? "absolute" : "fixed";
  root.style.zIndex = world.mobileView ? "6" : "9990";
  root.style.left = world.mobileView ? "0" : `${rect.left}px`;
  root.style.top = world.mobileView ? "0" : `${rect.top}px`;
  root.style.width = world.mobileView ? "100%" : `${rect.width}px`;
  root.style.height = world.mobileView ? "100%" : `${rect.height}px`;

  const second =
    world.labyrinthMode
      ? timerSecond(world)
      : null;

  queueTimerTick(
    world,
    second,
    state,
  );

  // Keep independent HUD sections mounted. A timer or power-up update must
  // not tear down the glowing pointer SVG and restart its rendering.
  for (const [name, markup] of [
    ["timer", timerHtml(world, second)],
    ["pointer", exitPointerHtml(world, state)],
    ["powers", powerHudHtml(world)],
  ]) {
    let section = state.sections[name];
    if (!section || section.parentNode !== root) {
      section = document.createElement("div");
      section.dataset.mistHudSection = name;
      section.style.position = "absolute";
      section.style.inset = "0";
      root.append(section);
      state.sections[name] = section;
    }
    if (section.__mistMarkup !== markup) {
      section.innerHTML = markup;
      section.__mistMarkup = markup;
    }
  }
}

export function installRuntimeEnhancements() {
  if (
    typeof document === "undefined" ||
    globalThis.__mistMazeRuntimeInstalled
  ) {
    return;
  }

  globalThis.__mistMazeRuntimeInstalled = true;

  ensureStyles();
  const root = ensureRoot();
  const state = {
    world: null,
    hiddenTerminalWorld: null,
    lastMarkup: "",
    timerWorld: null,
    lastTimerSecond: null,
    progressWorlds: new WeakSet(),
    sections: {},
    pointerIndex: null,
    pointerViewMode: null,
  };

  document.addEventListener(
    "click",
    interceptLockedLevel,
    true,
  );
  window.addEventListener(
    "keydown",
    handleKeyboardPowerSlot,
    true,
  );
  window.addEventListener(
    "mist-maze-progression-changed",
    decorateLevelCards,
  );
  window.setInterval(
    () => updateOverlay(root, state),
    UPDATE_MS,
  );

  updateOverlay(root, state);
}
