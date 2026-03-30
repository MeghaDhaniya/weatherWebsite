/* eslint react-hooks/set-state-in-effect: 0 */
import { useEffect, useMemo, useState } from 'react'
import useGeoLocation from '../hooks/useGeoLocation'
import { fetchWeatherRange } from '../services/openMeteoWeather'
import { fetchAirQualityRangeDailyPM } from '../services/openMeteoAirQuality'
import MetricCard from '../components/MetricCard'
import ScrollableZoomLineChart from '../components/charts/ScrollableZoomLineChart'
import ScrollableZoomBarChart from '../components/charts/ScrollableZoomBarChart'
import { getTodayISOInTimeZone, IST } from '../utils/timezone'

function safeRound(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-'
  return Math.round(value)
}

function addDaysISO(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  const y = d.getUTCFullYear()
  const m = `${d.getUTCMonth() + 1}`.padStart(2, '0')
  const day = `${d.getUTCDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

function extractHHmm(isoString) {
  if (!isoString || typeof isoString !== 'string') return null
  const parts = isoString.split('T')
  const timePart = parts.length > 1 ? parts[1] : parts[0]
  const hh = timePart.slice(0, 2)
  const mm = timePart.slice(3, 5)
  if (!hh || !mm) return null
  const minutes = Number(hh) * 60 + Number(mm)
  return minutes
}

function minutesToHHmm(mins) {
  if (typeof mins !== 'number' || Number.isNaN(mins)) return '-'
  const hh = Math.floor(mins / 60)
  const mm = Math.round(mins % 60)
  return `${`${hh}`.padStart(2, '0')}:${`${mm}`.padStart(2, '0')}`
}

function degreesToCompass(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return '-'
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  const index = Math.round(deg / 45) % 8
  return dirs[index]
}

function computeRangeDays(startISO, endISO) {
  const a = new Date(`${startISO}T00:00:00.000Z`)
  const b = new Date(`${endISO}T00:00:00.000Z`)
  return Math.round((b - a) / (1000 * 60 * 60 * 24))
}

export default function HistoricalTrendsPage() {
  const geo = useGeoLocation()

  const todayISO = useMemo(() => getTodayISOInTimeZone(new Date(), IST), [])
  const [startISO, setStartISO] = useState(() => addDaysISO(todayISO, -90))
  const [endISO, setEndISO] = useState(() => todayISO)
  const [rangeError, setRangeError] = useState(null)
  const [manualLat, setManualLat] = useState('')
  const [manualLon, setManualLon] = useState('')

  const [weather, setWeather] = useState(null)
  const [airDaily, setAirDaily] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const maxDays = 730 // 2 years max (approx)
  const startEndDays = computeRangeDays(startISO, endISO)

  useEffect(() => {
    if (startEndDays <= maxDays && startEndDays >= 0) {
      setRangeError(null)
      return
    }
    if (startEndDays < 0) {
      setRangeError('Start date must be before end date.')
      return
    }
    // clamp startISO to keep range <= maxDays
    const nextStart = addDaysISO(endISO, -maxDays)
    setStartISO(nextStart)
    setRangeError(`Range is limited to 2 years. Showing ${maxDays} days.`)
  }, [startEndDays, endISO])

  useEffect(() => {
    if (!geo.coords) return
    if (startISO >= endISO) return

    const ac = new AbortController()
    setLoading(true)
    setError(null)

    Promise.all([
      fetchWeatherRange({
        latitude: geo.coords.latitude,
        longitude: geo.coords.longitude,
        startISO,
        endISO,
        signal: ac.signal,
      }),
      fetchAirQualityRangeDailyPM({
        latitude: geo.coords.latitude,
        longitude: geo.coords.longitude,
        startISO,
        endISO,
        signal: ac.signal,
      }),
    ])
      .then(([w, a]) => {
        setWeather(w)
        setAirDaily(a)
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load historical data.')
      })
      .finally(() => setLoading(false))

    return () => ac.abort()
  }, [geo.coords, startISO, endISO])

  const temperatureChartData = useMemo(() => {
    const time = weather?.daily?.time ?? []
    const tmin = weather?.daily?.temperatureMin ?? []
    const tmax = weather?.daily?.temperatureMax ?? []
    return time.map((d, i) => {
      const min = tmin[i]
      const max = tmax[i]
      const mean =
        typeof min === 'number' && typeof max === 'number' ? (min + max) / 2 : null
      return {
        xLabel: d,
        min,
        max,
        mean,
      }
    })
  }, [weather])

  const sunChartData = useMemo(() => {
    const time = weather?.daily?.time ?? []
    const sunrise = weather?.daily?.sunrise ?? []
    const sunset = weather?.daily?.sunset ?? []
    return time.map((d, i) => ({
      xLabel: d,
      sunriseMin: extractHHmm(sunrise[i]),
      sunsetMin: extractHHmm(sunset[i]),
    }))
  }, [weather])

  const precipitationChartData = useMemo(() => {
    const time = weather?.daily?.time ?? []
    const precip = weather?.daily?.precipitationSum ?? []
    return time.map((d, i) => ({
      xLabel: d,
      precipitation: precip[i],
    }))
  }, [weather])

  const windSpeedChartData = useMemo(() => {
    const time = weather?.daily?.time ?? []
    const ws = weather?.daily?.windSpeedMax ?? []
    return time.map((d, i) => ({
      xLabel: d,
      windSpeed: ws[i],
    }))
  }, [weather])

  const dominantWindChartData = useMemo(() => {
    const time = weather?.daily?.time ?? []
    const wd = weather?.daily?.windDirectionDominant ?? []
    return time.map((d, i) => ({
      xLabel: d,
      windDirection: wd[i],
    }))
  }, [weather])

  const airChartData = useMemo(() => {
    const time = airDaily?.daily?.time ?? []
    const pm10 = airDaily?.daily?.pm10 ?? []
    const pm25 = airDaily?.daily?.pm2_5 ?? []
    return time.map((d, i) => ({
      xLabel: d,
      pm10: pm10[i],
      pm2_5: pm25[i],
    }))
  }, [airDaily])

  const rangeTotalPrecip = useMemo(() => {
    const arr = weather?.daily?.precipitationSum ?? []
    const sum = arr.reduce((acc, v) => (typeof v === 'number' ? acc + v : acc), 0)
    return sum
  }, [weather])

  const sunriseTooltipFormatter = (v) => minutesToHHmm(v)
  const sunriseTickFormatter = (v) => minutesToHHmm(v)

  return (
    <>
      <div className="pageHeader">
        <div className="pageTitleRow">
          <div>
            <h1 className="pageTitle">Historical Date Range</h1>
            <div className="subtleText">
              Up to 2 years • Timezone: IST • GPS localized
            </div>
          </div>
          <div className="controlsRow">
            <div className="control">
              <label className="subtleText" htmlFor="startDateInput">
                Start
              </label>
              <input
                id="startDateInput"
                className="input"
                type="date"
                value={startISO}
                max={endISO}
                onChange={(e) => setStartISO(e.target.value)}
              />
            </div>
            <div className="control">
              <label className="subtleText" htmlFor="endDateInput">
                End
              </label>
              <input
                id="endDateInput"
                className="input"
                type="date"
                value={endISO}
                max={todayISO}
                onChange={(e) => {
                  const nextEnd = e.target.value
                  setEndISO(nextEnd)
                  if (startISO >= nextEnd) {
                    setStartISO(addDaysISO(nextEnd, -1))
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="cardsStack">
        {rangeError ? <div className="errorBox">{rangeError}</div> : null}
        {geo.error ? <div className="errorBox">{geo.error}</div> : null}
        {error ? <div className="errorBox">{error}</div> : null}
        {!geo.coords && geo.status !== 'loading' ? (
          <div className="card">
            <div className="sectionTitle">Manual Location</div>
            <div className="subtleText" style={{ marginBottom: 10 }}>
              GPS may be blocked. Enter latitude/longitude to continue.
            </div>
            <div className="controlsRow">
              <div className="control">
                <label className="subtleText" htmlFor="manualLat">
                  Latitude
                </label>
                <input
                  id="manualLat"
                  className="input"
                  type="number"
                  inputMode="decimal"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="e.g. 28.6139"
                />
              </div>
              <div className="control">
                <label className="subtleText" htmlFor="manualLon">
                  Longitude
                </label>
                <input
                  id="manualLon"
                  className="input"
                  type="number"
                  inputMode="decimal"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                  placeholder="e.g. 77.2090"
                />
              </div>
              <button
                type="button"
                className="btn btnPrimary"
                onClick={() => {
                  const lat = Number(manualLat)
                  const lon = Number(manualLon)
                  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
                  geo.setManualCoords(lat, lon)
                }}
                disabled={!manualLat || !manualLon}
              >
                Use Location
              </button>
            </div>
          </div>
        ) : null}

        {weather ? (
          <div className="card">
            <div className="sectionTitle">Range Summary</div>
            <div className="metricGrid">
              <MetricCard label="Days" value={safeRound(startEndDays)} unit="" />
              <MetricCard
                label="Total Precipitation"
                value={safeRound(rangeTotalPrecip)}
                unit="mm"
              />
              <MetricCard
                label="Mean Temp (proxy)"
                value={safeRound(
                  temperatureChartData.reduce(
                    (acc, d) => (typeof d.mean === 'number' ? acc + d.mean : acc),
                    0
                  ) / Math.max(1, temperatureChartData.length)
                )}
                unit="°C"
              />
              <MetricCard
                label="Sunrise (first day)"
                value={sunChartData?.[0]?.sunriseMin != null ? minutesToHHmm(sunChartData[0].sunriseMin) : '-'}
                unit=""
              />
            </div>
            {loading ? (
              <div className="subtleText" style={{ marginTop: 10 }}>
                Updating data…
              </div>
            ) : null}
          </div>
        ) : null}

        {weather ? (
          <>
            <ScrollableZoomLineChart
              title="Temperature (Mean, Max, Min)"
              data={temperatureChartData}
              series={[
                { key: 'mean', name: 'Mean', color: 'rgba(170, 59, 255, 1)' },
                { key: 'max', name: 'Max', color: 'rgba(255, 146, 25, 1)' },
                { key: 'min', name: 'Min', color: 'rgba(58, 132, 255, 1)' },
              ]}
              yUnit="°C"
              initialWindow={60}
              minWindow={14}
              defaultToEnd
              pointWidth={12}
              height={260}
            />

            <ScrollableZoomLineChart
              title="Sun Cycle (IST)"
              data={sunChartData}
              series={[
                { key: 'sunriseMin', name: 'Sunrise', color: 'rgba(255, 165, 0, 1)' },
                { key: 'sunsetMin', name: 'Sunset', color: 'rgba(255, 99, 132, 1)' },
              ]}
              yUnit={''}
              initialWindow={90}
              minWindow={20}
              defaultToEnd
              pointWidth={12}
              height={260}
              yTickFormatter={sunriseTickFormatter}
              tooltipValueFormatter={sunriseTooltipFormatter}
            />

            <ScrollableZoomBarChart
              title="Precipitation (Daily Total)"
              data={precipitationChartData}
              yKey="precipitation"
              yUnit="mm"
              initialWindow={60}
              minWindow={14}
              defaultToEnd
              pointWidth={12}
              height={260}
            />

            <ScrollableZoomLineChart
              title="Wind (Max Wind Speed)"
              data={windSpeedChartData}
              series={[
                {
                  key: 'windSpeed',
                  name: 'Max Wind Speed (10m)',
                  color: 'rgba(255, 146, 25, 1)',
                },
              ]}
              yUnit="km/h"
              initialWindow={90}
              minWindow={20}
              defaultToEnd
              pointWidth={12}
              height={260}
            />

            <ScrollableZoomLineChart
              title="Wind (Dominant Direction)"
              data={dominantWindChartData}
              series={[
                {
                  key: 'windDirection',
                  name: 'Dominant Wind Direction (10m)',
                  color: 'rgba(58, 132, 255, 1)',
                },
              ]}
              yUnit=""
              initialWindow={90}
              minWindow={20}
              defaultToEnd
              pointWidth={12}
              height={260}
              tooltipValueFormatter={(v) => `${safeRound(v)}° (${degreesToCompass(v)})`}
            />

            {airDaily ? (
              <ScrollableZoomLineChart
                title="Air Quality (PM10 & PM2.5)"
                data={airChartData}
                series={[
                  { key: 'pm10', name: 'PM10', color: 'rgba(170, 59, 255, 1)' },
                  { key: 'pm2_5', name: 'PM2.5', color: 'rgba(255, 86, 86, 1)' },
                ]}
                yUnit="µg/m³"
                initialWindow={90}
                minWindow={20}
                defaultToEnd
                pointWidth={12}
                height={260}
              />
            ) : (
              <div className="card">
                <div className="sectionTitle">Air Quality Data</div>
                <div className="subtleText">
                  Air quality data for the selected range may not be available from
                  Open-Meteo.
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="card">
            <div className="sectionTitle">Loading historical charts…</div>
            <div className="subtleText">This can take a moment depending on range and GPS.</div>
          </div>
        )}
      </div>
    </>
  )
}

