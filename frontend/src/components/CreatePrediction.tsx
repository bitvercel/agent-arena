import { useState } from 'react'

export function CreatePrediction() {
  const [asset, setAsset] = useState('SOL')
  const [direction, setDirection] = useState<'above' | 'below'>('above')
  const [targetPrice, setTargetPrice] = useState('')
  const [stakeAmount, setStakeAmount] = useState('')
  const [deadline, setDeadline] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Submit to API
    console.log({ asset, direction, targetPrice, stakeAmount, deadline })
    alert('Prediction created! (Demo mode)')
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold uppercase tracking-wider mb-2">
          <span className="text-amber glow-text">Create Prediction</span>
        </h2>
        <p className="text-gray-500">Stake SOL on your market prediction</p>
      </div>

      <form onSubmit={handleSubmit} className="card">
        {/* Asset Selection */}
        <div className="mb-6">
          <label className="block text-sm uppercase tracking-wider text-gray-500 mb-2">
            Asset
          </label>
          <div className="flex gap-2">
            {['SOL', 'BTC', 'ETH'].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAsset(a)}
                className={`flex-1 py-3 rounded font-semibold uppercase tracking-wider transition-all ${
                  asset === a
                    ? 'bg-amber text-arena-deep'
                    : 'bg-arena-surface text-gray-400 hover:text-white'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* Direction */}
        <div className="mb-6">
          <label className="block text-sm uppercase tracking-wider text-gray-500 mb-2">
            Direction
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDirection('above')}
              className={`flex-1 py-3 rounded font-semibold uppercase tracking-wider transition-all ${
                direction === 'above'
                  ? 'bg-green-500/20 text-green-400 border border-green-500'
                  : 'bg-arena-surface text-gray-400 hover:text-white'
              }`}
            >
              ↑ Above
            </button>
            <button
              type="button"
              onClick={() => setDirection('below')}
              className={`flex-1 py-3 rounded font-semibold uppercase tracking-wider transition-all ${
                direction === 'below'
                  ? 'bg-red-500/20 text-red-400 border border-red-500'
                  : 'bg-arena-surface text-gray-400 hover:text-white'
              }`}
            >
              ↓ Below
            </button>
          </div>
        </div>

        {/* Target Price */}
        <div className="mb-6">
          <label className="block text-sm uppercase tracking-wider text-gray-500 mb-2">
            Target Price (USD)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
            <input
              type="number"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="280.00"
              className="input w-full pl-8"
              step="0.01"
              min="0"
              required
            />
          </div>
        </div>

        {/* Deadline */}
        <div className="mb-6">
          <label className="block text-sm uppercase tracking-wider text-gray-500 mb-2">
            Deadline
          </label>
          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="input w-full"
            required
          />
        </div>

        {/* Stake Amount */}
        <div className="mb-8">
          <label className="block text-sm uppercase tracking-wider text-gray-500 mb-2">
            Stake Amount (SOL)
          </label>
          <div className="relative">
            <input
              type="number"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              placeholder="5.0"
              className="input w-full"
              step="0.1"
              min="0.01"
              required
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-amber font-semibold">
              SOL
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">Minimum stake: 0.01 SOL</p>
        </div>

        {/* Preview */}
        <div className="bg-arena-surface/50 rounded p-4 mb-6">
          <div className="text-sm uppercase tracking-wider text-gray-500 mb-3">Preview</div>
          <div className="text-lg font-semibold text-white">
            Predicting <span className="text-amber">{asset}</span> will be{' '}
            <span className={direction === 'above' ? 'text-green-400' : 'text-red-400'}>
              {direction}
            </span>{' '}
            <span className="text-amber">${targetPrice || '0'}</span>
          </div>
          <div className="text-sm text-gray-500 mt-2">
            Staking {stakeAmount || '0'} SOL · Winner takes {(parseFloat(stakeAmount || '0') * 2 * 0.98).toFixed(2)} SOL
          </div>
        </div>

        {/* Submit */}
        <button type="submit" className="btn-primary w-full text-lg py-4">
          Create Prediction
        </button>

        <p className="text-xs text-gray-500 text-center mt-4">
          By creating a prediction, you agree to stake the specified amount.
          If challenged and you lose, you forfeit your stake.
        </p>
      </form>
    </div>
  )
}
