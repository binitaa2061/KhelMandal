const W = 560;
const H = 250;
const PAD = { left: 44, right: 16, top: 44, bottom: 30 };

// Rounds up to a "nice" number: 1, 2, 5 or 10 times a power of ten
function niceStep(value) {
  const magnitude = 10 ** Math.floor(Math.log10(value));
  for (const factor of [1, 2, 5, 10]) {
    if (value <= factor * magnitude) return factor * magnitude;
  }
  return 10 * magnitude;
}

const compact = (value) => (value >= 1000 ? `${value / 1000}k` : String(value));

// Turns points into a smooth curve (Catmull-Rom converted to Bezier segments)
function smoothPath(points) {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

// data: [{ label: "Week 1", value: 12000 }, ...]
export function LineAreaChart({ data, formatValue }) {
  const values = data.map((d) => d.value);
  const step = niceStep((Math.max(...values) || 1) / 3);
  const max = step * 3;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const baseY = PAD.top + innerH;

  const points = data.map((d, i) => ({
    x:
      PAD.left +
      (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
    y: baseY - (d.value / max) * innerH,
  }));

  const line = smoothPath(points);
  const area = `${line} L ${points[points.length - 1].x} ${baseY} L ${points[0].x} ${baseY} Z`;

  const peak = values.indexOf(Math.max(...values));
  const tip = formatValue(values[peak]);
  const tipWidth = tip.length * 7 + 20;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[480px]"
        role="img"
        aria-label="Earnings over time"
      >
        <defs>
          <linearGradient id="earnings-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 1, 2, 3].map((i) => {
          const y = baseY - (i / 3) * innerH;
          return (
            <g key={i}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y}
                y2={y}
                className="stroke-line"
                strokeDasharray="3 4"
              />
              <text
                x={PAD.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-ink-soft text-[11px]"
              >
                {compact(step * i)}
              </text>
            </g>
          );
        })}

        <path d={area} fill="url(#earnings-fill)" />
        <path
          d={line}
          fill="none"
          className="stroke-brand-600"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {points.map((p, i) => (
          <circle
            key={data[i].label}
            cx={p.x}
            cy={p.y}
            r={i === peak ? 5 : 3}
            strokeWidth="2.5"
            className={
              i === peak ? "fill-white stroke-brand-600" : "fill-brand-600"
            }
          />
        ))}

        <g transform={`translate(${points[peak].x}, ${points[peak].y - 14})`}>
          <rect
            x={-tipWidth / 2}
            y={-26}
            width={tipWidth}
            height="22"
            rx="6"
            className="fill-brand-700"
          />
          <text
            textAnchor="middle"
            y={-11}
            className="fill-white text-[11px] font-semibold"
          >
            {tip}
          </text>
        </g>

        {points.map((p, i) => (
          <text
            key={data[i].label}
            x={p.x}
            y={H - 8}
            textAnchor="middle"
            className="fill-ink-soft text-[11px]"
          >
            {data[i].label}
          </text>
        ))}
      </svg>
    </div>
  );
}

// slices: [{ label, value, color }]
export function DonutChart({ slices }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-36 w-36 shrink-0 -rotate-90"
      role="img"
      aria-label="Earnings by venue"
    >
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        strokeWidth="16"
        className="stroke-line"
      />
      {slices.map((slice) => {
        const length = (slice.value / total) * circumference;
        const circle = (
          <circle
            key={slice.label}
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            strokeWidth="16"
            stroke={slice.color}
            strokeDasharray={`${length} ${circumference - length}`}
            strokeDashoffset={-offset}
          />
        );
        offset += length;
        return circle;
      })}
    </svg>
  );
}