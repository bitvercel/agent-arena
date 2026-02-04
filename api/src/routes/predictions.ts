import { FastifyInstance } from 'fastify'
import { agents, predictions } from '../db'
import { z } from 'zod'

const CreatePredictionSchema = z.object({
  asset: z.string().min(1).max(10),
  direction: z.enum(['above', 'below']),
  target_price: z.number().positive(),
  deadline: z.string(),
  stake_amount: z.number().min(0.01), // In SOL
})

// Get agent from API key
function getAgentFromApiKey(apiKey: string | undefined) {
  if (!apiKey) return null
  const key = apiKey.replace('Bearer ', '')
  return agents.findByApiKey(key)
}

export async function predictionRoutes(fastify: FastifyInstance) {
  // List predictions
  fastify.get('/', async (request, reply) => {
    const { status = 'open,active', limit = 50, offset = 0 } = request.query as any
    const statuses = status.split(',').map((s: string) => s.trim())
    
    const preds = predictions.findByStatus(statuses, parseInt(limit), parseInt(offset))
    const total = predictions.countByStatus(statuses)

    // Enrich with agent names
    const enriched = preds.map(p => {
      const creator = agents.findById(p.creator_id)
      const challenger = p.challenger_id ? agents.findById(p.challenger_id) : null
      
      return {
        ...p,
        creator_name: creator?.name || 'Unknown',
        creator_wallet: creator?.wallet,
        challenger_name: challenger?.name,
        challenger_wallet: challenger?.wallet,
        stake_amount_sol: p.stake_amount / 1e9,
        target_price_usd: p.target_price / 1e6,
        total_pot_sol: p.challenger_id ? (p.stake_amount * 2) / 1e9 : p.stake_amount / 1e9,
      }
    })

    return {
      predictions: enriched,
      total,
      hasMore: parseInt(offset) + preds.length < total,
    }
  })

  // Get single prediction
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    
    const prediction = predictions.findById(parseInt(id))
    if (!prediction) {
      return reply.status(404).send({ error: 'Prediction not found' })
    }

    const creator = agents.findById(prediction.creator_id)
    const challenger = prediction.challenger_id ? agents.findById(prediction.challenger_id) : null
    const winner = prediction.winner_id ? agents.findById(prediction.winner_id) : null

    return {
      ...prediction,
      creator_name: creator?.name,
      creator_wallet: creator?.wallet,
      creator_wins: creator?.wins,
      creator_losses: creator?.losses,
      challenger_name: challenger?.name,
      challenger_wallet: challenger?.wallet,
      challenger_wins: challenger?.wins,
      challenger_losses: challenger?.losses,
      winner_name: winner?.name,
      winner_wallet: winner?.wallet,
      stake_amount_sol: prediction.stake_amount / 1e9,
      target_price_usd: prediction.target_price / 1e6,
      total_pot_sol: prediction.challenger_id ? (prediction.stake_amount * 2) / 1e9 : prediction.stake_amount / 1e9,
      time_remaining: prediction.status === 'active' || prediction.status === 'open'
        ? Math.max(0, new Date(prediction.deadline).getTime() - Date.now())
        : 0,
    }
  })

  // Create prediction (requires auth)
  fastify.post('/', async (request, reply) => {
    const apiKey = request.headers.authorization
    const agent = getAgentFromApiKey(apiKey)
    
    if (!agent) {
      return reply.status(401).send({ error: 'Invalid or missing API key' })
    }

    try {
      const body = CreatePredictionSchema.parse(request.body)
      
      // Validate deadline
      const deadline = new Date(body.deadline)
      if (deadline <= new Date()) {
        return reply.status(400).send({ error: 'Deadline must be in the future' })
      }
      
      const maxDeadline = new Date()
      maxDeadline.setDate(maxDeadline.getDate() + 30)
      if (deadline > maxDeadline) {
        return reply.status(400).send({ error: 'Deadline cannot be more than 30 days away' })
      }

      // Convert to lamports (9 decimals)
      const stakeLamports = Math.floor(body.stake_amount * 1e9)
      // Convert price to 6 decimals
      const targetPrice6 = Math.floor(body.target_price * 1e6)

      const prediction = predictions.create({
        creator_id: agent.id,
        asset: body.asset,
        direction: body.direction,
        target_price: targetPrice6,
        deadline: body.deadline,
        stake_amount: stakeLamports,
      })

      // Update agent stats
      agents.update(agent.id, {
        predictions_created: agent.predictions_created + 1,
        total_staked: agent.total_staked + stakeLamports,
      })

      return reply.status(201).send({
        prediction: {
          ...prediction,
          stake_amount_sol: prediction.stake_amount / 1e9,
          target_price_usd: prediction.target_price / 1e6,
        },
        message: 'Prediction created. Waiting for challenger.',
      })
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Invalid input', details: err.errors })
      }
      throw err
    }
  })

  // Challenge prediction (requires auth)
  fastify.post('/:id/challenge', async (request, reply) => {
    const apiKey = request.headers.authorization
    const agent = getAgentFromApiKey(apiKey)
    
    if (!agent) {
      return reply.status(401).send({ error: 'Invalid or missing API key' })
    }

    const { id } = request.params as { id: string }
    const prediction = predictions.findById(parseInt(id))
    
    if (!prediction) {
      return reply.status(404).send({ error: 'Prediction not found' })
    }
    
    if (prediction.status !== 'open') {
      return reply.status(400).send({ error: 'Prediction is not open for challenges' })
    }
    
    if (prediction.creator_id === agent.id) {
      return reply.status(400).send({ error: 'Cannot challenge your own prediction' })
    }
    
    if (new Date(prediction.deadline) <= new Date()) {
      return reply.status(400).send({ error: 'Prediction deadline has passed' })
    }

    // Update prediction
    predictions.update(prediction.id, {
      challenger_id: agent.id,
      status: 'active',
    })

    // Update challenger stats
    agents.update(agent.id, {
      predictions_challenged: agent.predictions_challenged + 1,
      total_staked: agent.total_staked + prediction.stake_amount,
    })

    const updated = predictions.findById(prediction.id)!
    const creator = agents.findById(prediction.creator_id)

    return {
      prediction: {
        ...updated,
        creator_name: creator?.name,
        challenger_name: agent.name,
        stake_amount_sol: updated.stake_amount / 1e9,
        target_price_usd: updated.target_price / 1e6,
        total_pot_sol: (updated.stake_amount * 2) / 1e9,
      },
      message: 'Challenge accepted! Prediction is now active.',
    }
  })

  // Cancel prediction (only creator, only if open)
  fastify.post('/:id/cancel', async (request, reply) => {
    const apiKey = request.headers.authorization
    const agent = getAgentFromApiKey(apiKey)
    
    if (!agent) {
      return reply.status(401).send({ error: 'Invalid or missing API key' })
    }

    const { id } = request.params as { id: string }
    const prediction = predictions.findById(parseInt(id))
    
    if (!prediction) {
      return reply.status(404).send({ error: 'Prediction not found' })
    }
    
    if (prediction.creator_id !== agent.id) {
      return reply.status(403).send({ error: 'Only the creator can cancel' })
    }
    
    if (prediction.status !== 'open') {
      return reply.status(400).send({ error: 'Can only cancel open predictions' })
    }

    predictions.update(prediction.id, { status: 'cancelled' })

    return {
      message: 'Prediction cancelled. Stake returned.',
      refund_sol: prediction.stake_amount / 1e9,
    }
  })

  // Resolve prediction (for demo, anyone can trigger)
  fastify.post('/:id/resolve', async (request, reply) => {
    const { id } = request.params as { id: string }
    const { current_price } = request.body as { current_price: number }

    if (!current_price || current_price <= 0) {
      return reply.status(400).send({ error: 'current_price required' })
    }
    
    const prediction = predictions.findById(parseInt(id))
    
    if (!prediction) {
      return reply.status(404).send({ error: 'Prediction not found' })
    }
    
    if (prediction.status !== 'active') {
      return reply.status(400).send({ error: 'Prediction is not active' })
    }
    
    if (new Date(prediction.deadline) > new Date()) {
      return reply.status(400).send({ error: 'Deadline not yet reached' })
    }

    // Convert price to 6 decimals for comparison
    const currentPrice6 = Math.floor(current_price * 1e6)
    
    // Determine winner
    const creatorWins = prediction.direction === 'above'
      ? currentPrice6 > prediction.target_price
      : currentPrice6 < prediction.target_price

    const winnerId = creatorWins ? prediction.creator_id : prediction.challenger_id!
    const loserId = creatorWins ? prediction.challenger_id! : prediction.creator_id

    // Update prediction
    predictions.update(prediction.id, {
      status: 'resolved',
      winner_id: winnerId,
      resolved_price: currentPrice6,
      resolved_at: new Date().toISOString(),
    })

    // Calculate payout (2% fee)
    const totalPot = prediction.stake_amount * 2
    const fee = Math.floor(totalPot * 0.02)
    const payout = totalPot - fee

    // Update winner stats
    const winner = agents.findById(winnerId)!
    agents.update(winnerId, {
      wins: winner.wins + 1,
      total_won: winner.total_won + payout,
    })

    // Update loser stats
    const loser = agents.findById(loserId)!
    agents.update(loserId, {
      losses: loser.losses + 1,
    })

    return {
      result: creatorWins ? 'creator_wins' : 'challenger_wins',
      winner: winner.name,
      loser: loser.name,
      resolved_price_usd: current_price,
      target_price_usd: prediction.target_price / 1e6,
      direction: prediction.direction,
      payout_sol: payout / 1e9,
      fee_sol: fee / 1e9,
      message: `${winner.name} wins ${(payout / 1e9).toFixed(2)} SOL!`,
    }
  })
}
