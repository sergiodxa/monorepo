---
title: See every state of a view
description: Open any view of your Remix app in any state, from a refused form to an empty list, without a database or an account.
section:
    title: Stories
    order: 9.1
order: 1
lastUpdated: 2026-12-31
outcomes:
    - "How to write stories for a component and a whole page"
    - "How to browse them at any width and in either color scheme"
    - "What happens to links and forms inside a story"
---

To look at a refused form you usually fill it in wrong, and to look at an empty list you need an
account with nothing in it. [`@sdxc/stories`](/pkg/stories) opens each of those states from a link.
You write the state down once, as a view with sample props.

```bash
npm add -D @sdxc/stories @sdxc/cli @remix-run/data-schema
```

The command runs on [Bun](https://bun.com), so install it too. Your app can keep running on
anything else.

## Write a story

Put a `.stories.tsx` file beside the view. Each key is a state, and each value returns the view in
that state.

```tsx {% title="resources/components/invoice-list.stories.tsx" %}
import type { Stories } from "@sdxc/stories";

import { InvoiceList } from "~/resources/components/invoice-list";

export default {
	empty: () => <InvoiceList invoices={[]} />,
	overdue: () => (
		<InvoiceList invoices={[{ id: "INV-1", total: "$40.00", overdue: true }]} />
	),
} satisfies Stories;
```

A view that renders its own `<html>` works the same way, so a full page can have stories.

## Open it

```bash
npx sdxc-stories
```

Open `http://localhost:4000` and pick a story. You can change its width and color scheme, and the
URL follows, so a link shows someone else exactly what you see. Interactive components work as they
do in the app.

Links and forms stay put. A line under the story says where one was going, and opens to show each
field a form would have sent, which is a quick way to check its names and values.

> [!NOTE]
> A story shows whatever props you give it, including a state your app never reaches. Keep a
> controller test for each outcome your app does reach.

## Where to go next

- [Show stories in your app's styles](/pkg/stories/guides/load-styles) — stylesheets, a theme and
  your own breakpoints.
- [Test with stories](/pkg/stories/guides/test-with-stories) — assert on the same states, and fail
  CI when one stops rendering.
