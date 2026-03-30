/* eslint react-hooks/set-state-in-effect: 0 */
import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function formatNumber(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-'
  if (Math.abs(value) >= 100) return value.toFixed(0)
  if (Math.abs(value) >= 10) return value.toFixed(1)
  return value.toFixed(2)
}

function ZoomControls({
  totalCount,
  data,
  minWindow,
  defaultToEnd,
  onWindowSizeChange,
  onStartIndexChange,
  windowSize,
  startIndex,
}) {
  const maxStart = Math.max(0, totalCount - windowSize)
  const safeStart = clamp(startIndex, 0, maxStart)

  const currentStartLabel =
    data?.[safeStart]?.xLabel ?? data?.[0]?.xLabel ?? ''

  return (
    <div className="zoomBar">
      <div className="zoomButtons">
        <button
          type="button"
          className="btn"
          onClick={() => onWindowSizeChange(Math.max(minWindow, Math.floor(windowSize / 2)))}
          disabled={windowSize <= minWindow}
        >
          Zoom In
        </button>
        <button
          type="button"
          className="btn btnPrimary"
          onClick={() =>
            onWindowSizeChange(
              Math.min(totalCount, Math.max(windowSize + 1, Math.floor(windowSize * 2)))
            )
          }
          disabled={windowSize >= totalCount}
        >
          Zoom Out
        </button>
      </div>

      <div className="sliderRow">
        <div style={{ minWidth: 120 }}>
          <div className="subtleText">Window</div>
          <div style={{ fontWeight: 700, color: 'var(--text-h)' }}>
            {windowSize} pts
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <input
            className="rangeInput"
            type="range"
            min={0}
            max={maxStart}
            value={safeStart}
            onChange={(e) => onStartIndexChange(Number(e.target.value))}
          />
        </div>
        <div style={{ minWidth: 90, textAlign: 'right' }}>
          <div className="subtleText">Start</div>
          <div style={{ fontWeight: 650, color: 'var(--text-h)' }}>
            {currentStartLabel}
          </div>
        </div>
      </div>

      <div className="subtleText" style={{ alignSelf: 'center', opacity: 0.92 }}>
        {defaultToEnd ? 'Showing the latest window by default.' : 'Drag slider to pan.'}
      </div>
    </div>
  )
}

export default function ScrollableZoomLineChart({
  title,
  data,
  series,
  height = 260,
  yUnit,
  minWindow = 8,
  initialWindow = 24,
  defaultToEnd = false,
  pointWidth = 16,
  referenceLines = [],
  yTickFormatter,
  tooltipValueFormatter,
}) {
  const totalCount = data?.length ?? 0

  const [windowSize, setWindowSize] = useState(() =>
    Math.min(totalCount || initialWindow, Math.max(minWindow, initialWindow))
  )
  const [startIndex, setStartIndex] = useState(() => {
    if (!totalCount) return 0
    const ws = Math.min(totalCount || initialWindow, Math.max(minWindow, initialWindow))
    return defaultToEnd ? Math.max(0, totalCount - ws) : 0
  })

  useEffect(() => {
    if (!totalCount) return
    const nextWindow = clamp(initialWindow, minWindow, totalCount)
    setWindowSize(nextWindow)
    setStartIndex(defaultToEnd ? Math.max(0, totalCount - nextWindow) : 0)
  }, [totalCount, initialWindow, minWindow, defaultToEnd])

  const safeWindowSize = useMemo(() => {
    if (!totalCount) return 0
    return clamp(windowSize, minWindow, totalCount)
  }, [windowSize, totalCount, minWindow])

  const safeStartIndex = useMemo(() => {
    if (!totalCount) return 0
    return clamp(startIndex, 0, Math.max(0, totalCount - safeWindowSize))
  }, [startIndex, totalCount, safeWindowSize])

  const slice = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return []
    return data.slice(safeStartIndex, safeStartIndex + safeWindowSize)
  }, [data, safeStartIndex, safeWindowSize])

  const chartWidth = Math.max(320, slice.length * pointWidth + 120)

  const formattedSeries = series ?? []
  const hasData = slice.length > 0

  return (
    <div className="card">
      <div className="chartCardHeader">
        <div>
          <h3 className="chartTitle">{title}</h3>
          {yUnit ? <div className="subtleText">{yUnit}</div> : null}
        </div>
      </div>

      {totalCount > 0 ? (
        <ZoomControls
          totalCount={totalCount}
          data={data}
          initialWindow={initialWindow}
          minWindow={minWindow}
          defaultToEnd={defaultToEnd}
          onWindowSizeChange={(next) => {
            const clamped = clamp(next, minWindow, totalCount)
            setWindowSize(clamped)
            setStartIndex(defaultToEnd ? Math.max(0, totalCount - clamped) : 0)
          }}
          onStartIndexChange={(next) => setStartIndex(next)}
          windowSize={safeWindowSize}
          startIndex={safeStartIndex}
        />
      ) : (
        <div className="subtleText">No data available.</div>
      )}

      <div className="chartWrap">
        <div className="chartInner" style={{ width: chartWidth }}>
          {hasData ? (
            <ResponsiveContainer width="100%" height={height}>
              <LineChart data={slice} margin={{ top: 8, right: 20, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="xLabel" tick={{ fontSize: 12 }} minTickGap={10} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={yTickFormatter} />
                <Tooltip
                  labelFormatter={(label) => `Time: ${label}`}
                  formatter={(value, name) => {
                    const formatted = tooltipValueFormatter
                      ? tooltipValueFormatter(value)
                      : formatNumber(value)
                    if (!yUnit) return [formatted, name]
                    return [`${formatted} ${yUnit}`, name]
                  }}
                />
                {formattedSeries.length > 1 ? <Legend /> : null}
                {referenceLines.map((rl) => (
                  <ReferenceLine
                    key={`${rl.yValue}-${rl.label}`}
                    y={rl.yValue}
                    stroke={rl.color ?? 'var(--accent)'}
                    strokeDasharray="4 4"
                    label={rl.label}
                  />
                ))}
                {formattedSeries.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name}
                    stroke={s.color}
                    dot={false}
                    strokeWidth={2}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>
    </div>
  )
}

