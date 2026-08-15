import React, { useEffect, useState } from 'react'
import './Recomended.css'
import { API_KEY, value_converter } from '../../data'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'

// convert ISO 8601 duration (PT#M#S) to human readable (e.g. 12:34)
function isoDurationToTime(iso){
    if(!iso) return ''
    // very small parser for PT##H##M##S
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if(!m) return ''
    const hours = parseInt(m[1] || 0, 10)
    const mins = parseInt(m[2] || 0, 10)
    const secs = parseInt(m[3] || 0, 10)
    if(hours){
        return `${hours}:${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`
    }
    return `${mins}:${String(secs).padStart(2,'0')}`
}

const Recomended = ({ videoId, categoryId }) => {
    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (!videoId) return
        const controller = new AbortController()
        const fetchRelated = async () => {
            setLoading(true)
            setError(null)
            try {
                    // try related first
                    const relatedUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&relatedToVideoId=${encodeURIComponent(
                        videoId
                    )}&type=video&maxResults=16&key=${API_KEY}`
                    let res = await fetch(relatedUrl, { signal: controller.signal })
                    let data = await res.json()

                    let items = []
                    if (!res.ok || !data.items || data.items.length === 0) {
                        // try fallback to mostPopular (optionally using categoryId if available)
                        const popularUrl = categoryId
                            ? `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&chart=mostPopular&videoCategoryId=${encodeURIComponent(
                                    categoryId
                                )}&maxResults=16&regionCode=US&key=${API_KEY}`
                            : `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&chart=mostPopular&maxResults=16&regionCode=US&key=${API_KEY}`

                        const fallbackRes = await fetch(popularUrl, { signal: controller.signal })
                        const fallbackData = await fallbackRes.json()
                        if (!fallbackRes.ok) {
                            const errMsg = (fallbackData && fallbackData.error && fallbackData.error.message) || fallbackRes.statusText
                            throw new Error(`Recommendations fetch failed: ${errMsg}`)
                        }
                        // videos.list returns items with id as string and includes contentDetails/statistics already
                        items = fallbackData.items || []
                    } else {
                        // data.items from search contain id.videoId and snippet; we'll enrich with videos.list
                        const searchItems = data.items || []
                        const ids = searchItems.map(it => it.id?.videoId).filter(Boolean)
                        if (ids.length) {
                            const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${encodeURIComponent(
                                ids.join(',')
                            )}&key=${API_KEY}`
                            const dres = await fetch(detailsUrl, { signal: controller.signal })
                            const ddata = await dres.json()
                            const detailsMap = {}
                            (ddata.items || []).forEach(it => { detailsMap[it.id] = it })
                            // merge snippet from searchItems with details
                            items = searchItems.map(it => ({
                                ...it,
                                details: detailsMap[it.id?.videoId] || null
                            }))
                        } else {
                            items = searchItems
                        }
                    }

                    // normalize items so each has an id string and snippet
                    const normalized = items.map(it => {
                        // if item.id is object (search), use id.videoId
                        const vid = it.id && typeof it.id === 'object' ? it.id.videoId : (typeof it.id === 'string' ? it.id : (it.id?.videoId || null))
                        const snippet = it.snippet || {}
                        const details = it.details || it.contentDetails ? { contentDetails: it.contentDetails, statistics: it.statistics } : null
                        return { vid, snippet, details }
                    }).filter(Boolean)

                    setItems(normalized)
            } catch (err) {
                    if (err.name !== 'AbortError') {
                        console.error(err)
                        setError(err.message || 'Failed to load recommendations')
                    }
            } finally {
                setLoading(false)
            }
        }
        fetchRelated()
        return () => controller.abort()
    }, [videoId])

    if (!videoId) return <div className="recomended">No recommendations</div>

    return (
        <div className="recomended">
            {loading && <div>Loading recommendations...</div>}
            {error && <div style={{ color: 'red' }}>Error: {error}</div>}
                    {items
                        .filter(it => it && it.vid)
                        .map((it, idx) => {
                            const vid = it.vid
                            const snip = it.snippet || {}
                            const thumb = snip.thumbnails?.medium?.url || snip.thumbnails?.default?.url || ''
                            const details = it.details || {}
                            const duration = details && details.contentDetails ? isoDurationToTime(details.contentDetails.duration) : ''
                            const views = details && details.statistics ? value_converter(Number(details.statistics.viewCount || 0)) : ''
                            const published = snip.publishedAt ? formatDistanceToNow(new Date(snip.publishedAt), { addSuffix: true }) : ''
                            return (
                                <Link to={`/video/${snip.categoryId || 0}/${vid}`} className="side-video-list" key={vid || idx}>
                                    <div className="thumb-wrap">
                                        <img src={thumb} alt="" />
                                        {duration && <div className="duration">{duration}</div>}
                                    </div>
                                    <div className="vid-info">
                                        <h4>{snip.title}</h4>
                                        <p className="meta-small">{snip.channelTitle} • {views} views • {published}</p>
                                    </div>
                                </Link>
                            )
                        })}
        </div>
    )
}

export default Recomended
