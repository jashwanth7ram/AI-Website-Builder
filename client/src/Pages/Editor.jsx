import axios from 'axios'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'
import GenerationProgress, { ProgressSpinner } from '../Components/GenerationProgress.jsx'

export default function Editor() {
  const { id } = useParams()
  const user = useSelector(state => state.user.userData)
  const dispatch = useDispatch()
  const [site, setSite] = useState(null)
  const [prompt, setPrompt] = useState('')
  const [pendingPrompt, setPendingPrompt] = useState('')
  const [view, setView] = useState('Preview')
  const [busy, setBusy] = useState('')
  const [previewReady, setPreviewReady] = useState(false)
  const [error, setError] = useState('')
  const history = useRef(null)
  const actionLock = useRef(false)
  const editing = busy === 'Editing'
  const rendering = busy === 'Rendering'
  const updating = editing || rendering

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
  }, [site, pendingPrompt, busy])

  if (!site) return (
    <main className="min-h-dvh flex flex-col items-center justify-center bg-black text-white gap-4">
      {error ? <p role="alert">{error}</p> : <GenerationProgress stage="opening" />}
      <Link to="/Dashboard" className="text-sm text-zinc-400 hover:text-white">← Dashboard</Link>
    </main>
  )

  async function run(action) {
    const request = prompt.trim()
    if (actionLock.current || (action === 'Editing' && (!request || user.credits < 25))) return
    actionLock.current = true
    setBusy(action)
    setError('')
    let waitingForPreview = false
    try {
      if (action === 'Editing') {
        setPreviewReady(false)
        setPendingPrompt(request)
        setPrompt('')
        const { data } = await axios.post('/api/website/makechanges/' + id, { prompt: request })
        setSite(data.site)
        dispatch(setUserdata({ ...user, credits: data.credits }))
        setPendingPrompt('')
        // The full HTML has arrived. Reveal it only after the new iframe loads.
        setView(current => current === 'Code' ? 'Preview' : current)
        setBusy('Rendering')
        waitingForPreview = true
      } else {
        const method = action === 'Publishing' ? 'post' : 'delete'
        const { data } = await axios[method]('/api/website/publish/' + id)
        setSite({ ...site, ...data })
      }
    } catch (err) {
      if (action === 'Editing') {
        setPendingPrompt('')
        setPrompt(request)
      }
      setError(err.response?.data?.message || 'Could not complete the request. Try again.')
    } finally {
      if (!waitingForPreview) {
        actionLock.current = false
        setBusy('')
      }
    }
  }

  function previewLoaded() {
    setPreviewReady(true)
    if (rendering) {
      actionLock.current = false
      setBusy('')
    }
  }

  function changeView(mode) {
    if (updating) return
    if (view === 'Code' && mode !== 'Code') setPreviewReady(false)
    setView(mode)
  }

  function download() {
    if (updating) return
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
            {pendingPrompt && <p className="ml-auto w-fit max-w-[92%] rounded-2xl bg-indigo-600 p-3 whitespace-pre-wrap break-words">{pendingPrompt}</p>}
            {updating && <GenerationProgress stage={editing ? 'editing' : 'rendering'} compact />}
          </div>
          <form className="p-3" onSubmit={e => { e.preventDefault(); run('Editing') }}>
            {error && <p role="alert" className="mb-2 text-xs text-red-300">{error}</p>}
            <textarea className="w-full rounded-xl bg-zinc-900 p-3 resize-none" rows={2}
              placeholder={updating ? 'Working on your request…' : 'Describe a change…'} maxLength={4000} value={prompt}
              disabled={!!busy} onChange={e => setPrompt(e.target.value)} />
            <button className="w-full flex items-center justify-center gap-2 rounded-lg bg-white text-black text-sm font-semibold p-2"
              disabled={!!busy || !prompt.trim() || user.credits < 25}>
              {updating && <ProgressSpinner />}
              {editing ? 'Applying changes…' : rendering ? 'Rendering preview…' : user.credits < 25 ? 'Insufficient credits' : 'Apply changes · 25 credits'}
            </button>
          </form>
        </aside>
        <section className="flex flex-col min-h-0 min-w-0 flex-1 bg-zinc-900" aria-busy={updating || (view !== 'Code' && !previewReady)}>
          <nav className="flex flex-wrap items-center gap-3 p-3 bg-black text-xs sm:text-sm">
            {['Preview','Phone','Code'].map(mode => <button key={mode}
              disabled={updating} aria-pressed={view === mode} className={view === mode ? 'text-purple-300' : 'text-zinc-400'}
              onClick={() => changeView(mode)}>{mode}</button>)}
            <button disabled={updating} onClick={download}>Download</button>
            <button disabled={!!busy} className="ml-auto flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2"
              onClick={() => run('Publishing')}>
              {busy === 'Publishing' ? 'Publishing…' : site.deployed ? 'Republish' : 'Publish'}
              {busy === 'Publishing' ? <ProgressSpinner /> : <ArrowUpRight size={16} aria-hidden="true" />}
            </button>
          </nav>
          {site.deployed && <div className="flex gap-3 p-2 text-xs">
            <a href={'/s/' + site.slug} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-1.5 flex-1 hover:text-purple-300">
              <span className="truncate underline">{location.origin}/s/{site.slug}</span>
              <ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
            </a>
            <button disabled={!!busy} onClick={() => run('Unpublishing')}>Unpublish</button>
          </div>}
          {busy && !updating && <p role="status" className="px-3 py-2 text-sm bg-zinc-800">{busy}…</p>}
          {editing
            ? <div className="flex flex-1 min-h-0 items-center justify-center bg-[#0b0b0e] overflow-auto">
                <GenerationProgress stage="editing" />
              </div>
            : view === 'Code'
              ? <pre className="overflow-auto p-4 text-sm">{site.latestCode}</pre>
              : <div className="relative flex flex-1 min-h-0 bg-[#0b0b0e]">
                  <iframe title="Website preview" sandbox="allow-scripts" referrerPolicy="no-referrer"
                    srcDoc={site.latestCode} onLoad={previewLoaded} style={{ maxWidth: view === 'Phone' ? 390 : '100%' }}
                    aria-hidden={!previewReady} tabIndex={previewReady ? 0 : -1}
                    className={'flex-1 min-h-0 mx-auto w-full bg-white ' + (previewReady ? '' : 'invisible')} />
                  {!previewReady && <div className="absolute inset-0 flex items-center justify-center overflow-auto">
                    <GenerationProgress stage="rendering" />
                  </div>}
                </div>}
        </section>
      </div>
    </main>
  )
}
