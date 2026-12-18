import { useEffect, useRef, useState } from "react";
import { WinterLodgeArt } from "./WinterLodgeArt.jsx";
import "../styles/winterLodge.css";

const VISITS = {
  3: {
    name: "Ember Ridge Lodge",
    lines: [
      { text: "Come in and warm yourself by the fire. The mountain gets much harder to climb from here." },
      { climber: true, text: "I saw those high ledges on the way in. How am I going to reach them?" },
      { text: "You’ll need to upgrade your gear. I’ve got a pair of boots you can have. Let me fit them for you.", fit: true },
      { text: "That should do it. And now with the spring-loaded boots you'll be able to jump twice." },
      { text: "When you’re near the top of your first jump, jump again. Those springs will carry you the rest of the way." },
    ],
  },
  6: {
    name: "Wind Gap Cabin",
    lines: [
      { text: "Fancy meeting you here." },
      { climber: true, text: "You beat me up here? And you’ve already got supper cooking?" },
      { text: "Aye, help yourself. The mountain gets even harder now. When an avalanche hits, you’ll need to get from one ledge to the next in a hurry." },
      { text: "My speedy boots should do the trick. They’re yours, and I’ll keep the springs in them.", fit: true },
      { text: "There. You can still jump twice. Hold ↓ with a direction or a jump to run at twice your speed for two seconds." },
      { text: "Turn around and the boost ends. Watch the snow above you. Get clear of it or take cover under a ledge!" },
    ],
  },
};

export function WinterLodge({ level, onLeave }) {
  const { name, lines } = VISITS[level];
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const action = useRef(null);
  const line = lines[index];
  const fitted = index > lines.findIndex(entry => entry.fit);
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
        <WinterLodgeArt upper={level === 6} fitted={fitted} speaking={line.climber ? "climber" : "old-man"} />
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
            {last ? "Leave lodge" : line.fit ? "Try them on" : "Continue"}
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>
      {fading && <div className="lodge-fade" aria-hidden="true" />}
    </section>
  );
}
