// Why the head has to turn: the table is 70 cm wide, but the glasses draw only about 45 cm of it at once at the
// table. The window drifts left and back, slowly; still with reduced motion.
export function ViewWindow() {
  return (
    <figure className="m-0">
      <svg viewBox="0 0 100 60" role="img" aria-label="A table 70 centimetres wide seen from above. A window about 45 centimetres wide, what the glasses draw at once, slides left to reach the lamps at the left edge." className="block h-auto w-full">
        <defs>
          <linearGradient id="vw-fade" x1="0" x2="1">
            <stop offset="0" stopColor="var(--flame)" stopOpacity=".28" />
            <stop offset="1" stopColor="var(--flame)" stopOpacity=".06" />
          </linearGradient>
        </defs>
        <rect x="5" y="10" width="90" height="40" rx="3" fill="color-mix(in oklch, var(--foreground) 5%, transparent)" stroke="var(--border)" strokeWidth=".5" />
        {[[14, 20], [22, 38], [30, 26], [44, 18], [52, 40], [60, 28], [72, 22], [80, 38], [88, 27]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="var(--ember-500)" opacity=".85" />
        ))}
        <g className="vw-window">
          <rect x="34" y="7" width="58" height="46" rx="4" fill="url(#vw-fade)" stroke="var(--flame)" strokeWidth=".6" strokeDasharray="2 1.2" />
          <text x="63" y="5" textAnchor="middle" fontSize="3.2" fill="var(--muted-foreground)">what the glasses draw at once, about 45 cm</text>
        </g>
        <text x="50" y="57.5" textAnchor="middle" fontSize="3.2" fill="var(--muted-foreground)">the table, 70 cm</text>
      </svg>
    </figure>
  );
}
