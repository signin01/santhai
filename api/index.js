// Vercel runs this file as the server for every /api request (see vercel.json).
// The work is done in server/serverless.js.
import { createServerlessApp } from '../server/serverless.js';

export default createServerlessApp();
