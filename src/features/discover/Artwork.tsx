import { useId, useState } from "react";
import type { Card } from "./catalog";
const colors = [
  "581d19 f68b41 ffe6ac",
  "042b36 4ddac5 e2ffeb",
  "070d25 4163ac ffeeca",
  "071f1d 86a780 f8eab6",
  "390748 fa5268 ffe1b2",
  "0d1728 637c83 fffdc7",
  "295aa1 f5a0ac fff2de",
  "200f43 9d77ee efe3ff",
  "182636 90b6c4 fff6d8",
  "270d25 cf292f f7af5f",
];
export function Artwork({
  card,
  wide = false,
}: {
  card: Card;
  wide?: boolean;
}) {
  const uid = useId(),
    [bad, fail] = useState("");
  const path = wide ? card.landscape || card.poster : card.poster;
  const n = card.art ?? Number(card.id.split(":")[1]) % 10;
  const [dark, light, sun] = colors[n].split(" ").map((x) => "#" + x);
  if (path && path !== bad && /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(path))
    return (
      <img
        loading="lazy"
        alt=""
        className="absolute inset-0 size-full object-cover"
        src={"https://image.tmdb.org/t/p/" + (wide ? "w1280" : "w342") + path}
        onError={() => fail(path)}
      />
    );
  const cx = wide ? 445 : 300;
  return (
    <svg
      aria-hidden
      className="absolute inset-0 size-full"
      viewBox={wide ? "0 0 600 220" : "225 0 150 220"}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={uid} x2="0" y2="1">
          <stop stopColor={dark} />
          <stop offset=".62" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <rect width="600" height="220" fill={"url(#" + uid + ")"} />
      {Array.from({ length: 80 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 137) % 600}
          cy={(i * i) % 105}
          r={(i % 3) * 0.35}
          fill="white"
          opacity=".65"
        />
      ))}
      <g transform={"translate(" + cx + " 83)"} fill={sun}>
        {n === 1 ? (
          <path d="M-32 58V-45H32V58L0 41Z" />
        ) : n === 8 ? (
          <ellipse rx="25" ry="62" fill={dark} transform="rotate(13)" />
        ) : (
          <circle r={n % 2 ? 32 : 48} />
        )}
        {n === 2 && (
          <>
            <circle r="42" fill="#12152c" />
            <ellipse
              rx="85"
              ry="9"
              stroke={sun}
              strokeWidth="4"
              fill="none"
              transform="rotate(-20)"
            />
          </>
        )}
      </g>
      {[0, 1, 2].map((j) => (
        <g key={j} opacity={0.45 + j * 0.24} fill={j === 2 ? "#080f1c" : dark}>
          <path
            d={
              "M0 220 " +
              Array.from(
                { length: 101 },
                (_, i) =>
                  "L" +
                  i * 6 +
                  " " +
                  (129 +
                    j * 28 +
                    Math.sin(i * (0.21 + n * 0.01) + j * 2 + n) * 17),
              ).join(" ") +
              " V220Z"
            }
          />
          {[1, 3, 4, 5, 7, 9].includes(n) &&
            Array.from({ length: 60 }, (_, i) => {
              const x = i * 10,
                h = 12 + ((i * i + 17 * j) % 54);
              return n === 4 ? (
                <rect
                  key={i}
                  x={x}
                  y={155 + j * 24 - h}
                  width="9"
                  height={h + 40}
                />
              ) : (
                <path
                  key={i}
                  transform={"translate(" + x + " " + (160 + j * 24) + ")"}
                  d={"M-12 12L0 -" + h + "L12 12Z"}
                />
              );
            })}
        </g>
      ))}
      <g transform={"translate(" + (cx - 10) + " 144)"} fill="#101321">
        <circle r="3" />
        <path d="M-3 2L-7 21H6L3 2Z M-3 20V35H-1L0 21L3 35H5V20Z" />
      </g>
    </svg>
  );
}
