import React, { useState } from 'react'
import { AnimatePresence, motion } from "motion/react"

import LogoutToast from '../Components/LogoutToast.jsx'
import { useSelector, useDispatch } from 'react-redux'
import axios from 'axios'
import { Coins } from "lucide-react"
import { setAuthChecked, setUserdata } from '../redux/userSlice.js'
import { serverURL } from '../App.jsx'


import { Link, useNavigate } from 'react-router-dom'
const LoginModal = React.lazy(() => import('../Components/loginmodal.jsx'))
const Home = () => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [openLogin, setopenLogin] = useState(false)
    const [openprofile, setopenprofile] = useState(false)
    const [showLogoutToast, setShowLogoutToast] = useState(false)
    const userdata = useSelector((state) => state.user.userData)
    const authChecked = useSelector((state) => state.user.authChecked)
    const isLoggedIn = Boolean(userdata?._id)
    const handlelogout = async () => {
        try {
            await axios.post(`${serverURL}/api/auth/logout`, { withCredentials: true })

            dispatch(setUserdata(null))
            dispatch(setAuthChecked(true))
            setopenprofile(false)
            setShowLogoutToast(true)
            const { auth } = await import('../../firebase.js')
            await auth.signOut()
        } catch (error) {
            console.log("logout error", error)
        }
    }
    const highlights = [
        ["AI-generated code", "Describe your idea and get a standalone HTML file with CSS and JavaScript."],
        ["Live preview", "Check the layout at desktop and phone widths, then ask for changes."],
        ["Publish or export", "Share a public link or download the HTML to host it yourself."],
    ]

    return (
        <div className='relative min-h-screen bg-[#040404] text-white overflow-hidden'>
            <motion.div
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className='fixed z-30 top-0 left-0 right-0 backdrop-blur-xl bg-black/40 border-b border-white/10'>
                <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
                    <div className='text-lg font-semibold'>
                        GenWeb.ai
                    </div>

                    {!isLoggedIn && <div className='flex items-center gap-5'>
                        <Link to="/pricing" className="text-sm text-zinc-300 hover:text-white">Pricing</Link>
                        <button className='px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-sm cursor-pointer' onClick={() => { setopenLogin(true) }}>
                            Get Started
                        </button>
                    </div>}
                    {isLoggedIn && authChecked && <div className='flex items-center gap-5'>
                        <Link to="/pricing" className="text-sm text-zinc-300 hover:text-white">Pricing</Link>
                        <button onClick={() => navigate('/pricing')} className='hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm cursor-pointer hover:bg-white/10 transition'>
                            <Coins className='text-yellow-400' />
                            <span className='text-zinc-300'>Credits</span>
                            <span>{userdata.credits}</span>
                        </button>
                        <div>
                            <button className='flex items-center cursor-pointer' >
                                <img src={userdata.avatar?.url || `https://ui-avatars.com/api/?background=0D8ABC&color=fff&name=${userdata.name}`} onClick={() => setopenprofile(!openprofile)} className=' rounded-full object-cover w-9 h-9 border border-white/20' />
                            </button>
                            <AnimatePresence>
                                {openprofile && (
                                    <>
                                        <motion.div
                                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                            className="absolute right-10 mt-3 w-60 z-50 rounded-xl bg-[#0b0b0b] border border-white/10 shadow-2xl overflow-hidden">
                                            <div className='px-4 py-3 border-b border-white/10 '>
                                                <p className='text-sm font-medium truncate'>
                                                    {userdata.name}</p>
                                                <p className='text-xs text-zinc-500 truncate'>
                                                    {userdata.email}</p>
                                            </div>
                                            <button onClick={() => navigate('/pricing')} className='md:hidden w-full px-4 py-3 flex items-center gap-2 text-sm border-b border-white/10  hover:bg-white/5'>
                                                <Coins size={14} className='text-yellow-400' />
                                                <span className='text-zinc-300'>Credits</span>
                                                <span>{userdata.credits}</span>

                                            </button>
                                            <button className='w-full px-4 py-3 text-left text-sm hover:bg-white/5 cursor-pointer' onClick={() => { setopenprofile(false); navigate('/Dashboard') }}>Dashboard</button>
                                            <button className='w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-white/5 cursor-pointer' onClick={() => handlelogout()}>Logout</button>
                                        </motion.div>

                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                    </div>}




                </div>
            </motion.div>
            <section className='pt-44 pb-32 px-6 text-center'>
                <motion.h1
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='text-5xl md:text-7xl font-bold tracking-tight'
                >
                    Build Stunning Websites <br />
                    <span className='bg-linear-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent'>with AI</span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='mt-8 max-w-2xl mx-auto text-zinc-400 text-lg'
                >
                    Describe your idea and let AI generate a modern, responsive, website.
                </motion.p>
                {isLoggedIn && authChecked &&  <button className='mt-12 px-10 py-4 rounded-xl bg-white text-black font-semibold hover:scale-105 transition cursor-pointer' onClick={() => {navigate('/Dashboard')}}>Go to Dashboard</button>}
                {(!isLoggedIn || !authChecked) && <button className='mt-12 px-10 py-4 rounded-xl bg-white text-black font-semibold hover:scale-105 transition cursor-pointer' onClick={() => { setopenLogin(true) }}>Get Started</button>}
            </section>
            <section className='max-w-7xl mx-auto px-6 pb-32'>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-10'>
                    {highlights.map(([h, description], i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            className='rounded-2xl bg-white/5 border border-white/10 p-8'
                        >
                            <h1 className='text-xl font-semibold mb-3'>{h}</h1>
                            <p className='text-sm text-zinc-400'>
                                {description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </section>
            <footer className='border-t border-white/10 py-10 text-center text-sm text-zinc-500'>
                &copy; {new Date().getFullYear()} GenWeb.ai
            </footer>
            {openLogin && <React.Suspense fallback={<p>Loading…</p>}><LoginModal open={openLogin} onClose={() => setopenLogin(false)} /></React.Suspense>}
            <AnimatePresence>
                {showLogoutToast && (
                    <LogoutToast onClose={() => setShowLogoutToast(false)} />
                )}
            </AnimatePresence>
        </div>
    )
}

export default Home
