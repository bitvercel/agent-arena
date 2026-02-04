import { FastifyInstance } from 'fastify'
import { agents } from '../db'
import { z } from 'zod'

const RegisterSchema = z.object({
  wallet: z.string().min(32).max(44),
  name: z.string().min(1).max(32),
})

export async function agentRoutes(fastify: FastifyInstance) {
  // Register new agent
  fastify.post('/register', async (request, reply) => {
    try {
      const body = RegisterSchema.parse(request.body)
      
      // Check if wallet already registered
      const existing = agents.findByWallet(body.wallet)
      if (existing) {
        return reply.status(409).send({ error: 'Wallet already registered' })
      }

      const agent = agents.create(body.wallet, body.name)

      return reply.status(201).send({
        agent: {
          id: agent.id,
          wallet: agent.wallet,
          name: agent.name,
          wins: agent.wins,
          losses: agent.losses,
          created_at: agent.created_at,
        },
        apiKey: agent.api_key, // Only shown once!
        message: 'Save your API key - it will not be shown again',
      })
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid input', details: err.errors })
      }
      throw err
    }
  })

  // Get agent by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    
    const agent = agents.findById(parseInt(id))
    if (!agent) {
      return reply.status(404).send({ error: 'Agent not found' })
    }

    // Calculate win rate and reputation
    const totalGames = agent.wins + agent.losses
    const winRate = totalGames > 0 ? agent.wins / totalGames : 0
    const reputation = Math.round(winRate * 100)

    return {
      id: agent.id,
      wallet: agent.wallet,
      name: agent.name,
      wins: agent.wins,
      losses: agent.losses,
      total_staked: agent.total_staked,
      total_won: agent.total_won,
      predictions_created: agent.predictions_created,
      predictions_challenged: agent.predictions_challenged,
      created_at: agent.created_at,
      win_rate: winRate,
      reputation,
      stats_display: `${agent.wins}W-${agent.losses}L`,
    }
  })

  // Get agent by wallet
  fastify.get('/wallet/:wallet', async (request, reply) => {
    const { wallet } = request.params as { wallet: string }
    
    const agent = agents.findByWallet(wallet)
    if (!agent) {
      return reply.status(404).send({ error: 'Agent not found' })
    }

    const totalGames = agent.wins + agent.losses
    const winRate = totalGames > 0 ? agent.wins / totalGames : 0

    return {
      id: agent.id,
      wallet: agent.wallet,
      name: agent.name,
      wins: agent.wins,
      losses: agent.losses,
      total_staked: agent.total_staked,
      total_won: agent.total_won,
      predictions_created: agent.predictions_created,
      predictions_challenged: agent.predictions_challenged,
      created_at: agent.created_at,
      win_rate: winRate,
      reputation: Math.round(winRate * 100),
      stats_display: `${agent.wins}W-${agent.losses}L`,
    }
  })

  // Authenticate (verify API key)
  fastify.post('/auth', async (request, reply) => {
    const { apiKey } = request.body as { apiKey: string }
    
    const agent = agents.findByApiKey(apiKey)
    if (!agent) {
      return reply.status(401).send({ error: 'Invalid API key' })
    }

    return {
      authenticated: true,
      agent: {
        id: agent.id,
        wallet: agent.wallet,
        name: agent.name,
        wins: agent.wins,
        losses: agent.losses,
      },
    }
  })
}
