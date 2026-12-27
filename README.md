# Run locally


First time you checkout you need to run this command, you also need to run it if you or someone else have added dependencies or upgraded depdendencies.

```
npm install
```

To run the local server you use

```
npm run dev
```

Note however that this way of running the system is not as strict as running it in production build so it might be the case that you can run it this way but not when building for production. There are GitHub actions setup so that when you create a branch the system will run it in production build mode to ensure that it will work. You can also run the same command locally.

```
nmp run build
```

# Lint

```
npm run lint
```

Runs [Oxlint](https://oxc.rs/docs/guide/usage/linter) and the TypeScript type check. The rules are in `.oxlintrc.json`.

# Tests

```
npm test
```

Runs the unit tests with [Vitest](https://vitest.dev). Tests live next to the code they test (`*.test.ts`).

# Storybook

All pages and components have stories that render with mock data, so no database or login is needed.

```
npm run storybook
```

Opens Storybook on http://localhost:6006. `npm run build-storybook` builds a static version to `storybook-static/`.

- Stories for components live next to the component (`*.stories.tsx`), stories for pages in `src/stories/pages`.
- The database and auth modules (`src/lib/dbMatch.ts`, `src/lib/fetchMatches.ts`, `src/lib/db/upcomingGame.ts`, `src/auth.ts`) are replaced by the files in the `__mocks__` folders next to them, see `.storybook/preview.tsx`. Server components and pages are rendered with Storybook's experimental RSC support.
- Mock data is in `src/stories/fixtures.ts`. Calls to `/api/...` are answered by the mocks in `src/stories/apiMocks.ts`; a story can override them with the `fetchMocks` parameter.
- Use `mockSession(session)` / `loggedIn(session)` from `src/stories/mocks.ts` to render a story as a logged in user.
- `next-intl/server` is replaced by `src/stories/nextIntlServer.ts` (see `.storybook/main.ts`), so server components get their texts without a Next.js request.

# Texts

All texts shown in the app live in `messages/sv.json` and are read with [next-intl](https://next-intl.dev) (only Swedish, no locale in the URL; config in `src/i18n/request.ts`).

- Client components and non-async server components: `const t = useTranslations("namespace"); t("key")`
- Async server components, pages and `generateMetadata`: `const t = await getTranslations("namespace")` from `next-intl/server`
- Placeholders use ICU syntax, e.g. `"rounds": "{count} omgångar"` → `t("rounds", {count: 12})`
- Keys are type checked against `messages/sv.json` (`src/types/next-intl.d.ts`), so `npm run lint` fails on a missing or misspelled key.

# Update DB

First make sure you have installed db-migrate.

In the root folder run

```
npm install db-migrate
npm install db-migrate-mysql
```

Make sure you have a .env file (copy .env.local if needed) with your DB credentials added (don't commit it, it is in gitignore)

Then you can run it later using

```
node node_modules/db-migrate/bin/db-migrate
```

To update the DB with the latest schema changes run

```
node node_modules/db-migrate/bin/db-migrate up
```

# Database connection

The app connects with `DB_HOST`, `DB_PORT` (default 3306), `DB_USER`, `DB_PASSWORD` and `DB_NAME`. If the database can't be reached the error is logged to the console and API calls respond with 500.

MySQL 8 users with `caching_sha2_password` need the server's RSA public key when the password isn't cached on the server (for example after a MySQL restart). Fetching that key over an unencrypted connection is only allowed automatically when `DB_HOST` is `localhost`, `127.0.0.1` or `::1`. For a remote database use one of:

```
DB_SSL=true                                  # Connect over TLS
DB_SOCKET_PATH=/var/run/mysqld/mysqld.sock   # Connect over a Unix socket
DB_SERVER_PUBLIC_KEY_PATH=/path/public_key.pem  # Pin the server's key (from SHOW STATUS LIKE 'Caching_sha2_password_rsa_public_key')
DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true           # Fetch the key unverified (only on a trusted network)
```

The migrations (`db-migrate`) don't detect localhost, so if they fail with `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` run them with `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`.

# Login

Set `REQUIRE_LOGIN=true` to let only logged in users add and change matches and results. **Without it, anyone who can reach the app can do that.** Changing a profile or a team name always needs a login.

Users log in with GitHub or Google (`AUTH_GITHUB_ID`, `AUTH_GOOGLE_ID`), and their email has to be in the `PlayerEmails` table.

# Testing loging

First add a row to the Player matching the PLAYER_ID with the EMAIL that you want to use to login.

Then you need to enable to very unsecure settings in your .env file.
DEV_MOCK_PWD=password to use to login
DEV_ALLOW_INSECURE_EMAIL=true

This should obviously not be enabled in any production system but nice for quick testing.


# Autotable

When a match is created a game is also created on the [Autotable](https://github.com/josve/autotable) server, and logged in users get a link to it on the match page. Run the DB migrations and add the following to the .env file to enable it:

```
AUTOTABLE_API_URL=http://127.0.0.1:1235          # The Autotable server, used to create games
AUTOTABLE_API_KEY=secret                         # Optional, must match AUTOTABLE_API_KEY on the Autotable server
AUTOTABLE_URL=https://example.com/autotable/     # The Autotable frontend, used for the link
```

If the Autotable server can't be reached the match is still created, just without a link.
