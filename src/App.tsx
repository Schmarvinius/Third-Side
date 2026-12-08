import { useEffect, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import {
  SpotifyAuthError,
  completeSpotifyLogin,
  connectSpotify,
  disconnectSpotify,
  getRelease,
  isSpotifyConfigured,
  isSpotifyConnected,
  searchReleases,
} from './spotify'
import { extractPalette } from './palette'
import Poster from './Poster'
import type { PosterData, ReleaseResult, Visibility } from './types'

const demoData: PosterData = {
  artist: 'Unknown Artist',
  album: 'Choose Your Favourite Album',
  tracks: ['First Light', 'Stay Awhile', 'The Long Way Home', 'Unfolding', 'Night Bloom', 'Side Street', 'After Hours'].map((title, index) => ({ number: index + 1, title })),
  genres: ['Alternative', 'Electronic', 'Dream pop'],
  palette: ['#be8c67', '#d4b181', '#b9524a', '#46554a', '#201c20'],
}

const defaultVisibility: Visibility = {
  tracks: true,
  palette: true,
  genres: true,
  artist: true,
  album: true,
  metadata: true,
}

const DEFAULT_BACKGROUND = '#eeeae2'

const backgroundPresets: Array<{ color: string; label: string }> = [
  { color: '#eeeae2', label: 'Warm paper' },
  { color: '#ffffff', label: 'White' },
  { color: '#dbe0d8', label: 'Sage' },
  { color: '#e7ddcd', label: 'Sand' },
  { color: '#dce3ea', label: 'Cool grey' },
  { color: '#ecdfe0', label: 'Blush' },
]

type SavedState = { data: PosterData; visibility: Visibility; background?: string }

function App() {
  const [data, setData] = useState<PosterData>(() => {
    const saved = localStorage.getItem('third-side-draft')
    return saved ? (JSON.parse(saved) as SavedState).data : demoData
  })
  const [visibility, setVisibility] = useState<Visibility>(() => {
    const saved = localStorage.getItem('third-side-draft')
    return saved ? (JSON.parse(saved) as SavedState).visibility : defaultVisibility
  })
  const [background, setBackground] = useState<string>(() => {
    const saved = localStorage.getItem('third-side-draft')
    return (saved && (JSON.parse(saved) as SavedState).background) || DEFAULT_BACKGROUND
  })
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ReleaseResult[]>([])
  const [loading, setLoading] = useState(false)
  const [connected, setConnected] = useState(isSpotifyConnected)
  const [message, setMessage] = useState(
    isSpotifyConfigured ? 'Search an album to begin.' : 'Set VITE_SPOTIFY_CLIENT_ID in .env to enable Spotify search.',
  )
  const [exporting, setExporting] = useState(false)
  const posterRef = useRef<HTMLElement>(null)

  useEffect(() => {
    localStorage.setItem('third-side-draft', JSON.stringify({ data, visibility, background }))
  }, [data, visibility, background])

  useEffect(() => {
    completeSpotifyLogin()
      .then((justConnected) => {
        if (justConnected) {
          setConnected(true)
          setMessage('Spotify connected. Search an album to begin.')
        }
      })
      .catch((error) => setMessage(error instanceof Error ? error.message : 'Spotify sign-in failed.'))
  }, [])

  function handleError(error: unknown, fallback: string) {
    if (error instanceof SpotifyAuthError) setConnected(isSpotifyConnected())
    setMessage(error instanceof Error ? error.message : fallback)
  }

  async function handleConnect() {
    try {
      await connectSpotify()
    } catch (error) {
      handleError(error, 'Spotify sign-in failed.')
    }
  }

  function handleDisconnect() {
    disconnectSpotify()
    setConnected(false)
    setResults([])
    setMessage('Spotify disconnected.')
  }

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    if (!query.trim() || !connected) return
    setLoading(true)
    setMessage('Searching the catalogue...')
    try {
      const found = await searchReleases(query.trim())
      setResults(found)
      setMessage(found.length ? 'Select the release you want to print.' : 'No releases found. Include the artist name with the album, e.g. "Tyler, the Creator IGOR".')
    } catch (error) {
      handleError(error, 'Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function chooseRelease(result: ReleaseResult) {
    setLoading(true)
    setResults([])
    setMessage(`Building ${result.title}...`)
    try {
      const nextData = await getRelease(result.id)
      setData(nextData)
      if (nextData.coverUrl) {
        try {
          const palette = await extractPalette(nextData.coverUrl)
          setData((current) => ({ ...current, palette }))
        } catch {
          setMessage('Album loaded. Color extraction was unavailable for this cover.')
          return
        }
      }
      setMessage('Poster ready. Fine-tune what is shown, then export.')
    } catch (error) {
      handleError(error, 'Album could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  function toggle(key: keyof Visibility) {
    setVisibility((current) => ({ ...current, [key]: !current[key] }))
  }

  async function exportPoster() {
    if (!posterRef.current) return
    setExporting(true)
    try {
      const image = await toPng(posterRef.current, {
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: background,
      })
      const link = document.createElement('a')
      link.download = `${data.artist} - ${data.album}.png`.replaceAll('/', '-')
      link.href = image
      link.click()
    } catch {
      setMessage('Export failed. Try a release with a different cover image.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="app-shell">
      <aside className="controls">
        <a className="wordmark" href="/" aria-label="Third Side home">THIRD <i>/</i> SIDE</a>
        <div className="intro">
          <p className="eyebrow">ALBUM POSTER STUDIO</p>
          <h2>Every album<br />has a third side.</h2>
          <p>Search a release, then shape the information that matters into a printable record of it.</p>
        </div>
        {!connected && (
          <button type="button" className="connect" onClick={handleConnect} disabled={!isSpotifyConfigured}>
            Connect Spotify <span>↗</span>
          </button>
        )}
        <form className="search" onSubmit={handleSearch}>
          <label htmlFor="album-search">Artist and album</label>
          <div>
            <input id="album-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. Tyler, the Creator IGOR" disabled={!connected} />
            <button type="submit" disabled={loading || !connected}>{loading ? '...' : 'Search'}</button>
          </div>
        </form>
        {results.length > 0 && (
          <div className="results" aria-live="polite">
            {results.map((result) => (
              <button key={result.id} onClick={() => chooseRelease(result)}>
                <strong>{result.title}</strong>
                <span>{result.artist} · {[result.date?.slice(0, 4), result.format].filter(Boolean).join(' · ')}</span>
              </button>
            ))}
          </div>
        )}
        <p className="status" aria-live="polite">{message}</p>
        <div className="switches">
          <p className="eyebrow">SHOW ON POSTER</p>
          {(Object.keys(visibility) as Array<keyof Visibility>).map((key) => (
            <label className="switch" key={key}>
              <span>{key === 'album' ? 'Album title' : key}</span>
              <input type="checkbox" checked={visibility[key]} onChange={() => toggle(key)} />
              <i aria-hidden="true" />
            </label>
          ))}
        </div>
        <div className="backgrounds">
          <p className="eyebrow">POSTER BACKGROUND</p>
          <div className="swatches">
            {backgroundPresets.map((preset) => (
              <button
                key={preset.color}
                type="button"
                className={`swatch${background === preset.color ? ' selected' : ''}`}
                style={{ backgroundColor: preset.color }}
                onClick={() => setBackground(preset.color)}
                aria-label={preset.label}
                aria-pressed={background === preset.color}
                title={preset.label}
              />
            ))}
          </div>
        </div>
        <button className="export" onClick={exportPoster} disabled={exporting}>
          {exporting ? 'Preparing file...' : 'Download PNG'} <span>↘</span>
        </button>
        <p className="source-note">
          Metadata and cover art from Spotify.
          {connected && <> <button type="button" className="link" onClick={handleDisconnect}>Disconnect</button></>}
        </p>
      </aside>
      <section className="preview" aria-label="Poster preview">
        <div className="preview-label"><span>LIVE COMPOSITION</span><span>PORTRAIT 2:3</span></div>
          <div className="poster-scale"><Poster ref={posterRef} data={data} visibility={visibility} background={background} /></div>
      </section>
    </main>
  )
}

export default App
