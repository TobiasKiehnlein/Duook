# Duook

A shopping list for your phone that uses [Mealie](https://mealie.io) as its only backend: tiles with icons, tap to add, tap to check off, works offline. Duook is an installable web app; it has no server and no database of its own.

Needs Mealie v3.31 or newer. German and English.

## Run it

Duook is one container. It serves the app and forwards `/api` to Mealie, so the browser only talks to one address.

```yaml
services:
  duook:
    build: .            # or the published image
    environment:
      MEALIE_URL: http://mealie:9000
    ports:
      - "8080:80"
```

Put it behind your reverse proxy with HTTPS on its own address, then open it on the phone and add it to the home screen.

### Signing in

- **With your identity provider (OIDC):** Duook uses Mealie's sign-in for third-party apps. Add `https://<your duook address>/login` to the redirect URIs of the client Mealie already uses at your provider. Nothing changes in Mealie.
- **With a token:** create an API token in Mealie under Profile, API tokens, and paste it on the sign-in screen.

Accounts that should be able to create new articles with an icon and category need the "can organize" permission in Mealie.

## Develop

```bash
pnpm install
```

Create `.env.local` with the address of a Mealie to develop against:

```
MEALIE_URL=https://mealie.example.org
```

```bash
pnpm dev
```

```bash
pnpm test
```

`pnpm gen:api` regenerates the API types from a Mealie's OpenAPI description. The icon sprite is built automatically; your own icons go into `src/icons/custom/`.

What the app is meant to do and why is written down in [docs/SPEC.md](docs/SPEC.md); the design reference is [design/prototype](design/prototype).

## Licence

Copyright (c) 2026 Tobias Kiehnlein. Duook is free software under the GNU Affero General Public License, version 3 (AGPL-3.0-only, see [LICENSE](LICENSE)). Icons: Fluent Emoji (Microsoft, MIT) and Iconito (MIT, see `src/icons/vendor/iconito/LICENSE`). Fonts: Outfit and Reddit Sans (SIL Open Font License).
