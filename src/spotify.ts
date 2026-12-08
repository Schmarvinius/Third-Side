import type { PosterData, ReleaseResult, Track } from './types'

const API = 'https://api.spotify.com/v1'
const AUTH_URL = 'https://accounts.spotify.com/authorize'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined
const TOKEN_KEY = 'third-side-spotify-token'
const VERIFIER_KEY = 'third-side-spotify-verifier'
const STATE_KEY = 'third-side-spotify-state'

export class SpotifyAuthError extends Error {}

type StoredToken = { accessToken: string; refreshToken?: string; expiresAt: number }

type TokenResponse = { access_token: string; refresh_token?: string; expires_in: number }

type SpotifyImage = { url: string; width?: number }
type SpotifyArtist = { id: string; name: string }
type SpotifyTrack = { track_number: number; name: string; duration_ms?: number }
type SpotifyTrackPage = { items: SpotifyTrack[]; next: string | null }
type SpotifyAlbum = {
  id: string
  name: string
  album_type?: string
  release_date?: string
  images?: SpotifyImage[]
  artists?: SpotifyArtist[]
  label?: string
  genres?: string[]
  tracks?: SpotifyTrackPage
}

export const isSpotifyConfigured = Boolean(CLIENT_ID)

// The redirect URI must exactly match one registered in the Spotify dashboard.
// Spotify rejects "localhost", so the app has to be opened via 127.0.0.1.
const redirectUri = () => `${window.location.origin}/`

const artistNames = (artists?: SpotifyArtist[]) =>
  artists?.map(({ name }) => name).join(', ') || 'Unknown artist'

function randomString(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

async function challengeFor(verifier: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

function saveToken(response: TokenResponse, previous?: StoredToken) {
  const token: StoredToken = {
    accessToken: response.access_token,
    refreshToken: response.refresh_token ?? previous?.refreshToken,
    expiresAt: Date.now() + response.expires_in * 1000 - 30_000,
  }
  localStorage.setItem(TOKEN_KEY, JSON.stringify(token))
  return token
}

function readToken(): StoredToken | null {
  const raw = localStorage.getItem(TOKEN_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredToken
  } catch {
    return null
  }
}

async function requestToken(body: Record<string, string>) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID ?? '', ...body }),
  })
  if (!response.ok) throw new SpotifyAuthError('Spotify sign-in failed. Please connect again.')
  return (await response.json()) as TokenResponse
}

export function isSpotifyConnected() {
  return readToken() !== null
}

export function disconnectSpotify() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function connectSpotify() {
  if (!CLIENT_ID) throw new SpotifyAuthError('Set VITE_SPOTIFY_CLIENT_ID in .env to enable Spotify.')
  const verifier = randomString(96)
  const state = randomString(24)
  sessionStorage.setItem(VERIFIER_KEY, verifier)
  sessionStorage.setItem(STATE_KEY, state)
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    state,
  })
  window.location.assign(`${AUTH_URL}?${params}`)
}

/**
 * Finishes the login if the page was opened by Spotify's redirect.
 * Returns true when a new connection was established.
 */
export async function completeSpotifyLogin(): Promise<boolean> {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  const error = url.searchParams.get('error')
  if (!code && !error) return false

  const state = url.searchParams.get('state')
  const expectedState = sessionStorage.getItem(STATE_KEY)
  const verifier = sessionStorage.getItem(VERIFIER_KEY)
  sessionStorage.removeItem(STATE_KEY)
  sessionStorage.removeItem(VERIFIER_KEY)
  window.history.replaceState({}, '', url.pathname)

  if (error || !code || !verifier || !state || state !== expectedState) {
    throw new SpotifyAuthError('Spotify sign-in was cancelled or could not be verified.')
  }
  saveToken(
    await requestToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      code_verifier: verifier,
    }),
  )
  return true
}

async function accessToken() {
  const token = readToken()
  if (!token) throw new SpotifyAuthError('Connect Spotify to search albums.')
  if (token.expiresAt > Date.now()) return token.accessToken
  if (!token.refreshToken) {
    disconnectSpotify()
    throw new SpotifyAuthError('Your Spotify session expired. Please connect again.')
  }
  try {
    const refreshed = await requestToken({ grant_type: 'refresh_token', refresh_token: token.refreshToken })
    return saveToken(refreshed, token).accessToken
  } catch (error) {
    disconnectSpotify()
    throw error
  }
}

async function spotifyGet<T>(pathOrUrl: string): Promise<T> {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${API}${pathOrUrl}`
  const response = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } })
  if (response.status === 401) {
    disconnectSpotify()
    throw new SpotifyAuthError('Your Spotify session expired. Please connect again.')
  }
  if (response.status === 429) throw new Error('Spotify is rate limiting requests. Try again in a moment.')
  if (!response.ok) throw new Error(`Spotify request failed (${response.status}).`)
  return (await response.json()) as T
}

export async function searchReleases(query: string): Promise<ReleaseResult[]> {
  const params = new URLSearchParams({ q: query, type: 'album', limit: '8' })
  const body = await spotifyGet<{ albums?: { items: SpotifyAlbum[] } }>(`/search?${params}`)

  return (body.albums?.items || []).filter(Boolean).map((album) => ({
    id: album.id,
    title: album.name,
    artist: artistNames(album.artists),
    date: album.release_date,
    format: album.album_type,
  }))
}

export async function getRelease(id: string): Promise<PosterData> {
  const album = await spotifyGet<SpotifyAlbum>(`/albums/${id}`)

  const items = [...(album.tracks?.items || [])]
  let next = album.tracks?.next
  while (next) {
    const page = await spotifyGet<SpotifyTrackPage>(next)
    items.push(...page.items)
    next = page.next
  }
  // Number sequentially so multi-disc releases do not repeat track numbers.
  const tracks: Track[] = items.map((track, index) => ({
    number: index + 1,
    title: track.name,
    durationMs: track.duration_ms,
  }))

  // Album-level genres are usually empty on Spotify; fall back to the lead artist's.
  let genres = album.genres || []
  const leadArtist = album.artists?.[0]
  if (!genres.length && leadArtist) {
    try {
      genres = (await spotifyGet<{ genres?: string[] }>(`/artists/${leadArtist.id}`)).genres || []
    } catch (error) {
      if (error instanceof SpotifyAuthError) throw error
    }
  }

  const cover = [...(album.images || [])].sort((a, b) => (b.width || 0) - (a.width || 0))[0]
  const totalDurationMs = tracks.reduce((total, track) => total + (track.durationMs || 0), 0)

  return {
    artist: artistNames(album.artists),
    album: album.name,
    coverUrl: cover?.url,
    tracks,
    genres: genres.slice(0, 3),
    palette: [],
    releaseDate: album.release_date,
    label: album.label || undefined,
    totalDurationMs: totalDurationMs || undefined,
  }
}
