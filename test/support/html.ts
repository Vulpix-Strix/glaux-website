const entities: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&#x27;': "'" };

/** The text of the `h1` with this `id` in server-rendered HTML, which must hold only text. */
export const headingById = (html: string, id: string) =>
  new RegExp(`<h1\\b[^>]*\\bid="${id}"[^>]*>([^<]*)</h1>`)
    .exec(html)?.[1]
    .replace(/&(amp|quot|#x27);/g, (entity) => entities[entity]);
