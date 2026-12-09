---
title: Status Page Themes
description: Rewrite a public status page in Liquid, with your own markup and styles, while Uptime keeps its data current.
section:
  title: Concepts
  order: 4
order: 9
lastUpdated: 2026-12-08
next: ["/docs/concepts/status-pages", "/docs/team/api-keys"]
keywords: ["liquid", "template", "custom design", "custom html", "css", "branding", "layout"]
---

A theme replaces the built-in design of a public status page with markup you write in [Liquid](https://shopify.github.io/liquid/), the template language Shopify and Jekyll use. Uptime fills in the data on every visit: statuses, uptime history, incidents and maintenance stay current without you touching the theme.

## Turn a theme on

Open a status page's edit screen and scroll to <ui>Theme</ui>. The editor starts from the built-in design written as Liquid, so you change only what you need.

Turn on <ui>Render the public page through this theme</ui> and click <ui>Save Theme</ui>. Turn it off and save to go back to the built-in design; your theme stays saved for later.

## Layout and partials

A theme is a <ui>Layout</ui> plus up to 20 partials. The page renders the layout, and the layout renders a partial by name, passing it what it needs:

```text
{% for monitor in monitors %}
  {% render 'service', monitor: monitor %}
{% endfor %}
```

A partial sees what you pass it, plus `page` and `labels`. Name a partial with up to 40 lowercase letters, digits, hyphens and underscores, starting with a letter or digit. Each template holds up to 65,536 characters.

Put your styles in a `<style>` element in the layout, and use inline `style` attributes wherever you like.

## Variables

| Variable               | Type    | What it holds                                                        |
| ---------------------- | ------- | -------------------------------------------------------------------- |
| `page`                 | object  | The status page itself                                               |
| `overall_status`       | string  | The page's overall status: operational, degraded or down             |
| `overall_status_label` | string  | The overall status as the banner words it, in the visitor's language |
| `show_overall_status`  | boolean | Whether the page's settings show the overall banner                  |
| `monitors`             | array   | Each service on the page, with its status and history                |
| `cron_jobs`            | array   | Each cron job on the page, with its schedule and last ping           |
| `incidents`            | array   | Each service that is down or degraded now, and since when            |
| `maintenance`          | array   | Each published maintenance window in progress or upcoming            |
| `calendar`             | object  | The addresses of the page's maintenance calendar                     |
| `updated_at`           | string  | When the page was rendered, as an ISO 8601 date                      |
| `home_url`             | string  | The address of Uptime's home page                                    |
| `labels`               | object  | The built-in page's copy in the visitor's language                   |

Objects, and each item of an array, hold these fields:

- `page`: `name`, `title`, `description`, `logo_url`, `url`
- `monitors`: `id`, `kind`, `name`, `status`, `status_label`, `uptime`, `history`
- `cron_jobs`: `id`, `name`, `status`, `status_label`, `schedule`, `last_ping_at`, `last_ping_label`
- `incidents`: `name`, `status`, `status_label`, `since`
- `maintenance`: `id`, `name`, `starts_at`, `ends_at`, `in_progress`, `when`, `affects`, `affects_label`, `calendar_url`
- `calendar`: `feed_url`, `webcal_url`, `google_url`
- `labels`: `maintenance_title`, `maintenance_none`, `maintenance_in_progress`, `add_to_calendar`, `subscribe`, `subscribe_calendar`, `subscribe_google`, `feed_url`, `empty`, `cron_jobs_title`, `schedule`, `last_ping`, `dns_coverage`, `last_updated`, `powered_by`

A status is one of `operational`, `degraded`, `down` or `unknown`. Every `*_label` field and every entry of `labels` is already translated into the visitor's language, so a theme built on them reads correctly for everyone.

Every standard Liquid filter is available, such as `upcase`, `date`, `truncate` and `where`.

## Elements

Four elements draw the built-in status pieces. Write them like HTML tags, with a closing tag:

| Element           | Attribute | What it draws                                            |
| ----------------- | --------- | -------------------------------------------------------- |
| `<uptime-bar>`    | `history` | The 90-day bar for a service's history                   |
| `<status-badge>`  | `status`  | A status pill; text inside it replaces the status label  |
| `<status-icon>`   | `status`  | The colored icon for a status                            |
| `<status-banner>` | `status`  | The overall banner; text inside it replaces the headline |

```text
<status-icon status={{ monitor.status }}></status-icon>
<status-badge status={{ monitor.status }}></status-badge>
<uptime-bar history={{ monitor.history }}></uptime-bar>
<status-badge status="degraded">Under maintenance</status-badge>
```

## Saving checks the theme

Saving reads every template, checks each variable, element, filter and partial it uses, and renders it once with sample data. When something is wrong, nothing is saved and each problem names the template, line and column to fix.

On every visit a theme runs within fixed limits: 50,000 steps, 100,000 assigned characters, 512,000 characters of output and 25 levels of nested partials and blocks. A theme that reaches a limit while a visitor loads the page shows the built-in design instead.

## What the page keeps out

Text from your monitors and settings always shows as text. The published page leaves out:

- These elements: `<applet>`, `<base>`, `<button>`, `<embed>`, `<form>`, `<frame>`, `<frameset>`, `<iframe>`, `<input>`, `<link>`, `<math>`, `<meta>`, `<noscript>`, `<object>`, `<portal>`, `<script>`, `<select>`, `<svg>`, `<template>` and `<textarea>`.
- Event handler attributes such as `onclick`.
- Links and images whose address uses a scheme other than `http`, `https`, `mailto`, `tel` or `webcal`. Relative addresses work.

Images load from any `https:` address, so your logo and other artwork can live on your own site.

## Edit a theme with an agent

An AI agent connected to Uptime's MCP server at `/mcp` can edit a theme for you. Give its [API key](/docs/team/api-keys) the `mcp` scope plus `status-pages:read` to read a theme, and `status-pages:write` to save one. The agent:

1. Calls `get_status_page_theme_reference` for the variables, elements and limits on this page.
2. Calls `get_status_page_theme` for the current layout and partials.
3. Calls `update_status_page_theme` with the whole theme. Saving checks it exactly as the editor does, and a refused theme comes back with each problem's template, line and column for the agent to fix.
