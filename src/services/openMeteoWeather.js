const WEATHER_BASE_URL =
  'https://historical-forecast-api.open-meteo.com/v1/forecast'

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
    throw new Error(`Open-Meteo weather API failed: ${res.status}`)
  }
  return res.json()
}

export async function fetchWeatherDay({
  latitude,
  longitude,
  dateISO,
  signal,
  timezone = DEFAULT_TIMEZONE,
}) {
  const url = buildUrl(WEATHER_BASE_URL, {
    latitude,
    longitude,
    start_date: dateISO,
    end_date: dateISO,
    timezone,
    timeformat: 'iso8601',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    hourly:
      'temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,visibility,wind_speed_10m',
    daily:
      'temperature_2m_min,temperature_2m_max,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max',
  })

  const data = await fetchJson(url, signal)

  return {
    timezone,
    daily: {
      temperatureMin: data?.daily?.temperature_2m_min?.[0] ?? null,
      temperatureMax: data?.daily?.temperature_2m_max?.[0] ?? null,
      sunrise: data?.daily?.sunrise?.[0] ?? null,
      sunset: data?.daily?.sunset?.[0] ?? null,
      uvIndex: data?.daily?.uv_index_max?.[0] ?? null,
      precipitationProbabilityMax:
        data?.daily?.precipitation_probability_max?.[0] ?? null,
      windSpeedMax: data?.daily?.wind_speed_10m_max?.[0] ?? null,
    },
    hourly: {
      time: data?.hourly?.time ?? [],
      temperatureC: data?.hourly?.temperature_2m ?? [],
      relativeHumidity: data?.hourly?.relative_humidity_2m ?? [],
      precipitation: data?.hourly?.precipitation ?? [],
      precipitationProbability: data?.hourly?.precipitation_probability ?? [],
      visibility: data?.hourly?.visibility ?? [],
      windSpeed10m: data?.hourly?.wind_speed_10m ?? [],
    },
  }
}

export async function fetchWeatherRange({
  latitude,
  longitude,
  startISO,
  endISO,
  signal,
  timezone = DEFAULT_TIMEZONE,
}) {
  const url = buildUrl(WEATHER_BASE_URL, {
    latitude,
    longitude,
    start_date: startISO,
    end_date: endISO,
    timezone,
    timeformat: 'iso8601',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    daily:
      'temperature_2m_min,temperature_2m_max,sunrise,sunset,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant',
  })

  const data = await fetchJson(url, signal)

  return {
    timezone,
    daily: {
      time: data?.daily?.time ?? [],
      temperatureMin: data?.daily?.temperature_2m_min ?? [],
      temperatureMax: data?.daily?.temperature_2m_max ?? [],
      sunrise: data?.daily?.sunrise ?? [],
      sunset: data?.daily?.sunset ?? [],
      precipitationSum: data?.daily?.precipitation_sum ?? [],
      windSpeedMax: data?.daily?.wind_speed_10m_max ?? [],
      windDirectionDominant: data?.daily?.wind_direction_10m_dominant ?? [],
    },
  }
}

