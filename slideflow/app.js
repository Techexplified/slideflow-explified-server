import express from 'express';
import cors from 'cors';
import routes from './src/routes/index.js';
import { requestLogger } from './src/middlewares/requestLogger.js';
import { errorHandler } from './src/middlewares/errorHandler.js';

const app = express();

// Global Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

// Mount Application Routes
app.use(routes);

// 404 Not Found Catch-All
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handling
app.use(errorHandler);

export default app;

