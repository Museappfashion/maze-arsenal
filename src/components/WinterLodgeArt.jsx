import { useEffect, useRef } from "react";
import { drawWinterScene } from "../game/winterScene.js";

export function WinterLodgeArt({ level, line, last, climberSpeaking }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let frame;
    let previous = -1;
    function draw(now) {
      const tick = reduced.matches ? 0 : Math.floor((now - start) / 100);
      if (tick === previous) return;
      previous = tick;
      drawWinterScene(ctx, { level, last, climberSpeaking, tick });
    }
    function resize() {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      const portrait = width / height < 1.25;
      const scale = portrait ? Math.min(width / 270, height / 290) : Math.min(width / 440, height / 220);
      el.width = Math.round(width / scale);
      el.height = Math.round(height / scale);
      previous = -1;
      draw(performance.now());
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    function loop(now) {
      draw(now);
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [level, line, last, climberSpeaking]);

  const description = level === 1
    ? "The old man meets the climber on a snowy trail at the foot of the mountain."
    : "A log cabin with six wooden chairs around a table and a stone fireplace. " +
      (level === 6 ? "A pot of stew simmers over the fire." : "The old man offers the climber spring-loaded boots.");
  return <canvas ref={canvas} className="lodge-art" aria-label={description} role="img" />;
}
