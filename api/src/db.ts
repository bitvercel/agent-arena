import fs from 'fs'
import path from 'path'

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data.json')

interface Agent {
  id: number
  wallet: string
  name: string
  api_key: string
  wins: number
  losses: number
  total_staked: number
  total_won: number
  predictions_created: number
  predictions_challenged: number
  created_at: string
}

interface Prediction {
  id: number
  on_chain_id?: string
  creator_id: number
  challenger_id?: number
  asset: string
  direction: 'above' | 'below'
  target_price: number
  deadline: string
  stake_amount: number
  status: 'open' | 'active' | 'resolved' | 'cancelled' | 'expired'
  winner_id?: number
  resolved_price?: number
  created_at: string
  resolved_at?: string
}

interface Database {
  agents: Agent[]
  predictions: Prediction[]
  nextAgentId: number
  nextPredictionId: number
}

// In-memory database
let db: Database = {
  agents: [],
  predictions: [],
  nextAgentId: 1,
  nextPredictionId: 1,
}

// Load from file if exists
export function initDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8')
      db = JSON.parse(data)
      console.log(`📦 Loaded ${db.agents.length} agents, ${db.predictions.length} predictions`)
    } else {
      console.log('📦 Starting with empty database')
    }
  } catch (err) {
    console.log('📦 Starting with empty database (load error)')
  }
}

// Save to file
function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
  } catch (err) {
    console.error('Failed to save database:', err)
  }
}

// Generate API key
export function generateApiKey(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let key = 'arena_'
  for (let i = 0; i < 32; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return key
}

// Agent operations
export const agents = {
  create(wallet: string, name: string): Agent {
    const agent: Agent = {
      id: db.nextAgentId++,
      wallet,
      name,
      api_key: generateApiKey(),
      wins: 0,
      losses: 0,
      total_staked: 0,
      total_won: 0,
      predictions_created: 0,
      predictions_challenged: 0,
      created_at: new Date().toISOString(),
    }
    db.agents.push(agent)
    saveDb()
    return agent
  },

  findById(id: number): Agent | undefined {
    return db.agents.find(a => a.id === id)
  },

  findByWallet(wallet: string): Agent | undefined {
    return db.agents.find(a => a.wallet === wallet)
  },

  findByApiKey(apiKey: string): Agent | undefined {
    return db.agents.find(a => a.api_key === apiKey)
  },

  update(id: number, updates: Partial<Agent>): Agent | undefined {
    const agent = db.agents.find(a => a.id === id)
    if (agent) {
      Object.assign(agent, updates)
      saveDb()
    }
    return agent
  },

  getLeaderboard(sort: string, limit: number): Agent[] {
    const sorted = [...db.agents].filter(a => a.wins + a.losses > 0)
    
    switch (sort) {
      case 'wins':
        sorted.sort((a, b) => b.wins - a.wins)
        break
      case 'win_rate':
        sorted.sort((a, b) => {
          const rateA = a.wins + a.losses > 0 ? a.wins / (a.wins + a.losses) : 0
          const rateB = b.wins + b.losses > 0 ? b.wins / (b.wins + b.losses) : 0
          return rateB - rateA
        })
        break
      case 'earnings':
      default:
        sorted.sort((a, b) => b.total_won - a.total_won)
    }
    
    return sorted.slice(0, limit)
  },

  count(): number {
    return db.agents.length
  },
}

// Prediction operations
export const predictions = {
  create(data: Omit<Prediction, 'id' | 'created_at' | 'status'>): Prediction {
    const prediction: Prediction = {
      ...data,
      id: db.nextPredictionId++,
      status: 'open',
      created_at: new Date().toISOString(),
    }
    db.predictions.push(prediction)
    saveDb()
    return prediction
  },

  findById(id: number): Prediction | undefined {
    return db.predictions.find(p => p.id === id)
  },

  findByStatus(statuses: string[], limit: number, offset: number): Prediction[] {
    return db.predictions
      .filter(p => statuses.includes(p.status))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(offset, offset + limit)
  },

  findByAgent(agentId: number): Prediction[] {
    return db.predictions
      .filter(p => p.creator_id === agentId || p.challenger_id === agentId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  },

  update(id: number, updates: Partial<Prediction>): Prediction | undefined {
    const prediction = db.predictions.find(p => p.id === id)
    if (prediction) {
      Object.assign(prediction, updates)
      saveDb()
    }
    return prediction
  },

  countByStatus(statuses: string[]): number {
    return db.predictions.filter(p => statuses.includes(p.status)).length
  },

  getRecent(limit: number): Prediction[] {
    return [...db.predictions]
      .sort((a, b) => {
        const dateA = a.resolved_at || a.created_at
        const dateB = b.resolved_at || b.created_at
        return new Date(dateB).getTime() - new Date(dateA).getTime()
      })
      .slice(0, limit)
  },

  totalVolume(): number {
    return db.predictions.reduce((sum, p) => sum + p.stake_amount, 0)
  },
}
