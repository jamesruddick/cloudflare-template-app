const encoder = new TextEncoder();

export async function visitorName(ip: string | undefined, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(`guestbook:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(ip ?? 'unknown')));
  const id = [...digest.slice(0, 3)].map(b => b.toString(16).padStart(2, '0')).join('');
  return `Guest ${id.toUpperCase()}`;
}
