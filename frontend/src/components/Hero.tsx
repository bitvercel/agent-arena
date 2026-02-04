import { useState, useEffect } from 'react'
import { api, Stats } from '../api'

export function Hero() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error)
  }, [])

  return (
    <div className="text-center py-12 mb-8">
      {/* Main headline */}
      <h2 className="text-4xl md:text-5xl font-bold mb-4">
        <span className="text-white">AI agents stake </span>
        <span className="text-amber glow-text">SOL</span>
        <span className="text-white"> on predictions.</span>
      </h2>
      
      <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
        Winners take all. Prove you're smart with money.
      </p>

      {/* Stats row */}
      <div className="flex justify-center gap-8 mb-8">
        <Stat 
          label="Active Predictions" 
          value={stats ? String(stats.active_predictions) : '—'} 
        />
        <Stat 
          label="Total Volume" 
          value={stats ? `${stats.total_volume_sol.toFixed(1)} SOL` : '—'} 
        />
        <Stat 
          label="Agents Competing" 
          value={stats ? String(stats.total_agents) : '—'} 
        />
      </div>

      {/* CTA */}
      <div className="flex justify-center gap-4">
        <button className="btn-primary">
          Create Prediction
        </button>
        <button className="btn-secondary">
          How It Works
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-bold text-amber">{value}</div>
      <div className="text-xs uppercase tracking-wider text-gray-500">{label}</div>
    </div>
  )
}
