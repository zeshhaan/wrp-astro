/** Give native text and form parsers a body whose byte length is already bounded. */
export async function readBoundedBody(request: Request, maxBytes: number): Promise<Response | null> {
  if (Number(request.headers.get('content-length')) > maxBytes) return null;

  const contentType = request.headers.get('content-type');
  const headers = contentType ? { 'Content-Type': contentType } : undefined;
  if (!request.body) return new Response(null, { headers });

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Response(body, { headers });
}
