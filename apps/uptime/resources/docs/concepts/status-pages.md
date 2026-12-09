---
title: Status Pages
description: Create public status pages to communicate service health to your users and stakeholders.
section:
  title: Concepts
  order: 4
order: 8
lastUpdated: 2026-12-09
next: ["/docs/guides/publish-a-status-page", "/docs/concepts/status-page-themes"]
---

Status pages provide a single place where users, customers, and stakeholders can check whether your systems are operational without contacting support.

## Why Status Pages Matter

Status pages serve as a communication bridge between your team and everyone who depends on your services.

### Transparency with Customers

When something goes wrong, customers want to know. A status page gives them immediate answers without searching through social media or waiting on hold. This transparency builds confidence that you're aware of issues and actively working on them.

### Reduce Support Tickets During Outages

Without a status page, every user who encounters an issue will contact support asking "is it just me?" With a status page, they can self-serve that answer. During major incidents, this can reduce support volume dramatically.

### Build Trust

Publishing your uptime publicly demonstrates confidence in your service reliability. When customers see a track record of high availability, they trust that you take reliability seriously. Even when incidents occur, transparent communication builds more trust than silence.

### Keep Stakeholders Informed

Status pages aren't just for external customers. Internal teams, partners, and executives can all benefit from a quick way to check service health without pinging the on-call engineer.

## Configuration Options

When creating a status page, you can customize it to match your brand and control exactly what information is displayed.

### Name and Slug

The **name** is the internal identifier for your status page, used in the Uptime dashboard to help you manage multiple status pages.

The **slug** determines the URL path where your status page is accessible. For example, a slug of `platform` would be available at `/status/platform`. Choose a slug that's short, memorable, and relevant to the audience.

### Title and Description

The **title** appears at the top of your status page and should clearly identify what the page represents. For example, "Acme Platform Status" or "Developer API Status".

The **description** provides additional context below the title. Use it to explain what services are covered, link to additional resources, or provide contact information for urgent issues.

### Custom Logo

Paste the address of your company or product logo in <ui>Logo URL</ui> to brand the status page. A recognizable logo helps users confirm they're on the official status page and not a phishing attempt.

### Public or Private Visibility

**Public** status pages are accessible to anyone with the URL. No authentication required. This is the default.

A page with <ui>Public</ui> turned off is **not reachable by anyone**, your team included: its address answers "Status Page Not Found". Use it to prepare a page before launch, or to take one offline without deleting it.

### Overall Status Indicator

When <ui>Show Overall Status</ui> is on, the status page displays a banner at the top summarising every service on it:

- **All Systems Operational** — Every service is operational
- **Partial System Outage** — At least one service is down or degraded
- **Major System Outage** — More than half of the services are down or degraded

Services that haven't been checked yet don't count toward the banner.

### Select Monitors to Display

Choose the monitors that appear on the status page in <ui>Monitors to Include</ui>. HTTP, DNS, TCP and flow monitors share one list. Each selected monitor shows its name, its current status (Operational, Degraded or Down) and a 90-day uptime bar.

Not every monitor needs to be on your status page. Include only the services relevant to your status page's audience.

### Select Cron Jobs to Display

Choose the cron jobs that appear on the status page in <ui>Cron Jobs to Include</ui>. They're listed under **Scheduled Jobs** with their current status, schedule and last ping.

This helps users understand whether background processes like data syncs or scheduled reports are running on schedule.

### Theme

A theme makes the page follow your brand. Click <ui>Edit Theme</ui> under <ui>Theme</ui> on a status page's edit screen to rewrite the public page in [Liquid](https://shopify.github.io/liquid/), the template language Shopify and Jekyll use, with your own markup, fonts and colors. The editor starts from the built-in design, so you change only what you need, and previews the unsaved theme with the page's real data. Turn on <ui>Use on public page</ui> and save to publish it; turn it off to go back to the built-in design, keeping your theme for later.

A theme is a <ui>Layout</ui> plus any number of partials, which the layout renders by name:

```text
{% for monitor in monitors %}
  {% render 'service', monitor: monitor %}
{% endfor %}
```

Templates read the page (`page.title`, `page.description`, `page.logo_url`), the overall status, every service with its status and history, open incidents, published maintenance and the built-in copy in each visitor's language. Four elements draw the built-in status pieces: `<uptime-bar history={{ monitor.history }}>`, `<status-badge status={{ monitor.status }}>`, `<status-icon>` and `<status-banner>`. [Status Page Themes](/docs/concepts/status-page-themes) lists every variable, element and limit, and how an agent edits a theme over MCP.

Saving checks every template and renders it once with sample data. When something is wrong, nothing is saved and each problem names the template, line and column to fix. Text from your monitors and settings always shows as text, and scripts, embedded frames and forms are left out of the published page.

## Maintenance Window Integration

A maintenance window with <ui>Show on status page</ui> enabled appears on every status page that shows a service it covers. A window for all monitors appears on every status page.

The page lists each window that is in progress or upcoming, with its name, its time in UTC and the services it affects, plus an "Add to calendar" link for that one window.

Every status page also publishes a maintenance calendar at `/status/<slug>/maintenance.ics`. Readers can subscribe from the page with their calendar app or Google Calendar, and their calendar follows along when you move a window, end it early or delete it.

The same calendar is published as [JSCalendar](https://www.rfc-editor.org/rfc/rfc8984) JSON at `/status/<slug>/maintenance.json`, for tools that read JSON rather than iCalendar. Each format's response links to the other with a `Link: <…>; rel="alternate"` header.

This helps users distinguish between "something is broken" and "something is intentionally being worked on."

## Best Practices

### Only Show Customer-Facing Services

Your status page audience doesn't need to know about every internal service. Focus on:

- Services customers directly interact with (website, API, mobile app)
- Services that affect customer experience (payment processing, authentication)
- Background services customers depend on (email delivery, notifications)

Skip internal tools, development environments, and infrastructure components that don't directly impact users.

### Use Clear, Friendly Names

Customers don't know your internal service names. Translate technical names into user-friendly descriptions:

| Internal Name            | Status Page Name       |
| ------------------------ | ---------------------- |
| `api-gateway-prod`       | API                    |
| `auth-service-v2`        | Login & Authentication |
| `stripe-webhook-handler` | Payment Processing     |
| `sendgrid-relay`         | Email Delivery         |

### Brand the Page

A branded status page looks professional and helps users trust that they're viewing official information. Even a simple company logo makes a significant difference; a [theme](/docs/concepts/status-page-themes) in your fonts and colors makes the page read as part of your product.

### Keep Public for Transparency

Keep your status page public. The benefits of transparency outweigh the minor risk of competitors seeing your uptime metrics. Most successful companies proudly publish their status pages.

### Create Separate Status Pages for Different Audiences

Consider creating multiple status pages for different use cases:

- **Customer status page** — Public, shows services end-users interact with
- **Developer status page** — Public, shows API endpoints, webhooks, and developer tools
- **Partner status page** — Shows services specific partners depend on

This ensures each audience sees relevant information without noise from services they don't use.
