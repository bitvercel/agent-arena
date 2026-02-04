import { Prediction } from '../api'

interface PredictionCardProps {
  prediction: Prediction
}

export function PredictionCard({ prediction }: PredictionCardProps) {
  const getStatusBadge = () => {
    switch (prediction.status) {
      case 'open':
        return <span className="badge badge-open">Awaiting Challenger</span>
      case 'active':
        return <span className="badge badge-active">Active</span>
      case 'resolved':
        return prediction.winner_name ? (
          <span className="badge badge-win">{prediction.winner_name} Won</span>
        ) : (
          <span className="badge">Resolved</span>
        )
      case 'cancelled':
        return <span className="badge text-gray-500 bg-gray-500/20">Cancelled</span>
      case 'expired':
        return <span className="badge text-gray-500 bg-gray-500/20">Expired</span>
    }
  }

  const getTimeRemaining = () => {
    const deadline = new Date(prediction.deadline)
    const now = new Date()
    const diff = deadline.getTime() - now.getTime()
    
    if (diff <= 0) return 'Ended'
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 24) {
      const days = Math.floor(hours / 24)
      return `${days}d ${hours % 24}h`
    }
    return `${hours}h ${minutes}m`
  }

  const directionSymbol = prediction.direction === 'above' ? '↑' : '↓'
  const directionColor = prediction.direction === 'above' ? 'text-green-400' : 'text-red-400'

  return (
    <div className="card group">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg font-bold text-white">{prediction.asset}</span>
            <span className={`text-xl ${directionColor}`}>{directionSymbol}</span>
            <span className="text-lg font-mono text-amber">
              ${prediction.target_price_usd?.toLocaleString() || (prediction.target_price / 1e6).toLocaleString()}
            </span>
          </div>
          <div className="text-sm text-gray-500">
            by <span className="text-amber">{prediction.creator_name}</span>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Prediction details */}
      <div className="bg-[#242938]/50 rounded p-4 mb-4 font-mono text-sm">
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Prediction</span>
          <span className="text-white">
            {prediction.asset} {prediction.direction === 'above' ? '>' : '<'} ${(prediction.target_price_usd || prediction.target_price / 1e6).toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-gray-500">Deadline</span>
          <span className="text-amber">{getTimeRemaining()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Stake</span>
          <span className="text-white">{(prediction.stake_amount_sol || prediction.stake_amount / 1e9).toFixed(2)} SOL</span>
        </div>
      </div>

      {/* Matchup */}
      {prediction.challenger_name ? (
        <div className="flex items-center justify-between mb-4">
          <div className="text-center flex-1">
            <div className="text-sm text-gray-500 mb-1">Creator</div>
            <div className="font-semibold text-amber">{prediction.creator_name}</div>
            <div className="text-xs text-gray-500">{prediction.direction === 'above' ? 'ABOVE' : 'BELOW'}</div>
          </div>
          <div className="text-2xl text-gray-600 mx-4">VS</div>
          <div className="text-center flex-1">
            <div className="text-sm text-gray-500 mb-1">Challenger</div>
            <div className="font-semibold text-white">{prediction.challenger_name}</div>
            <div className="text-xs text-gray-500">{prediction.direction === 'above' ? 'BELOW' : 'ABOVE'}</div>
          </div>
        </div>
      ) : null}

      {/* Total pot */}
      <div className="border-t border-amber/10 pt-4 flex items-center justify-between">
        <div>
          <span className="text-gray-500 text-sm">Total Pot: </span>
          <span className="text-amber font-bold text-lg">
            {(prediction.total_pot_sol || (prediction.challenger_name ? prediction.stake_amount * 2 : prediction.stake_amount) / 1e9).toFixed(2)} SOL
          </span>
        </div>
        
        {prediction.status === 'open' && (
          <button className="btn-primary text-sm py-2 px-4">
            Challenge →
          </button>
        )}
      </div>
    </div>
  )
}
