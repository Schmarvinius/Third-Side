import type { PosterData, ReleaseResult, Track } from './types'

const API = 'https://musicbrainz.org/ws/2'

type MusicBrainzRelease = {
  id: string
  title: string
  date?: string
  country?: string
  'artist-credit'?: Array<{ name: string }>
  'media'?: Array<{ format?: string }>
}

type ReleaseDetail = Omit<MusicBrainzRelease, 'media'> & {
  'release-group'?: { tags?: Array<{ name: string; count: number }> }
  'label-info'?: Array<{ label?: { name: string } }>
  media?: Array<{
    format?: string
    tracks?: Array<{ number: string; title: string; length?: number }>
  }>
}

const artistName = (credit?: Array<{ name: string }>) =>
  credit?.map(({ name }) => name).join(', ') || 'Unknown artist'

export async function searchReleases(query: string): Promise<ReleaseResult[]> {
  const params = new URLSearchParams({
    query,
    dismax: 'true',
    fmt: 'json',
    limit: '8',
  })
  const response = await fetch(`${API}/release/?${params}`)
  if (!response.ok) throw new Error('MusicBrainz search is unavailable.')
  const body = (await response.json()) as { releases?: MusicBrainzRelease[] }

  return (body.releases || []).map((release) => ({
    id: release.id,
    title: release.title,
    artist: artistName(release['artist-credit']),
    date: release.date,
    country: release.country,
    format: release.media?.[0]?.format,
  }))
}

export async function getRelease(id: string): Promise<PosterData> {
  const params = new URLSearchParams({
    inc: 'artists+recordings+labels+release-groups+tags',
    fmt: 'json',
  })
  const response = await fetch(`${API}/release/${id}?${params}`)
  if (!response.ok) throw new Error('Album details could not be loaded.')
  const release = (await response.json()) as ReleaseDetail
  const tracks: Track[] = (release.media || []).flatMap((medium) =>
    (medium.tracks || []).map((track, index) => ({
      number: Number(track.number) || index + 1,
      title: track.title,
      durationMs: track.length,
    })),
  )
  const tags = release['release-group']?.tags || []
  const genres = [...tags]
    .sort((a, b) => b.count - a.count)
    .map((tag) => tag.name)
    .filter((tag, index, all) => all.indexOf(tag) === index)
    .slice(0, 3)
  const totalDurationMs = tracks.reduce((total, track) => total + (track.durationMs || 0), 0)
  const label = release['label-info']?.find((item) => item.label?.name)?.label?.name

  return {
    artist: artistName(release['artist-credit']),
    album: release.title,
    coverUrl: `https://coverartarchive.org/release/${id}/front-500`,
    tracks,
    genres,
    palette: [],
    releaseDate: release.date,
    label,
    totalDurationMs: totalDurationMs || undefined,
  }
}
