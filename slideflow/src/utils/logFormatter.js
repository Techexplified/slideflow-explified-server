/**
 * Formats request/response payloads for terminal logging without dumping large base64 image strings.
 */
export function formatPayloadForLog(payload) {
  return JSON.stringify(
    payload,
    (key, value) => {
      if (key === 'imageBytes' && Array.isArray(value)) {
        return `[Binary Image Data: ${value.length} bytes]`;
      }
      if (
        (key === 'imageUrl' ||
          key === 'customImageUrl' ||
          key === 'fallbackImageUrl' ||
          key === 'base64' ||
          key === 'imageBytes') &&
        typeof value === 'string' &&
        value.length > 80
      ) {
        return value.substring(0, 40) + `... [${value.length} chars]`;
      }
      return value;
    },
    2
  );
}
