const IST = 'Asia/Kolkata'

function formatToParts(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date)
}

function getPart(parts, type) {
  return parts.find((p) => p.type === type)?.value
}

export function getTodayISOInTimeZone(date = new Date(), timeZone = IST) {
  const parts = formatToParts(date, timeZone)
  const y = getPart(parts, 'year')
  const m = getPart(parts, 'month')
  const d = getPart(parts, 'day')
  return `${y}-${m}-${d}`
}

export function formatHourMinuteInTimeZone(isoOrDate, timeZone = IST) {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  const parts = formatToParts(date, timeZone)
  const hh = getPart(parts, 'hour')
  const mm = getPart(parts, 'minute')
  return `${hh}:${mm}`
}

export function formatDateLabelInTimeZone(
  isoOrDate,
  timeZone = IST,
  options = {}
) {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...options,
  })
  return fmt.format(date)
}

export function formatISODateLabel(isoDate) {
  if (!isoDate) return ''
  // input is expected to already be YYYY-MM-DD
  return isoDate
}

export { IST }

