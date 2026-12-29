import { useState } from 'react'
import { m } from 'framer-motion'
import { Play, X } from 'lucide-react'
import { videos, youtubeChannelUrl } from '../../data/site'
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../../utils/youtube'
import { SectionTitle } from '../SectionTitle'

export function YouTubeSection() {
  const [activeVideo, setActiveVideo] = useState<string | null>(null)
  return <section id="youtube" className="youtube section"><div className="container">
    <SectionTitle eyebrow="YouTube Learning Corner" title="Learn German with Rashmi" text="Explore German lessons, vocabulary, grammar explanations and practical language-learning resources." />
    <div className="video-grid">{videos.map((video) => {
      const embedUrl = getYouTubeEmbedUrl(video.videoId)
      const thumbnailUrl = getYouTubeThumbnailUrl(video.videoId)
      return <m.article className={`video-card ${video.color}`} key={video.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        {activeVideo === video.title && embedUrl
          ? <><iframe src={embedUrl} title={video.title} loading="lazy" allow="encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /><button className="video-close" onClick={() => setActiveVideo(null)} aria-label={`Close ${video.title} video`}><X /></button></>
          : <>
            {thumbnailUrl && <img className="video-thumbnail" src={thumbnailUrl} alt="" loading="lazy" decoding="async" />}
            <div className="video-label">{video.label}</div>
            <div className="video-title"><span>German<br />Language</span></div>
            <button className="play-button" aria-label={embedUrl ? `Play ${video.title}` : `${video.title} video placeholder`} onClick={() => embedUrl && setActiveVideo(video.title)} disabled={!embedUrl}><Play fill="currentColor" /></button>
          </>}
        <footer><b>{video.title}</b><span>Lesson series</span></footer>
      </m.article>
    })}</div>
    <div className="youtube-cta">{youtubeChannelUrl
      ? <a className="button secondary" href={youtubeChannelUrl} target="_blank" rel="noopener noreferrer">Visit Our YouTube Channel <span aria-hidden="true">→</span></a>
      : <button className="button secondary" type="button" disabled>Visit Our YouTube Channel <span aria-hidden="true">→</span></button>}
    </div>
  </div></section>
}
