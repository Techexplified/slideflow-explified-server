/**
 * fileDownloader.js
 *
 * Reliable file downloading helper for Figma plugin iframe and browser environments.
 * Uses Blob URL with automatic data URI fallback for cross-platform reliability.
 */

export function triggerFileDownload(blobOrUrl, filename) {
  if (!blobOrUrl) return;

  if (typeof blobOrUrl === 'string') {
    const a = document.createElement('a');
    a.href = blobOrUrl;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    }, 2000);
    return;
  }

  // Blob handling
  try {
    const url = URL.createObjectURL(blobOrUrl);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
      URL.revokeObjectURL(url);
    }, 3000);
  } catch (err) {
    console.warn('[Downloader] Blob download failed, converting to data URI:', err.message);
    const reader = new FileReader();
    reader.onload = () => {
      const a = document.createElement('a');
      a.href = reader.result;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (document.body.contains(a)) {
          document.body.removeChild(a);
        }
      }, 2000);
    };
    reader.readAsDataURL(blobOrUrl);
  }
}
