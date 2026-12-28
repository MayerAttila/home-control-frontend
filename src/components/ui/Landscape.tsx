export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      className="absolute right-0 bottom-0 h-full w-auto opacity-50 sm:opacity-100"
      viewBox="0 0 540 164"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#154755" />
          <stop offset="1" stopColor="#69cdc0" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#10333e" />
          <stop offset="1" stopColor="#10333e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h540v164H0z" />
      {Array.from({ length: 26 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 79) % 538}
          cy={8 + ((i * 31) % 70)}
          r={i % 3 === 0 ? 1 : 0.6}
          fill="white"
          opacity=".6"
        />
      ))}
      <circle cx="405" cy="56" r="44" fill="#befdf0" opacity=".09" />
      <circle cx="405" cy="56" r="32" fill="#befdf0" opacity=".14" />
      <circle cx="405" cy="56" r="23" fill="#e1fff1" />
      <path
        fill="#337883"
        d="M0 90L148 69 225 101 291 48 335 85 364 70 427 103 501 48 540 76V164H0Z"
      />
      <path
        fill="#1e5965"
        d="M0 118L158 93 214 108 270 82 360 122 432 85 461 91 540 61V164H0Z"
      />
      <path fill="#113444" d="M0 112Q186 85 328 130T540 94V164H0Z" />
      <path fill="#102535" d="M260 164L540 99V164Z" />
      <path fill="#102535" d="M331 137V98L367 72H417L450 98V136Z" />
      <path
        stroke="#92ded4"
        strokeWidth="2"
        fill="none"
        d="M324 103L367 71H417L455 102M367 71L406 102"
      />
      <path
        fill="#ffda96"
        d="M343 103h12v18h-12zM358 103h12v18h-12zM375 103h16v26h-16zM413 103h21v12h-21z"
      />
      {[222, 244, 268, 306, 462, 484, 512, 538].map((x, i) => (
        <path
          key={x}
          transform={
            "translate(" +
            x +
            " " +
            (147 - i * 3) +
            ") scale(" +
            (0.6 + (i % 3) * 0.25) +
            ")"
          }
          fill="#0b2836"
          d="M-21 0L-10 -22H-17L-6 -44H-11L0 -74L11 -44H6L17 -22H10L21 0Z"
        />
      ))}
      <path fill="url(#mist)" d="M0 0h295v164H0z" />
    </svg>
  );
}
