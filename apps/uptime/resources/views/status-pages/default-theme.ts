/**
 * The theme a status page's editor starts from: the built-in design written as Liquid, with
 * the same sections, copy and status components, so a team edits a working page instead of
 * a blank one. Colors read the app's theme variables, so it follows light and dark mode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StatusPageThemeSource } from "~/database/schema";

/** The default `layout` template. */
const LAYOUT = `<style>
  .sp { max-width: 640px; margin: 0 auto; padding: 40px 20px; }
  .sp-header { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; margin-bottom: 32px; }
  .sp-logo { margin-bottom: 12px; }
  .sp-title { margin: 0 0 4px; font-size: 1.875rem; font-weight: 700; }
  .sp-title a { color: var(--ui-neutral-fg-emphasis); text-decoration: none; }
  .sp-muted { margin: 0; font-size: 0.8125rem; color: var(--ui-neutral-fg-muted); }
  .sp-section { display: flex; flex-direction: column; gap: 8px; margin-bottom: 24px; }
  .sp-section h2 { margin: 0; font-size: 1.125rem; font-weight: 600; }
  .sp-card { display: flex; flex-direction: column; gap: 8px; padding: 16px; margin-bottom: 12px; border: 1px solid var(--ui-neutral-border); border-radius: 8px; background: #ffffff; }
  .sp-row { display: flex; align-items: center; gap: 12px; }
  .sp-link { color: var(--ui-brand-fg); text-decoration: none; }
  .sp-link:hover { text-decoration: underline; }
  @media (prefers-color-scheme: dark) { .sp-card { background: var(--ui-neutral-bg-tint); } }
</style>
<main class="sp">
  <header class="sp-header">
    {% if page.logo_url %}
      <img class="sp-logo" src="{{ page.logo_url }}" alt="{{ page.name }}" width="64" height="64">
    {% endif %}
    <h1 class="sp-title"><a href="{{ page.url }}">{{ page.title }}</a></h1>
    {% if page.description %}<p class="sp-muted">{{ page.description }}</p>{% endif %}
  </header>

  {% if show_overall_status %}<status-banner status={{ overall_status }}></status-banner>{% endif %}

  <section class="sp-section">
    <h2>{{ labels.maintenance_title }}</h2>
    {% for window in maintenance %}
      {% render 'maintenance-window', window: window %}
    {% else %}
      <p class="sp-muted">{{ labels.maintenance_none }}</p>
    {% endfor %}
    <p class="sp-muted">
      {{ labels.subscribe }}
      <a class="sp-link" href="{{ calendar.webcal_url }}">{{ labels.subscribe_calendar }}</a> ·
      <a class="sp-link" href="{{ calendar.google_url }}" target="_blank" rel="noopener noreferrer">{{ labels.subscribe_google }}</a> ·
      <a class="sp-link" href="{{ calendar.feed_url }}">{{ labels.feed_url }}</a>
    </p>
  </section>

  {% if monitors.size == 0 and cron_jobs.size == 0 %}
    <p class="sp-muted">{{ labels.empty }}</p>
  {% else %}
    {% for monitor in monitors %}{% render 'service', monitor: monitor %}{% endfor %}
    {% if cron_jobs.size > 0 %}
      {% if monitors.size > 0 %}<h2>{{ labels.cron_jobs_title }}</h2>{% endif %}
      {% for job in cron_jobs %}{% render 'cron-job', job: job %}{% endfor %}
    {% endif %}
  {% endif %}

  <p class="sp-muted">
    {{ labels.last_updated }} ·
    <a class="sp-link" href="{{ home_url }}">{{ labels.powered_by }}</a>
  </p>
</main>
`;

/** One monitor's card: its status, name and uptime bar. */
const SERVICE = `<div class="sp-card">
  <div class="sp-row">
    <status-icon status={{ monitor.status }}></status-icon>
    <strong>{{ monitor.name }}</strong>
    <status-badge status={{ monitor.status }}></status-badge>
  </div>
  {% if monitor.kind == "dns" %}<p class="sp-muted">{{ labels.dns_coverage }}</p>{% endif %}
  <uptime-bar history={{ monitor.history }}></uptime-bar>
</div>
`;

/** One cron job's card: its status, schedule and last ping. */
const CRON_JOB = `<div class="sp-card">
  <div class="sp-row">
    <status-icon status={{ job.status }}></status-icon>
    <strong>{{ job.name }}</strong>
    <status-badge status={{ job.status }}></status-badge>
  </div>
  <p class="sp-muted">{{ labels.schedule }}: <code>{{ job.schedule }}</code></p>
  <p class="sp-muted">{{ labels.last_ping }}: {{ job.last_ping_label }}</p>
</div>
`;

/** One published maintenance window with its calendar download. */
const MAINTENANCE_WINDOW = `<div class="sp-card">
  <div class="sp-row">
    <strong>{{ window.name }}</strong>
    {% if window.in_progress %}<status-badge status="degraded">{{ labels.maintenance_in_progress }}</status-badge>{% endif %}
  </div>
  <p class="sp-muted">{{ window.when }}</p>
  {% if window.affects_label != "" %}<p class="sp-muted">{{ window.affects_label }}</p>{% endif %}
  <a class="sp-link sp-muted" href="{{ window.calendar_url }}" download="maintenance.ics">{{ labels.add_to_calendar }}</a>
</div>
`;

/** The source a new theme starts from. */
export const DEFAULT_THEME_SOURCE: StatusPageThemeSource = {
	layout: LAYOUT,
	partials: {
		service: SERVICE,
		"cron-job": CRON_JOB,
		"maintenance-window": MAINTENANCE_WINDOW,
	},
};
