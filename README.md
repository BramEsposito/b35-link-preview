# b35-link-preview

WordPress plugin that adds a **Link Preview** Gutenberg block — paste a URL, fetch its metadata, and display a styled card just like social media link unfurls.

## Features

- Fetches Open Graph, Twitter Card, and fallback `<title>` / `<meta description>` tags server-side (no CORS issues)
- Results cached for 24 hours via WordPress transients
- Three display sizes switchable from the block toolbar or sidebar:
  - **Small** — compact single-line card, title + domain, no image
  - **Large** — image thumbnail on the left, text on the right (default)
  - **Extra large** — full-width image above, title and description below
- Card HTML is saved statically in post content — no server round-trip on the frontend
- Responsive: large cards stack vertically on narrow viewports via CSS container queries

## Usage

1. In the block editor, insert the **Link Preview** block (found under the *Embed* category).
2. Paste a URL into the input field and press **Enter** or click **Fetch Preview**.
3. Adjust the display size via the toolbar dropdown or the *Display* panel in the block sidebar.

## Development

```bash
npm install
npm run build      # production build
npm start          # watch mode
npm run lint:js
npm run lint:css
```

Built output goes to `build/`.

## REST API

The plugin registers a private endpoint used by the editor:

```
GET /wp-json/b35/v1/link-preview?url=<url>
```

Requires `edit_posts` capability. Returns:

```json
{
  "url": "https://example.com",
  "domain": "example.com",
  "title": "Example Domain",
  "description": "This domain is for use in illustrative examples.",
  "image": "https://example.com/og-image.png"
}
```

## Requirements

- WordPress 6.4+
- PHP 8.1+
