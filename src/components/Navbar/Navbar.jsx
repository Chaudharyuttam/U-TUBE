import React, { useState, useEffect, useRef } from 'react'
import './Navbar.css'
import upload from '../../assets/upload.png'
import more from '../../assets/more.png'
import menu from '../../assets/menu.png'
import notification from '../../assets/notification.png'
import search from '../../assets/search.png'
import logo from "../../assets/logo.svg"
import mypic from '../../assets/mypic.jpg'
import { useNavigate } from 'react-router-dom'
import { API_KEY } from '../../data'

const Navbar = ({setSidebar}) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const debounceRef = useRef(null)
  const containerRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function handleClickOutside(e){
      if(containerRef.current && !containerRef.current.contains(e.target)){
        setOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  useEffect(() => {
    // debounce queries
    if(!query){
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    if(debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const controller = new AbortController()
      fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6&q=${encodeURIComponent(query)}&key=${API_KEY}`, { signal: controller.signal })
        .then(res => res.json())
        .then(data => {
          const items = Array.isArray(data.items) ? data.items : []
          setResults(items)
          setOpen(true)
        })
        .catch(err => {
          if(err.name !== 'AbortError'){
            console.error('Search error', err)
            setResults([])
          }
        })
        .finally(()=> setLoading(false))
    }, 350)

    return () => {
      if(debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  function goToVideo(item){
    const vid = item?.id?.videoId || (item.id && typeof item.id === 'string' ? item.id : null)
    const categoryId = item?.snippet?.categoryId || 0
    if(vid){
      setOpen(false)
      setQuery('')
      navigate(`/video/${categoryId}/${vid}`)
    }
  }

  return (
    <nav className="flex-div">
      {/* Left Section */}
      <div className="nav-left flex-div">
        <img className="menu" onClick={()=>setSidebar(prev=>prev===false?true:false)} src={menu} alt="menu" />
        <img className="logo" src={logo} alt="logo" />
      </div>

      {/* Middle Section */}
          <div className="nav-middle flex-div" ref={containerRef}>
                  <div className="search-box flex-div">
                      <input value={query} onChange={e=>setQuery(e.target.value)} type="text" placeholder="Search" aria-label="Search" onFocus={()=>{ if(results.length) setOpen(true)}} />
                      <img src={search} alt="" />
                  </div>

                  {open && (
                    <div className="search-suggestions">
                      {loading && <div className="suggestion-item">Searching...</div>}
                      {!loading && results.length === 0 && <div className="suggestion-item">No results</div>}
                      {!loading && results.map(item => (
                        <div key={item.id?.videoId || item.id?.kind + item.id?.videoId} className="suggestion-item" onClick={()=>goToVideo(item)}>
                          <img className="s-thumb" src={item.snippet?.thumbnails?.default?.url} alt="thumb" />
                          <div className="s-meta">
                            <div className="s-title">{item.snippet?.title}</div>
                            <div className="s-channel">{item.snippet?.channelTitle}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
             </div>

      {/* Right Section */}
      <div className="nav-right flex-div">
        <img src={upload} alt="upload" />
        <img src={more} alt="more" />
        <img src={notification} alt="notifications" />
  <img src={mypic} className="user-icon" alt="profile" />
      </div>
      
    </nav>
  )
}

export default Navbar
