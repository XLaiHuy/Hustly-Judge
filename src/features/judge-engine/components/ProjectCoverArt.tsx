type CoverItem = {
  id: string;
  round: { categoryType: string };
  badge: string;
  redacted: boolean;
  demoUrl?: string;
  repoUrl?: string;
  slideOrDriveUrl?: string;
};

const palettes: Record<string, string[]> = {
  Hackathon: ["#21213b", "#515893", "#a7b5ef", "#ffbc8d"],
  "Case Competition": ["#17383a", "#29665d", "#96d6ae", "#f5cd8c"],
  "Pitch / Startup": ["#422831", "#995644", "#efa27a", "#ffdcaf"],
};
const amber = ["#372c28", "#98592c", "#f0b85e", "#ffe4b4"];

// A small print for each public entry. No random values, requests or private text.
export function ProjectCoverArt({ item }: { item: CoverItem }) {
  let seed = 0;
  for (const char of item.id)
    seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  const [ink, shade, paper, gold] = palettes[item.round.categoryType] ?? amber;
  const motif = (seed + item.badge.length) % 4;
  const sun = 100 + (seed % 214),
    horizon = 75 + ((seed >>> 9) % 50);
  const angle = ((seed >>> 13) % 38) - 19;
  const marks = item.redacted
    ? []
    : [item.demoUrl, item.repoUrl, item.slideOrDriveUrl];
  return (
    <svg
      className="project-print"
      viewBox="0 0 420 280"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="420" height="280" fill={ink} />
      {Array.from({ length: 58 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 97 + seed) % 420}
          cy={(i * i * 23 + (seed >>> 8)) % 280}
          r={i % 5 === 0 ? 1.5 : 0.8}
          opacity={0.25 + (i % 6) / 10}
          fill={paper}
        />
      ))}
      <circle
        cx={sun}
        cy={horizon}
        r={item.badge === "winner" ? 66 : 42 + (seed % 19)}
        fill={gold}
      />
      {motif === 0 && (
        <g transform={`rotate(${angle - 20} 210 138)`}>
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse
              key={i}
              cx="210"
              cy="138"
              rx={134 + i * 11}
              ry={27 + i * 8}
              stroke={paper}
              fill="none"
              strokeWidth="1.4"
            />
          ))}
          <circle cx="76" cy="138" r="13" fill={paper} />
        </g>
      )}
      {motif === 1 && (
        <g transform={`rotate(${angle} 210 170)`}>
          {Array.from({ length: 20 }, (_, i) => (
            <path
              key={i}
              d={`M210 263 Q${40 + i * 7} 210 32 ${63 + i * 7} Q180 60 210 173 Q260 64 388 ${56 + i * 8} Q${348 - i * 7} 228 210 263`}
              fill={shade}
              stroke={paper}
              strokeWidth="1.5"
            />
          ))}
          <path d="M210 235Q160 144 249 49Q246 162 210 235" fill={gold} />
        </g>
      )}
      {motif === 2 && (
        <g>
          <path d="M0 155 91 92 176 163 335 82 420 143V280H0Z" fill={shade} />
          {Array.from({ length: 17 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${114 + i * 9} Q${sun} ${275 + i * 4} 420 ${103 + i * 10}V300H0`}
              fill={ink}
              stroke={paper}
            />
          ))}
          <path
            d="M283 136C413 195 92 185 213 228Q356 261 265 300H68Q269 251 166 232C42 181 398 193 283 136"
            fill={gold}
          />
        </g>
      )}
      {motif === 3 && (
        <g transform={`rotate(${angle} 210 150)`}>
          {Array.from({ length: 15 }, (_, i) => (
            <path
              key={i}
              d={`M${-45 + i * 26} 330v-115q0 -${130 - i * 4} 125 -${130 - i * 4}v245Z`}
              stroke={paper}
              strokeWidth="1.4"
              fill={i % 4 === 0 ? shade : ink}
            />
          ))}
        </g>
      )}
      {marks.map((url, i) =>
        url ? (
          <rect
            key={i}
            x={34 + i * 20}
            y="240"
            width="14"
            height="5"
            rx="2"
            fill={gold}
          />
        ) : null,
      )}
    </svg>
  );
}
