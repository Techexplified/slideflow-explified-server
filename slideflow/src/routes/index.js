import { Router } from 'express';
import healthRoutes from './health.routes.js';
import presentationRoutes from './presentation.routes.js';
import proxyRoutes from './proxy.routes.js';
import { generatePresentation, parseDocument } from '../controllers/presentation.controller.js';
import { generateFromFrames } from '../controllers/framePresentation.controller.js';
import { proxyImage } from '../controllers/proxy.controller.js';
import { changeLayoutContent } from '../controllers/changeLayout.controller.js';
import { changeImage } from '../controllers/changeImage.controller.js';

const router = Router();

// Modular API routes
router.use('/api/health', healthRoutes);
router.use('/api/presentation', presentationRoutes);
router.use('/api/proxy', proxyRoutes);

// Direct slide customization endpoints
router.post('/api/genrateChangeLayoutContent', changeLayoutContent);
router.post('/api/generateChangeLayoutContent', changeLayoutContent);
router.post('/api/changeImage', changeImage);

// Root health check
router.get('/', (req, res) => {
  res.send('🚀 SlideFlow Backend API v2.0 (Powered by LangChain & Express) Running');
});

// Legacy backward-compatibility & shortcut routes
router.post('/parse-document', parseDocument);
router.post('/generate-presentation', generatePresentation);
router.post('/generate-from-frames', generateFromFrames);
router.get('/proxy-image', proxyImage);

export default router;

