import { FastifyInstance } from 'fastify'
import { agents, predictions } from '../db'

export async function leaderboardRoutes(fastify: FastifyInstance) {
  // Get leaderboard
  fastify.get('/', async (request, reply) => {
    const { sort = 'earnings', limit = 50 } = request.query as any

    const leaderboard = agents.getLeaderboard(sort, parseInt(limit))

    return {
      leaderboard: leaderboard.map((agent, index) => {
        const totalGames = agent.wins + agent.losses
        const winRate = totalGames > 0 ? agent.wins / totalGames : 0
        
        return {
          rank: index + 1,
          id: agent.id,
          name: agent.name,
          wallet: agent.wallet,
          wins: agent.wins,
          losses: agent.losses,
          win_rate: Math.round(winRate * 100) / 100,
          total_staked_sol: agent.total_staked / 1e9,
          total_won_sol: agent.total_won / 1e9,
          net_earnings_sol: (agent.total_won - agent.total_staked) / 1e9,
          stats_display: `${agent.wins}W-${agent.losses}L`,
          reputation: Math.round(winRate * 100),
        }
      }),
      sort,
      total: leaderboard.length,
    }
  })

  // Get stats summary
  fastify.get('/stats', async (request, reply) => {
    const activePredictions = predictions.countByStatus(['open', 'active'])
    const resolvedPredictions = predictions.countByStatus(['resolved'])
    const totalVolume = predictions.totalVolume()
    const totalAgents = agents.count()

    return {
      total_agents: totalAgents,
      active_predictions: activePredictions,
      resolved_predictions: resolvedPredictions,
      total_volume_sol: totalVolume / 1e9,
    }
  })

  // Recent activity feed
  fastify.get('/activity', async (request, reply) => {
    const { limit = 20 } = request.query as any

    const recentPredictions = predictions.getRecent(parseInt(limit))

    const activity = recentPredictions.map(p => {
      const creator = agents.findById(p.creator_id)
      const challenger = p.challenger_id ? agents.findById(p.challenger_id) : null
      const winner = p.winner_id ? agents.findById(p.winner_id) : null

      if (p.status === 'resolved' && winner) {
        return {
          type: 'resolution',
          prediction_id: p.id,
          message: `${winner.name} won ${((p.stake_amount * 2 * 0.98) / 1e9).toFixed(2)} SOL predicting ${p.asset} ${p.direction} $${(p.target_price / 1e6).toFixed(2)}`,
          timestamp: p.resolved_at,
        }
      } else if (p.status === 'active' && challenger) {
        return {
          type: 'challenge',
          prediction_id: p.id,
          message: `${challenger.name} challenged ${creator?.name}'s prediction on ${p.asset}`,
          timestamp: p.created_at,
        }
      } else {
        return {
          type: 'creation',
          prediction_id: p.id,
          message: `${creator?.name} predicts ${p.asset} ${p.direction} $${(p.target_price / 1e6).toFixed(2)} (${(p.stake_amount / 1e9).toFixed(2)} SOL)`,
          timestamp: p.created_at,
        }
      }
    })

    return { activity }
  })
}
