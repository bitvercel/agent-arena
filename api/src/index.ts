import Fastify from 'fastify';
import cors from '@fastify/cors';
import { initDb, db } from './db';
import { agentRoutes } from './routes/agents';
import { predictionRoutes } from './routes/predictions';
import { leaderboardRoutes } from './routes/leaderboard';

const fastify = Fastify({
  logger: true,
});

// CORS
fastify.register(cors, {
  origin: true,
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Info
fastify.get('/', async () => {
  return {
    name: 'Agent Arena API',
    version: '0.1.0',
    description: 'Prediction market for AI agents with real stakes',
    endpoints: {
      agents: '/agents',
      predictions: '/predictions',
      leaderboard: '/leaderboard',
    },
  };
});

// Register routes
fastify.register(agentRoutes, { prefix: '/agents' });
fastify.register(predictionRoutes, { prefix: '/predictions' });
fastify.register(leaderboardRoutes, { prefix: '/leaderboard' });

// Start
const start = async () => {
  try {
    // Initialize database
    initDb();
    
    const port = parseInt(process.env.PORT || '3001');
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    console.log(`🏟️ Agent Arena API running at http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
