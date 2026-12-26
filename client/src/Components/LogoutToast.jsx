import { useEffect } from 'react'
import { motion } from 'motion/react'
import { X,FaceSlightlyFrowning } from 'lucide-react'

const LogoutToast = ({ onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose()
        }, 3000)
        return () => clearTimeout(timer)
    }, [onClose])

    return (
        <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-5 left-1/2 z-[70] w-[min(92vw,360px)] -translate-x-1/2 overflow-hidden rounded-xl border border-white/10 bg-[#111] shadow-[0_20px_80px_rgba(0,0,0,0.6)]"
        >
            <div className="flex items-center justify-center gap-2 px-4 py-3">
                <p className="text-sm font-medium text-white">Logout successful</p><FaceSlightlyFrowning className='inline w-6 h-6 text-yellow-400 '/><span className='inline text-bold font-large'>You're cooked</span>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                    aria-label="Close"
                >
                    <X size={16} />
                </button>
            </div>
            <div className="h-[3px] w-full bg-white/10">
                <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: 3, ease: 'linear' }}
                    className="h-full origin-left bg-linear-to-r from-purple-400 to-blue-400"
                />
            </div>
        </motion.div>
    )
}

export default LogoutToast
