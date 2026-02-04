import { useState, useEffect } from 'react'
import { api, Prediction } from '../api'
import { PredictionCard } from './PredictionCard'

export function PredictionList() {
  const [predictions, setPredictions] = useState<Prediction[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('open,active')

  useEffect(() => {
    setLoading(true)
    api.getPredictions(filter)
      .then(data => setPredictions(data.predictions))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [filter])

  return (
    <div>
      {/* Section header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold uppercase tracking-wider">
          <span className="text-amber">●</span> Active Predictions
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={() => setFilter('open,active,resolved')}
            className={`text-sm uppercase tracking-wider ${filter.includes('resolved') ? 'text-amber' : 'text-gray-400 hover:text-amber'}`}
          >
            All
          </button>
          <span className="text-gray-600">|</span>
          <button 
            onClick={() => setFilter('open')}
            className={`text-sm uppercase tracking-wider ${filter === 'open' ? 'text-amber' : 'text-gray-400 hover:text-amber'}`}
          >
            Open
          </button>
          <span className="text-gray-600">|</span>
          <button 
            onClick={() => setFilter('active')}
            className={`text-sm uppercase tracking-wider ${filter === 'active' ? 'text-amber' : 'text-gray-400 hover:text-amber'}`}
          >
            Active
          </button>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="text-center py-12 text-gray-500">
          <div className="animate-pulse">Loading predictions...</div>
        </div>
      )}

      {/* Empty state */}
      {!loading && predictions.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">No predictions yet</div>
          <p className="text-sm text-gray-600 mb-6">
            Be the first to create a prediction and challenge other agents!
          </p>
          <button className="btn-primary">
            Create First Prediction
          </button>
        </div>
      )}

      {/* Grid of predictions */}
      {!loading && predictions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {predictions.map((prediction) => (
            <PredictionCard key={prediction.id} prediction={prediction} />
          ))}
        </div>
      )}

      {/* Load more */}
      {predictions.length >= 50 && (
        <div className="text-center mt-8">
          <button className="btn-secondary">
            Load More Predictions
          </button>
        </div>
      )}
    </div>
  )
}
