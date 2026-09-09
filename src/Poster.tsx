import { forwardRef, useLayoutEffect, useRef } from 'react'
import type { PosterData, Visibility } from './types'

type PosterProps = { data: PosterData; visibility: Visibility; background?: string }

const TWO_COLUMN_THRESHOLD = 20

function useFitHeight(count: number) {
  const listRef = useRef<HTMLOListElement>(null)

  useLayoutEffect(() => {
    const element = listRef.current
    const container = element?.parentElement
    if (!element || !container) return

    const fit = () => {
      element.style.fontSize = ''
      const base = Number.parseFloat(getComputedStyle(element).fontSize)
      const footer = container.querySelector<HTMLElement>('.footer-mark')
      const available = container.clientHeight - (footer?.offsetHeight ?? 0)
      if (available <= 0 || element.scrollHeight <= available) return
      const fitted = Math.max(6, base * (available / element.scrollHeight))
      element.style.fontSize = `${fitted}px`
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    return () => observer.disconnect()
  }, [count])

  return listRef
}

type FitTextProps = {
  as: 'h1' | 'p'
  className: string
  children: string
}

function FitText({ as: Tag, className, children }: FitTextProps) {
  const textRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const element = textRef.current
    if (!element) return

    const fit = () => {
      element.style.fontSize = ''
      const originalSize = Number.parseFloat(getComputedStyle(element).fontSize)
      const availableWidth = element.parentElement?.clientWidth || element.clientWidth
      const fittedSize = Math.max(9, originalSize * Math.min(1, availableWidth / element.scrollWidth))
      element.style.fontSize = `${fittedSize}px`
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element.parentElement || element)
    return () => observer.disconnect()
  }, [children])

  return <Tag ref={textRef as never} className={className}>{children}</Tag>
}

const formatDuration = (milliseconds?: number) => {
  if (!milliseconds) return undefined
  const minutes = Math.floor(milliseconds / 60000)
  const seconds = Math.floor((milliseconds % 60000) / 1000)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

const Poster = forwardRef<HTMLElement, PosterProps>(function Poster({ data, visibility, background }, ref) {
  const trackListRef = useFitHeight(data.tracks.length)
  const metadata = [
    data.releaseDate && `RELEASED ${data.releaseDate}`,
    data.tracks.length > 0 && `${data.tracks.length} TRACKS`,
    formatDuration(data.totalDurationMs),
    data.label?.toUpperCase(),
  ].filter(Boolean)

  return (
    <article ref={ref} className="poster" style={background ? { background } : undefined} aria-label={`${data.artist} - ${data.album} poster`}>
      <div className="cover-frame">
        {data.coverUrl ? <img className="cover" src={data.coverUrl} crossOrigin="anonymous" alt={`${data.album} cover`} /> : <div className="cover-placeholder"><span>THIRD</span><span>SIDE</span></div>}
      </div>
      <div className="poster-footer">
        <section className="track-panel">
          {visibility.tracks && <ol ref={trackListRef} className={`track-list${data.tracks.length > TWO_COLUMN_THRESHOLD ? ' two-column' : ''}`}>{data.tracks.map((track) => <li key={`${track.number}-${track.title}`}><span>{String(track.number).padStart(2, '0')}</span>{track.title}</li>)}</ol>}
          <div className="footer-mark" />
        </section>
        <section className="detail-panel">
          {visibility.palette && data.palette.length > 0 && <div className="palette" aria-label="Dominant album colors">{data.palette.map((color) => <span key={color} style={{ backgroundColor: color }} />)}</div>}
          {visibility.genres && data.genres.length > 0 && <p className="genres">{data.genres.map((genre) => genre.toUpperCase()).join(' / ')}</p>}
          <div className="title-block">
            {visibility.artist && <FitText as="p" className="artist">{data.artist}</FitText>}
            {visibility.album && <FitText as="h1" className="album-title">{data.album}</FitText>}
          </div>
          {visibility.metadata && metadata.length > 0 && <p className="metadata">{metadata.join(' . ')}</p>}
        </section>
      </div>
    </article>
  )
})

export default Poster
