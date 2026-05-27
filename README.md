# Smart Tab Manager

A Chrome/Firefox (MV3) browser extension that auto-groups tabs by domain, detects duplicates, and blocks distracting sites — with a built-in Pomodoro focus timer.

## Features

- **Auto tab grouping** — tabs are grouped by eTLD+1 domain as you browse
- **Duplicate detection** — badge count + one-click close for all dupes
- **Collapse / expand groups** — keep your tab bar clean
- **Distraction blocker** — block any domain, redirect to a focus page
- **Pomodoro timer** — 25/5 focus cycles with desktop notifications
- **Persistent settings** — synced across devices via chrome.storage.sync

## Tech stack

| Layer | Choice |
|---|---|
| Manifest | MV3 (Chrome + Firefox) |
| Language | JavaScript (ES Modules) |
| UI | React 18 + JSX |
| Build | Vite 5 |
| Domain parsing | tldts |
| Blocking | declarativeNetRequest |
| Timer | chrome.alarms |
| Storage | chrome.storage (local + sync) |

## Project structure

```
smart-tab-manager/
├── manifest.json
├── vite.config.js
├── package.json
├── src/
│   ├── background/
│   │   ├── service-worker.js   ← main event hub
│   │   ├── grouping.js         ← domain grouping engine
│   │   ├── duplicates.js       ← dupe detection + badge
│   │   ├── blocker.js          ← declarativeNetRequest rules
│   │   └── timer.js            ← Pomodoro via chrome.alarms
│   ├── popup/
│   │   ├── popup.html
│   │   ├── Popup.jsx           ← main popup component
│   │   ├── GroupCard.jsx       ← per-group row
│   │   ├── TimerFooter.jsx     ← timer controls
│   │   └── popup.css
│   ├── options/
│   │   ├── options.html
│   │   ├── Options.jsx         ← settings page
│   │   └── options.css
│   ├── blocked/
│   │   ├── blocked.html        ← shown when a site is blocked
│   │   ├── blocked.js
│   │   └── rules.json          ← declarativeNetRequest static rules (empty)
│   └── shared/
│       ├── storage.js          ← typed chrome.storage helpers
│       └── utils.js            ← domain parsing, URL normalisation, formatting
└── public/
    └── icons/                  ← icon16.png, icon48.png, icon128.png
```

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Build

```bash
npm run build       # production build → dist/
npm run dev         # watch mode (rebuilds on save)
```

### 3. Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `dist/` folder

### 4. Load in Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select `dist/manifest.json`

> Note: `tabGroups` API has limited Firefox support. Collapse/expand is Chrome-only for now.

## Development workflow

```bash
npm run dev
```

Vite watches for changes and rebuilds `dist/` automatically. After each save, go to `chrome://extensions` and click the **refresh** icon on the extension card.

## Icons

Drop your PNG icons into `public/icons/`:
- `icon16.png` — 16×16
- `icon48.png` — 48×48  
- `icon128.png` — 128×128

A quick way to generate them from an SVG:

```bash
npx svgexport icon.svg public/icons/icon16.png 16:16
npx svgexport icon.svg public/icons/icon48.png 48:48
npx svgexport icon.svg public/icons/icon128.png 128:128
```

## Roadmap

- [ ] Session save & restore
- [ ] Tab sleep (suspend inactive tabs)
- [ ] Cross-device sync for group names
- [ ] Weekly stats dashboard
- [ ] Firefox tabGroups polyfill

## License

MIT
