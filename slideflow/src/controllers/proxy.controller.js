/**
 * Proxy Controller: Bypasses browser CORS restrictions by proxying remote images
 * and generating images with Recraft V4.1 Flash V2 via OpenRouter.
 */

import { fetchImageWithFallbacks } from '../services/image.service.js';

export async function proxyImage(req, res, next) {
  try {
    const { url, prompt, theme, fallbackUrl } = req.query;

    if (!url && !prompt) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query parameter "url" or "prompt"',
      });
    }

    const { buffer, contentType } = await fetchImageWithFallbacks({
      url,
      prompt,
      theme,
      fallbackUrl,
    });

    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400, immutable',
    });

    return res.status(200).send(buffer);
  } catch (error) {
    console.error('[ProxyController] Proxy failed:', error.message);
    next(error);
  }
}
