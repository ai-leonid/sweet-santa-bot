export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function spoilerHtml(value: string): string {
  return `<tg-spoiler>${escapeHtml(value)}</tg-spoiler>`;
}
