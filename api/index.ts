import type { IncomingMessage, ServerResponse } from 'node:http';
import { getVercelExpressApp } from '../server.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getVercelExpressApp();
  return app(req as any, res as any);
}
