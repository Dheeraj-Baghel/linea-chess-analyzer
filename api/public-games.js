import { gzipSync } from 'node:zlib';

const providers = {
  chesscom: {
    origin: 'https://api.chess.com',
    path: /^\/pub\/player\/[\w-]{2,30}(?:\/stats|\/games\/(?:archives|\d{4}\/(?:0[1-9]|1[0-2])))?$/,
    accept: 'application/json',
    limit: 32_000_000,
  },
  lichess: {
    origin: 'https://lichess.org',
    path: /^(?:\/api\/games\/user\/[\w-]{2,30}|\/game\/export\/[a-zA-Z0-9]{8})$/,
    accept: 'application/x-ndjson',
    limit: 4_000_000,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const { provider, path } = req.query;
  const config = Object.hasOwn(providers, provider) ? providers[provider] : null;
  if (!config || typeof path !== 'string' || path.length > 512) return res.status(400).end();
  const [pathname, query] = path.split('?');
  if (!config.path.test(pathname) || (provider === 'chesscom' && query !== undefined)) return res.status(400).end();

  const url = new URL(config.origin + pathname);
  if (provider === 'lichess') {
    const params = new URLSearchParams(query);
    for (const key of ['until', 'since']) {
      const value = params.get(key);
      if (value && /^\d{1,16}$/.test(value)) url.searchParams.set(key, value);
    }
    if (pathname.startsWith('/api/')) {
      const perfType = params.get('perfType');
      if (perfType && /^(bullet|blitz|rapid)(,(bullet|blitz|rapid))*$/.test(perfType)) url.searchParams.set('perfType', perfType);
      url.searchParams.set('finished', 'true');
      url.searchParams.set('ongoing', 'false');
      const max = Number(params.get('max'));
      url.searchParams.set('max', String(Number.isInteger(max) && max > 0 ? Math.min(max, 20) : 20));
    }
    for (const [key, value] of Object.entries({ pgnInJson: 'true', clocks: 'true', opening: 'true', evals: 'false' })) {
      url.searchParams.set(key, value);
    }
  }

  const accept = pathname.startsWith('/game/export/') ? 'application/json' : config.accept;
  try {
    const upstream = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: { Accept: accept, 'User-Agent': 'Linea Chess (https://lineachess.vercel.app)' },
    });
    if (!upstream.ok) {
      const retry = upstream.headers.get('retry-after');
      if (retry) res.setHeader('Retry-After', retry);
      await upstream.body?.cancel();
      return res.status(upstream.status).end();
    }
    if (!upstream.headers.get('content-type')?.includes(accept)) {
      await upstream.body?.cancel();
      return res.status(502).end();
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of upstream.body) {
      bytes += chunk.length;
      if (bytes > config.limit) return res.status(502).end();
      chunks.push(chunk);
    }
    const body = gzipSync(Buffer.concat(chunks, bytes));
    if (body.length > 4_000_000) return res.status(502).end();
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Type', accept);
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(200).send(body);
  } catch {
    return res.status(502).end();
  }
}
