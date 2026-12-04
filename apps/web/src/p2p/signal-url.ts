/**
 * Adresse du serveur de signaling. Il tourne dans l'API : sur le domaine de l'API quand elle en a
 * un (VITE_API_URL, comme pour les appels /api), sinon sur celui de la page (proxy Vite ou Apache).
 */
export function signalUrl(): string {
  const url = new URL('/signal', import.meta.env.VITE_API_URL || location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.href
}
