import { useEffect, useRef, useState } from "react";
import { WinterLodgeArt } from "./WinterLodgeArt.jsx";
import "../styles/winterLodge.css";

const VISITS = {
  1: {
    name: "Mountain Base",
    lines: [
      { text: "I see you're climbing, I see you wish to climb this mountain." },
      { climber: true, text: "Yes." },
      { text: "Well, if you really want to, you should be aware that heat kills nearly as many as the cold does." },
      { text: "Here. Take this ice water. Press C to use it. And it will immediately take ten hit points off your bar." },
    ],
  },
  3: {
    name: "Ember Ridge Lodge",
    lines: [
      { text: "The mountain gets harder to scale from here. You’ll need to upgrade your equipment." },
      { text: "I’d be willing to give you some new boots.", fit: true },
      { text: "That should do it. And now with the spring-loaded boots you'll be able to jump twice." },
    ],
  },
  6: {
    name: "Wind Gap Cabin",
    lines: [
      { text: "Fancy meeting you here." },
      { text: "The mountain is even harder now. You’ll need a way to move quickly from one place to another.", fit: true },
      { text: "My speedy boots should do the trick." },
    ],
  },
};

export function WinterLodge({ level, onLeave }) {
  const { name, lines } = VISITS[level];
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const action = useRef(null);
  const line = lines[index];
  const last = index === lines.length - 1;

  useEffect(() => {
    action.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!fading) return;
    // Change the climber's footwear while the entire room is black.
    const swap = window.setTimeout(() => setIndex(i => i + 1), 530);
    const finish = window.setTimeout(() => setFading(false), 1200);
    return () => {
      window.clearTimeout(swap);
      window.clearTimeout(finish);
    };
  }, [fading]);

  function advance() {
    if (fading) return;
    if (line.fit) setFading(true);
    else if (last) onLeave();
    else setIndex(i => i + 1);
  }

  return (
    <section className="winter-lodge" role="dialog" aria-modal="true" aria-label={name}
      onKeyDown={event => {
        if (event.target !== action.current || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        if (!event.repeat) advance();
      }}>
      <div className="lodge-stage">
        <WinterLodgeArt level={level} line={index} last={last} climberSpeaking={!!line.climber} />
        <span className="lodge-location">{name}</span>
        <button type="button" className="lodge-skip" onClick={() => !fading && onLeave()}>Skip</button>
      </div>
      <div className="lodge-panel">
        <div className="lodge-dialogue">
          <div className="lodge-line" aria-live="polite" aria-atomic="true">
            <div className="lodge-speaker">
              <strong>{line.climber ? "You" : "Old man"}</strong>
              <span className="lodge-steps" aria-hidden="true">
                {lines.map((entry, i) => <i key={entry.text} data-current={index === i} />)}
              </span>
            </div>
            <p>{line.text}</p>
          </div>
          <button type="button" ref={action} className="lodge-next" aria-disabled={fading} onClick={advance}>
            {last ? (level === 1 ? "Take water" : "Leave lodge") : line.fit && level === 3 ? "Try them on" : "Continue"}
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>
      {fading && <div className="lodge-fade" aria-hidden="true" />}
    </section>
  );
}
