import { Router } from 'express';
import { generatePresentation, parseDocument } from '../controllers/presentation.controller.js';
import { generateFromFrames } from '../controllers/framePresentation.controller.js';
import { generateStructuredPresentation } from '../controllers/structuredPresentation.controller.js';
import { changeLayoutContent } from '../controllers/changeLayout.controller.js';

const router = Router();

// Document parsing route (DOCX, PDF, TXT)
router.post('/parse-document', parseDocument);

// Presentation generation routes
router.post('/generate-v2', generateStructuredPresentation);
router.post('/generate', generatePresentation);
router.post('/generate-from-frames', generateFromFrames);
// router.post('/genrateChangeLayoutContent', changeLayoutContent);
router.post('/generateChangeLayoutContent', changeLayoutContent);
router.post('/', generatePresentation);

export default router;

