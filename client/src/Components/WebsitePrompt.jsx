import { useEffect, useRef, useState } from 'react'
import './WebsitePrompt.css'

// Fixed positions keep the particles consistent on every render.
const particles = Array.from({ length: 38 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  top: `${(i * 23 + i * i * 3) % 100}%`,
  '--spark-delay': `${(i % 11) * 0.065}s`,
  '--spark-size': i % 6 === 0 ? '4px' : '2px',
}))

function PromptBlueprint({ dimensions, onComplete }) {
  return (
    <div className="prompt-blueprint" aria-hidden="true"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) onComplete()
      }}>
      <div className="prompt-blueprint-grid" />
      <div className="prompt-blueprint-particles">
        {particles.map((style, i) => <i key={i} style={style} />)}
      </div>
      <div className="prompt-blueprint-guides" />
      <div className="prompt-blueprint-scan" />
      <div className="prompt-blueprint-outline" />
      <div className="prompt-blueprint-tracers">
        <i className="trace-top" />
        <i className="trace-bottom" />
        <i className="trace-field" />
      </div>
      <div className="prompt-blueprint-corners">
        {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map(corner =>
          <i key={corner} className={corner} />)}
        {dimensions && <span className="prompt-blueprint-measure">{dimensions}</span>}
      </div>
      <div className="prompt-blueprint-field" />
      <div className="prompt-blueprint-footer" />
    </div>
  )
}

export default function WebsitePrompt({ prompt, setPrompt, busy }) {
  const stage = useRef(null)
  const [intro, setIntro] = useState(() =>
    typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [dimensions, setDimensions] = useState('')

  useEffect(() => {
    if (!intro || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setDimensions(`${Math.round(width)} × ${Math.round(height)}`)
    })
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [intro])

  // Let users start typing immediately, even during the entrance effect.
  const finishIntro = () => setIntro(false)

  return (
    <div ref={stage} className={`prompt-stage${intro ? ' is-assembling' : ''}`}
      onFocusCapture={finishIntro} onPointerDownCapture={finishIntro}>
      <div className="prompt-glow">
        <div className="prompt-surface">
          <textarea
            id="website-prompt"
            placeholder="Describe your website in detail..."
            className="block w-full min-h-40 px-6 pt-5 pb-2 bg-transparent outline-none resize-none leading-relaxed placeholder:text-zinc-500 text-sm sm:text-base"
            value={prompt} maxLength={4000} disabled={busy} required
            onChange={event => setPrompt(event.target.value)}
          />
          <div className="flex items-center justify-between gap-3 px-6 py-3 text-xs text-zinc-500">
            <span>Minimum 20 characters</span>
            <span className="tabular-nums">{prompt.length.toLocaleString('en-IN')} / 4,000</span>
          </div>
        </div>
      </div>
      {intro && <PromptBlueprint dimensions={dimensions} onComplete={finishIntro} />}
    </div>
  )
}
