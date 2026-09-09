import { forwardRef, useLayoutEffect, useRef } from 'react'
import type { PosterData, Visibility } from './types'

type PosterProps = { data: PosterData; visibility: Visibility }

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

const Poster = forwardRef<HTMLElement, PosterProps>(function Poster({ data, visibility }, ref) {
  const metadata = [
    data.releaseDate && `RELEASED ${data.releaseDate}`,
    data.tracks.length > 0 && `${data.tracks.length} TRACKS`,
    formatDuration(data.totalDurationMs),
    data.label?.toUpperCase(),
  ].filter(Boolean)

  return (
    <article ref={ref} className="poster" aria-label={`${data.artist} - ${data.album} poster`}>
      <div className="cover-frame">
        {data.coverUrl ? <img className="cover" src={data.coverUrl} crossOrigin="anonymous" alt={`${data.album} cover`} /> : <div className="cover-placeholder"><span>THIRD</span><span>SIDE</span></div>}
      </div>
      <div className="poster-footer">
        <section className="track-panel">
          {visibility.tracks && <ol className="track-list">{data.tracks.slice(0, 18).map((track) => <li key={`${track.number}-${track.title}`}><span>{String(track.number).padStart(2, '0')}</span>{track.title}</li>)}</ol>}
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
