import React, { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { serverURL } from '../App.jsx'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'
import WebsitePrompt from '../Components/WebsitePrompt.jsx'
const Generate = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const userdata = useSelector((state) => state.user.userData)
  const [prompt,setPrompt] = useState("")
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  const handleGenerateWebsite = async (prompt)=>{
    if (prompt.trim().length < 20) {
    alert("Please enter at least 20 characters.");
    return;
  }
    try {
      setBusy(true)
      setError("")

      const generated_Website=await axios.post(`${serverURL}/api/website/generate`,{
      prompt
    },{withCredentials:true})


    if (userdata && generated_Website.data.credits != null) {
      dispatch(setUserdata({ ...userdata, credits: generated_Website.data.credits }))
    }
    navigate(`/editor/${generated_Website.data.websiteId}`)
    } catch (error) {
      setError(error.response?.data?.message || "Unable to connect. Try again.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className='min-h-screen bg-linear-to-br from-[#050505] via-[#0b0b0b] to-[#050505] text-white'>
      <div className="sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/Dashboard')}
              className='p-2 rounded-lg hover:bg-white/10 transition cursor-pointer'
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className='text-lg font-semibold'>Build your Website</h1>
          </div>
        </div>
      </div>
      <div className='max-w-6xl mx-auto px-6 py-16'>
        <motion.div

          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16">
          <h1 className='text-4xl md:text-5xl font-bold mb-5 leading-tight'>
            Build Websites with
            <span className='block bg-linear-to-r from-white to-zinc-400 bg-clip-text text-transparent'>Real AI Power</span>
          </h1>
          <p
            className='text-zinc-400 max-w-2x1 mx-auto'>Generation costs 50 credits. You have {userdata.credits} credits.</p>
        </motion.div>
        <div className='mb-14'>
          <label htmlFor='website-prompt' className='block text-xl font-semibold mb-3'>Describe your website</label>
          <WebsitePrompt prompt={prompt} setPrompt={setPrompt} busy={busy} />
        </div>
        <p role="alert" className="mb-4 text-center text-red-300">{error}</p>
        <div className='flex justify-center'>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            className='px-14 py-4 rounded-2xl font-semibold text-lg bg-white text-black' disabled={busy || userdata.credits < 50} onClick={()=>{handleGenerateWebsite(prompt)}}>
            {busy ? "Building your website…" : userdata.credits < 50 ? "Insufficient credits" : "Generate Website"}
          </motion.button>
        </div>
      </div>
    </div>
  )
}

export default Generate
