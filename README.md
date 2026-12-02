<p align="center"><img src="public/icon-192.png" width="96" height="96" alt=""></p>

# Duook

A shopping list for your phone that uses [Mealie](https://mealie.io) as its only backend. Mealie already keeps shopping lists, foods, units and categories and shares them with your household; what it lacks is a list you enjoy using in the aisle. Duook is that list: tiles with icons, one tap to check off, one tap to bring something back.

Duook is an installable web app. It has no server and no database of its own, so there is nothing to back up and nothing that can drift apart from Mealie.

<p align="center">
  <img src="public/screenshots/list.jpg" width="24%" alt="A shopping list as tiles, grouped by category">
  <img src="public/screenshots/add.jpg" width="24%" alt="Adding milk with a quantity typed after a comma">
  <img src="public/screenshots/details.jpg" width="24%" alt="The details sheet of an entry">
  <img src="public/screenshots/dark.jpg" width="24%" alt="The same list in the dark theme with a blue accent">
</p>

The pictures show an invented household, not anybody's real shopping.

## What it does

**Check off with one tap.** Open entries are grouped by Mealie's categories, in the order you set for the list in Mealie, and coloured by them. A tap checks an entry off; it moves to "Recently used", where another tap puts it back with its quantity and note. That section folds away when you only want to see what is left to buy.

**Add without leaving the keyboard.** Type a name and pick from the matches, or press Enter to take what you typed. A comma adds the details: `Milk, 2 l` or `Tomatoes, 500 g ripe`. Where a number is followed by something that is no unit of your Mealie, as in `Tomato paste, 3x concentrated`, the matches show both readings, with the number as the quantity and as part of the note, and you pick. Quantities may be written as `1.5`, `1,5`, `1/2` or `1 1/2`, and units are recognised by name, plural, abbreviation or alias as Mealie knows them. A long press on a match adds it and opens its details in one go. Without typing, the add page is a catalogue of Mealie's foods by category.

**Foods and free text side by side.** A name Mealie knows as a food is added as that food, with its category and icon. Anything else, such as a ready meal or wrapping paper, is added as plain text and still takes a quantity, a unit and a note. Duook never adds to Mealie's list of foods. The category and icon you give such a text entry are remembered by its name on the device, so the next entry of that name has them again, also after the first one was deleted, and the name is offered while you type it; each device picks this up from the entries it sees, whoever set them.

**Change details in place.** A long press (or a right click) opens a sheet for quantity, unit, note, category and icon, and for moving the entry to another list. Drag it down to close it. Deleting an entry, or emptying “Recently used”, offers “Undo” for a few seconds; Mealie only hears of the deletion after that.

**See who did what.** The menu of a list has a history of the last seven days: who put something on the list, who checked it off or put it back, and when. Duook keeps it with the entry itself in Mealie, so everyone in the household sees the same. It only knows what was done in Duook, and an entry that is deleted takes its history along.

**Lists to your liking.** A long press on a list, or “Edit list” in its menu, opens a page for its name, its icon and colour, whether it is the main list, its place on the overview and the order of its categories, so a list can follow the way through its shop. Name, icon, colour and category order are kept in Mealie and apply to everyone. “New list” on the overview makes a list in Mealie, and the page of a list ends with deleting it, which asks first: the list goes with everything on it, for everyone.

**Works without a connection.** The lists are kept on the device. Changes made offline wait in a queue and are sent when Mealie is reachable again, each applied on top of what Mealie has by then.

**Stays in step.** Mealie has no push channel, so Duook asks every five seconds whether a list has changed and fetches it only if it has. Pulling the overview or a list down at its top fetches everything at once.

<p align="center">
  <img src="public/screenshots/lists.jpg" width="24%" alt="The overview of all lists">
  <img src="public/screenshots/rows.jpg" width="24%" alt="A list shown as rows instead of tiles">
  <img src="public/screenshots/look.jpg" width="24%" alt="The settings for accent colour and appearance">
</p>

### A minute to find your way

Some of this does not show by itself: what a long press opens, what can be typed along with a name. So the first time it runs, Duook offers a short introduction. It walks through an invented household, so there are lists with entries to show even on a Mealie that has none yet; your own lists are not touched. Each stop dims the page except for the thing it is about and says a sentence or two next to it. At its end you are back where you were. It can be seen again from the settings at any time.

### Make it yours

Everything here is a setting on the device, not in Mealie, so two people sharing a list can each have it their way.

- **Accent colour, light or dark.** Six accents or any colour of your own, mixed on three tracks for hue, strength and lightness. Backgrounds, surfaces and text all take their hue from the accent.
- **Tiles or rows,** switched from the header of a list or in the settings.
- **How much tiles stand out:** the translucent glass of the original design, denser, or fully opaque.
- **With or without the shapes in the background,** the ring and the disc, for those they distract.
- **Icons on a coloured field or on their own:** without the field the icon is drawn larger and keeps its category's colour.
- **With or without category headings.** Without them a list is one run of entries in the same order and colours.
- **The overview:** which list leads and opens at start, the order of the others, which lists get a large card, and which lists this device leaves out altogether. An eye in the overview's header shows the hidden ones again for a moment, and the page of a list hides it or brings it back.
- **A colour for each list,** chosen on the list's page. Like the icon it is kept with the list in Mealie, so everyone sees it. How far it reaches is each device's choice: the list's icon only, its card on the overview as well, or the whole list, which then opens in its colour instead of the device's accent.
- **An icon for each list:** the logo of the shop it is for, or any icon of the library, such as a hammer for the hardware store. Unlike the rest, this is kept with the list in Mealie, so everyone using the list sees it.
- **The screen stays on** while a list is open, if you switch that on, so the phone does not lock between two shelves.
- **German or English,** following the device unless you choose otherwise, and a comma or a point as the decimal sign.

### Icons and categories

Icons come with Duook: Fluent Emoji and Iconito, about 1,700 of them, matched to an item by its German or English name. Where no icon fits, the tile shows the first letter. You can pick another icon for a food in the details sheet; the choice is stored with the food in Mealie and so applies to everyone.

Categories and their order come from Mealie. Of a category's colour Duook takes only the hue and sets lightness and saturation itself, so tiles stay readable in both themes. Entries without a category, mostly free text, are sorted by a guess from their name.

## Run it

Needs Mealie v3.31 or newer.

Duook is one container. It serves the app and forwards `/api` to Mealie, so the browser only ever talks to one address and Mealie needs no CORS settings.

```yaml
services:
  duook:
    image: ghcr.io/tobiaskiehnlein/duook:latest
    environment:
      MEALIE_URL: http://mealie:9000   # how the container reaches Mealie
    ports:
      - "8080:80"
```

Put it behind your reverse proxy with HTTPS on an address of its own. `MEALIE_URL` is the only setting.

### Sign in

- **With your identity provider (OIDC).** Duook uses Mealie's sign-in for third-party apps, so it needs no client of its own. Add `https://<your duook address>/login` to the redirect URIs of the client Mealie already uses at your provider. Nothing changes in Mealie.
- **With your user name and password,** the ones you use for Mealie itself. Duook sends them to Mealie once and does not keep the password.
- **With a token.** Create an API token in Mealie under Profile, API tokens, and paste it on the sign-in screen.

Either way Duook ends up holding a Mealie API token on the device and stays signed in. A token Duook had made for a sign-in is deleted in Mealie again when you sign out.

**Several accounts.** “Add an account” in the settings signs a further account in without signing the first one out, and the settings switch between them. In the web app all accounts are on the Mealie it is served with; the Android app asks for an address with each, so they may be on different Mealies. The device keeps each account's lists, waiting changes, main list and order apart; colours, layout and language stay the device's own. Signing out removes the account in use and goes on with another.

Changing a food's category or icon needs the "can organize" permission in Mealie. Shopping does not.

### Install it on the phone

Open your Duook address in the browser. On Android and in desktop Chrome, Duook offers to install itself; on an iPhone, use Share, then "Add to Home Screen" in Safari. Installed, it opens full screen, and a long press on its icon offers "Add item" for your main list.

On Android the bar below an installed web app is coloured by the system, not by the page. With the appearance left on "Like device" it follows the phone's light or dark mode. If you fix the appearance in Duook, install it afterwards, or allow Chrome up to a day to pick up the change.

### As an Android app

The same app can be built as an Android app. It asks for the address of your Mealie as its first step and then talks to Mealie directly, so it needs neither the container above nor any CORS settings in Mealie. Lists, the offline queue and the settings work as in the browser; the app also draws behind Android's status and navigation bars.

Signing in works the same ways. For the identity provider, add `duook://login` to the redirect URIs of the client Mealie uses, next to (or instead of) the web address.

Each release on GitHub carries a signed APK, from the first version tag after the signing key was set up (see Develop). An installed app updates itself from there. Each time it starts, and when it comes back from the background more than an hour after the last look, it asks GitHub for the latest release, unless “Look for updates automatically” is switched off in the settings; if that is newer, it offers to update, to ask again later, or to skip that version. No connection and no newer version pass in silence. “Check for updates” in the settings looks on demand, and “Install version …” downloads the APK and hands it to Android's installer. Android asks once whether Duook may install apps, and accepts only an APK signed with the same key as the app that is running.

To build and install one yourself you need JDK 21 or newer and the Android SDK:

```bash
pnpm build:app
```

```bash
cd android && ./gradlew assembleDebug
```

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

A build made this way is an app of its own, “Duook Test” (`app.duook.debug`), and installs next to a released Duook instead of replacing it. It signs in with a password or a token; the return from an identity provider goes to the released app only.

### As an iOS app

The same project builds an app for iPhone and iPad, set up like the Android one: the address of your Mealie first, requests straight to Mealie, `duook://login` as the redirect URI for an identity provider, and the page drawn to the edges of the screen. There is no published build. Building needs a Mac with Xcode; running it on a device, or handing it to others, needs an Apple developer account.

```bash
pnpm build:ios
```

Then open `ios/App/App.xcodeproj` in Xcode and run it on a simulator or a device.

## Develop

```bash
pnpm install
```

Create `.env.local` with the address of a Mealie to develop against. With `VITE_DEV_TOKEN` set to a Mealie API token, the dev server signs itself in.

```
MEALIE_URL=https://mealie.example.org
VITE_DEV_TOKEN=<a Mealie API token>
```

```bash
pnpm dev
```

```bash
pnpm test
```

Other scripts:

- `pnpm gen:api` regenerates the API types from a Mealie's OpenAPI description.
- `pnpm icons` builds the icon sprite; it also runs before `dev`, `build` and `test`. Your own icons go into `src/icons/custom/`.
- `pnpm screenshots` retakes the pictures above. It serves the app itself and answers its requests from `src/demo.ts`, so it needs no Mealie; a picture that shows the same as before is left untouched. There is rarely a reason to run it by hand: every version tag takes the pictures anew for the image, the demo and the website, and commits to `main` those that changed.
- `pnpm app-icons` redraws the app icon in all its sizes.

To work on the Android app with the dev server's live reload, forward the port to the phone and sync with its address: `adb reverse tcp:5173 tcp:5173`, then `CAP_DEV_SERVER=http://localhost:5173 pnpm exec cap sync android` and build as above. Sync again without the variable before building an app that stands on its own.

Pushing a tag `v*` builds the container image and publishes it to the GitHub Container Registry. It also builds the Android app, signs it and attaches it to a GitHub release of that tag. For that the repository needs a signing key in two secrets: `ANDROID_KEYSTORE`, a PKCS12 keystore in base64 whose key has the alias `duook`, and `ANDROID_KEYSTORE_PASSWORD`. Create the keystore once and keep it safe; Android installs an update only if it is signed with the same key as the app it replaces.

```bash
keytool -genkeypair -keystore duook-release.p12 -storetype PKCS12 -alias duook -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Duook"
```

The repository also holds a public demo, meant for duook.app: the web app built with `pnpm build:demo`. It needs no Mealie and no server. Nobody signs in, and the app answers its own requests in the browser from an invented household (`src/demo.ts`), made up in German or English after the language the app speaks at that moment, and keeps each visitor's changes on their device. Try it locally with `pnpm dlx wrangler dev`. A version tag publishes it as static files on Cloudflare Workers (name and address are in `wrangler.toml`); for that the repository needs the secrets `CLOUDFLARE_API_TOKEN`, a token allowed to edit Workers, and `CLOUDFLARE_ACCOUNT_ID`.

The website at duook.org lives in `site/`: a few static pages in the app's own colours and type, with the screenshots from `public/`. `pnpm dev:site` serves it locally, `pnpm build:site` builds it into `dist-site/`, and a version tag publishes it like the demo, with the same two secrets (the token has to cover that domain too).

What the app is meant to do, and why, is written down in [docs/SPEC.md](docs/SPEC.md) (in German). The original design reference is [design/prototype](design/prototype).

## Licence

Copyright (c) 2026 Tobias Kiehnlein. Duook is free software under the GNU Affero General Public License, version 3 (AGPL-3.0-only, see [LICENSE](LICENSE)). Icons: Fluent Emoji (Microsoft, MIT) and Iconito (MIT, see `src/icons/vendor/iconito/LICENSE`). Shop logos: [Simple Icons](https://simpleicons.org) (CC0); the logos remain trademarks of their owners and only serve to mark your own lists. A logo that is missing can be added as `src/icons/custom/brand-<name>.svg`. Fonts: Outfit and Reddit Sans (SIL Open Font License).
