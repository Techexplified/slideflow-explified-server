/**
 * Health Controller: Provides system health check and service status.
 */

import { env } from '../config/env.js';

export function getHealth(req, res) {
  res.status(200).json({
    status: 'online',
    version: '2.0.0',
    framework: 'Express + LangChain',
    service: 'SlideFlow Backend',
    geminiConfigured: Boolean(env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
}

