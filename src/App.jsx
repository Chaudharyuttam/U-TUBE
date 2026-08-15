import React, { useState } from 'react';
import './App.css'
import Navbar from './components/Navbar/Navbar.jsx'
import { Routes, Route } from 'react-router-dom'
import Home from "./Pages/Home/Home.jsx"
import Video from './Pages/Video/Video.jsx';

const App = () => {
  const [sidebar, setSidebar] = useState(true);

  return (
    <div>
      <Navbar setSidebar={setSidebar} />
      <Routes>
        <Route path='/' element={<Home sidebar={sidebar} />} />
        {/* match Feed links: /video/:categoryId/:videoId */}
        <Route path="/video/:categoryId/:videoId" element={<Video />} />
        <Route path="*" element={<Home sidebar={sidebar} />} />
      </Routes>
    </div>
  )
}

export default App;
