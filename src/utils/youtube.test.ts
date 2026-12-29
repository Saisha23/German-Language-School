import { describe, expect, it } from 'vitest'
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from './youtube'

describe('YouTube URL validation', () => {
  it('converts valid video IDs to privacy-enhanced embeds and thumbnails', () => {
    expect(getYouTubeEmbedUrl('sqjVgANX8A4')).toBe('https://www.youtube-nocookie.com/embed/sqjVgANX8A4')
    expect(getYouTubeEmbedUrl('-c2r8FbyhVQ')).toBe('https://www.youtube-nocookie.com/embed/-c2r8FbyhVQ')
    expect(getYouTubeEmbedUrl('7pAQmHPwLM0')).toBe('https://www.youtube-nocookie.com/embed/7pAQmHPwLM0')
    expect(getYouTubeThumbnailUrl('sqjVgANX8A4')).toBe('https://i.ytimg.com/vi/sqjVgANX8A4/hqdefault.jpg')
  })

  it('rejects untrusted hosts and invalid video identifiers', () => {
    expect(getYouTubeEmbedUrl('https://evil.example/embed/abcdefghijk')).toBeNull()
    expect(getYouTubeEmbedUrl('https://youtube.com/watch?v=bad')).toBeNull()
    expect(getYouTubeThumbnailUrl('invalid-id')).toBeNull()
  })
})
