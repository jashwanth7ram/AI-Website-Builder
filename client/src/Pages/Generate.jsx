import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { serverURL } from '../App.jsx'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'
import WebsitePrompt from '../Components/WebsitePrompt.jsx'
import GenerationProgress, { ProgressSpinner } from '../Components/GenerationProgress.jsx'
const Generate = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const userdata = useSelector((state) => state.user.userData)
  const [prompt,setPrompt] = useState("")
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  const generating = useRef(false)
  const handleGenerateWebsite = async (prompt)=>{
    if (generating.current || userdata.credits < 50) return
    if (prompt.trim().length < 20) {
      setError("Please enter at least 20 characters.")
      return
    }
    generating.current = true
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
      generating.current = false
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
        <div className={busy ? 'mb-6' : 'mb-14'}>
          <label htmlFor='website-prompt' className='block text-xl font-semibold mb-3'>Describe your website</label>
          <WebsitePrompt prompt={prompt} setPrompt={setPrompt} busy={busy} />
        </div>
        {busy && <div className="mx-auto mb-6 max-w-xl rounded-2xl border border-white/10 bg-zinc-900/60">
          <GenerationProgress stage="creating" />
        </div>}
        <p role="alert" className="mb-4 text-center text-red-300">{error}</p>
        <div className='flex justify-center'>
          <motion.button
            whileHover={busy ? undefined : { scale: 1.05 }}
            whileTap={busy ? undefined : { scale: 0.96 }}
            className='inline-flex items-center justify-center gap-3 px-14 py-4 rounded-2xl font-semibold text-lg bg-white text-black' disabled={busy || userdata.credits < 50} onClick={()=>{handleGenerateWebsite(prompt)}}>
            {busy && <ProgressSpinner />}
            {busy ? "Building your website…" : userdata.credits < 50 ? "Insufficient credits" : "Generate Website"}
          </motion.button>
        </div>
      </div>
    </div>
  )
}

export default Generate
