import axios from 'axios'
import React from 'react'
import { ArrowLeft, ExternalLink, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { useSelector } from 'react-redux'
const WebsiteCard = ({ site, publishedSection = false, onDelete }) => {
  const editorURL = '/editor/' + site._id
  const publishedURL = '/s/' + encodeURIComponent(site.slug)
  return (
    <article className="relative rounded-2xl bg-white/5 border border-white/10 p-6 text-left hover:border-purple-400 transition">
      <button type="button" title="Delete website" aria-label={'Delete ' + site.title}
        onClick={() => onDelete(site)}
        className="absolute right-4 top-4 p-2 rounded-md bg-transparent text-white/50 hover:text-red-400 focus-visible:text-red-400 transition-colors">
        <Trash2 size={19} strokeWidth={1.7} aria-hidden="true" />
      </button>
      {site.deployed
        ? <a href={publishedURL} target="_blank" rel="noopener noreferrer" className="text-green-300 hover:underline">Published</a>
        : <span className="text-zinc-400">Draft</span>}
      <h3 className="my-4 text-xl font-semibold break-words">
        {publishedSection
          ? <a href={publishedURL} target="_blank" rel="noopener noreferrer" className="hover:text-purple-300">{site.title}</a>
          : <Link to={editorURL} className="hover:text-purple-300">{site.title}</Link>}
      </h3>
      <div className="flex flex-wrap justify-between items-center gap-2 text-sm text-zinc-400">
        <span>{new Date(site.updatedAt).toLocaleDateString()}</span>
        <Link to={editorURL} className="text-purple-300 hover:text-white transition">Open editor →</Link>
      </div>
      {site.deployed && (
        <a href={publishedURL} target="_blank" rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-green-300 hover:text-white transition">
          View published app <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
    </article>
  )
}

export function WebsiteSections({ sites, error, onDelete }) {
  const publishedSites = sites?.filter(site => site.deployed)
  return (
    <>
      <section aria-labelledby="your-websites">
        <h2 id="your-websites" className="mb-5 text-xl font-semibold">Your websites</h2>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        {!sites && !error && <p className="text-zinc-400">Loading websites…</p>}
        {sites?.length === 0 && <p className="rounded-2xl border border-dashed border-white/20 p-10 text-center text-zinc-300">Choose New Website to build your first site.</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sites?.map(site => <WebsiteCard key={site._id} site={site} onDelete={onDelete} />)}
        </div>
      </section>
      <section aria-labelledby="published-websites" className="mt-12">
        <h2 id="published-websites" className="mb-5 text-xl font-semibold">Published websites</h2>
        {publishedSites?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/20 p-10 text-center text-zinc-300">
            Published websites will appear here once you publish a site from its editor.
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {publishedSites?.map(site => <WebsiteCard key={site._id} site={site} publishedSection onDelete={onDelete} />)}
        </div>
      </section>
    </>
  )
}

function DeleteWebsiteDialog({ site, busy, error, onCancel, onConfirm }) {
  const dialog = React.useRef(null)
  React.useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby="delete-title" aria-describedby="delete-description"
      onCancel={event => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      className="m-auto w-[90vw] max-w-md rounded-2xl border border-white/10 bg-[#111111] p-6 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <h2 id="delete-title" className="text-xl font-semibold">Delete website?</h2>
      <p id="delete-description" className="mt-3 text-sm leading-relaxed text-zinc-400 break-words">
        <span className="text-white font-medium">{site.title}</span> will be permanently deleted.
        {site.deployed && ' Its published link will also stop working.'} This cannot be undone.
      </p>
      {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" disabled={busy} onClick={onCancel}
          className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/5">Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-500">
          {busy ? 'Deleting…' : 'Delete website'}
        </button>
      </div>
    </dialog>
  )
}

const Dashboard = () => {
  const navigate = useNavigate()
  const userdata = useSelector((state) => state.user.userData)
  const [sites, setSites] = React.useState(null)
  const [error, setError] = React.useState("")
  const [deleteTarget, setDeleteTarget] = React.useState(null)
  const [deleting, setDeleting] = React.useState(false)
  const [deleteError, setDeleteError] = React.useState("")
  React.useEffect(() => {
    const controller = new AbortController()
    axios.get('/api/website/getAll', { signal: controller.signal })
      .then(({data}) => setSites(data))
      .catch(err => {
        if (!axios.isCancel(err)) setError("Unable to load your websites. Refresh to retry.")
      })
    return () => controller.abort()
  }, [])

  function confirmDelete(site) {
    setDeleteError("")
    setDeleteTarget(site)
  }

  async function deleteWebsite() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setDeleteError("")
    try {
      await axios.delete('/api/website/' + deleteTarget._id)
      // Both website sections use this same list.
      setSites(current => current.filter(site => site._id !== deleteTarget._id))
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(error.response?.data?.message || "Unable to delete the website. Try again.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className='min-h-screen bg-[#050505] text-white'>
      <div className="sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className='p-2 rounded-lg hover:bg-white/10 transition cursor-pointer'
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className='text-lg font-semibold'>Dashboard</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/Generate')}
            className='px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold hover:scale-105 transition cursor-pointer'
          >
            + New Website
          </button>
        </div>
      </div>
      <div className='max-w-7xl mx-auto px-6 py-10'>
        <motion.div

          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10">
          <p className='text-sm text-zinc-400 mb-1'>Welcome Back</p>
          <h1 className='text-3xl font-bold'>{userdata.name}</h1>
          <p className="mt-2 text-purple-300">{userdata.credits} credits left</p>
        </motion.div>
        <WebsiteSections sites={sites} error={error} onDelete={confirmDelete} />
      </div>
      {deleteTarget && <DeleteWebsiteDialog site={deleteTarget} busy={deleting} error={deleteError}
        onCancel={() => setDeleteTarget(null)} onConfirm={deleteWebsite} />}
    </div>
  )
}

export default Dashboard
