# One-Click Tab Workspace Saver

A lightweight, Manifest V3 Chrome extension that lets you save all your open tabs as color-coded workspaces, close them to free up browser memory, and restore them anytime in one click.

Built with plain HTML, CSS, and JavaScript—no external servers, databases, or tracking. All data is stored locally using `chrome.storage.local`.

## Features

* **One-Click Save & Close:** Save all web tabs in your current window into a named workspace and optionally close them right away to free up RAM.
* **Color-Coded Tags:** Assign a color accent (Blue, Green, Purple, Amber, or Red) to visually scan your workspaces quickly.
* **Favicon Previews:** Preview up to 6 site favicons directly inside each workspace card (with a `+N` counter for additional tabs).
* **Expandable Tab Drawer:** Click any workspace to inspect individual saved tabs, open a single tab, or remove specific tabs without deleting the whole workspace.
* **Live Search:** Instantly filter saved workspaces by name, page title, or URL.
* **Automatic Dark Mode:** Adapts to your browser or system theme automatically via `prefers-color-scheme: dark`.
* **Built-In Freemium Gate:** Includes a configurable `FREE_LIMIT` (default: `3` workspaces), a mini usage progress bar, and an inline upgrade banner so you can easily connect a payment link or license check later.

## Project Structure

```text
tab-workspace-saver/
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── manifest.json
├── popup.html
├── popup.css
└── popup.js