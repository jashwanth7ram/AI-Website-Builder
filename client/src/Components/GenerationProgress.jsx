import { useEffect, useState } from 'react'
import './GenerationProgress.css'

const messages = {
  creating: [
    'Working on your request…',
    'Generating your website…',
    'Waiting for the AI to finish…',
    'Still working on your website…',
  ],
  editing: [
    'Working on your changes…',
    'Generating your updated website…',
    'Waiting for the AI to finish…',
    'Still working on your changes…',
  ],
  opening: ['Opening your website…'],
  rendering: ['Rendering your preview…'],
}

export function ProgressSpinner({ className = '' }) {
  return <span aria-hidden="true" className={'generation-spinner ' + className} />
}

function ProgressContent({ stage, compact }) {
  const [step, setStep] = useState(0)
  const steps = messages[stage]

  // These messages describe the wait, not estimated AI completion.
  useEffect(() => {
    if (step >= steps.length - 1) return
    const timer = setTimeout(() => setStep(step + 1), 4500)
    return () => clearTimeout(timer)
  }, [step, steps])

  const title = stage === 'creating' ? 'Building your website'
    : stage === 'editing' ? 'Applying your changes'
      : stage === 'opening' ? 'Opening your website' : 'Preparing your preview'

  const detail = stage === 'rendering'
    ? 'Loading the finished website.'
    : stage === 'opening'
      ? 'Getting your saved website.'
      : 'Your preview will appear when it’s ready.'

  if (compact) return (
    <div role="status" className="flex items-center gap-2.5 w-fit max-w-[92%] rounded-2xl border border-white/10 bg-zinc-900 px-3 py-3 text-zinc-300">
      <ProgressSpinner className="text-purple-300" />
      <span>{steps[step]}</span>
    </div>
  )

  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="generation-orbit grid size-16 place-items-center rounded-full border border-purple-400/20 bg-purple-500/5">
        <ProgressSpinner className="size-8 text-purple-300" />
      </div>
      <h2 className="mt-2 text-lg font-semibold text-white">{title}</h2>
      <p className="text-sm text-purple-300">{steps[step]}</p>
      <div aria-hidden="true" className="generation-track mt-1"><span /></div>
      <p className="max-w-xs text-xs leading-relaxed text-zinc-400">{detail}</p>
    </div>
  )
}

export default function GenerationProgress({ stage, compact = false }) {
  return <ProgressContent key={stage} stage={stage} compact={compact} />
}
