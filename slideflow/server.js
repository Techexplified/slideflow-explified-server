import app from './app.js';
import { env } from './src/config/env.js';

const PORT = env.PORT;

const server = app.listen(PORT, () => {
  console.log(`
┌─────────────────────────────────────────────────────────────┐
│  🚀 SlideFlow Backend API v2.0                              │
│  🧠 Powered by Express & LangChain                          │
│  🌐 Server running at: http://localhost:${PORT}              │
│  ✨ Gemini API: ${env.GEMINI_API_KEY ? 'Configured ✅' : 'Missing ⚠️ (Fallback active)'}      │
│  📡 Available Endpoints:                                    │
│     • POST /api/presentation/generate                       │
│     • GET  /api/proxy/image?url=...                         │
│     • GET  /api/health                                      │
│     • POST /generate-presentation (legacy)                  │
│     • GET  /proxy-image (legacy)                            │
└─────────────────────────────────────────────────────────────┘
  `);
});

function gracefulShutdown(signal) {
  console.log(`\n🛑 [Server] Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('🔌 [Server] Closed all connections. Exiting process.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('⚠️ [Server] Force closing after 5s timeout.');
    process.exit(1);
  }, 5000);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
