const rawBaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'https://slideflow-explified-server-k5gr.vercel.app';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
