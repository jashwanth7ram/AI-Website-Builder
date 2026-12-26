import React, { useState } from 'react'
import { ArrowLeft, Check, Coins } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

const LoginModal = React.lazy(() => import('../Components/loginmodal.jsx'))

const plans = [
  { name: 'Free', price: 0, credits: 100, description: 'Start building your first website.' },
  { name: 'Pro', price: 399, credits: 500, description: 'More room to build and refine your ideas.' },
  { name: 'Ultra', price: 699, credits: 1000, description: 'For bigger projects and frequent building.' },
]

const features = ['AI website generation and editing', 'Live desktop and mobile previews', 'HTML export and website publishing']

export default function Pricing() {
  const navigate = useNavigate()
  const userdata = useSelector(state => state.user.userData)
  const authChecked = useSelector(state => state.user.authChecked)
  const [openLogin, setOpenLogin] = useState(false)

  function startFree() {
    if (userdata?._id) navigate('/Dashboard')
    else setOpenLogin(true)
  }

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="Back to home" className="p-2 rounded-lg hover:bg-white/10 transition">
              <ArrowLeft size={16} />
            </Link>
            <Link to="/" className="text-lg font-semibold">GenWeb.ai</Link>
          </div>
          {userdata?._id && <Link to="/Dashboard" className="text-sm text-zinc-300 hover:text-white">Dashboard</Link>}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Choose your <span className="bg-linear-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">plan</span>
          </h1>
          <p className="mt-4 text-zinc-400">Pick the credits you need to bring your websites to life.</p>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <motion.article key={plan.name}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
              className={`flex flex-col rounded-2xl border bg-white/5 p-7 ${plan.name === 'Pro' ? 'border-purple-400/60' : 'border-white/10'}`}>
              <h2 className="text-xl font-semibold">{plan.name}</h2>
              <p className="mt-2 text-sm text-zinc-400 min-h-10">{plan.description}</p>
              <p className="mt-6 text-4xl font-bold tracking-tight">₹{plan.price}</p>
              <div className="mt-4 flex items-center gap-2 text-purple-300 text-lg font-semibold">
                <Coins size={19} className="text-yellow-400" aria-hidden="true" />
                {plan.credits.toLocaleString('en-IN')} credits
              </div>
              <ul className="my-7 pt-6 border-t border-white/10 space-y-4 text-sm text-zinc-300 flex-1">
                {features.map(feature => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check size={16} className="mt-0.5 shrink-0 text-purple-300" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              {plan.price === 0 ? (
                <button disabled={!authChecked} onClick={startFree}
                  className="w-full rounded-xl bg-white text-black font-semibold py-3 hover:bg-zinc-200 transition">
                  {userdata?._id ? 'Go to Dashboard' : 'Get started for free'}
                </button>
              ) : (
                <button disabled className="w-full rounded-xl border border-white/20 text-zinc-300 font-semibold py-3">
                  {plan.name} · Coming soon
                </button>
              )}
            </motion.article>
          ))}
        </div>

        <div className="max-w-6xl mx-auto mt-10 text-center space-y-2 text-sm text-zinc-400">
          <p>Generate a new website for 50 credits or make an AI edit for 25 credits.</p>
          <p>Paid plans and online payments will be available soon.</p>
        </div>
      </div>

      {openLogin && <React.Suspense fallback={<p className="fixed bottom-6 left-6">Loading…</p>}>
        <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
      </React.Suspense>}
    </main>
  )
}
