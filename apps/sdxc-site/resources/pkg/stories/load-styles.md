---
title: Show stories in your app's styles
description: Load your stylesheets, theme and breakpoints around every story from one optional file.
section:
    title: Stories
    order: 9.1
order: 2
lastUpdated: 2026-12-31
outcomes:
    - "How to load your stylesheets and theme around every story"
    - "How to offer your own breakpoints"
    - "When a story skips the layout"
---

Styles written with `css()` come with the component, so a story of one needs nothing else. An app
with `.css` files, a theme or a provider needs them around the story too. One optional file,
`.config/stories.tsx`, gives [`@sdxc/stories`](/pkg/stories) all three.

```bash
npm add -D @sdxc/stories @sdxc/cli @remix-run/data-schema
```

## Import your stylesheets and theme

Import each stylesheet in the order your app loads it, and export the layout that goes around every
story. This one loads [`@sdxc/ui`](/pkg/ui)'s theme:

```tsx {% title=".config/stories.tsx" %}
import type { Handle, RemixNode } from "remix/component";

import { THEME } from "~/resources/styles";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<html lang="en" class="system" mix={THEME}>
			<head></head>
			<body>{handle.props.children}</body>
		</html>
	);
}
```

The layout renders its own `<html>` because that theme reads its class and colors from the root
element. A layout that only needs a wrapper can return a `<div>`.

> [!NOTE]
> A story whose view renders its own `<html>` keeps its page as it is and skips the layout.

## Offer your own widths

Export a `config` to replace the widths you can pick, in CSS pixels:

```tsx {% title=".config/stories.tsx" %}
import type { StoriesConfig } from "@sdxc/stories";

export const config = {
	viewports: { phone: 390, tablet: 820, desktop: 1280 },
	public: "./static",
} satisfies StoriesConfig;
```

`public` is the folder your images and fonts are served from, `./public` unless you say otherwise.

## Type-check the file

TypeScript skips folders whose name starts with a dot, so add this one to `include`:

```json {% title="tsconfig.json" %}
{
	"include": [".config/**/*", "app/**/*", "resources/**/*"]
}
```

## Where to go next

- [Answer a component's requests](/pkg/stories/guides/answer-requests) — show what a component does
  with each answer from the server.
- [Interface with Remix UI](/docs/building-remix-apps/interface-with-remix-ui) — the theme these
  stylesheets carry.
