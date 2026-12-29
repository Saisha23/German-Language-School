const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'])
const VIDEO_ID = /^[\w-]{11}$/

export function getYouTubeEmbedUrl(input: string): string | null {
  if (VIDEO_ID.test(input)) return `https://www.youtube-nocookie.com/embed/${input}`
  try {
    const url = new URL(input)
    if (url.protocol !== 'https:' || !YOUTUBE_HOSTS.has(url.hostname)) return null
    let videoId = ''
    if (url.hostname.endsWith('youtu.be')) videoId = url.pathname.slice(1)
    else if (url.pathname === '/watch') videoId = url.searchParams.get('v') ?? ''
    else if (url.pathname.startsWith('/embed/')) videoId = url.pathname.slice('/embed/'.length)
    if (!VIDEO_ID.test(videoId)) return null
    return `https://www.youtube-nocookie.com/embed/${videoId}`
  } catch {
    return null
  }
}

export function getYouTubeThumbnailUrl(videoId: string): string | null {
  return VIDEO_ID.test(videoId) ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null
}
