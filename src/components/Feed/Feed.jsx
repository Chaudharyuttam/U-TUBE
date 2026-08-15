import React, { useEffect, useState } from 'react'
import './Feed.css'
import { Link } from 'react-router-dom'
import { API_KEY, value_converter } from '../../data'
import { formatDistanceToNow } from 'date-fns'

const Feed = ({ category }) => {
  const [data, setData] = useState([])

  const fetchdata = async () => {
    const videoList_url = `https://youtube.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&chart=mostPopular&maxResults=100&regionCode=US&videoCategoryId=${category}&key=${API_KEY}`
    await fetch(videoList_url)
      .then(response => response.json())
      .then(data => setData(data.items || []))
  }

  useEffect(() => {
    fetchdata()
  }, [category])

  return (
    <div className="feed">
      {data.map((item, index) => (
        <Link to={`video/${item.snippet.categoryId}/${item.id}`} className="card" key={index}>
          <img src={item.snippet.thumbnails.medium.url} alt="" />
          <h2>{item.snippet.title}</h2>
          <h3>{item.snippet.channelTitle}</h3>
          <p>
            {value_converter(item.statistics.viewCount)} views •{" "}
            {formatDistanceToNow(new Date(item.snippet.publishedAt), { addSuffix: true })}
          </p>
        </Link>
      ))}
    </div>
  )
}

export default Feed
