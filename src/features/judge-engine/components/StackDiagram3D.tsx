import { useId, useState } from "react";
import type { Layer } from "../caseStudy";
import { useCopy } from "../i18n";

const palette = [
  ["#ffd5a1", "#ff9851", "#562e21"],
  ["#a9c6ff", "#7498ff", "#232f56"],
  ["#93edd3", "#4dcfaa", "#183f3b"],
  ["#f7ce87", "#eba95a", "#462e21"],
];

export function StackDiagram3D({ layers }: { layers: Layer[] }) {
  const id = useId().replace(/:/g, "");
  const t = useCopy();
  const [selected, select] = useState<number | null>(null);
  const height = layers.length * 86;
  return (
    <figure className="study-stack">
      <figcaption>{t("Cách giải pháp hoạt động", "How it works")}</figcaption>
      <div className="study-process">
        <svg viewBox={`0 0 325 ${height}`} aria-hidden="true" focusable="false">
          <defs>
            <pattern
              id={id + "grid"}
              width="48"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 11 24 0 48 11 24 22Z"
                fill="none"
                stroke="#efc9ac"
                strokeOpacity=".095"
                strokeWidth=".8"
              />
            </pattern>
            <filter
              id={id + "shadow"}
              x="-60%"
              y="-90%"
              width="230%"
              height="300%"
            >
              <feDropShadow
                dx="0"
                dy="9"
                stdDeviation="8"
                floodColor="#04040b"
                floodOpacity=".65"
              />
            </filter>
            {layers.map((layer, i) => {
              const [light, accent, dark] = palette[i];
              return (
                <linearGradient
                  key={i}
                  id={id + i}
                  x1="0"
                  y1="0"
                  x2=".7"
                  y2="1"
                >
                  <stop stopColor={light} />
                  <stop offset=".42" stopColor={accent} />
                  <stop offset="1" stopColor={dark} />
                </linearGradient>
              );
            })}
          </defs>
          <rect width="254" height={height} fill={`url(#${id}grid)`} />
          {[56, 138, 220].map((x) => (
            <g key={x}>
              <path
                d={`M${x} 44V${height - 42}`}
                stroke="#ffb874"
                opacity=".1"
                strokeWidth="7"
              />
              <path
                d={`M${x} 44V${height - 42}`}
                stroke="#ffbe87"
                strokeWidth="1.35"
                opacity=".75"
                strokeDasharray="5 5"
                className="study-flow"
              />
            </g>
          ))}
          {layers.map(({ step }, i) => {
            const [light, accent, dark] = palette[i];
            return (
              <g key={i} transform={`translate(0 ${i * 86 + 40})`}>
                <path
                  d="M220 3H320"
                  stroke={accent}
                  strokeWidth="1.3"
                  strokeDasharray="4 4"
                  opacity=".8"
                />
                <circle cx="317" cy="3" r="8" fill={accent} opacity=".12" />
                <circle cx="317" cy="3" r="3.3" fill={light} />
                <g
                  className={
                    selected === i ? "study-deck lifted" : "study-deck"
                  }
                  filter={`url(#${id}shadow)`}
                >
                  <path
                    d="M41 0V9Q41 12 47 14L130 45Q138 48 146 45L229 14Q235 12 235 9V0Z"
                    fill={dark}
                    stroke={accent}
                  />
                  <path
                    d="M138 37V47M46 9 133 41Q138 43 143 41L230 9"
                    fill="none"
                    stroke={accent}
                    opacity=".68"
                  />
                  <path
                    d="M46 -4 130 -35 Q138 -38 146 -35L230 -4Q240 0 230 4L146 35Q138 38 130 35L46 4Q36 0 46 -4Z"
                    fill={`url(#${id + i})`}
                    stroke={light}
                    strokeWidth={selected === i ? 4 : 1.5}
                  />
                  <path
                    d="M57 0 138 -30 219 0 138 30Z"
                    fill={dark}
                    opacity={selected === i ? 0.26 : 0.62}
                    stroke={light}
                    strokeWidth="1"
                  />
                  <text
                    x="138"
                    y="8"
                    fill="#fff"
                    fontWeight="700"
                    fontSize="24"
                    textAnchor="middle"
                  >
                    {step.length <= 4 ? step : String(i + 1).padStart(2, "0")}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        <ol>
          {layers.map(({ step, title, detail }, i) => (
            <li key={i}>
              <button
                type="button"
                aria-pressed={selected === i}
                onClick={() => select(selected === i ? null : i)}
              >
                <span style={{ color: palette[i][0] }}>{step}</span>
                <span>
                  <strong>
                    {i === 0
                      ? t("Đầu vào", "Input")
                      : i === layers.length - 1
                        ? t("Kết quả", "Result")
                        : t("Xử lý", "Processing")}{" "}
                    · {title}
                  </strong>
                  <span className="study-detail">{detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
