import { Router } from 'express';
import { generatePresentation, parseDocument } from '../controllers/presentation.controller.js';

const router = Router();

// Document parsing route (DOCX, PDF, TXT)
router.post('/parse-document', parseDocument);

// Presentation generation routes
router.post('/generate', generatePresentation);
router.post('/', generatePresentation);

export default router;

