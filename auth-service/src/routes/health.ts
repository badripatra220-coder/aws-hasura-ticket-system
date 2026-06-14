import type { FastifyPluginAsync } from 'fastify';
import { checkDatabase } from '../db/pool.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health/live', async () => ({ status: 'ok' }));

  app.get('/health/ready', async (_request, reply) => {
    try {
      await checkDatabase();
      return { status: 'ready' };
    } catch (error) {
      app.log.error({ error }, 'Readiness check failed');
      return reply.code(503).send({ status: 'not_ready' });
    }
  });
};
