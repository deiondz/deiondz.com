# Runtime deployment

The blog routes, RSS and sitemap render on the Next.js server. Published Strapi
articles share a 60-second in-memory cache; drafts are excluded. Fetch failures
return an error rather than retaining unpublished content indefinitely.

Releases are built as a standalone Next.js artifact and deployed manually
(see the README's Deployment section). There are no scheduled content builds. The homepage remains prerendered.

Production uses `portfolio.service` on localhost port 3001 behind Nginx. The
existing Node runtime is `/opt/strapi-runtime/bin/node`. The root-owned mode-600
`/etc/portfolio.env` supplies `STRAPI_URL` and the existing read-only
`STRAPI_READ_TOKEN`; credentials never enter the browser or build artifact.

Install `portfolio.service` under `/etc/systemd/system/`, `proxy.conf` as
`/etc/nginx/snippets/deiondz-proxy.conf`, and `xml-locations.conf` as
`/etc/nginx/snippets/deiondz-xml.conf`. The canonical HTTPS server proxies
`location /` through the proxy snippet and includes the XML locations snippet.
Releases activate by atomically switching the `current` symlink and
restarting `portfolio.service`.

Local preview: `npm run dev`. Local production validation: `npm run build`,
`node --test scripts/ssr.test.mjs`, then `npm run typecheck`. Production start
uses `server.js` from the standalone artifact, with `public` and `.next/static`
copied into it.

The proxy snippet includes `cloudflare-real-ip.conf`, installed as
`/etc/nginx/snippets/deiondz-real-ip.conf`. It trusts Cloudflare's visitor-IP
header only from official proxy ranges and sets `X-Real-IP` for subscription
rate limits. Keep those ranges current with Cloudflare's published IP lists.
