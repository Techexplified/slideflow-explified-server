import { Router } from 'express';
import { proxyImage } from '../controllers/proxy.controller.js';

const router = Router();

// GET /api/proxy/image
router.get('/image', proxyImage);

// Also accept GET /api/proxy
router.get('/', proxyImage);

export default router;

