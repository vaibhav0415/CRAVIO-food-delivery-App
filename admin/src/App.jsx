import React, { useEffect, useState } from 'react'
import axios from 'axios'
import Login from './pages/Login/Login'
import Navbar from './components/Navbar/Navbar'
import Sidebar from './components/Sidebar/Sidebar'
import { Route, Routes } from 'react-router-dom'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {
  const url=import.meta.env.VITE_API_URL || "http://localhost:4000";
  const [token,setToken]=useState(()=>{
    const saved=localStorage.getItem("adminToken") || "";
    axios.defaults.headers.common.token=saved;
    return saved;
  });

  const saveToken=(next)=>{
    if (next) localStorage.setItem("adminToken",next);
    else localStorage.removeItem("adminToken");
    axios.defaults.headers.common.token=next;
    setToken(next);
  };

  // Go back to the login page when the server says the session has expired.
  useEffect(()=>{
    const id=axios.interceptors.response.use(undefined,(error)=>{
      if (error.response?.status===401) saveToken("");
      return Promise.reject(error);
    });
    return ()=>axios.interceptors.response.eject(id);
  },[]);

  if (!token) {
    return (
      <>
        <ToastContainer/>
        <Login url={url} onLogin={saveToken}/>
      </>
    )
  }

  return (
    <div>
      <ToastContainer/>
      <Navbar/>
      <button className='logout' onClick={()=>saveToken("")}>Log out</button>
      <hr />
      <div className="app-content">
        <Sidebar/>
        <Routes>
          <Route path='/' element={<Orders url={url}/>}/>
          <Route path='/add' element={<Add url={url}/>}/>
          <Route path='/list' element={<List url={url}/>}/>
          <Route path='/orders' element={<Orders url={url}/>}/>
        </Routes>
      </div>
    </div>
  )
}

export default App
