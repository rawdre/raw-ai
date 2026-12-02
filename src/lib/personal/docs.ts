/** Ids of private PDFs served by /api/personal/doc/<id> (Blob path docs/<id>.pdf). */
export const DOC_ID = /^[a-z0-9-]{1,40}$/;

export function docUrl(id: string): string | null {
  return DOC_ID.test(id) ? `/api/personal/doc/${id}` : null;
}
