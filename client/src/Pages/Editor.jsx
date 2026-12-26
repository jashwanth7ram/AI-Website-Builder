import axios from 'axios'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'

export default function Editor() {
  const { id } = useParams()
  const user = useSelector(state => state.user.userData)
  const dispatch = useDispatch()
  const [site, setSite] = useState(null)
  const [prompt, setPrompt] = useState('')
  const [view, setView] = useState('Preview')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const history = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    axios.get('/api/website/get-by-id/' + id, { signal: controller.signal })
      .then(({ data }) => setSite(data.getWebsite))
      .catch(err => {
        if (!axios.isCancel(err)) setError('This website could not be opened.')
      })
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight
  }, [site])

  if (!site) return <main className="p-8">{error || 'Loading…'} <Link to="/Dashboard" className="underline">Dashboard</Link></main>

  async function run(action) {
    if (busy) return
    setBusy(action)
    setError("")
    try {
      if (action === 'Editing') {
        const { data } = await axios.post('/api/website/makechanges/' + id, { prompt })
        setSite(data.site)
        dispatch(setUserdata({ ...user, credits: data.credits }))
        setPrompt('')
      } else {
        const method = action === 'Publishing' ? 'post' : 'delete'
        const { data } = await axios[method]('/api/website/publish/' + id)
        setSite({ ...site, ...data })
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete the request. Try again.')
    } finally {
      setBusy('')
    }
  }

  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([site.latestCode], { type: 'text/html' }))
    link.download = site.slug + '.html'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <main className="h-dvh flex flex-col bg-black text-white">
      <header className="flex flex-wrap gap-3 items-center p-3 border-b border-white/15 text-sm">
        <Link to="/Dashboard" className="text-zinc-300">← Dashboard</Link>
        <h1 className="flex-1 truncate font-semibold">{site.title}</h1>
        <span className="text-purple-300">{user.credits} credits</span>
      </header>
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        <aside className="flex flex-col min-h-0 h-[38%] md:h-full md:w-[32%] border-r border-white/15">
          <div ref={history} className="flex-1 overflow-auto p-4 space-y-3 text-sm">
            {site.converstation.map((m,i) => (
              <p key={i} className={'w-fit max-w-[92%] rounded-2xl p-3 whitespace-pre-wrap break-words ' +
                (m.role === 'user' ? 'ml-auto bg-indigo-600' : 'bg-zinc-800')}>{m.content}</p>
            ))}
          </div>
          <form className="p-3" onSubmit={e => { e.preventDefault(); run('Editing') }}>
            <textarea className="w-full rounded-xl bg-zinc-900 p-3 resize-none" rows={2}
              placeholder="Describe a change…" maxLength={4000} value={prompt}
              disabled={!!busy} onChange={e => setPrompt(e.target.value)} />
            <button className="w-full rounded-lg bg-white text-black text-sm font-semibold p-2"
              disabled={!!busy || !prompt.trim() || user.credits < 25}>
              {user.credits < 25 ? 'Insufficient credits' : 'Apply changes · 25 credits'}
            </button>
          </form>
        </aside>
        <section className="flex flex-col min-h-0 min-w-0 flex-1 bg-zinc-900">
          <nav className="flex flex-wrap items-center gap-3 p-3 bg-black text-xs sm:text-sm">
            {['Preview','Phone','Code'].map(mode => <button key={mode}
              aria-pressed={view === mode} className={view === mode ? 'text-purple-300' : 'text-zinc-400'}
              onClick={() => setView(mode)}>{mode}</button>)}
            <button onClick={download}>Download</button>
            <button disabled={!!busy} className="ml-auto rounded-lg bg-indigo-600 px-3 py-2"
              onClick={() => run('Publishing')}>{site.deployed ? 'Republish' : 'Publish'}</button>
          </nav>
          {site.deployed && <div className="flex gap-3 p-2 text-xs">
            <a href={'/s/' + site.slug} target="_blank" rel="noreferrer" className="underline truncate flex-1">
              {location.origin}/s/{site.slug}
            </a>
            <button disabled={!!busy} onClick={() => run('Unpublishing')}>Unpublish</button>
          </div>}
          {(busy || error) && <p role="status" className="px-3 py-2 text-sm bg-zinc-800">{error || busy + '…'}</p>}
          {view === 'Code'
            ? <pre className="overflow-auto p-4 text-sm">{site.latestCode}</pre>
            : <iframe title="Website preview" sandbox="allow-scripts" referrerPolicy="no-referrer"
                srcDoc={site.latestCode} style={{ maxWidth: view === 'Phone' ? 390 : '100%' }}
                className="flex-1 min-h-0 mx-auto w-full bg-white" />}
        </section>
      </div>
    </main>
  )
}
