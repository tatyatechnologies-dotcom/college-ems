import type { NextConfig } from 'next';
import path from 'node:path';

// Static export: the Rollcall server (../server.js) serves ./out and answers /api.
const config: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: { root: path.join(__dirname) },
  // During `next dev`, send API calls to a running Rollcall server.
  ...(process.env.NODE_ENV === 'development'
    ? { async rewrites() { return [{ source: '/api/:path*', destination: `${process.env.ROLLCALL_API || 'http://localhost:8080'}/api/:path*` }]; } }
    : {}),
};
export default config;
