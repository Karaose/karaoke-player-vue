# Karaoke Player

An open-source karaoke player delivered straight to your house

## Online Karaoke

Open **Settings → Online Karaoke** and select one search provider:

- **YouTube Data API**: enter a key with YouTube Data API v3 enabled and save.
  Search uses the official API with embeddable video results and adds "karaoke"
  to the query when needed. The key is stored on this device and sent only to
  Google's API; API quotas and key restrictions still apply.
- **Custom JSON endpoint**: enter a URL containing `{{query}}`, for example
  `https://example.com/search?q={{query}}`, and save. The placeholder is replaced
  with the URL-encoded search text exactly as entered. The server must allow
  CORS requests from the app's origin and return a JSON array, not an object wrapper.

Search uses frontend HTTP requests on desktop, browser, and Capacitor. It no
longer uses Electron search IPC or parses YouTube HTML. It uses only the selected
provider; it does not silently fall back to another provider.

### Custom JSON result format

`title` and `link` are required. The other fields below are optional. Links must
identify YouTube videos supported by the existing Video.js YouTube player.
Extra fields are allowed and ignored. Duplicate videos and invalid entries are
skipped; a nonempty response containing no playable entries reports an error.
The app displays up to 50 valid custom results. An omitted or invalid thumbnail
uses YouTube's thumbnail for that video.

```json
[
  {
    "title": "Song title — Karaoke",
    "description": "Instrumental version with lyrics",
    "link": "https://www.youtube.com/watch?v=j_iOQhBmoqY",
    "thumbnail": "https://i.ytimg.com/vi/j_iOQhBmoqY/hqdefault.jpg",
    "channel": "Channel name",
    "duration": "4:21"
  }
]
```

A reusable JSON Schema is in [docs/online-search.schema.json](docs/online-search.schema.json).

Open **Online Karaoke** from the menu, search, and choose a result to play it in
Video.js v10. Arrow keys browse results; Escape or Back to results stops playback
and restores the search. YouTube embedding and availability restrictions apply.
Playback fills the viewport without branding or permanent controls. Press a key
or tap to reveal the sliding controls overlay; it hides after three seconds of
inactivity. Space toggles playback, left/right seek, up/down adjust volume, and
M toggles mute.
Keyboard shortcuts, focus, and F11 fullscreen are handled in Vue. Electron does
not intercept or forward keys. The embedded media is inert so focus remains on
the frontend controls instead of inside YouTube's cross-origin iframe.
On Android TV, D-pad left/right moves between the search field, Search, Settings,
and Back; down enters results and up returns to the search controls. Press OK on
the field to edit, then OK again to search. Native Android Back first leaves text
editing or playback, then returns to the menu. Tab remains native keyboard navigation.
Android playback still needs its platform-specific WebView configuration and
device testing; the search provider itself has no Electron dependency.

Run the desktop app with `npm run dev -- -m electron` after changing Electron's
main process or preload.

- `npm run test:online`: provider settings, request building, JSON parsing, errors,
  and desktop embed identification.
- `npm run test:online-ui`: search and Video.js UI with mocked HTTP and YouTube.
- `npm run test:online-live`: optional network metadata check for the example
  YouTube embed, without starting playback.

## Install the dependencies
```bash
yarn
# or
npm install
```

### Start the app in development mode (hot-code reloading, error reporting, etc.)
```bash
quasar dev
```


### Build the app for production
```bash
quasar build
```

### Customize the configuration
See [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).
