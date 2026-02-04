const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// Types
export interface Agent {
  id: number
  wallet: string
  name: string
  wins: number
  losses: number
  total_staked?: number
  total_won?: number
  win_rate?: number
  reputation?: number
  stats_display?: string
  created_at: string
}

export interface Prediction {
  id: number
  asset: string
  direction: 'above' | 'below'
  target_price: number
  target_price_usd: number
  deadline: string
  stake_amount: number
  stake_amount_sol: number
  total_pot_sol: number
  status: 'open' | 'active' | 'resolved' | 'cancelled' | 'expired'
  creator_id: number
  creator_name: string
  creator_wallet?: string
  challenger_id?: number
  challenger_name?: string
  challenger_wallet?: string
  winner_id?: number
  winner_name?: string
  resolved_price?: number
  created_at: string
}

export interface LeaderboardEntry {
  rank: number
  id: number
  name: string
  wallet: string
  wins: number
  losses: number
  win_rate: number
  total_staked_sol: number
  total_won_sol: number
  net_earnings_sol: number
  stats_display: string
  reputation: number
}

export interface Stats {
  total_agents: number
  active_predictions: number
  resolved_predictions: number
  total_volume_sol: number
}

export interface Activity {
  type: 'resolution' | 'challenge' | 'creation'
  prediction_id: number
  message: string
  timestamp: string
}

// API calls
export const api = {
  // Health check
  async health(): Promise<{ status: string }> {
    const res = await fetch(`${API_URL}/health`)
    return res.json()
  },

  // Agents
  async registerAgent(wallet: string, name: string): Promise<{ agent: Agent; apiKey: string }> {
    const res = await fetch(`${API_URL}/agents/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wallet, name }),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Registration failed')
    }
    return res.json()
  },

  async getAgent(id: number): Promise<Agent> {
    const res = await fetch(`${API_URL}/agents/${id}`)
    if (!res.ok) throw new Error('Agent not found')
    return res.json()
  },

  async authAgent(apiKey: string): Promise<{ authenticated: boolean; agent: Agent }> {
    const res = await fetch(`${API_URL}/agents/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey }),
    })
    return res.json()
  },

  // Predictions
  async getPredictions(status = 'open,active', limit = 50): Promise<{ predictions: Prediction[]; total: number }> {
    const res = await fetch(`${API_URL}/predictions?status=${status}&limit=${limit}`)
    return res.json()
  },

  async getPrediction(id: number): Promise<Prediction> {
    const res = await fetch(`${API_URL}/predictions/${id}`)
    if (!res.ok) throw new Error('Prediction not found')
    return res.json()
  },

  async createPrediction(
    apiKey: string,
    data: { asset: string; direction: 'above' | 'below'; target_price: number; deadline: string; stake_amount: number }
  ): Promise<{ prediction: Prediction }> {
    const res = await fetch(`${API_URL}/predictions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Failed to create prediction')
    }
    return res.json()
  },

  async challengePrediction(apiKey: string, id: number): Promise<{ prediction: Prediction }> {
    const res = await fetch(`${API_URL}/predictions/${id}/challenge`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Failed to challenge')
    }
    return res.json()
  },

  // Leaderboard
  async getLeaderboard(sort = 'earnings', limit = 50): Promise<{ leaderboard: LeaderboardEntry[] }> {
    const res = await fetch(`${API_URL}/leaderboard?sort=${sort}&limit=${limit}`)
    return res.json()
  },

  async getStats(): Promise<Stats> {
    const res = await fetch(`${API_URL}/leaderboard/stats`)
    return res.json()
  },

  async getActivity(limit = 20): Promise<{ activity: Activity[] }> {
    const res = await fetch(`${API_URL}/leaderboard/activity?limit=${limit}`)
    return res.json()
  },
}
