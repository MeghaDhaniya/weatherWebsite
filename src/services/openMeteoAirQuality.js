const AIR_QUALITY_BASE_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality'

const DEFAULT_TIMEZONE = 'Asia/Kolkata'

function buildUrl(baseUrl, params) {
  const url = new URL(baseUrl)
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return
    url.searchParams.set(k, String(v))
  })
  return url
}

async function fetchJson(url, signal) {
  const res = await fetch(url.toString(), { signal })
  if (!res.ok) {
    throw new Error(`Open-Meteo air quality API failed: ${res.status}`)
  }
  return res.json()
}

function pickCurrentValueAtIndex(arr, index) {
  if (!Array.isArray(arr)) return null
  const v = arr[index]
  return typeof v === 'number' ? v : null
}

export async function fetchAirQualityDay({
  latitude,
  longitude,
  dateISO,
  signal,
  timezone = DEFAULT_TIMEZONE,
}) {
  const url = buildUrl(AIR_QUALITY_BASE_URL, {
    latitude,
    longitude,
    start_date: dateISO,
    end_date: dateISO,
    timezone,
    timeformat: 'iso8601',
    hourly:
      'pm10,pm2_5,carbon_monoxide,carbon_dioxide,nitrogen_dioxide,sulphur_dioxide,us_aqi,european_aqi',
  })

  const data = await fetchJson(url, signal)

  return {
    timezone,
    hourly: {
      time: data?.hourly?.time ?? [],
      pm10: data?.hourly?.pm10 ?? [],
      pm2_5: data?.hourly?.pm2_5 ?? [],
      carbonMonoxide: data?.hourly?.carbon_monoxide ?? [],
      carbonDioxide: data?.hourly?.carbon_dioxide ?? [],
      nitrogenDioxide: data?.hourly?.nitrogen_dioxide ?? [],
      sulphurDioxide: data?.hourly?.sulphur_dioxide ?? [],
      usAqi: data?.hourly?.us_aqi ?? [],
      europeanAqi: data?.hourly?.european_aqi ?? [],
    },
  }
}

function aggregateHourlyToDailyMeans(hourlyTimeISO, hourlyValues) {
  // Returns { time: [YYYY-MM-DD], values: number[] } using hourly means.
  const map = new Map()
  for (let i = 0; i < hourlyTimeISO.length; i++) {
    const t = hourlyTimeISO[i]
    const day = typeof t === 'string' ? t.slice(0, 10) : null
    if (!day) continue
    const v = hourlyValues[i]
    if (typeof v !== 'number') continue

    if (!map.has(day)) map.set(day, { sum: 0, count: 0 })
    const slot = map.get(day)
    slot.sum += v
    slot.count += 1
  }

  const days = Array.from(map.keys()).sort()
  const values = days.map((d) => {
    const slot = map.get(d)
    if (!slot || slot.count === 0) return null
    return slot.sum / slot.count
  })
  return { days, values }
}

export async function fetchAirQualityRangeDailyPM({
  latitude,
  longitude,
  startISO,
  endISO,
  signal,
  timezone = DEFAULT_TIMEZONE,
}) {
  // For performance, fetch only PM10/PM2.5 and aggregate to daily means.
  const url = buildUrl(AIR_QUALITY_BASE_URL, {
    latitude,
    longitude,
    start_date: startISO,
    end_date: endISO,
    timezone,
    timeformat: 'iso8601',
    hourly: 'pm10,pm2_5',
  })

  const data = await fetchJson(url, signal)
  const hourly = data?.hourly ?? {}

  const timeArr = hourly?.time ?? []
  const pm10Arr = hourly?.pm10 ?? []
  const pm25Arr = hourly?.pm2_5 ?? []

  const agg10 = aggregateHourlyToDailyMeans(timeArr, pm10Arr)
  const agg25 = aggregateHourlyToDailyMeans(timeArr, pm25Arr)

  // Align days (may differ slightly if one variable is missing).
  const days = agg10.days.length ? agg10.days : agg25.days
  const pm10Map = new Map(agg10.days.map((d, i) => [d, agg10.values[i]]))
  const pm25Map = new Map(agg25.days.map((d, i) => [d, agg25.values[i]]))

  const pm10Daily = days.map((d) => pm10Map.get(d) ?? null)
  const pm2_5Daily = days.map((d) => pm25Map.get(d) ?? null)

  return {
    timezone,
    daily: {
      time: days,
      pm10: pm10Daily,
      pm2_5: pm2_5Daily,
    },
  }
}

export function getAirQualityIndexValue({ usAqi, europeanAqi, index }) {
  const us = pickCurrentValueAtIndex(usAqi, index)
  if (us !== null) return { value: us, label: 'Air Quality Index' }

  const eu = pickCurrentValueAtIndex(europeanAqi, index)
  if (eu !== null) return { value: eu, label: 'Air Quality Index' }

  return { value: null, label: 'Air Quality Index' }
}

