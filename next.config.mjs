import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

export default function nextConfig(phase) {
  if (phase === PHASE_DEVELOPMENT_SERVER) return { distDir: '.next-dev' };
  return { distDir: '.next-release' };
}
