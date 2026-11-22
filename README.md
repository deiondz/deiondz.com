# Deion's portfolio

Next.js portfolio with a server-rendered blog at https://deiondz.com, served by Nginx on the SSH host `deion`.

## Blog and Strapi

The blog lives at `/blog/`; the homepage has no blog sections or featured posts.
It uses the existing Article and Category content types in https://strapi.deiondz.com.
Only published articles are displayed. Drafts remain in Strapi.

In Strapi's Content Manager, create an Article with a title, a unique lowercase
hyphenated slug, and rich-text content. Excerpts, cover images, and categories
are optional. Save the entry, then publish it. Images use Strapi's media library;
set their alternative text there. The frontend supports rich text, lists, links,
quotes, code, and inline images.

Publishing, editing, unpublishing, or deleting an article updates the website
from Strapi with a maximum 60-second server cache. Refresh the page after the
cache expires. No Git commit, push, or rebuild is needed for content updates.
GitHub CI/CD deploys code changes only.

The blog includes search, category filters, pagination, dates, reading time,
article sharing, metadata, JSON-LD, `/blog/feed.xml`, and `/sitemap.xml`.

Email signup appears above the blog list and below published articles. Readers
confirm their address before receiving new-post excerpts with a link to read more. The Strapi extension
handles subscribers, first-publication detection, delivery jobs, and ZeptoMail.
See [`cms/blog-subscriptions/README.md`](cms/blog-subscriptions/README.md) for
installation, secrets, webhook setup, tests, and rollback. Sending must be
explicitly enabled in the CMS runtime configuration.

RSS links open the readable `/blog/feed/` page. The XML endpoint remains the
subscription address for feed readers. The sitemap includes every public page,
published article, article image, and CMS update dates. `src/app/sitemap.ts` and
`src/app/robots.ts` generate RSS and sitemap responses on the server.

The canonical Nginx HTTPS server includes `/etc/nginx/snippets/deiondz-xml.conf`,
copied from `scripts/deploy/xml-locations.conf`. It redirects browser requests
for the feed XML to the readable page, serves RSS readers XML, and sets inline
disposition for XML responses. After updating the snippet, run `nginx -t` and
reload Nginx. XML requests are proxied to the Next.js server.

For local development, copy `.env.example` to `.env.local` and set the dedicated
read token. This clone is already configured. Refresh after the 60-second cache
expires to see CMS changes during development. The production service reads
`STRAPI_URL` and `STRAPI_READ_TOKEN` from root-owned `/etc/portfolio.env`.
Credentials are excluded from browser bundles and deployment artifacts.
Builds and pull requests do not need Strapi credentials. A CMS outage returns
an error for blog requests; the homepage stays available.

`node --test scripts/blog.test.mjs` checks published-only handling and safe links.
After a build, `node --test scripts/ssr.test.mjs` exercises publishing, editing,
unpublishing, new article routes, RSS and sitemap updates without rebuilding.

## Guestbook

`/guestbook/` lets visitors sign in with GitHub or Google and leave a message.
Signed-in visitors can like entries. Authors can delete their own messages.
Owners listed in `GUESTBOOK_ADMIN_EMAILS` can pin and delete any message.
Messages are plain text up to 500 characters. Each account can post 3 per hour,
with 30 seconds between posts. Repeat visitors get a "Back again" badge.

Auth uses [Better Auth](https://better-auth.com) with SQLite (`better-sqlite3`).
On the first request, the server creates or updates Better Auth's tables and
the guestbook tables, so there is no separate migrate step. A sign-in button
appears only when both of that provider's credentials are set.

OAuth apps:

- GitHub: https://github.com/settings/developers → New OAuth App. Callback URL:
  `https://deiondz.com/api/auth/callback/github`. Local:
  `http://localhost:3000/api/auth/callback/github`. GitHub allows one callback per
  app, so use a separate app for local development.
- Google: Google Cloud console → APIs & Services → Credentials → OAuth client ID
  (Web application). Authorized redirect URIs:
  `https://deiondz.com/api/auth/callback/google` and
  `http://localhost:3000/api/auth/callback/google`.

Copy the guestbook variables from `.env.example` into `.env.local`. Generate
`BETTER_AUTH_SECRET` with `openssl rand -base64 32`. The local database lives in
`.data/guestbook.db`, which git ignores.

Production setup, one time, on `deion` as root:

```sh
install -d -o portfolio-deploy -g portfolio-deploy -m 750 /var/www/deiondz.com/data
```

Add these lines to `/etc/portfolio.env`, then run `systemctl restart portfolio.service`:

```sh
BETTER_AUTH_SECRET=<random 32+ bytes>
BETTER_AUTH_URL=https://deiondz.com
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GUESTBOOK_DATABASE_PATH=/var/www/deiondz.com/data/guestbook.db
GUESTBOOK_ADMIN_EMAILS=deiondsouza12@gmail.com
```

The database must stay outside `releases/`, because each deploy swaps the
`current` symlink. `/var/www/deiondz.com` is already the service's only writable
path. `better-sqlite3` ships N-API prebuilds, which need Node.js 22 or newer.
They work across Node versions, so the server's
`/opt/strapi-runtime/bin/node -v` does not have to match CI's Node 24.
`next.config.js` traces the Linux prebuilds into the standalone artifact.

Back up the database while the site is running:
`sqlite3 /var/www/deiondz.com/data/guestbook.db ".backup guestbook-$(date +%F).db"`.

## Local development

Requires Node.js 24 and Bun 1.4.2.

```sh
bun install --frozen-lockfile
npm run setup:hooks
npm run dev
```

Open http://localhost:3000. Saved changes appear locally; commit after reviewing them.
For a production build preview, stop the dev server and run `npm run preview`.
The preview runs the standalone Next.js server on http://127.0.0.1:3000.

## Publish

```sh
git add src/app/page.tsx
git commit -m "Update portfolio copy"
```

The repository's `post-commit` hook automatically pushes the current branch to GitHub.
Run `npm run setup:hooks` once in each new clone to enable it. A failed push leaves
the commit saved locally; resolve the error and run `git push` again. Detached HEAD
commits stay local. To disable automatic push in this clone:
`git config --local --unset core.hooksPath`.

There is no CI or automatic deployment. Run the checks below locally before pushing.

## Deployment

Deployment is manual. Build locally (`npm run build`), package the standalone
server with `public` and `.next/static` copied into `.next/standalone`, then on
the server extract it into `/var/www/deiondz.com/releases/<release-name>`
owned by `portfolio-deploy`, atomically switch the `current` symlink and restart
`portfolio.service`. Nginx proxies requests to localhost port 3001.

To roll back, use your administrator SSH access and atomically activate a retained release:

```sh
ssh deion
cd /var/www/deiondz.com
sudo -u portfolio-deploy flock .deploy.lock bash
ls -1 releases
ln -s /var/www/deiondz.com/releases/<release-name> current.rollback
mv -Tf current.rollback current
exit
systemctl restart portfolio.service
curl -fsS https://deiondz.com/
```

The legacy initial releases predate `deployment.json`. Retained releases consume
disk space; review them before removing any, and keep the current and previous good release.

## Checks

```sh
npm run lint
npm run build
npm run typecheck
```

`npm run check` also checks formatting across the repository. Existing formatting
differences in supplied assets and configuration are separate from the CI source lint gate.

See `scripts/deploy/SSR.md` for runtime service installation and hosting details.
