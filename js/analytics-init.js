// analytics-init.js - Vercel Web Analytics initialization
// Import and initialize analytics for vanilla HTML project

import { inject } from '../node_modules/@vercel/analytics/dist/index.mjs';

// Initialize Vercel Analytics
inject();

export { inject };
