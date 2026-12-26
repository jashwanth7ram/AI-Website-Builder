import React from 'react'
import { AnimatePresence, motion } from "motion/react"
import googlelogo from "../assets/googlelogo.webp"
import {auth,provider} from "../../firebase.js"
import { signInWithPopup } from 'firebase/auth'
import { serverURL } from '../App'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { setUserdata, setAuthChecked } from '../redux/userSlice'
const LoginModal = ({ open, onClose }) => {
    const dispatch = useDispatch()
    const [error,setError] = React.useState("")
    const [busy,setBusy] = React.useState(false)
    const handleGoogleAuth =async () => {
        setBusy(true)
        setError("")
        try {
            const result = await signInWithPopup(auth,provider)
            const {data} = await axios.post(`${serverURL}/api/auth/google`, {
                idToken: await result.user.getIdToken()
            },{withCredentials:true})
            if (!data?._id) {
                throw new Error(data?.message || "Login failed")
            }
            dispatch(setUserdata(data))
            dispatch(setAuthChecked(true))
            onClose()
        } catch {
            setError("Sign-in failed. Please allow pop-ups and retry.")
        } finally {
            setBusy(false)
        }
    }
    return (
        <AnimatePresence>
            <>
                {open && (
                    <motion.div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl px-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    >
                        <motion.div
                            initial={{ scale: 0.88, opacity: 0, y: 60 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 40 }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                            className="relative w-full max-w-md p-[1px] rounded-3xl bg-gradient-to-br
from-purple-500/40 via-blue-500/30 to-transparent" onClick={(e) => e.stopPropagation()}>
                            <div className='relative rounded-3xl bg-[#0b0b0b] border border-white/10 shadow-[0_30px_120px_rgba(0,0,0,0.8)] overflow-hidden'>
                                <motion.div
                                    animate={{ opacity: [0.25, 0.4, 0.25] }}
                                    transition={{ duration: 6, repeat: Infinity }}
                                    className="absolute -top-32 -left-32 w-80 h-80 bg-purple-500/30 blur-[140px]" />
                                <motion.div
                                    animate={{ opacity: [0.25, 0.4, 0.25] }}
                                    transition={{ duration: 6, repeat: Infinity, delay: 2 }}
                                    className="absolute -bottom-32 -right-32 w-80 h-80 bg-blue-500/25 blur-[140px]"
                                />
                                <button className='absolute top-5 right-5 z-20 text-zinc-400 hover:text-white transition text-lg w-[10px] h-[10px]' onClick={onClose} >X</button>
                                <div className='relative px-8 pt-13 pb-10 text-center'>
                                    <h1 className='inline-block mb-6 px-4 py-1,5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300'> AI-powered website builder </h1>
                                    <h2 className='text-3xl font-semibold leading-tight mb-3 space-x-2'>
                                        <span>Welcome to</span>
                                        <span className='bg-linear-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent'>GenWeb.ai</span>
                                    </h2>
                                    <motion.button
                                        whileHover={{ scale: 1.041 }}
                                        whileTap={{ scale: 0.96 }}
                                        className="group relative w-full h-13 rounded-xl bg-white text-black font-semibold shadow-xl overflow-hidden cursor-pointer"
                                        disabled={busy} onClick={handleGoogleAuth}
                                    >
                                        <div className='relative flex justify-center items-center gap-3 '>
                                            <img src={googlelogo} className='h-5 w-5'/>
                                            Continue with Google
                                        </div>

                                    </motion.button>

                                    <div className='flex items-center gap-4 my-10'>
                                        <div className='h-px flex-1 ☐ bg-white/10' />
                                        <span className='text-xs text-zinc-500 tracking-wide'>Secure Login</
                                        span>
                                        <div className='h-px flex-1 ☐ bg-white/10' />
                                    </div>
                                    <p role="status" className="mt-5 text-sm text-zinc-300">{error || (busy ? "Signing in…" : "Includes 100 free credits.")}</p>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </>
        </AnimatePresence>
    )
}

export default LoginModal
