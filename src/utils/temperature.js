export function cToF(celsius) {
  if (typeof celsius !== 'number') return null
  return celsius * (9 / 5) + 32
}

export function formatTemperature(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '-'
  const rounded = Math.round(value)
  if (unit === 'F') return `${rounded} °F`
  return `${rounded} °C`
}

