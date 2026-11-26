import { defineEventHandler, setResponseHeader } from 'h3'

const ANDROID_RELEASES_URL = 'https://api.github.com/repos/QookiX/QookiX-Launcher-Android/releases?per_page=20'
const CACHE_TTL_MS = 5 * 60 * 1000

let cachedData: unknown[] | null = null
let cachedAt = 0

export default defineEventHandler(async (event) => {
  const now = Date.now()
  if (cachedData && now - cachedAt < CACHE_TTL_MS) {
    setResponseHeader(event, 'Cache-Control', 'public, max-age=60, s-maxage=300')
    return cachedData
  }

  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 8000)
    const res = await fetch(ANDROID_RELEASES_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'QookiX-Web'
      },
      signal: ctrl.signal
    }).finally(() => clearTimeout(timer))

    if (res.ok) {
      const data = await res.json()
      if (Array.isArray(data) && data.length) {
        cachedData = data
        cachedAt = now
        setResponseHeader(event, 'Cache-Control', 'public, max-age=60, s-maxage=300')
        return data
      }
    }
  } catch {}

  if (cachedData) {
    return cachedData
  }
  return []
})
