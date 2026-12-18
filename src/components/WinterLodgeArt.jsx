import { useEffect, useState } from "react";

function Materials({ upper }) {
  return (
    <defs>
      <linearGradient id="log-shine" x2="0" y2="1">
        <stop stopColor="#40232a" />
        <stop offset=".15" stopColor="#945035" />
        <stop offset=".78" stopColor="#63342b" />
        <stop offset="1" stopColor="#45232a" />
      </linearGradient>
      <pattern id="log-wall" width="348" height="42" patternUnits="userSpaceOnUse">
        <rect width="348" height="42" fill="url(#log-shine)" />
        <path d="M0 10Q67 6 99 12T178 12T277 8L348 10M0 29Q75 26 126 31T209 26Q263 21 305 28L348 29" stroke="#39202b" strokeOpacity=".45" fill="none" strokeWidth="2" />
        <path d="M56 18q51-6 87 0M221 16h57M296 33h31" stroke="#ffb565" strokeOpacity=".19" strokeWidth="2" fill="none" />
        <ellipse cx="202" cy="20" rx="13" ry="5" fill="#51282a" stroke="#a15a3a" strokeWidth="2" />
        <ellipse cx="202" cy="20" rx="6" ry="2" fill="#301d27" />
      </pattern>
      <linearGradient id="night-sky" x2="0" y2="1">
        <stop stopColor={upper ? "#201c4f" : "#123455"} />
        <stop offset="1" stopColor={upper ? "#bb97bd" : "#8accdc"} />
      </linearGradient>
      <linearGradient id="floor-boards" x2="0" y2="1">
        <stop stopColor="#4f2928" />
        <stop offset=".25" stopColor="#975337" />
        <stop offset=".7" stopColor="#683628" />
        <stop offset="1" stopColor="#281a25" />
      </linearGradient>
      <linearGradient id="chair-back" x2="0" y2="1">
        <stop stopColor="#d18346" />
        <stop offset=".22" stopColor="#854125" />
        <stop offset="1" stopColor="#512523" />
      </linearGradient>
      <radialGradient id="firelight">
        <stop stopColor="#ffda68" stopOpacity=".82" />
        <stop offset=".35" stopColor="#ff872f" stopOpacity=".42" />
        <stop offset="1" stopColor="#ff7b28" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="hearth">
        <stop stopColor="#fc7731" />
        <stop offset=".56" stopColor="#9e3620" />
        <stop offset="1" stopColor="#281922" />
      </radialGradient>
      <linearGradient id="iron" x2="0" y2="1">
        <stop stopColor="#6e6260" /><stop offset=".26" stopColor="#392d35" /><stop offset=".8" stopColor="#211d29" /><stop offset="1" stopColor="#b45438" />
      </linearGradient>
      <pattern id="lodge-knit" width="36" height="18" patternUnits="userSpaceOnUse">
        <path d="M0 9 18 0 36 9 18 18Z" fill="#ebac61" /><path d="M8 9 18 4 28 9 18 14Z" fill="#7c302a" />
      </pattern>
      <clipPath id="window-glass"><rect width="290" height="161" /></clipPath>
    </defs>
  );
}

function Window({ upper }) {
  return (
    <g>
      <rect x="-22" y="-19" width="334" height="209" rx="4" fill="#321d22" />
      <rect x="-14" y="-13" width="318" height="186" rx="3" fill="#b66a39" stroke="#502725" strokeWidth="5" />
      <g clipPath="url(#window-glass)">
        <rect width="290" height="161" fill="url(#night-sky)" />
        <circle cx={upper ? 56 : 220} cy="37" r="19" fill="#ffefc7" />
        <path d="M-20 117 56 40 118 99 174 53 290 135V169H0" fill="#47668d" />
        <path d="M23 74 56 40 95 78 65 65 54 72 47 62ZM143 79 174 53 221 86 184 72 171 80 165 70Z" fill="#d6eafa" />
        <path d="M-10 100Q75 164 172 119T315 109V164H0" fill="#bedce9" />
        {[10, 36, 82, 109, 189, 235, 259, 284].map((x, i) => (
          <g key={x} transform={`translate(${x} 166) scale(${0.49 + (i * 7 % 5) / 7})`}>
            <path d="M0-88-18-45H-10L-27-18H-19L-31 0H31L19-18H27L10-45H18Z" fill="#16374c" />
            <path d="M0-90-13-58 0-67 11-60ZM-11-45-21-29-1-37 18-32 8-45 0-49Z" fill="#e3f6fa" />
          </g>
        ))}
        <g className="lodge-snow">
          {Array.from({ length: 47 }, (_, i) => <circle key={i} cx={(i * 71.8) % 300} cy={(i * 41.3) % 203 - 40} r={i % 3 ? 1.3 : 2.3} fill="#fff" />)}
        </g>
      </g>
      <path d="M0 79H290M97 0V161M193 0V161" fill="none" stroke="#472426" strokeWidth="10" />
      <path d="M0 76H290M94 0V161M190 0V161" fill="none" stroke="#945130" strokeWidth="3" />
      <rect x="-28" y="164" width="346" height="17" rx="3" fill="#784029" stroke="#341d21" strokeWidth="5" />
      <path d="M-24 167H314" stroke="#e19955" strokeWidth="4" />
      {[-1, 1].map(side => (
        <g key={side} transform={`translate(${side === 1 ? 0 : 290} 0) scale(${side} 1)`}>
          <path d="M-21-18H46Q41 41 7 84L26 150-23 159Z" fill={upper ? "#285053" : "#852e2a"} stroke="#402126" strokeWidth="4" />
          <path d="M19-13Q13 42-4 83L4 152" stroke="#321e29" strokeOpacity=".42" fill="none" strokeWidth="9" />
          <path d="M-23 81 9 87" stroke="#f0b960" strokeWidth="9" />
        </g>
      ))}
    </g>
  );
}

function Hearth({ upper }) {
  return (
    <g>
      <ellipse cx="0" cy="4" rx="198" ry="30" fill="#20132088" />
      <path d="M-153 1V-168L-93-234V-424H93V-229L153-162V1Z" fill="#3c292a" />
      {Array.from({ length: 11 }, (_, i) => {
        const w = i >= 7 ? 90 : i === 6 ? 117 : 149;
        const y = -32 * (i + 1);
        const joints = i % 2 ? [-w, -w * 0.29, w * 0.4, w] : [-w, -w * 0.54, 5, w * 0.62, w];
        return joints.slice(1).map((end, j) => (
          <g key={i + "-" + j}>
            <rect x={joints[j] + 2} y={y} width={end - joints[j] - 4} height="29" rx="6"
              fill={["#775352", "#926354", "#6c4948", "#815849"][(i + j * 3) % 4]} />
            <path d={`M${joints[j] + 8} ${y + 4}H${end - 9}`} stroke="#edaf72" opacity=".36" strokeWidth="3" />
          </g>
        ));
      })}
      <path d="M-102 0V-72C-102-169 102-169 102-72V0Z" stroke="#3a2024" strokeWidth="14" fill="url(#hearth)" />
      <path d="M-104-3V-72C-104-170 104-170 104-72V-3" stroke="#bc8166" strokeWidth="16" strokeDasharray="37 5" fill="none" />
      <rect x="-168" y="-186" width="336" height="26" rx="4" stroke="#382024" strokeWidth="6" fill="#7f4027" />
      <path d="M-164-181H164M-147-170H-84M-38-171H61" stroke="#db8b45" strokeWidth="4" />
      <rect x="-168" width="336" height="20" rx="4" fill="#72504b" stroke="#392024" strokeWidth="5" />
      <path d="M-163 2H163" stroke="#edaf76" strokeWidth="5" />
      <circle className="lodge-glow" cy="-45" r="259" fill="url(#firelight)" />
      {[-43, -8, 32, 57].map((x, i) => (
        <g key={x} transform={`translate(${x} -11) scale(${[0.82, 1.19, 0.92, 0.53][i]})`}>
          <g className="lodge-fire" style={{ animationDelay: -i * 0.17 + "s" }}>
            <path d="M-27 0C-48-33-21-46-26-69Q-12-60-10-47C7-69-2-86 8-93 9-62 52-37 24 0Z" fill="#fc7628" />
            <path d="M-22-1Q-31-26-12-42L-9-31Q6-45 6-67C12-50 32-24 17-1Z" fill="#ffca44" />
            <path d="M-11 0Q-17-18 4-34Q4-21 14 0Z" fill="#fff6ab" />
          </g>
        </g>
      ))}
      <path d="M-65-19 57-6M-51-4 63-22" stroke="#522524" strokeWidth="15" strokeLinecap="round" />
      <path d="M-65-24 0-16M9-17 62-25" stroke="#ff9c3f" strokeWidth="4" />
      {upper ? (
        <g>
          <path d="M0-158V-110M-48-58Q-9-162 48-58" fill="none" stroke="#271d26" strokeWidth="6" />
          <path d="M-48-71H48Q65-16 0-17T-48-71Z" fill="url(#iron)" stroke="#2f2026" strokeWidth="5" />
          <ellipse cy="-69" rx="55" ry="8" fill="#251c25" stroke="#886751" strokeWidth="4" />
          <ellipse cy="-67" rx="41" ry="4" fill="#c87138" />
          <path d="M19-67 48-110" stroke="#ba7e4e" strokeWidth="6" strokeLinecap="round" />
          <path className="lodge-steam" d="M-16-77q11-14 0-24t0-26M6-75q11-14 0-24t0-28" stroke="#fff1cf" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g transform="translate(0 -242)">
          <circle r="41" fill="#492928" stroke="#b16d3f" strokeWidth="6" />
          <circle r="31" fill="#ecc582" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M0-28v5" stroke="#5f3529" strokeWidth="3" />)}
          <path d="M-13-9 0 0 9-19" stroke="#462728" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {[-129, 115, 131].map((x, i) => (
        <g key={x} transform={`translate(${x} -189) scale(1 ${1 + (i % 2) * 0.4})`}>
          <circle cy="-29" r="48" fill="url(#firelight)" />
          <rect x="-6" y="-21" width="12" height="21" fill="#ebbf78" />
          <path className="lodge-fire" d="M0-22Q-10-27 0-39Q11-27 0-22" fill="#fff4ac" />
        </g>
      ))}
    </g>
  );
}

function Chair({ x, front }) {
  return (
    <g className="lodge-chair" transform={`translate(${x} ${front ? 94 : 10})`} stroke="#371d20" strokeWidth="4" strokeLinejoin="round">
      <path d="M-28 0-32 44M28 0 32 44" strokeWidth="12" />
      <path d="M-28 0-32 44M28 0 32 44" stroke="#8f4829" strokeWidth="6" />
      <path d="M-33-12H33L40 5H-40Z" fill="#c1753e" />
      <path d="M-34 4V-96Q0-108 34-96V4H23V-73H5V-10H-5V-73H-23V4Z" fill="url(#chair-back)" />
      <path d="M-33-95Q0-106 33-95" stroke="#ebab5c" fill="none" />
      <rect x="-39" y="-28" width="78" height="16" rx="3" fill="#914727" />
      {[-28, 28].map(dx => <circle key={dx} cx={dx} cy="-86" r="3.5" fill="#ffc16d" stroke="none" />)}
    </g>
  );
}

function DiningTable({ upper }) {
  const seats = [-122, 0, 122];
  return (
    <g>
      <ellipse cy="98" rx="218" ry="49" fill="#24151a99" />
      {seats.map(x => <Chair key={x} x={x} />)}
      <path d="M-186 8H-162L-166 114H-182ZM186 8H162L166 114H182Z" fill="#793822" stroke="#3b2020" strokeWidth="5" />
      <path d="M-179-35H179L204 30V48H-204V30Z" fill="#804228" stroke="#3b2020" strokeWidth="6" strokeLinejoin="round" />
      <path d="M-179-35H179L204 30H-204Z" fill="#ce8040" stroke="#582925" strokeWidth="4" />
      <path d="M-185-13H185M-194 8H194" stroke="#93502a" strokeWidth="2" />
      <path d="M-196 28H196M-180-30H171M-144 0H-34M63 18H148" stroke="#f2ad59" strokeWidth="4" />
      <path d="M-44-34H44L49 45H-49Z" fill={upper ? "#21595a" : "#882b2b"} />
      <path d="M-39-34-43 45M39-34 43 45" stroke="#efab5e" strokeWidth="3" />
      <rect x="-48" y="26" width="96" height="16" fill="url(#lodge-knit)" />
      {upper ? (
        <g>
          <path d="M-53-22Q-33-40-4-28T48-18V-8H-45Z" fill="#e6a64e" />
          <path d="M-59-16H59L39 9H-40Z" fill="#904126" stroke="#502624" strokeWidth="4" />
          <path d="M-44-7H45" stroke="#efb467" strokeWidth="4" />
        </g>
      ) : (
        <g transform="translate(-60 0) scale(.78)">
          <circle className="lodge-glow" cy="-39" r="105" fill="url(#firelight)" />
          <path d="M-12-64Q-16-102 0-102T12-64" fill="none" stroke="#43231d" strokeWidth="5" />
          <path d="M-22-62H22L16-6H-16Z" fill="#ffbf51" stroke="#4d2b21" strokeWidth="5" />
          <ellipse cy="-32" rx="9" ry="21" fill="#fffabc" />
          <path d="M-32-63-15-81H15L32-63ZM-24-9H24L29 3H-29Z" fill="#49282a" stroke="#301b21" strokeWidth="4" />
        </g>
      )}
      {[-103, 111].map(x => (
        <g key={x} transform={`translate(${x} 6)`}>
          <ellipse rx="30" ry="6" fill="#864127" />
          <path d="M13-23Q41-26 33-12Q29-6 12-8" stroke="#f9d398" fill="none" strokeWidth="6" />
          <path d="M-16-28H17L14-3Q0 2-14-3Z" fill="#f1cd99" />
          <ellipse cy="-27" rx="17" ry="5" fill="#59322c" stroke="#fce8ba" strokeWidth="3" />
        </g>
      ))}
      {seats.map(x => <Chair key={x} x={x} front />)}
    </g>
  );
}

function ClimbersBoot({ type, x }) {
  return (
    <g transform={`translate(${x} 0)`} stroke="#231d28" strokeWidth="4" strokeLinejoin="round">
      <path d="M-16-36H13L17-22Q39-21 35-7H-17Z" fill={type === "speedy" ? "#2b9489" : type ? "#d4862d" : "#723b2a"} />
      <path d="M-20-7H36V1H-20Z" fill="#322633" />
      {type ? (
        <>
          <path d="M-13-30H12L-11-24 13-18-10-12" fill="none" stroke="#ffe69a" />
          <path d="M-14-5H30" stroke={type === "speedy" ? "#81ffea" : "#ffce64"} />
          {type === "speedy" && <path d="M-12-29-38-36-29-22-35-23-25-14-12-15Z" fill="#a7f6e0" />}
        </>
      ) : <path d="M-14-30H11" stroke="#d59651" />}
    </g>
  );
}

function Climber({ type, speaking }) {
  return (
    <g stroke="#38202a" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="1" rx="68" ry="11" fill="#25182688" stroke="none" />
      <path d="M-37-71H30L35-28H5L0-50-7-28H-39Z" fill="#2d3847" />
      <ClimbersBoot x={-25} type={type} />
      <ClimbersBoot x={19} type={type} />
      <g className="lodge-breathe">
        <rect x="-61" y="-114" width="47" height="64" rx="13" fill="#704031" />
        <path d="M-60-92H-35M-50-106V-58" fill="none" stroke="#bc8150" strokeWidth="6" />
        <path d="M-30-125Q-50-116-44-57Q-3-47 40-57L33-108Q31-130-30-125Z" fill="#d75a2c" />
        <path d="M21-111 26-58M14-77-2-72" fill="none" stroke="#f5aa53" strokeWidth="5" />
        <path d="M-33-106Q-52-94-34-65L-7-70Q-7-88-16-99" fill="#eb7834" />
        <path d="M-35-69Q-16-76-8-69L-4-54Q-20-43-31-56Z" fill="#383044" />
        <path d="M-28-124-74-119-66-108-75-97Q-42-93-16-113" fill="#f9a33f" />
        <path d="M-56-117-53-100" stroke="#ffda7a" strokeWidth="5" />
        <circle cx="-6" cy="-142" r="47" fill="#c9743d" />
        <path d="M-25-171H34L42-145 51-136 42-131Q43-108 13-110L-20-117-37-133Z" fill="#f3b586" />
        <path d="M-31-148-20-130-11-149-3-148 3-162H-29Z" fill="#64342a" />
        <circle cx="-14" cy="-138" r="10" fill="#db895e" stroke="none" />
        <path d="M21-146h5" strokeWidth="7" />
        <ellipse cx="24" cy="-133" rx="9" ry="4.5" fill="#d9795d" stroke="none" />
        <path d="M31-125Q36-121 40-125" fill="none" className={speaking ? "lodge-talk" : ""} />
        <path d="M-40-159Q-42-206-12-205 37-208 40-162Z" fill="#a82e2c" />
        <path d="M-20-199Q-30-188-26-170M10-199Q23-183 20-172" fill="none" stroke="#d85434" />
        <circle cx="-19" cy="-206" r="14" fill="#f3c172" />
        <path d="M-46-168Q-3-180 43-169L46-151Q-7-157-45-146Z" fill="#ce4332" />
        <path d="M-37-162Q-12-169 34-164" stroke="#ef7046" fill="none" />
        <path d="M-36-125Q7-113 36-120L41-104Q8-92-37-106Z" fill="#ffc151" />
      </g>
    </g>
  );
}

function OldMan({ speaking }) {
  return (
    <g stroke="#33202a" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy="1" rx="72" ry="12" fill="#24152499" stroke="none" />
      <path d="M-37-62H41L36-7H6L0-42-9-7H-38Z" fill="#453037" />
      {[-27, 20].map(x => <path key={x} transform={`translate(${x} 0)`} d="M-38 0Q-38-14-14-18L-12-25H18V0Z" fill="#52302b" />)}
      <g className="lodge-breathe lodge-elder">
        <path d="M-17-125Q-54-130-61-72L-50-45Q-3-34 55-47L50-105Q46-134-17-125Z" fill="#275754" />
        <path d="M-35-100Q-40-62-30-44M-48-54Q-3-45 49-56" stroke="#c59552" fill="none" />
        <path d="M32-111Q59-126 64-91L57-58 28-62 27-98" fill="#933c32" />
        <path d="M30-98 61-94M30-83 59-79M48-112 43-61" stroke="#522728" fill="none" strokeWidth="6" />
        <path d="M28-68Q21-55 35-43 59-39 55-62L48-67Z" fill="#e2a16f" />
        <path d="M-52-113-74-92-98-104-112-84Q-88-55-67-59L-43-76" fill="#984439" />
        <path d="M-98-103Q-113-122-115-109L-116-101Q-136-112-132-95-127-80-108-84Z" fill="#f6bc87" />
        <path d="M-82-96-95-72M-72-86-79-62" stroke="#542932" fill="none" strokeWidth="6" />
        <circle cx="-13" cy="-64" r="4" fill="#f6bc5f" stroke="none" />
        <path d="M-38-192Q11-219 48-184L55-142 46-119 1-100-41-115Z" fill="#dfcdb0" />
        <path d="M-50-162Q-36-199 10-180L29-144-13-107-54-132Z" fill="#e9a472" />
        <path d="M-56-144Q-45-128-19-138L7-152 15-171Q27-167 25-148L45-128 31-124Q34-102 14-100L1-90-10-96-29-78-48-95Q-62-102-60-121Z" fill="#f3e2bd" />
        <path d="M-50-106-38-94M-15-116-25-101M11-121 4-111" stroke="#c2a88a" />
        <path d="M-52-126Q-37-115-24-127" strokeWidth="6" fill="none" className={speaking ? "lodge-talk" : ""} />
        <path d="M-49-143Q-74-141-76-123-62-119-41-132-20-117-8-131-13-146-49-143Z" fill="#fff1d2" />
        <circle cx="-30" cy="-155" r="4" fill="#251c26" stroke="none" />
        <path d="M-40-165Q-30-170-20-162" stroke="#f6e5c3" strokeWidth="8" fill="none" />
        <ellipse cx="-53" cy="-144" rx="14" ry="10" fill="#d57e57" />
        <circle cx="20" cy="-148" r="10" fill="#e09b6a" />
        <path d="M-52-179Q-57-229-3-229 45-232 48-178Z" fill="#235454" />
        <path d="M-32-214Q-43-203-39-187M-9-223Q-18-206-16-191M10-222Q18-210 16-189M26-213Q35-201 34-186" fill="none" stroke="#38736a" strokeWidth="5" />
        <path d="M-59-192Q-8-203 51-186L53-165Q-10-182-59-171Z" fill="#397769" />
        <path d="M-56-185Q-7-194 48-179" fill="none" stroke="#e1ab5d" />
      </g>
    </g>
  );
}

function CabinWall({ upper, portrait, width }) {
  const horizon = portrait ? 344 : 309;
  return (
    <>
      <rect x="-1500" y="-800" width="4000" height={horizon + 800} fill="url(#log-wall)" />
      <rect x="-1500" y={horizon - 16} width="4000" height="23" fill="#402225" />
      <rect x="-1500" y={horizon} width="4000" height="680" fill="url(#floor-boards)" />
      <g transform={`translate(${width / 2} ${horizon})`} stroke="#321c20" strokeWidth="3" opacity=".55">
        {Array.from({ length: 39 }, (_, i) => <path key={i} d={`M${(i - 19) * 58} 0L${(i - 19) * 283} 600`} />)}
        {[14, 38, 73, 124, 197, 298, 443].map(y => <path key={y} d={`M-1500 ${y}H1500`} />)}
      </g>
      {[-408, 18, width - 20, width + 414].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="-24" y="-250" width="48" height={horizon + 255} fill="#432426" stroke="#281923" strokeWidth="7" />
          <path d={`M-14 -200V${horizon}M-3 -22V${horizon - 54}`} stroke="#995032" strokeWidth="6" opacity=".6" />
        </g>
      ))}
      <path d={`M0 173 173 0H${width - 173}L${width} 173`} stroke="#351e21" strokeWidth="38" fill="none" />
      <rect x="-1400" y="-160" width="4000" height="196" fill="#321c22" />
      <rect x="-1400" y="7" width="4000" height="32" fill="#623124" stroke="#3a2022" strokeWidth="7" />
      <g transform={portrait ? "translate(75 89) scale(.83)" : "translate(117 76)"}>
        <Window upper={upper} />
      </g>
      {!portrait && (
        <g transform="translate(583 172)">
          <rect x="-94" y="-2" width="188" height="13" rx="3" fill="#b46936" stroke="#392025" strokeWidth="5" />
          <path d="M-78 12V32L-53 12M78 12V32L53 12" fill="#512924" />
          {[-62, -28, 4, 57].map((x, i) => (
            <g key={x} transform={`translate(${x} -3) scale(1 ${1 + (i % 3) * 0.32})`}>
              <path d="M-14 0V-22L-9-25V-34H9V-25L14-21V0Z" fill={["#56312c", "#617052", "#b5572e", "#386057"][i]} stroke="#3c2124" strokeWidth="3" />
              <path d="M-8-34H8" stroke="#d69854" strokeWidth="6" />
              <rect x="-10" y="-18" width="20" height="11" fill="#d8a45d" />
            </g>
          ))}
          {[-61, -13, 36].map(x => (
            <g key={x} transform={`translate(${x} 12)`}>
              <path d="M0 0V36" stroke="#d99a5e" strokeWidth="3" />
              <path d="M-4 17Q-22 26-15 46L0 36 9 57Q28 35-4 17Z" fill={upper ? "#70814b" : "#a44429"} stroke="#472724" strokeWidth="3" />
            </g>
          ))}
        </g>
      )}
      <g transform={portrait ? "translate(523 348) scale(.87 1)" : "translate(870 314)"}>
        <Hearth upper={upper} />
      </g>
    </>
  );
}

export function WinterLodgeArt({ upper, fitted, speaking }) {
  const [portrait, setPortrait] = useState(() => window.matchMedia("(max-aspect-ratio: 4/5)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-aspect-ratio: 4/5)");
    const resize = () => setPortrait(query.matches);
    query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  const width = portrait ? 720 : 1080;
  const type = upper ? (fitted ? "speedy" : "spring") : (fitted ? "spring" : null);
  return (
    <svg className="lodge-art" viewBox={portrait ? "0 0 720 680" : "0 0 1080 540"}
      role="img" aria-label={`A climber talks with a white-bearded man in a log cabin. Six chairs surround a wooden table. ${upper ? "Supper bubbles over the fireplace." : "A fire crackles in the stone fireplace."}`}>
      <Materials upper={upper} />
      <g transform={upper ? `translate(${width} 0) scale(-1 1)` : undefined}>
        <CabinWall upper={upper} portrait={portrait} width={width} />
        <g transform={portrait ? "translate(360 592) scale(1.16 1)" : "translate(672 455)"}>
          <ellipse rx="267" ry="70" fill={upper ? "#234349" : "#79282a"} stroke="#381f23" strokeWidth="7" />
          <ellipse rx="249" ry="61" fill="none" stroke="#cb8449" strokeWidth="6" />
          <ellipse rx="225" ry="51" fill="none" stroke="#e4a253" strokeWidth="3" strokeDasharray="9 7" />
        </g>
        <g transform={portrait ? "translate(198 317) scale(.84)" : "translate(264 316)"}>
          <DiningTable upper={upper} />
        </g>
        <g transform={portrait ? "translate(232 627) scale(1.15)" : "translate(548 486)"}>
          <Climber type={type} speaking={speaking === "climber"} />
        </g>
        <g transform={portrait ? "translate(492 627) scale(1.15)" : "translate(767 486)"}>
          <OldMan speaking={speaking === "old-man"} />
        </g>
      </g>
    </svg>
  );
}
