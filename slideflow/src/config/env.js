import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env located in the slideflow directory
const envPath = path.resolve(__dirname, '../../../slideflow/.env');
dotenv.config({ path: envPath });

export const env = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  NODE_ENV: process.env.NODE_ENV || 'development',
};

if (!env.GEMINI_API_KEY) {
  console.warn('⚠️ [Config] GEMINI_API_KEY is not defined in .env. Live AI generation will fallback to templates.');
}

