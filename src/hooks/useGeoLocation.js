/* eslint react-hooks/set-state-in-effect: 0 */
import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'weather_dash_coords_v1'

export default function useGeoLocation() {
  const [coords, setCoords] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (
        typeof parsed?.latitude === 'number' &&
        typeof parsed?.longitude === 'number'
      ) {
        return { latitude: parsed.latitude, longitude: parsed.longitude }
      }
      return null
    } catch {
      return null
    }
  })
  const [status, setStatus] = useState(coords ? 'ready' : 'idle')
  const [error, setError] = useState(null)

  const requestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported in this browser.')
      setStatus('error')
      return
    }

    setStatus('loading')
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }
        setCoords(next)
        setStatus('ready')
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          // ignore storage issues
        }
      },
      (err) => {
        setError(err?.message || 'Failed to fetch GPS location.')
        setStatus('error')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60_000,
      }
    )
  }, [])

  useEffect(() => {
    if (coords) return
    requestLocation()
  }, [coords, requestLocation])

  const setManualCoords = useCallback((latitude, longitude) => {
    const next = { latitude, longitude }
    setCoords(next)
    setStatus('ready')
    setError(null)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage issues
    }
  }, [])

  return { coords, status, error, requestLocation, setManualCoords }
}

