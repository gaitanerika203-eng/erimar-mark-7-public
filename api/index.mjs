import { handler } from '../src/server.mjs';

// Vercel serverless adapter: reuse the same read-only HTTP router as the
// portable Node server so dashboard API routes stay consistent across hosts.
export default handler;
