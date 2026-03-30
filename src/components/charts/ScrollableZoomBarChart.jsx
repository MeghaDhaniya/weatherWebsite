/* eslint react-hooks/set-state-in-effect: 0 */
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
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

export default function ScrollableZoomBarChart({
  title,
  data,
  yKey,
  yUnit,
  height = 260,
  minWindow = 8,
  initialWindow = 24,
  defaultToEnd = false,
  pointWidth = 16,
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

  const maxStart = Math.max(0, totalCount - safeWindowSize)

  return (
    <div className="card">
      <div className="chartCardHeader">
        <div>
          <h3 className="chartTitle">{title}</h3>
          {yUnit ? <div className="subtleText">{yUnit}</div> : null}
        </div>
      </div>

      {totalCount > 0 ? (
        <div className="zoomBar">
          <div className="zoomButtons">
            <button
              type="button"
              className="btn"
              onClick={() =>
                setWindowSize((ws) => Math.max(minWindow, Math.floor(ws / 2)))
              }
              disabled={windowSize <= minWindow}
            >
              Zoom In
            </button>
            <button
              type="button"
              className="btn btnPrimary"
              onClick={() =>
                setWindowSize((ws) =>
                  Math.min(totalCount, Math.max(ws + 1, Math.floor(ws * 2)))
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
                {safeWindowSize} pts
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <input
                className="rangeInput"
                type="range"
                min={0}
                max={maxStart}
                value={safeStartIndex}
                onChange={(e) => setStartIndex(Number(e.target.value))}
              />
            </div>
            <div style={{ minWidth: 90, textAlign: 'right' }}>
              <div className="subtleText">Start</div>
              <div style={{ fontWeight: 650, color: 'var(--text-h)' }}>
                {data?.[safeStartIndex]?.xLabel ?? ''}
              </div>
            </div>
          </div>

          <div className="subtleText" style={{ alignSelf: 'center', opacity: 0.92 }}>
            {defaultToEnd ? 'Showing the latest window by default.' : 'Drag slider to pan.'}
          </div>
        </div>
      ) : (
        <div className="subtleText">No data available.</div>
      )}

      <div className="chartWrap">
        <div className="chartInner" style={{ width: chartWidth }}>
          {slice.length > 0 ? (
            <ResponsiveContainer width="100%" height={height}>
              <BarChart
                data={slice}
                margin={{ top: 8, right: 20, left: -6, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="xLabel" tick={{ fontSize: 12 }} minTickGap={10} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  labelFormatter={(label) => `Time: ${label}`}
                  formatter={(value, name) => {
                    const formatted = formatNumber(value)
                    if (!yUnit) return [formatted, name]
                    return [`${formatted} ${yUnit}`, name]
                  }}
                />
                <Bar
                  dataKey={yKey}
                  name={title}
                  fill="var(--accent)"
                  stroke="rgba(0,0,0,0.0)"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>
    </div>
  )
}

