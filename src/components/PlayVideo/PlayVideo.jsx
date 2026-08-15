import React, { useEffect, useState } from 'react'
import './PlayVideo.css'
import like from '../../assets/like.png'
import dislike from '../../assets/dislike.png'
import share from '../../assets/share.png'
import save from '../../assets/save.png'
import jack from '../../assets/jack.png'
import mypic from '../../assets/mypic.jpg'
import { API_KEY, value_converter } from '../../data'
import { formatDistanceToNow } from 'date-fns'
const PlayVideo = ({videoId}) => {
  const [comments, setComments] = useState([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentsError, setCommentsError] = useState(null)
  const [videoMeta, setVideoMeta] = useState(null)
  const [loadingVideoMeta, setLoadingVideoMeta] = useState(false)
  const [videoMetaError, setVideoMetaError] = useState(null)
  const [channelMeta, setChannelMeta] = useState(null)
  const [loadingChannel, setLoadingChannel] = useState(false)
  const [channelError, setChannelError] = useState(null)

  useEffect(() => {
    if (!videoId) {
      setComments([])
      return
    }

    const controller = new AbortController()
    const fetchComments = async () => {
      setLoadingComments(true)
      setCommentsError(null)
      try {
        const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=20&key=${API_KEY}`
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error(`Comments fetch failed: ${res.status}`)
        const data = await res.json()
        const list = (data.items || []).map(item => {
          const s = item.snippet.topLevelComment.snippet
          return {
            id: item.id,
            author: s.authorDisplayName,
            authorImage: s.authorProfileImageUrl,
            text: s.textDisplay,
            publishedAt: s.publishedAt,
            likeCount: s.likeCount || 0,
          }
        })
        setComments(list)
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error(err)
          setCommentsError(err.message)
        }
      } finally {
        setLoadingComments(false)
      }
    }

    fetchComments()
    return () => controller.abort()
  }, [videoId])

  useEffect(() => {
    if (!videoId) {
      setVideoMeta(null)
      return
    }

    const controller = new AbortController()
    const fetchMeta = async () => {
      setLoadingVideoMeta(true)
      setVideoMetaError(null)
      try {
        const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoId}&key=${API_KEY}`
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error(`Video meta fetch failed: ${res.status}`)
        const data = await res.json()
        const item = (data.items && data.items[0]) || null
        if (!item) throw new Error('Video not found')
        const { snippet = {}, statistics = {} } = item
        setVideoMeta({
          title: snippet.title,
          channelTitle: snippet.channelTitle,
          channelId: snippet.channelId,
          publishedAt: snippet.publishedAt,
          description: snippet.description,
          viewCount: statistics.viewCount || 0,
          likeCount: statistics.likeCount || 0,
        })
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error(err)
          setVideoMetaError(err.message)
        }
      } finally {
        setLoadingVideoMeta(false)
      }
    }

    fetchMeta()
    return () => controller.abort()
  }, [videoId])

  useEffect(() => {
    // fetch channel details once we have channelId
    if (!videoMeta || !videoMeta.channelId) return
    const controller = new AbortController()
    const fetchChannel = async () => {
      setLoadingChannel(true)
      setChannelError(null)
      try {
        const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${videoMeta.channelId}&key=${API_KEY}`
        const res = await fetch(url, { signal: controller.signal })
        const data = await res.json()
        if (!res.ok) throw new Error((data && data.error && data.error.message) || res.statusText)
        const ch = (data.items && data.items[0]) || null
        if (!ch) throw new Error('Channel not found')
        setChannelMeta({
          title: ch.snippet.title,
          thumbnail: ch.snippet.thumbnails?.default?.url || ch.snippet.thumbnails?.medium?.url,
          subscriberCount: ch.statistics?.subscriberCount || 0,
        })
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error(err)
          setChannelError(err.message)
        }
      } finally {
        setLoadingChannel(false)
      }
    }
    fetchChannel()
    return () => controller.abort()
  }, [videoMeta && videoMeta.channelId])
  return (
    <div className="play-video-wrapper">
      <div className="play-video">
      {/*<video src="/video.mp4" controls autoPlay muted width="100%"  style={{ maxHeight: "500px", backgroundColor: "black" }} ></video>*/}
      {videoId ? (
        <iframe
          height="500"
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1`}
          title="YouTube video player"
          frameBorder="0"
          allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          style={{ backgroundColor: "black" }}
        />
      ) : (
        <div className="no-video-placeholder">Video not available</div>
      )}

      <h3>{loadingVideoMeta ? 'Loading...' : videoMeta ? videoMeta.title : 'Video title'}</h3>
      <div className="play-video-info">
        <p className="meta">
          {videoMeta ? `${value_converter(Number(videoMeta.viewCount))} Views • ${formatDistanceToNow(new Date(videoMeta.publishedAt), { addSuffix: true })}` : '—'}
        </p>
        <div className="actions">
          <span title="Like"><img src={like} alt="" />{videoMeta ? value_converter(Number(videoMeta.likeCount)) : '0'}</span>
          <span title="Dislike"><img src={dislike} alt="" /> </span>
          <span title="Share"><img src={share} alt="" />Share</span>
          <span title="Save"><img src={save} alt="" />Save</span>
        </div>
      </div>
      <hr />
      <div className="publisher">
        <img src={(channelMeta && channelMeta.thumbnail) || jack} alt="" />
        <div>
          <p>{(channelMeta && channelMeta.title) || (videoMeta && videoMeta.channelTitle) || 'Channel'}</p>
          <span>{channelMeta ? `${value_converter(Number(channelMeta.subscriberCount || 0))} Subscribers` : '— Subscribers'}</span>
        </div>
        <button>Subscribe</button>
      </div>
      <div className="vid-description">
        <p>{videoMeta && videoMeta.description ? videoMeta.description : 'No description available.'}</p>
        <p>Subscribe {videoMeta && videoMeta.channelTitle ? videoMeta.channelTitle : ''} to watch More Tutorials on Web Development </p>
        <hr />
        <h4>{loadingComments ? 'Loading comments...' : `${comments.length} Comments`}</h4>

        {commentsError && <div style={{ color: 'red' }}>Comments error: {commentsError}</div>}

        {loadingComments && <div>Loading comments...</div>}

        {!loadingComments && comments.length === 0 && !commentsError && (
          <div style={{ color: '#666' }}>No comments found for this video.</div>
        )}

        {comments.map(c => (
          <div className="comment" key={c.id}>
            <img src={c.authorImage || mypic} alt="" />
            <div>
              <h3 dangerouslySetInnerHTML={{ __html: `${c.author} <span>${new Date(c.publishedAt).toLocaleDateString()}</span>` }} />
              <p dangerouslySetInnerHTML={{ __html: c.text }} />
              <div className="comment-action">
                <img src={like} alt="" />
                <span>{c.likeCount}</span>
                <img src={dislike} alt="" />
              </div>
            </div>
          </div>
        ))}
        
       </div>
      
      </div>
    </div>
  )
}

export default PlayVideo
