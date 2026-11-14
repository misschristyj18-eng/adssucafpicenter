// Lightweight responsive SVG bar chart (no chart library)
export default function BarChart({ data = [], format = (n: number) => String(n) }: { data: { label: string; value: number }[]; format?: (n: number) => string }) {
  const W = 360, H = 190, pl = 34, pb = 26, pt = 10;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (W - pl - 8) / Math.max(1, data.length);
  const every = data.length > 8 ? 2 : 1;
  const short = (l: string) => (l.length === 10 ? l.slice(5) : l);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Sales chart">
      {[0, 0.5, 1].map((t) => {
        const y = pt + (H - pb - pt) * (1 - t);
        return <g key={t}><line x1={pl} x2={W - 4} y1={y} y2={y} stroke="var(--color-border)" /><text x={pl - 4} y={y + 3} textAnchor="end" fontSize="8" fill="var(--color-muted-foreground)">{format(Math.round(max * t))}</text></g>;
      })}
      {data.map((d, i) => {
        const h = ((H - pb - pt) * d.value) / max;
        const x = pl + i * bw + bw * 0.15;
        return (
          <g key={d.label}>
            <rect x={x} y={H - pb - h} width={bw * 0.7} height={Math.max(h, d.value ? 1 : 0)} rx="2" fill="var(--color-forest)"><title>{`${d.label}: ${format(d.value)}`}</title></rect>
            {i % every === 0 && <text x={x + (bw * 0.7) / 2} y={H - 10} textAnchor="middle" fontSize="8" fill="var(--color-muted-foreground)">{short(d.label)}</text>}
          </g>
        );
      })}
    </svg>
  );
}
