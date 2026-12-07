# ADR-218: `@sdxc/desktop` resolves native labels from message keys at build time

## Status

**Accepted** - 2026-12-07

## Background

A `@sdxc/desktop` app's pages translate through `@sdxc/i18n`, but every label macOS shows
outside a page came from English text in `defineApp()`: menu titles and commands, the Settings
window, widget names, the Services entry, Shortcuts actions and phrases, file type names and the
`NS*UsageDescription` permission prompts. The host also hardcoded English for its own standard
menus (File, Edit, Quit…) and alert buttons. A Spanish Mac saw Spanish pages inside English
chrome, and relabelling commands at run time covered only the menu commands, after launch.

## Decision

A config declares its languages with `localize(source, { en, es })` and writes each label as
`labels.t(key)`, typed by the source messages. `t` answers the key itself, so the config's
JSON carries keys and the messages; the build resolves them, and Swift never sees a key.

At build time `sdxc-desktop build`:

- resolves every label position in the config in every language, formatting each message as
  MessageFormat 2 with `$app` as the only value (`{app}` for Siri phrases);
- fails before compiling on a label that is no source key (text written in place of `t()`), a key
  a language lacks, or a message that needs another value;
- writes `<lang>.lproj/app.json` per language in place of the root `app.json`, so `Bundle` hands
  the host the system language's config with no lookups in Swift;
- writes the tables macOS itself reads by source text: `InfoPlist.strings` (usage descriptions,
  document type names), `ServicesMenu.strings`, `Localizable.strings` (App Intents titles and
  parameters) and `AppShortcuts.strings` (phrases), plus the widget extension's
  `Localizable.strings`, failing when one source text would need two translations;
- writes `DesktopHost.strings`, the host's own menu and alert text, which the package translates
  for `en` and `es` and an app supplies for any other language through `localize()`'s `host`.

`Info.plist` names the source as `CFBundleDevelopmentRegion` and the languages as
`CFBundleLocalizations`, so a Mac in an unshipped language falls back to the source.

## Consequences

- Native labels follow the system language the same way pages do, from launch, with no run-time
  relabelling; an app with no `localization` builds exactly as before.
- A missing translation fails the build, and `localizeConfig()` from `@sdxc/desktop/test` lets an
  app fail a test on it first.
- Messages used as labels are plain text: plurals and values other than `$app` are refused.
- Each new language needs host text: shipped for `en` and `es`, supplied by the app otherwise.
