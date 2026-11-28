export interface ChartSeries {
  values: number[]
  color: string
  label: string
  dashed?: boolean
  fill?: boolean
}

interface Props {
  series: ChartSeries[]
  dots?: { values: number[]; color: string; label: string }
  xLabels?: string[]
  height?: number
}

const W = 800
const PAD = { l: 40, r: 12, t: 14, b: 26 }

/** Tiny dependency-free SVG line chart. */
export function LineChart({ series, dots, xLabels, height = 220 }: Props) {
  const n = Math.max(...series.map((s) => s.values.length), 1)
  const max = Math.max(10, ...series.flatMap((s) => s.values)) * 1.1
  const iw = W - PAD.l - PAD.r
  const ih = height - PAD.t - PAD.b
  const x = (i: number) => PAD.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw)
  const y = (v: number) => PAD.t + ih - (v / max) * ih
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(max * k))
  const errMax = dots ? Math.max(1, ...dots.values) : 1
  const labelEvery = Math.ceil(n / 10)

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label="chart">
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`fill-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: s.color, stopOpacity: 0.35 }} />
              <stop offset="1" style={{ stopColor: s.color, stopOpacity: 0 }} />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="white" strokeOpacity="0.06" />
            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="white" fillOpacity="0.35">
              {t}
            </text>
          </g>
        ))}
        {xLabels?.map((l, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize="11" fill="white" fillOpacity="0.35">
              {l}
            </text>
          ) : null,
        )}
        {series.map((s, si) => {
          if (s.values.length === 0) return null
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
          return (
            <g key={si}>
              {s.fill && (
                <polygon
                  points={`${x(0)},${y(0)} ${pts} ${x(s.values.length - 1)},${y(0)}`}
                  fill={`url(#fill-${si})`}
                />
              )}
              <polyline
                points={pts}
                fill="none"
                style={{ stroke: s.color }}
                strokeWidth={s.dashed ? 1.5 : 2.5}
                strokeDasharray={s.dashed ? '5 5' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {s.values.length <= 60 &&
                !s.dashed &&
                s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2.5" style={{ fill: s.color }} />)}
            </g>
          )
        })}
        {dots?.values.map((v, i) =>
          v > 0 ? (
            <text key={i} x={x(i)} y={PAD.t + ih * (1 - v / errMax) * 0.3 + 10} textAnchor="middle" fontSize="13" style={{ fill: dots.color }}>
              ×
            </text>
          ) : null,
        )}
      </svg>
      <div className="mt-1 flex flex-wrap justify-center gap-4 text-xs text-white/50">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        {dots && (
          <span className="flex items-center gap-1.5">
            <span style={{ color: dots.color }}>×</span>
            {dots.label}
          </span>
        )}
      </div>
    </div>
  )
}
