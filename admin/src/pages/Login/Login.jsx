import React, { useState } from 'react'
import './Login.css'
import axios from 'axios'
import { toast } from 'react-toastify'

const Login = ({url,onLogin}) => {
  const [email,setEmail]=useState("")
  const [password,setPassword]=useState("")

  const submit=async(event)=>{
    event.preventDefault()
    try {
      const response=await axios.post(`${url}/api/user/admin`,{email,password})
      if (response.data.success) onLogin(response.data.token)
      else toast.error(response.data.message)
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not reach the server")
    }
  }

  return (
    <form className='admin-login' onSubmit={submit}>
      <h2>Admin login</h2>
      <label>Email
        <input type='email' autoComplete='username' value={email} onChange={(e)=>setEmail(e.target.value)} required />
      </label>
      <label>Password
        <input type='password' autoComplete='current-password' value={password} onChange={(e)=>setPassword(e.target.value)} required />
      </label>
      <button type='submit'>Log in</button>
    </form>
  )
}

export default Login
