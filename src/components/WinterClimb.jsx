import { useCallback, useEffect, useRef, useState } from "react";
import { createWinterClimb, dropWinterTorch, readWinterClimb, stepWinterClimb, TORCH_SECONDS } from "../game/winterClimb.js";
import { drawWinterClimb } from "../game/winterClimbRendering.js";
import { flushTrackedPlay, recordGameFinished, recordGameStarted, recordTrackedPlay } from "../services/developerAnalytics.js";
import { formatTime } from "../utils/math.js";
import "../styles/winterClimb.css";

const LEFT_KEYS = ["a", "arrowleft"];
const RIGHT_KEYS = ["d", "arrowright"];
const JUMP_KEYS = [" ", "w", "arrowup"];

const RESULTS = {
  frozen: ["You froze", "Use the torches to stay warm and dodge incoming snowballs."],
  overheated: ["You overheated", "Drop your torch when the temperature gets close to the hot end."],
  fell: ["You fell", "Jump between ledges before the ice melts beneath you."],
  sheltered: ["You reached shelter", "You made it through the storm."],
};

export function WinterClimbEntry({ onOpen }) {
  return (
    <button type="button" className="winter-entry" onClick={onOpen}>
      <span className="winter-entry-copy">
        <strong>Winter Climb</strong>
        <span>Dodge snowballs and fight the wind on a new climb every run.</span>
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
  const worldRef = useRef(null);
  if (!worldRef.current) worldRef.current = createWinterClimb();
  const [hud, setHud] = useState(() => readWinterClimb(worldRef.current));
  const [phase, setPhase] = useState("ready");
  const phaseRef = useRef("ready");
  const canvasRef = useRef(null);
  const dialogRef = useRef(null);
  const keys = useRef(new Set());
  const pointers = useRef(new Map());
  const jump = useRef(false);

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

  const start = () => {
    // Start on the terrain shown behind the instructions. Only retries reroll it.
    if (phaseRef.current !== "ready") worldRef.current = createWinterClimb();
    setHud(readWinterClimb(worldRef.current));
    changePhase("playing");
    void recordGameStarted({ playerName });
  };

  const dropTorch = useCallback(() => {
    if (phaseRef.current === "playing" && dropWinterTorch(worldRef.current)) {
      setHud(readWinterClimb(worldRef.current));
    }
  }, []);

  useEffect(() => {
    if (phase === "playing") canvasRef.current?.focus({ preventScroll: true });
    else dialogRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    function keyDown(event) {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (key === "escape" && !event.repeat) {
        if (phaseRef.current === "playing") pause();
        else if (phaseRef.current === "paused") changePhase("playing");
        else return;
        event.preventDefault();
      }
      if (phaseRef.current !== "playing") return;
      if (LEFT_KEYS.includes(key) || RIGHT_KEYS.includes(key)) {
        event.preventDefault();
        keys.current.add(key);
      }
      if (JUMP_KEYS.includes(key) && !(key === " " && event.target instanceof Element && event.target.closest("button"))) {
        event.preventDefault();
        if (!event.repeat) jump.current = true;
      }
      if (key === "e" && !event.repeat) dropTorch();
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
  }, [changePhase, dropTorch, pause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let ratio = 1;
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
        }, { width, height });
        jump.current = false;
        recordTrackedPlay(playerName, world.time - before);
        dirty = true;
        if (world.status !== "playing") {
          setHud(readWinterClimb(world));
          changePhase("ended");
          flushTrackedPlay(playerName);
          void recordGameFinished({ playerName });
        } else if (now - lastHud >= 85) {
          setHud(readWinterClimb(world));
          lastHud = now;
        }
      }
      if (dirty && width > 0 && height > 0) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawWinterClimb(ctx, world, width, height);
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
  const holdingTorch = hud.torchTime > 0;
  const playing = phase === "playing";
  const [title, description] = phase === "ready"
    ? ["Winter Climb", `Climb to the shelter. Dodge snowballs and push against gusts to slow your drift. Torches warm you for ${TORCH_SECONDS} seconds. Heat melts ice faster, so drop your torch before you overheat.`]
    : phase === "paused"
      ? ["Climb paused", "Take a break, then pick up where you left off."]
      : RESULTS[hud.status] ?? [];

  return (
    <main className="winter-screen">
      <header className="winter-header">
        <div className="winter-run-label">
          <strong>Winter Climb</strong>
          <span>{Math.round(hud.progress * 100)}% climbed · {formatTime(hud.time)}</span>
        </div>
        <TemperatureBar temperature={hud.temperature} />
        {playing && <button type="button" className="winter-button winter-pause" onClick={pause}>Pause</button>}
      </header>

      <div className="winter-stage">
        <canvas ref={canvasRef} className="winter-canvas" tabIndex={playing ? 0 : -1}
          aria-label="Winter Climb platformer. Use A and D or the arrow keys to move, Space to jump, and E to drop your torch." />
        {playing && hud.gustDirection !== 0 && (
          <div className="winter-wind" data-active={hud.gustActive} role="status">
            {hud.gustActive ? "Gust" : "Gust coming"} {hud.gustDirection > 0 ? "→" : "←"}
            {hud.gustActive && (hud.gustDirection > 0 ? " · Hold ←" : " · Hold →")}
          </div>
        )}
        {playing && hud.notice && <div className="winter-notice" role="status">{hud.notice}</div>}
        {!playing && (
          <div className="winter-overlay">
            <section ref={dialogRef} className="winter-dialog" role="dialog" aria-modal="true" aria-labelledby="winter-title">
              <h1 id="winter-title">{title}</h1>
              <p>{description}</p>
              <div className="winter-dialog-actions">
                <button type="button" className="winter-button winter-primary"
                  onClick={phase === "paused" ? () => changePhase("playing") : start}>
                  {phase === "ready" ? "Start climb" : phase === "paused" ? "Resume" : "Play again"}
                </button>
                {phase === "paused" && <button type="button" className="winter-button" onClick={start}>Restart</button>}
                <button type="button" className="winter-button" onClick={onBack}>Level menu</button>
              </div>
            </section>
          </div>
        )}
      </div>

      <footer className="winter-footer">
        <p className="winter-keys">A / D or ← / → to move · Space to jump · E to drop torch · Esc to pause</p>
        {playing && (
          <div className="winter-controls" aria-label="Touch controls">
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
              <button type="button" className="winter-button winter-drop" disabled={!holdingTorch} onClick={dropTorch}
                aria-label="Drop torch">
                {holdingTorch ? `Drop · ${Math.ceil(hud.torchTime)}s` : "No torch"}
              </button>
              <button type="button" className="winter-button winter-primary winter-jump"
                onPointerDown={(event) => { if (event.button === 0) jump.current = true; }}
                onClick={(event) => { if (event.detail === 0) jump.current = true; }}>
                Jump
              </button>
            </div>
          </div>
        )}
        {playing && <span className="winter-torch-time">{holdingTorch ? `Torch · ${Math.ceil(hud.torchTime)}s` : "No torch"}</span>}
      </footer>
    </main>
  );
}
