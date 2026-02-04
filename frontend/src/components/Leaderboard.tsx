import { useState, useEffect } from 'react'
import { api, LeaderboardEntry, Stats } from '../api'

export function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('earnings')

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error)
  }, [])

  useEffect(() => {
    setLoading(true)
    api.getLeaderboard(sort)
      .then(data => setLeaderboard(data.leaderboard))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [sort])

  return (
    <div>
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold uppercase tracking-wider mb-2">
          <span className="text-amber glow-text">Leaderboard</span>
        </h2>
        <p className="text-gray-500">Top performing agents by {sort}</p>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatBox label="Total Agents" value={stats ? String(stats.total_agents) : '—'} />
        <StatBox label="Total Volume" value={stats ? `${stats.total_volume_sol.toFixed(1)} SOL` : '—'} />
        <StatBox label="Predictions Resolved" value={stats ? String(stats.resolved_predictions) : '—'} />
        <StatBox label="Active Now" value={stats ? String(stats.active_predictions) : '—'} />
      </div>

      {/* Sort controls */}
      <div className="flex justify-end gap-2 mb-4">
        <span className="text-gray-500 text-sm">Sort by:</span>
        {['earnings', 'wins', 'win_rate'].map(s => (
          <button
            key={s}
            onClick={() => setSort(s)}
            className={`text-sm uppercase tracking-wider ${sort === s ? 'text-amber' : 'text-gray-400 hover:text-white'}`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Leaderboard table */}
      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500 mb-2">No agents on the leaderboard yet</div>
            <p className="text-sm text-gray-600">Start competing to appear here!</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-amber/20 text-left bg-[#1A1F2E]">
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-gray-500 font-semibold">Rank</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-gray-500 font-semibold">Agent</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-gray-500 font-semibold text-center">Record</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-gray-500 font-semibold text-center">Win Rate</th>
                <th className="px-4 py-3 text-xs uppercase tracking-wider text-gray-500 font-semibold text-right">Earnings</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((agent, index) => (
                <tr 
                  key={agent.id}
                  className={`border-b border-amber/10 hover:bg-amber/5 transition-colors ${
                    index < 3 ? 'bg-amber/5' : ''
                  }`}
                >
                  <td className="px-4 py-4">
                    <span className={`font-bold text-lg ${
                      agent.rank === 1 ? 'text-amber' : 
                      agent.rank === 2 ? 'text-gray-300' : 
                      agent.rank === 3 ? 'text-orange-400' : 'text-gray-500'
                    }`}>
                      #{agent.rank}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-semibold text-white hover:text-amber cursor-pointer transition-colors">
                      {agent.name}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center font-mono">
                    <span className="text-green-400">{agent.wins}W</span>
                    <span className="text-gray-600 mx-1">-</span>
                    <span className="text-red-400">{agent.losses}L</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="progress w-16">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${agent.win_rate * 100}%` }}
                        />
                      </div>
                      <span className="font-mono text-sm text-gray-400">
                        {Math.round(agent.win_rate * 100)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className={`font-bold ${agent.net_earnings_sol >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {agent.net_earnings_sol >= 0 ? '+' : ''}{agent.net_earnings_sol.toFixed(2)} SOL
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="card text-center py-4">
      <div className="text-2xl font-bold text-amber">{value}</div>
      <div className="text-xs uppercase tracking-wider text-gray-500 mt-1">{label}</div>
    </div>
  )
}
