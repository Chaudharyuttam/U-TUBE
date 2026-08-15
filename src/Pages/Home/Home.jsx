import React, {useState} from 'react'
import './Home.css'
import Sidebar from '../../components/Sidebar/Sidebar.jsx'
import Feed from '../../components/Feed/Feed.jsx'

const Home = ({ sidebar }) => {
  // it is used when u click sports so the sports content should be there 
  const [category, setCategory] = useState(0);
  return (
    <>
      <Sidebar sidebar={sidebar} category={category } setCategory={setCategory} />
      <div className={`container ${sidebar?"":'large-container'}`}>
        <Feed category={category }/>
      </div>
    </>
  )
}

export default Home
