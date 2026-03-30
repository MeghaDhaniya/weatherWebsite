/* eslint react-hooks/set-state-in-effect: 0 */
import { useEffect, useMemo, useState } from 'react'
import useGeoLocation from '../hooks/useGeoLocation'
import { fetchWeatherDay } from '../services/openMeteoWeather'
import { fetchAirQualityDay } from '../services/openMeteoAirQuality'
import MetricCard from '../components/MetricCard'
import ScrollableZoomLineChart from '../components/charts/ScrollableZoomLineChart'
import ScrollableZoomBarChart from '../components/charts/ScrollableZoomBarChart'
import { getTodayISOInTimeZone, IST } from '../utils/timezone'
import { cToF } from '../utils/temperature'

function safeRound(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-'
  return Math.round(value)
}

function extractHHmm(isoString) {
  if (!isoString || typeof isoString !== 'string') return '-'
  const parts = isoString.split('T')
  const timePart = parts.length > 1 ? parts[1] : parts[0]
  return timePart.slice(0, 5)
}

function findNearestIndexByTime(hourlyTimeArr, targetISO) {
  if (!Array.isArray(hourlyTimeArr) || !targetISO) return hourlyTimeArr.length - 1
  const idx = hourlyTimeArr.findIndex((t) => t === targetISO)
  if (idx !== -1) return idx
  // fallback: last element
  return hourlyTimeArr.length - 1
}

export default function CurrentWeatherPage() {
  const geo = useGeoLocation()
  const [selectedDate, setSelectedDate] = useState(() =>
    getTodayISOInTimeZone(new Date(), IST)
  )
  const [unit, setUnit] = useState('C')
  const [manualLat, setManualLat] = useState('')
  const [manualLon, setManualLon] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [weather, setWeather] = useState(null)
  const [air, setAir] = useState(null)

  useEffect(() => {
    if (!geo.coords) return

    const ac = new AbortController()
    setLoading(true)
    setError(null)

    Promise.all([
      fetchWeatherDay({
        latitude: geo.coords.latitude,
        longitude: geo.coords.longitude,
        dateISO: selectedDate,
        signal: ac.signal,
      }),
      fetchAirQualityDay({
        latitude: geo.coords.latitude,
        longitude: geo.coords.longitude,
        dateISO: selectedDate,
        signal: ac.signal,
      }),
    ])
      .then(([w, a]) => {
        setWeather(w)
        setAir(a)
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load weather.')
      })
      .finally(() => setLoading(false))

    return () => ac.abort()
  }, [geo.coords, selectedDate])

  const currentIndex = useMemo(() => {
    if (!weather?.hourly?.time?.length) return 0
    return weather.hourly.time.length - 1
  }, [weather])

  const airIndex = useMemo(() => {
    if (!air?.hourly?.time?.length) return 0
    const wt = weather?.hourly?.time?.[currentIndex]
    return findNearestIndexByTime(air.hourly.time, wt)
  }, [air, weather, currentIndex])

  const metricCards = useMemo(() => {
    if (!weather || !air) return []

    const temperatureMinC = weather.daily.temperatureMin
    const temperatureMaxC = weather.daily.temperatureMax
    const temperatureCurrentC = weather.hourly.temperatureC[currentIndex]

    const temperatureMin = unit === 'F' ? cToF(temperatureMinC) : temperatureMinC
    const temperatureMax = unit === 'F' ? cToF(temperatureMaxC) : temperatureMaxC
    const temperatureCurrent =
      unit === 'F' ? cToF(temperatureCurrentC) : temperatureCurrentC

    const precipitationCurrent = weather.hourly.precipitation[currentIndex]
    const relativeHumidityCurrent = weather.hourly.relativeHumidity[currentIndex]
    const uvIndex = weather.daily.uvIndex

    const sunrise = extractHHmm(weather.daily.sunrise)
    const sunset = extractHHmm(weather.daily.sunset)

    const windSpeedMax = weather.daily.windSpeedMax
    const precipitationProbabilityMax =
      weather.daily.precipitationProbabilityMax

    const usAqi = air.hourly.usAqi[airIndex]
    const euAqi = air.hourly.europeanAqi[airIndex]
    const aqi = typeof usAqi === 'number' ? usAqi : euAqi

    return [
      {
        label: 'Temperature Min',
        value: safeRound(temperatureMin),
        unit: unit === 'F' ? '°F' : '°C',
      },
      {
        label: 'Temperature Max',
        value: safeRound(temperatureMax),
        unit: unit === 'F' ? '°F' : '°C',
      },
      {
        label: 'Temperature Current',
        value: safeRound(temperatureCurrent),
        unit: unit === 'F' ? '°F' : '°C',
      },
      { label: 'Precipitation', value: safeRound(precipitationCurrent), unit: 'mm' },
      {
        label: 'Relative Humidity',
        value: safeRound(relativeHumidityCurrent),
        unit: '%',
      },
      { label: 'UV Index', value: safeRound(uvIndex), unit: '' },
      { label: 'Sunrise (IST)', value: sunrise, unit: '' },
      { label: 'Sunset (IST)', value: sunset, unit: '' },
      {
        label: 'Max Wind Speed',
        value: safeRound(windSpeedMax),
        unit: 'km/h',
      },
      {
        label: 'Precipitation Probability Max',
        value: safeRound(precipitationProbabilityMax),
        unit: '%',
      },
      { label: 'Air Quality Index', value: safeRound(aqi), unit: '' },
      { label: 'PM10', value: safeRound(air.hourly.pm10[airIndex]), unit: 'µg/m³' },
      {
        label: 'PM2.5',
        value: safeRound(air.hourly.pm2_5[airIndex]),
        unit: 'µg/m³',
      },
      {
        label: 'Carbon Monoxide (CO)',
        value: safeRound(air.hourly.carbonMonoxide[airIndex]),
        unit: 'µg/m³',
      },
      {
        label: 'Carbon Dioxide (CO2)',
        value: safeRound(air.hourly.carbonDioxide[airIndex]),
        unit: 'µg/m³',
      },
      {
        label: 'Nitrogen Dioxide (NO2)',
        value: safeRound(air.hourly.nitrogenDioxide[airIndex]),
        unit: 'µg/m³',
      },
      {
        label: 'Sulphur Dioxide (SO2)',
        value: safeRound(air.hourly.sulphurDioxide[airIndex]),
        unit: 'µg/m³',
      },
    ]
  }, [weather, air, currentIndex, airIndex, unit])

  const temperatureChartData = useMemo(() => {
    if (!weather?.hourly?.time?.length) return []
    return weather.hourly.time.map((t, i) => {
      const c = weather.hourly.temperatureC[i]
      const v = unit === 'F' ? cToF(c) : c
      const xLabel = t ? t.slice(11, 16) : `${i}`
      return { xLabel, temp: v }
    })
  }, [weather, unit])

  const humidityChartData = useMemo(() => {
    if (!weather?.hourly?.time?.length) return []
    return weather.hourly.time.map((t, i) => ({
      xLabel: t ? t.slice(11, 16) : `${i}`,
      humidity: weather.hourly.relativeHumidity[i],
    }))
  }, [weather])

  const precipitationChartData = useMemo(() => {
    if (!weather?.hourly?.time?.length) return []
    return weather.hourly.time.map((t, i) => ({
      xLabel: t ? t.slice(11, 16) : `${i}`,
      precipitation: weather.hourly.precipitation[i],
    }))
  }, [weather])

  const visibilityChartData = useMemo(() => {
    if (!weather?.hourly?.time?.length) return []
    return weather.hourly.time.map((t, i) => ({
      xLabel: t ? t.slice(11, 16) : `${i}`,
      visibility: weather.hourly.visibility[i],
    }))
  }, [weather])

  const windChartData = useMemo(() => {
    if (!weather?.hourly?.time?.length) return []
    return weather.hourly.time.map((t, i) => ({
      xLabel: t ? t.slice(11, 16) : `${i}`,
      windSpeed: weather.hourly.windSpeed10m[i],
    }))
  }, [weather])

  const pmChartData = useMemo(() => {
    if (!air?.hourly?.time?.length) return []
    return air.hourly.time.map((t, i) => ({
      xLabel: t ? t.slice(11, 16) : `${i}`,
      pm10: air.hourly.pm10[i],
      pm2_5: air.hourly.pm2_5[i],
    }))
  }, [air])

  const temperatureReferenceLines = useMemo(() => {
    if (!weather) return []
    const minC = weather.daily.temperatureMin
    const maxC = weather.daily.temperatureMax
    const min = unit === 'F' ? cToF(minC) : minC
    const max = unit === 'F' ? cToF(maxC) : maxC
    const refs = []
    if (typeof min === 'number' && !Number.isNaN(min)) {
      refs.push({ yValue: min, label: 'Daily Min', color: 'rgba(0,0,0,0.35)' })
    }
    if (typeof max === 'number' && !Number.isNaN(max)) {
      refs.push({ yValue: max, label: 'Daily Max', color: 'rgba(0,0,0,0.35)' })
    }
    return refs
  }, [weather, unit])

  return (
    <>
      <div className="pageHeader">
        <div className="pageTitleRow">
          <div>
            <h1 className="pageTitle">Current Weather & Hourly Forecast</h1>
            <div className="subtleText">
              Localized to your GPS location • Timezone: IST
            </div>
          </div>
          <div className="controlsRow">
            <div className="control">
              <label className="subtleText" htmlFor="dateInput">
                Date
              </label>
              <input
                id="dateInput"
                className="input"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <div className="control">
              <span className="subtleText">Temperature</span>
              <button
                type="button"
                className={`btn ${unit === 'C' ? 'btnPrimary' : ''}`}
                onClick={() => setUnit('C')}
              >
                °C
              </button>
              <button
                type="button"
                className={`btn ${unit === 'F' ? 'btnPrimary' : ''}`}
                onClick={() => setUnit('F')}
              >
                °F
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="cardsStack">
        {geo.status === 'loading' && !weather ? (
          <div className="errorBox">Requesting GPS location…</div>
        ) : null}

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

        {weather && air ? (
          <div className="card">
            <div className="sectionTitle">Weather Metrics</div>
            <div className="metricGrid">
              {metricCards.map((m) => (
                <MetricCard
                  key={m.label}
                  label={m.label}
                  value={m.value}
                  unit={m.unit}
                />
              ))}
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
              title="Temperature (Hourly)"
              data={temperatureChartData}
              series={[{ key: 'temp', name: 'Temperature', color: 'var(--accent)' }]}
              yUnit={unit === 'F' ? '°F' : '°C'}
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={260}
              referenceLines={temperatureReferenceLines}
              tooltipValueFormatter={(v) => (unit === 'F' ? safeRound(cToF(v)) : safeRound(v))}
            />

            <ScrollableZoomLineChart
              title="Relative Humidity (Hourly)"
              data={humidityChartData}
              series={[
                {
                  key: 'humidity',
                  name: 'Relative Humidity',
                  color: 'rgba(17, 168, 124, 1)',
                },
              ]}
              yUnit="%"
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={240}
            />

            <ScrollableZoomBarChart
              title="Precipitation (Hourly)"
              data={precipitationChartData}
              yKey="precipitation"
              yUnit="mm"
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={240}
            />

            <ScrollableZoomLineChart
              title="Visibility (Hourly)"
              data={visibilityChartData}
              series={[
                { key: 'visibility', name: 'Visibility', color: 'rgba(58, 132, 255, 1)' },
              ]}
              yUnit="km"
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={240}
            />

            <ScrollableZoomLineChart
              title="Wind Speed (10m) (Hourly)"
              data={windChartData}
              series={[{ key: 'windSpeed', name: 'Wind Speed', color: 'rgba(255, 146, 25, 1)' }]}
              yUnit="km/h"
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={240}
            />

            <ScrollableZoomLineChart
              title="PM10 & PM2.5 (Hourly)"
              data={pmChartData}
              series={[
                { key: 'pm10', name: 'PM10', color: 'rgba(170, 59, 255, 1)' },
                { key: 'pm2_5', name: 'PM2.5', color: 'rgba(255, 86, 86, 1)' },
              ]}
              yUnit="µg/m³"
              initialWindow={24}
              minWindow={4}
              pointWidth={18}
              height={260}
            />
          </>
        ) : null}

        {!loading && geo.status !== 'loading' && !weather && geo.coords ? (
          <div className="card">
            <div className="sectionTitle">Loading…</div>
            <div className="subtleText">Fetching weather data for {selectedDate}.</div>
          </div>
        ) : null}
      </div>
    </>
  )
}

