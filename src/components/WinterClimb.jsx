import { useCallback, useEffect, useRef, useState } from "react";
import { createWinterClimb, dropWinterTorch, readWinterClimb, stepWinterClimb, useIceWater } from "../game/winterClimb.js";
import { WINTER_LEVELS } from "../game/winterLevels.js";
import { playerProgressId } from "../services/playerProgress.js";
import { drawWinterClimb } from "../game/winterClimbRendering.js";
import { WinterLodge } from "./WinterLodge.jsx";
import { flushTrackedPlay, recordGameFinished, recordGameStarted, recordTrackedPlay } from "../services/developerAnalytics.js";
import { formatTime } from "../utils/math.js";
import "../styles/winterClimb.css";

const LEFT_KEYS = ["a", "arrowleft"];
const RIGHT_KEYS = ["d", "arrowright"];
const JUMP_KEYS = [" ", "w", "arrowup"];

const RESULTS = {
  frozen: ["You froze", "Use the torches to stay warm and dodge incoming snowballs."],
  overheated: ["You overheated", "Use ice water to cool down by 10, or drop your torch."],
  fell: ["You fell", "Jump between ledges before the ice melts beneath you."],
};

function loadProgress(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const selected = WINTER_LEVELS.find(level => level.number === saved?.selected)?.number ?? 1;
    const cleared = WINTER_LEVELS.map(level => level.number)
      .filter(number => Array.isArray(saved?.cleared) && saved.cleared.includes(number));
    return { selected, cleared };
  } catch {
    return { selected: 1, cleared: [] };
  }
}

function WinterLevelPicker({ current, cleared, onSelect }) {
  return (
    <div className="winter-level-picker">
      <div className="winter-picker-heading">
        <strong>Choose a level</strong>
        <span>{cleared.length}/{WINTER_LEVELS.length} cleared</span>
      </div>
      <div className="winter-level-grid" role="group" aria-label="Winter Climb levels">
        {WINTER_LEVELS.map(({ number, name }) => {
          const complete = cleared.includes(number);
          return (
            <button key={number} type="button" className="winter-button winter-level" data-level={number}
              aria-pressed={number === current} title={name}
              aria-label={`Level ${number}, ${name}${complete ? ", cleared" : ""}`}
              onClick={() => onSelect(number)}>
              {number}
              {complete && <span className="winter-check" aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function WinterClimbEntry({ onOpen }) {
  return (
    <button type="button" className="winter-entry" onClick={onOpen}>
      <span className="winter-entry-copy">
        <strong>Winter Climb</strong>
        <span>Cross cracking ice, earn new boots and outrun avalanches on 10 climbs.</span>
      </span>
      <span className="winter-entry-action">Play <span aria-hidden="true">↗</span></span>
    </button>
  );
}

function TemperatureBar({ temperature }) {
  const extreme = temperature <= 20 ? "cold" : temperature >= 80 ? "hot" : "steady";
  return (
    <div className="winter-temperature" data-heat={extreme}>
      <div className="winter-temperature-label"><span>Temperature</span><strong>{temperature}</strong></div>
      <div className="winter-temperature-track" role="meter" aria-label="Temperature"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={temperature}>
        <span style={{ width: `${temperature}%` }} />
      </div>
      <div className="winter-temperature-limits" aria-hidden="true"><span>Freeze</span><span>Overheat</span></div>
    </div>
  );
}

export function WinterClimb({ onBack, playerName }) {
  const progressKey = `mist-maze-winter-v1-${playerProgressId(playerName)}`;
  const [progress, setProgress] = useState(() => loadProgress(progressKey));
  const [pausedWorld, setPausedWorld] = useState(null);
  const worldRef = useRef(null);
  if (!worldRef.current) worldRef.current = createWinterClimb(Math.random, progress.selected);
  const [hud, setHud] = useState(() => readWinterClimb(worldRef.current));
  const [phase, setPhase] = useState("ready");
  const phaseRef = useRef("ready");
  const canvasRef = useRef(null);
  const dialogRef = useRef(null);
  const keys = useRef(new Set());
  const pointers = useRef(new Map());
  const jump = useRef(false);

  useEffect(() => {
    try { localStorage.setItem(progressKey, JSON.stringify(progress)); }
    catch { /* A blocked or full storage area still allows this session to play. */ }
  }, [progress, progressKey]);

  const clearInput = useCallback(() => {
    keys.current.clear();
    pointers.current.clear();
    jump.current = false;
  }, []);

  const changePhase = useCallback((next) => {
    phaseRef.current = next;
    clearInput();
    setPhase(next);
  }, [clearInput]);

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    changePhase("paused");
    flushTrackedPlay(playerName);
  }, [changePhase, playerName]);

  const previewLevel = number => {
    if (phaseRef.current === "ready" && worldRef.current.level.number === number) return;
    if (phaseRef.current === "paused") setPausedWorld(worldRef.current);
    worldRef.current = createWinterClimb(Math.random, number);
    setHud(readWinterClimb(worldRef.current));
    changePhase("ready");
  };

  const backToPause = useCallback(() => {
    if (!pausedWorld) return;
    worldRef.current = pausedWorld;
    setHud(readWinterClimb(pausedWorld));
    setPausedWorld(null);
    changePhase("paused");
  }, [changePhase, pausedWorld]);

  const start = number => {
    if (phaseRef.current === "playing") return;
    const showBase = number === 1 && phaseRef.current === "ready";
    // Keep the previewed terrain on start. Retries and new levels get fresh layouts.
    if (phaseRef.current !== "ready" || worldRef.current.level.number !== number) {
      worldRef.current = createWinterClimb(Math.random, number);
    }
    setPausedWorld(null);
    setProgress(previous => ({ ...previous, selected: number }));
    setHud(readWinterClimb(worldRef.current));
    if (showBase) changePhase("lodge");
    else beginPlay();
  };

  const beginPlay = () => {
    changePhase("playing");
    void recordGameStarted({ playerName });
  };

  const dropTorch = useCallback(() => {
    if (phaseRef.current === "playing" && dropWinterTorch(worldRef.current)) {
      setHud(readWinterClimb(worldRef.current));
    }
  }, []);

  const drinkWater = useCallback(() => {
    if (phaseRef.current === "playing" && useIceWater(worldRef.current)) {
      canvasRef.current?.focus({ preventScroll: true });
      setHud(readWinterClimb(worldRef.current));
    }
  }, []);

  useEffect(() => {
    if (phase === "playing") canvasRef.current?.focus({ preventScroll: true });
    else dialogRef.current?.querySelector(".winter-primary")?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    function keyDown(event) {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === "escape" && !event.repeat) {
        if (phaseRef.current === "playing") pause();
        else if (phaseRef.current === "paused") changePhase("playing");
        else if (phaseRef.current === "ready" && pausedWorld) backToPause();
        else return;
        event.preventDefault();
      }
      if (phaseRef.current !== "playing") return;
      if (LEFT_KEYS.includes(key) || RIGHT_KEYS.includes(key) || key === "arrowdown") {
        event.preventDefault();
        keys.current.add(key);
      }
      if (JUMP_KEYS.includes(key) && !(key === " " && event.target instanceof Element && event.target.closest("button"))) {
        event.preventDefault();
        keys.current.add(key);
        if (!event.repeat) jump.current = true;
      }
      if (key === "e" && !event.repeat) dropTorch();
      if (key === "c" && !event.repeat) drinkWater();
    }

    const keyUp = (event) => keys.current.delete(event.key.toLowerCase());
    const visibility = () => { if (document.hidden) pause(); };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [backToPause, changePhase, drinkWater, dropTorch, pause, pausedWorld]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let drawnWorld = null;
    let dirty = true;
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      dirty = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let frame;
    let previous = 0;
    let lastHud = 0;
    const loop = (now) => {
      const dt = previous ? (now - previous) / 1000 : 0;
      previous = now;
      const world = worldRef.current;
      if (phaseRef.current === "playing" && !document.hidden && dt > 0) {
        const heldPointers = [...pointers.current.values()];
        const before = world.time;
        stepWinterClimb(world, dt, {
          left: LEFT_KEYS.some(key => keys.current.has(key)) || heldPointers.includes("left"),
          right: RIGHT_KEYS.some(key => keys.current.has(key)) || heldPointers.includes("right"),
          jump: jump.current,
          jumpHeld: JUMP_KEYS.some(key => keys.current.has(key)) || heldPointers.includes("jump"),
          down: keys.current.has("arrowdown") || heldPointers.includes("down"),
        }, { width, height });
        jump.current = false;
        recordTrackedPlay(playerName, world.time - before);
        dirty = true;
        if (world.status !== "playing") {
          setHud(readWinterClimb(world));
          if (world.status === "sheltered") {
            const number = world.level.number;
            setProgress(previous => ({
              selected: Math.min(number + 1, WINTER_LEVELS.length),
              cleared: previous.cleared.includes(number) ? previous.cleared : [...previous.cleared, number],
            }));
          }
          const lodge = world.status === "sheltered" && [3, 6].includes(world.level.number);
          changePhase(lodge ? "lodge" : "ended");
          flushTrackedPlay(playerName);
          void recordGameFinished({ playerName });
        } else if (now - lastHud >= 85) {
          setHud(readWinterClimb(world));
          lastHud = now;
        }
      }
      if ((dirty || world !== drawnWorld) && width > 0 && height > 0) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawWinterClimb(ctx, world, width, height);
        drawnWorld = world;
        dirty = false;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      flushTrackedPlay(playerName);
    };
  }, [changePhase, playerName]);

  const beginMove = (direction, event) => {
    if (event.button !== 0 || phaseRef.current !== "playing") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, direction);
  };
  const endMove = (event) => { pointers.current.delete(event.pointerId); };
  const { level } = hud;
  const speedy = level.boots === "speedy";
  const controls = speedy ? "Jump twice. Hold ↓ with left, right or jump to boost. Turning cancels it."
    : level.boots ? "Jump a second time in midair to reach higher shelves."
    : `Platforms are solid. Drop your ${level.torchSeconds}s torch before you overheat.`;
  const torchTime = hud.torchTime > 0 ? `${(Math.ceil(hud.torchTime * 10) / 10).toFixed(1)}s` : "";
  const playing = phase === "playing";
  const ready = phase === "ready";
  const paused = phase === "paused";
  const won = hud.status === "sheltered";
  const next = WINTER_LEVELS[level.number];
  const allCleared = progress.cleared.length === WINTER_LEVELS.length;
  let title = level.name;
  let description = level.hint;
  let action = "Start climb";
  if (paused) {
    title = "Climb paused";
    action = "Resume";
  } else if (won) {
    if (next) {
      title = "You reached shelter";
      description = `Up next · ${next.name}. ${next.hint}`;
      action = "Next level";
    } else {
      title = allCleared ? "All 10 peaks cleared" : "Final summit reached";
      description = allCleared ? "You reached every shelter in Winter Climb."
        : `You cleared ${progress.cleared.length} of ${WINTER_LEVELS.length} levels. Pick another peak to keep climbing.`;
      action = "Replay";
    }
  } else if (phase === "ended") {
    [title, description] = RESULTS[hud.status] ?? ["Climb over", level.hint];
    action = "Retry";
  }

  const primaryAction = () => {
    if (paused) changePhase("playing");
    else start(won && next ? next.number : level.number);
  };

  return (
    <main className="winter-screen">
      {phase === "lodge" && <WinterLodge level={level.number}
        onLeave={level.number === 1 ? beginPlay : () => start(next.number)} />}
      <header className="winter-header">
        <div className="winter-run-label" data-level={level.number}>
          <strong>Winter Climb</strong>
          <span>Level {level.number}/{WINTER_LEVELS.length} · {Math.round(hud.progress * 100)}% · {formatTime(hud.time)}</span>
        </div>
        <TemperatureBar temperature={hud.temperature} />
        {playing && (
          <div className="winter-header-actions">
            <button type="button" className="winter-button winter-water" onClick={drinkWater}
              aria-label="Ice water, cool down by 10" title="Ice water (C) · −10 heat">
              <svg viewBox="0 0 16 20" width="14" height="19" aria-hidden="true">
                <path d="M5 1h6v5l3 3v9H2V9l3-3Z" fill="#21496a" stroke="#94e1fa" strokeWidth="1.6" />
                <path d="M4 11h3v1h5v4H4Z" fill="#85dffc" />
                <path d="M4 2h8" stroke="#d4f7ff" strokeWidth="3" />
              </svg>
              Water
            </button>
            <button type="button" className="winter-button winter-pause" onClick={pause}>Pause</button>
          </div>
        )}
      </header>

      <div className="winter-stage">
        <canvas ref={canvasRef} className="winter-canvas" tabIndex={playing ? 0 : -1}
          aria-label={`Winter Climb. A and D or the arrow keys to move, Space to jump, E to drop your torch, C for ice water. ${controls}`} />
        {playing && level.boots && (
          <div className="winter-gear" data-active={hud.boostTime > 0}>
            <span aria-hidden="true">{hud.airJump ? "↑↑" : "·"}</span>
            {hud.boostTime > 0 ? `2× · ${hud.boostTime.toFixed(1)}s` : speedy ? "Speedy boots" : "Spring boots"}
          </div>
        )}
        {playing && (hud.notice || hud.stunTime > 0) && (
          <div className="winter-notice" role="status">
            {hud.stunTime > 0 ? `${hud.notice} · Stuck ${hud.stunTime.toFixed(1)}s` : hud.notice}
          </div>
        )}
        {!playing && phase !== "lodge" && (
          <div className="winter-overlay">
            <section ref={dialogRef} className="winter-dialog" data-phase={phase}
              role="dialog" aria-modal="true" aria-labelledby="winter-title">
              <div className="winter-brief" aria-live="polite">
                <div className="winter-level-label">
                  Level {level.number} of {WINTER_LEVELS.length}{!ready && ` · ${level.name}`}
                </div>
                <h1 id="winter-title">{title}</h1>
                <p>{description}</p>
                {(ready || (paused && level.boots)) && (
                  <p className="winter-instructions">
                    {controls}
                  </p>
                )}
              </div>
              {ready && (
                <WinterLevelPicker current={level.number} cleared={progress.cleared} onSelect={previewLevel} />
              )}
              <div className="winter-dialog-actions">
                <button type="button" className="winter-button winter-primary" onClick={primaryAction}>{action}</button>
                {(paused || (won && next)) && (
                  <button type="button" className="winter-button" onClick={() => start(level.number)}>
                    {paused ? "Restart" : "Replay"}
                  </button>
                )}
                {!ready && (
                  <button type="button" className="winter-button" onClick={() => previewLevel(level.number)}>Levels</button>
                )}
                <button type="button" className="winter-button" onClick={pausedWorld ? backToPause : onBack}>
                  {pausedWorld ? "Back to pause" : "Main menu"}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      <footer className="winter-footer">
        <p className="winter-keys">A / D or ← / → to move · Space to {level.boots ? "double jump" : "jump"}
          {speedy && " · ↓ + move or jump to boost"} · C for water · E to drop torch · Esc to pause</p>
        {playing && (
          <div className="winter-controls" aria-label="Touch controls" data-speedy={speedy}>
            <div className="winter-movement">
              {[["left", "←"], ["right", "→"]].map(([direction, icon]) => (
                <button key={direction} type="button" className="winter-button"
                  aria-label={`Move ${direction}`}
                  onPointerDown={(event) => beginMove(direction, event)}
                  onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}>
                  {icon}
                </button>
              ))}
            </div>
            <div className="winter-actions">
              <button type="button" className="winter-button winter-drop" disabled={!torchTime} onClick={dropTorch}
                aria-label="Drop torch">
                {torchTime ? `Drop · ${torchTime}` : "No torch"}
              </button>
              {speedy && (
                <button type="button" className="winter-button winter-boost" aria-label="Boost with movement or jump"
                  data-active={hud.boostTime > 0}
                  onPointerDown={event => beginMove("down", event)}
                  onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}>
                  ↓ Boost
                </button>
              )}
              <button type="button" className="winter-button winter-primary winter-jump"
                onPointerDown={event => {
                  if (event.button !== 0) return;
                  beginMove("jump", event);
                  jump.current = true;
                }}
                onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}
                onClick={(event) => { if (event.detail === 0) jump.current = true; }}>
                Jump
              </button>
            </div>
          </div>
        )}
        {playing && <span className="winter-torch-time">{torchTime ? `Torch · ${torchTime}` : "No torch"}</span>}
      </footer>
    </main>
  );
}
