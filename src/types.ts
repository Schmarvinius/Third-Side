export type Track = {
  number: number
  title: string
  durationMs?: number
}

export type PosterData = {
  artist: string
  album: string
  coverUrl?: string
  tracks: Track[]
  genres: string[]
  palette: string[]
  releaseDate?: string
  label?: string
  totalDurationMs?: number
}

export type Visibility = {
  tracks: boolean
  palette: boolean
  genres: boolean
  artist: boolean
  album: boolean
  metadata: boolean
}

export type ReleaseResult = {
  id: string
  title: string
  artist: string
  date?: string
  country?: string
  format?: string
}
