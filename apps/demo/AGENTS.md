# demo Agents Guidelines

A public job board built for a conference talk. Every file is read off a projector, so the
shortest correct version of a thing wins over the clever one.

## Rules

- MUST keep a module short enough to project: a file that no longer fits on a slide is a
  file to split, not to shrink by removing its comments
- MUST prefer the obvious implementation, so a reader following along in a room has the
  whole mechanism in front of them
- MUST reach for an in-memory adapter wherever a contract has one — mail, cache, and the
  job queue — because the app runs from a laptop with no network behind it
- MUST keep every interaction on HTML the browser already implements: `<dialog>` with
  `commandfor` and `command`, plain forms, and links that go somewhere on their own
- MUST keep the client bundle to `bootstrap/browser.ts`: the runtime that loads a position's
  detail as its dialog opens, and the few lines that open the dialog from its link. It imports
  `remix/component` and nothing else, since whatever it imports ships; `@sdxc/ui`,
  `@sdxc/markdown` and `@sdxc/i18n` stay on the server, and a page with nothing to load
  links no script
- MUST build every view out of `@sdxc/ui` components, styling through their own
  `variant`/`color`/`size` props and reaching for `@sdxc/u` mixins only for layout no
  component owns
- MUST put every user-facing string in `resources/locales/`, both languages, and read it
  through `ctx.intl.t`
- MUST write the router's global middleware inline in `createRouter({ middleware: [...] })` and
  type a controller's context as `AppContext` from `app/initializers/router.tsx`, never a
  `Middleware[]` variable, which erases what each middleware publishes
- MUST keep models free of request concerns: a model callback never reads the language or the
  translator, so wording a message, and enqueueing the job that sends it in the visitor's
  language, stays in the controller or the MCP tool
- MUST keep the D1 binding and `database/migrations/` real, so `sdxc run db migrate`
  is what creates the board's table

## Reference Files

| Concern                       | File                             |
| ----------------------------- | -------------------------------- |
| Worker entry point            | `bootstrap/worker.ts`            |
| Router assembly, `AppContext` | `app/initializers/router.tsx`    |
| MCP server                    | `app/initializers/mcp.ts`        |
| Job dispatcher and its queue  | `app/initializers/dispatcher.ts` |
| Command line (`sdxc run`)     | `app/initializers/cli.ts`        |
| In-memory adapters            | `app/initializers/`              |
| Asset resolver (manifest)     | `app/initializers/assets.ts`     |
| Models and their registry     | `app/models/`                    |
| Test factories                | `database/factories/`            |
| Palette the theme derives     | `resources/css/colors.css`       |
| Router-level tests            | `app/test/router.ts`             |
