# Status Pages

## Purpose

Status pages provide a public or controlled-facing view of service health so users can check system status without contacting the team directly.

## What Users Configure

- Name
- Slug
- Title
- Description
- Logo
- Public or private visibility
- Whether to show an overall status banner
- Which services are included on the page
- The order of included services
- An optional Liquid theme: a `layout` template and named partials

## How It Works

1. The user creates a status page.
2. The user selects which monitored services appear on that page.
3. The page computes an overall status from the included items.
4. Visitors can open the page by its slug when the page is public.

## Supported Content

The feature is centered on showing:

- HTTP monitors
- DNS monitors
- TCP monitors
- Cron job monitors

SSL monitors are not attachable: the underlying `ssl_monitors` table has no rows in
production (SSL status is tracked inline on `monitors` instead — see
`docs/ssl-monitoring.md`), so a picker for it would always be empty.

## Page-Level Status Model

- `operational`
- `degraded`
- `down`

Included services contribute their own states to the overall page status.

## Service Presentation Rules

- HTTP monitors should display their current status and recent history.
- Cron jobs should display their current state, schedule, and last successful activity.
- Empty status pages should still exist and render a clear empty state.

## Visibility Model

- `public`: visitors can view the page directly by slug
- `private`: the page exists for internal or controlled access only — it has no
  public route at all; `/status/:slug` 404s for it. Management (viewing/editing its
  configuration) still happens through the team's admin pages.

## Visible Outputs

- Page title and description
- Logo
- Optional overall status banner
- Included service list
- Status badges
- Last updated time
- Empty state when no services are attached

## Defaults and Limits

- Status pages are public by default.
- The overall status banner is enabled by default.
- If the user does not provide a title, the page name should be usable as the title.
- Slugs should be URL-safe and human-readable.

## Important Behavior Notes

- Status pages are communication features, not raw dashboards.
- They should present stable, understandable service names and states to end users.
- Curating attached services always replaces the full set for a page (delete then
  re-add in the submitted order) rather than diffing — there's no separate reorder
  action; resubmitting the form is how reordering happens.
- The overall status is majority-based: it only reads "down" when more than half of
  the attached, non-unknown services are down or degraded, and "degraded" when any
  are — not "any failure means the whole page is down."

## Themes

- A theme is stored on the page as its source (`theme_source`, JSON of `layout` and
  `partials`) and as the templates `@sdxc/liquid` parsed from it (`theme_templates`), so a
  public request evaluates without parsing. `theme_enabled` decides which design renders;
  turning it off keeps the theme.
- Saving runs `Liquid.parse` and the `check` plugin on every template (unknown filters,
  partials, tags and literal component attributes), then a trial render with sample data
  under the same limits a request uses. Any problem refuses the whole save and lists each one
  with its template, line and column.
- A request evaluates the stored layout with the page's data (`app/services/status-page-theme-variables.ts`)
  under `THEME_LIMITS`, renders it with `toRemix` and the elements in
  `resources/views/status-pages/theme-components.tsx`, and drops scripts, frames, forms,
  event handlers and non-web links. A theme that fails while running falls back to the
  built-in design and logs `status_page.theme_failed`.
- The editor starts from `DEFAULT_THEME_SOURCE`, the built-in design written as Liquid.
- `app/services/status-page-theme-reference.ts` is the one list of what a theme can use:
  variables and their fields (typed against `ThemeVariables`, so a new variable fails to
  compile until it is listed), elements and their attributes, limits, filters and what the
  page strips. The editor's "Variables and elements" list, the
  `get_status_page_theme_reference` MCP tool and `resources/docs/concepts/status-page-themes.md`
  all read it; the docs page is held to it by `status-page-theme-reference.test.ts`.
- Agents edit a theme over MCP: `get_status_page_theme_reference`, `get_status_page_theme`
  (answers `DEFAULT_THEME_SOURCE` with `saved: false` when none is stored) and
  `update_status_page_theme`, which calls the same `compileTheme` the edit screen's save does
  and answers a refusal as a tool error whose text is JSON `{ saved: false, problems }`.
  Each problem carries a `code` (Liquid's stable code, or one of the theme's own shape codes)
  and a message translated from it by `liquidMessage`, in English over MCP.
  The read tools need `status-pages:read`, the save `status-pages:write`.
- `/status/:slug` is the one page that enforces the Content Security Policy
  (`Content-Security-Policy`); every other HTML response sends it as
  `Content-Security-Policy-Report-Only`. The choice is made per request in the global
  `csp()` of `app/initializers/router.tsx`, so a page carries exactly one of the two.
