# @sdxc/ui

Styled, accessible `remix/component` components rendered as server HTML.

## Installation

```bash
npm add @sdxc/ui
```

Components render through `remix`, draw their glyphs from
[`@sdxc/icons`](https://www.npmjs.com/package/@sdxc/icons), and build on
[`@sdxc/u`](https://www.npmjs.com/package/@sdxc/u); all three install alongside this package.

## Usage

### Render a component

Every component takes a `Handle<Props>` and renders through JSX. Props such as `color` become
`data-*` attributes that the component's own `css()` styles key off, so this is static HTML with no
client JavaScript:

```tsx
import type { Handle } from "remix/component";

import { Badge } from "@sdxc/ui";

export function OrderStatus(handle: Handle<{ paid: boolean }>) {
	return () => (
		<Badge color={handle.props.paid ? "success" : "warning"}>
			{handle.props.paid ? "Paid" : "Pending"}
		</Badge>
	);
}
```

The package ships no copy: every visible and accessible string is a prop or child you supply.

### Load the stylesheets

Import the reset and the theme ahead of your own styles, then define the five palette scales
(`brand`, `neutral`, `danger`, `warning`, `success`, each `50` through `950`) the theme derives
every `--ui-*` variable from:

```css
@import "@sdxc/ui/reset.css";
@import "@sdxc/ui/theme.css";

:root {
	--ui-color-brand-50: oklch(0.97 0.02 250);
	--ui-color-brand-500: oklch(0.6 0.18 250);
	--ui-color-brand-950: oklch(0.22 0.08 250);
}
```

`reset.css` declares `@layer base, rmx;`, so component styles always win over it. `theme.css` is light
on `:root`, dark under a `.dark` class on `<html>`, and follows `prefers-color-scheme` under `.system`.

### Open a dialog with a plain button

Overlays ride native `<dialog>`, the Popover API and
[Invoker Commands](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API), so a
trigger is an ordinary button and the page tracks no open state:

```tsx
import { Button, Dialog } from "@sdxc/ui";

<Button commandfor="invite" command="show-modal">
	Invite
</Button>
<Dialog id="invite">
	<Dialog.Header>
		<Dialog.Title>Invite a teammate</Dialog.Title>
	</Dialog.Header>
	<Dialog.Footer>
		<Dialog.Close>Close</Dialog.Close>
	</Dialog.Footer>
</Dialog>;
```

### Add behavior with a mixin

Components never hydrate. Interactivity comes from a mixin applied through `mix` inside your own
`clientEntry` island, often paired with a headless behavior class that holds the state:

```tsx
import type { Handle } from "remix/component";

import { Command } from "@sdxc/ui";
import { FilterModel } from "@sdxc/ui/behaviors";
import { commandFilter, commandKeys } from "@sdxc/ui/mixins";
import { clientEntry } from "remix/component";

export default clientEntry(
	"/components/search-palette.tsx#default",
	function SearchPalette(handle: Handle<{ pages: Array<{ id: string; title: string }> }>) {
		let model = new FilterModel();

		return () => (
			<Command mix={[commandFilter(model), commandKeys(model)]}>
				<Command.Input placeholder="Search pages" />
				<Command.List>
					{handle.props.pages.map((page) => (
						<Command.Item key={page.id} value={page.title}>
							<a href={`/pages/${page.id}`}>{page.title}</a>
						</Command.Item>
					))}
				</Command.List>
				<Command.Empty>No results</Command.Empty>
			</Command>
		);
	},
);
```

A page that sticks to baseline behavior ships no library JavaScript at all.

## API

| Import                 | Contains                                                                          |
| ---------------------- | --------------------------------------------------------------------------------- |
| `@sdxc/ui`             | The general components, usable on any page, and their parts.                      |
| `@sdxc/ui/<name>`      | One general component, by its file name: `@sdxc/ui/youtube-embed`.                |
| `@sdxc/ui/landing`     | Landing bands, composition craft and animated visuals.                            |
| `@sdxc/ui/docs`        | The docs shell, navigation and content blocks.                                    |
| `@sdxc/ui/chat`        | The message log, turns, bubbles, markers and attachments.                         |
| `@sdxc/ui/color`       | Colour fields, pickers, sliders, swatches, area and wheel.                        |
| `@sdxc/ui/app`         | Dashboard and workspace components: charts, tables, lists, toasts.                |
| `@sdxc/ui/video`       | A video player, plus the cards, shelves and episode lists a library browses with. |
| `@sdxc/ui/audio`       | A music app's track table, tiles, player bar, queue and the queue helpers.        |
| `@sdxc/ui/<ns>/<name>` | One namespace component, by its file name: `@sdxc/ui/docs/steps`.                 |
| `@sdxc/ui/mixins`      | Opt-in DOM behaviors applied through `mix`.                                       |
| `@sdxc/ui/behaviors`   | Headless state classes built on `TypedEventTarget`.                               |
| `@sdxc/ui/animations`  | CSS-only motion factories and the `durations`/`easings` tokens.                   |
| `@sdxc/ui/styles`      | Style recipes composed inside a `mix` array.                                      |
| `@sdxc/ui/utils`       | Framework-free color, chart, geometry, key and DOM helpers; types.                |
| `@sdxc/ui/reset.css`   | The base reset in `@layer base`.                                                  |
| `@sdxc/ui/theme.css`   | The `--ui-*` semantic variables and the `--ui-chart-1`…`8` palette.               |

A namespace builds on the general components and never on another namespace, and exports the
mixins, behaviors and styles only its components use; the shared helper subpaths hold the rest.
Every export carries JSDoc, so the editor shows each full signature.

### Component contract

- A component's props type lives on its namespace (`Button.Props`, `Dialog.TitleProps`), and
  compound parts hang off the root (`Dialog.Header`, `Chart.Legend.Item`).
- `color` takes a `SemanticColor`: `"brand"`, `"neutral"`, `"success"`, `"warning"` or `"danger"`.
- `mix` styles the host. A wrapper rendering several elements also takes `parts`, one `mix` per
  named part.
- Every measurement reads `var(--ui-<component>-<property>, <default>)`, plus the shared
  `--ui-radius-*` scale, so one declaration retunes a component.
- Title slots (`Dialog.Title`, `Alert.Title`, `Heading`) render the heading level of the nearest
  `HeadingScope`.
- `prefers-reduced-motion`, `prefers-contrast: more` and `prefers-reduced-transparency` are handled
  by the animations and the theme.
- Small controls reach a pointer target of `--ui-target-size` (24px, 44px on coarse pointers).
- In development, a missing accessible name or id linkage (an icon-only `Button`, a `Dialog` without
  `id`, a `Command.Item` without `value`) logs a `console.warn`.

### Components: forms

- `Form` — a `<form>` taking `issues` from a `parseSafe` result; each field beneath reads its own
  errors by `name`.
- `Label`, `Description`, `FieldError` — a caption, supporting copy for `aria-describedby`, and a
  validation message.
- `Input`, `TextArea` — native text controls; the area grows with `field-sizing: content`.
- `TextField`, `DateField`, `TimeField` — an input from native attributes, wired to the `.Label`,
  `.Description` and `.Error` parts you write (plus `TextField.Prefix`/`.Suffix`, and
  `TextField.Reveal`, the show-password button).
- `NumberField`, `OtpField` — a number input with step buttons, and a one-time-code field.
- `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch` — native checked-state controls and their
  groupings.
- `ToggleButton`, `ToggleButtonGroup` — a button carrying `aria-pressed`, and a row or column of
  them.
- `Slider`, `Meter`, `ProgressBar` — a range input with a fill and `<output>`, and styled `<meter>`
  and `<progress>` (indeterminate when `value` is unset).
- `SegmentedMeter` — an ARIA meter drawn as a row of `segments` filled up to `value` (`min`, `max`),
  on a `linear` or `sqrt` `scale` that keeps small values visible; restyled through
  `--ui-segmented-meter-*`.
- `Select`, `ComboBox`, `SearchField` — a native `<select>` with customizable-select styling, a
  text input with a `<datalist>`, and a `<search>` landmark.
- `CharacterCount` — island: a ring and the characters left for a limited field; load
  `@sdxc/ui/character-count`, and check `countCharacters()` on the server.
- `Autocomplete` — a text field over a styled, filtered `.List` (`items` and a render function drawing
  each `.Option`, beside a `.Heading` and an `.Empty`), with a native `<datalist>` without script; load `@sdxc/ui/autocomplete` for its island.

### Components: overlays and menus

- `Dialog`, `AlertDialog` — modals on `<dialog>`; the alert variant ignores light dismiss.
- `Modal`, `Drawer`, `Sheet` — `Dialog` presets: pop-in, edge-docked, and a fixed side column.
- `DialogDismiss` — island closing its dialog on a backdrop press or a followed link; load `@sdxc/ui/dialog-dismiss` in the browser entry.
- `Confirm` — a confirmation dialog from parts (`.Header`, `.Title`, `.Description`, `.Phrase`, `.Footer`, `.Cancel`, `.Action`); inside `.Form` its action submits a real form.
- `Lightbox` — a full-screen photo viewer on `<dialog>` over `items`, a render function drawing each `.Slide`
  (`.Image` or `.Art`, `.Caption`): scroll-snap slides with id links, opened by
  `Lightbox.Trigger` at an `index`; load `@sdxc/ui/lightbox` for arrow keys and opening at a photo.
- `Popover`, `Tooltip`, `HoverCard` — an anchored popover, a label shown on hover or focus of the
  preceding sibling, and a detail panel shown on hover or focus within.
- `Menu`, `NavigationMenu` — popover menus, and a row of navigation panels.
- `Command` — a searchable list of actions with `.Input`, `.List`, `.Item` and `.Empty`.
- `OverlayArrow` — a pointer from a floating surface back to its trigger.

### Components: navigation and lists

- `Button` — `color`, `variant`, `size`, and `isPending` to show a rotating spinner at the same size.
- `CtaGroup` — a wrapping row of actions; its `size` reaches every `Button` and `LinkButton` in it,
  and `stack="phone"` stacks them on a phone.
- `Link`, `NavLink`, `LinkButton` — an inline anchor, a navigation link, and a link styled as a
  button.
- `Tabs` — tabs driven by routing: the `.Tab` pointing at the current page is selected.
- `SectionBar` — a sticky row of `.Link` chips (with a `.Count`) linking to a long page's sections; the
  chip of the section being read follows the scroll (island `@sdxc/ui/section-bar`).
- `StepIndicator` — numbered steps of a flow spread over several pages; done steps link back.
- `Breadcrumbs`, `Pagination`, `Sidebar` — a trail of parents (ending on an unlinked
  `Breadcrumbs.Current`), a pager landmark, and an app shell
  rail whose collapse rides a checkbox's `:checked`; menu rows and badges restyle through
  `--ui-sidebar-link-*` and `--ui-sidebar-badge-*`.
- `FilterLinks` — a row of `.Link` filters (each with an optional `.Count`, `current` marking
  `aria-current="page"`) narrowing one list;
  it scrolls sideways on a narrow screen, or wraps with `wrap`, restyled through `--ui-filter-links-*`
  (a negative `--ui-filter-links-link-overlap` joins bordered links into one line).
- `Pager` — `.Previous` and `.Next` links (holding text or a `.Caption` over a `.Label`) at a row's
  two ends with arrows, and a `.Status` such as "Page 2 of 5" between them; a missing side leaves its
  end empty. `layout` `auto` (default) stacks the links full width under 30rem of its own width,
  `row` and `stack` fix one; restyled through `--ui-pager-*`.
- `Disclosure`, `Accordion` — `<details>` sections, alone or stacked.
- `ListBox` — selectable rows sharing one native grouping name.
- `SelectionIndicator`, `SentinelRow` — a selection marker, and a muted row holding a loading or
  "load more" control.

### Components: feedback

- `Alert` — an inline status panel.
- `Badge`, `TagGroup` — a status pill, and a labeled set of removable pills.
- `Amount` — money from integer minor units and an ISO code, written by `@sdxc/money` in any locale, in a `<data>` element.
- `Spinner` — a busy indicator.
- `LabelChip` — a label pill in any colour whose text stays readable in both schemes.

### Components: layout and content

- `Card`, `Item`, `Group`, `Section`, `Separator` — panels, rows, groupings and dividers. Prefer
  `Feature` from `@sdxc/ui/landing` over `Card` for landing claim cells.
- `ImagePlaceholder`, `Avatar`, `Logo` — an image with fallback, and its round and rounded-square
  presets.
- `AspectRatio`, `ScrollArea`, `Carousel` — a ratio lock, a scroll region, and a scroll-snap slide
  set.
  `Carousel.Dots` and `Carousel.Count` show the position, and `CarouselSync`, placed inside the
  root, runs the arrows, dots and count without a page-written island.
- `Letterbox` — a frame that centres a fixed-ratio `.Surface` (16:9 unless `ratio` says otherwise)
  in any box, barring the sides it leaves empty; the surface is a size container, so content on it
  sized in `cqw`/`cqh` scales with it.
- `MediaGrid` — square photo and video tiles as links, three to a row; an `.Item` can stand
  `tall` and holds a `.Picture`, a `.Badge` and an `.Overlay` shown on hover or focus.
- `YouTubeEmbed` — a lazy-loaded 16:9 YouTube player (`videoId`, `start?`, `title`) served from
  `www.youtube-nocookie.com`, which the page's `frame-src` has to allow.
- `Text`, `Header`, `Keyboard`, `Typeset` — muted copy, a section label, a `<kbd>`, and typography
  for rendered markup. `Typeset` sets the body at 18px (`docs`), 20px (`reading`) or 15px (`chat`).
- `Highlight` — `{ text, match }` segments rendered with each match in a `<mark>`.
- `SpecimenLabel` — a museum label for an object in a collection: `.Number` led by a square of the
  `tone`'s colour (or `--ui-specimen-label-key`), `.Title`, `.Meta` and an italic `.Note`.
- `RankedList` — a numbered `<ol>` of things ranked by a figure (most read posts, top pages): each
  `.Item` draws its rank from the list counter, then a `.Label` (`href` for a link) that wraps and a
  `.Value` held to the end in tabular numerals; `numbered={false}` drops the ranks.
- `HeadingScope`, `Heading` — a heading-depth scope, and the `<h1>`–`<h6>` that reads it.
  `Heading` accepts `size="display" | "chapter"` for landing type recipes.
- `SharedElement` — a host with a stable view-transition name across page loads.
- `Calendar`, `RangeCalendar`, `DatePicker`, `DateRangePicker` — month grids for a day or a range,
  and popover pickers around them; `Calendar` without children renders `<input type="date">`.
- `RangeMonths` — consecutive month grids whose days are links the caller builds, for picking a
  stay's range or a single date without script; booked days are struck through and a range never
  crosses one, and `dayNote` returns each day's `.Note`.
- `Callout` — a static aside (`kind`: `note` | `tip` | `warning` | `danger`) named by its `.Title`.
- `CodeBlock` — code card headed by its language, or by a `.Header` holding a `.Title` (file icon by extension or "Terminal") and a `.Copy`, `highlight`/`add`/`remove` lines, `lineNumbers`, copy without prompts. Tokens read the `--highlight-*` properties of `@sdxc/highlight/styles.css` when the page loads it, and a built-in palette in the page's `color-scheme` otherwise.
- `CopyButton` — copies the text of the element `target` names and announces `copiedLabel`; the island `CodeBlock` hydrates (`@sdxc/ui/copy-button`).
- `AnchorHeading` — heading with an `id`, a `#` link on hover and focus, `--ui-docs-scroll-margin`, a `:target` flash.
- `TableOfContents` — "On this page" `rail` or sticky `bar`: a marker slides over every section on screen and reaches the last; island `@sdxc/ui/table-of-contents`.

### Landing (`@sdxc/ui/landing`)

Landing bands, composition craft and animated visuals. Every piece imports from
`@sdxc/ui/landing`, or on its own as `@sdxc/ui/landing/<name>`.

**Bands and primitives**

- `LandingSection` — landing band (`tone` incl. `brand` | `gradient`, `spacing`, `align`, `ruled`, `inset`, `variant="frame"`).
- `LandingHeader` — band or hero opening from parts (`.Eyebrow`, `.Title`, `.Subtitle`, `.Description`, `.Actions`, `.Release`, `.Note`, `.Proof`, `.Action`; `layout`: `stack` | `center` | `split`, `size`: `chapter` | `display`).
- `Split`, `Split.Copy`, `Split.Media` — two-column band content (`lean`, optional `checks`).
- `StatStrip` — numeric proof strip from parts (`.Item`, `.Figure`, `.Label`; `ruled` | `gap`).
- `LogoCloud` — adopter marks at `--ui-landing-logo-height` from parts (`.Label`, `.Marks`; `layout`, `muted`).
- `Feature`, `Feature.Grid` — claim cells in a grid of cards or a hairline mosaic (`variant`).

**Building blocks**

- `SiteHeader` — sticky bar from parts (`.Brand`, `.Nav`, `.Link`, `.Group`, `.Panel`, `.Actions`, `.Action`, `.Tools`, `.Sheet`) written once for the bar and the phone sheet (`variant`, `collapseAt`, `prefetch`). `.Tabs` adds colour-keyed section `.Tab`s (`color`, a `.TabKey`) under the bar that fill on hover and when current, folding on a phone into a disclosure (`.TabsSummary`) holding `.TabsSearch` and a grid of the tabs.
- `SiteFooter` — page footer from parts (`.Brand`, `.Columns`, `.Newsletter`, `.Bottom`, `.Wordmark`); link columns never leave a short last row.
- `LandingHero` — hero from parts (`.Header` taking `LandingHeader` parts, `.Media` with `variant="background"`, `.Backdrop`, `.Below`; `layout`: `stack` | `split`).
- `ProofStrip` — compact ruled band for `LogoCloud` and/or `StatStrip` children.
- `FeatureBand` — a `LandingHeader` over `.Body`, or `.Copy` beside `.Media` in the order written (`layout`: `split` | `grid` | `steps` | `stage` | `timeline`, `lean`).
- `PricingBand` — plan cards from parts (`.Plans`, `.Plan`, `.PlanHeader`, `.Name`, `.Price`, `.Period`, `.Description`, `.Action`); a `featured` plan inverts and leads on phones.
- `TestimonialBand` — quote cards from parts (`.Quotes`, `.Quote`, `.Logo`, `.Text`, `.Caption`, `.Avatar`, `.Name`, `.JobTitle`, `.Link`); `layout="carousel"`, `variant="featured"` quote.
- `FaqBand` — a `LandingHeader` over `.Questions`, one or two `Accordion` columns (`columns={1|2}`).
- `ClosingCta` — inverse/tinted close around a centered `LandingHeader`.
- `FlowDiagram` — animated run: a `trigger`, `steps` passing along a rail, then `.Outcome` and `.Footnote`.
- `SequenceDiagram` — animated exchange: `actors` on lifelines and `messages` travelling between them in order (`.Outcome`, `.Footnote`).
- `FanOutDiagram` — animated one-to-many: a `source` reaching every one of its `targets` (`direction="in"` for many-to-one; `.Outcome`, `.Footnote`).
- `EventTicker` — animated activity log: `rows` arriving newest first, a status that can flip with `flipTo` (`.Title`, `.Footnote`).
- `TypedTerminal` — animated terminal: input `lines` typing themselves out, then their output (`.Title`). `variant="code"` plays on the light code card.
- `DrawnChart` — animated figure: a `.Metric` counting up over a `bars` or `line` `series` that draws in (`.Footnote`).
- `ScrollScene`, `sceneMotion()` — a pinned stage that plays its parts' keyframes as the reader scrolls, in CSS.
- `CaseStudy` — one client project as a full-bleed scene from parts (`.Head`, `.Plate`, `.Title`, `.Facts`, `.Fact`, `.Figure`…).
- `AuthorBand` — portrait beside the author's copy from parts (`.Portrait`, `.Copy`, `.Byline`, `.Social`, `.Video`…).
- `ChangelogStrip` — dated releases on one hairline from parts (`.Header`, `.List`, `.Entry`, `.Link`, `.Date`…).
- `Curriculum` — course parts with lessons from parts (`.Parts`, `.Part`, `.Lessons`, `.Lesson expandable`, `.Row`, `.Body`…).
- `ContributorWall` — contributors as square tiles, ending on a `.More` tile counting the rest.
- `SponsorWall` — sponsor tiers in ruled grids, then backers, from parts (`.Tier`, `.Label`, `.Marks`, `.Individuals`, `.People`, `.Person`, `.Actions`).
- `PriceList` — a menu or price list from parts (`.Group`, `.Header`, `.Items`, `.Item`, `.Name`, `.Price`…), dotted leaders, as many columns as fit.
- `Countdown`, `countdownParts` — time left until a moment, server-rendered; `live` ticks it (island `@sdxc/ui/landing/countdown`).
- `EpisodePlayer` — native `<audio>` with chapter and transcript time links from parts (`.Header`, `.Audio`, `.Chapters`, `.Chapter`, `.Transcript`, `.Cue`…; island `@sdxc/ui/landing/episode-player`).
- `UsageEstimate` — a GET-form pricing calculator from parts (`.Form`, `.Submit`, `.Sheet`, `.Bill`, `.Table`, `.Line`, `.Total`…); `live` re-prices a bill frame as the reader types (island `@sdxc/ui/landing/usage-estimate`).

**Composition craft**

- `ProductFrame` — window/device chrome from parts (`.Chrome`, `.Lights`, `.Title`, `.Url`, `.Body`, `.Footer`, `.Backdrop`; `stage`, `shadow`); `.Body` `designWidth` + `fit` crop or scale a desktop composition on phones.
- `PhoneFrame`, `screenCorners` — ink phone bezel around a capture or live screen (`bezel`, or `--app-bezel`).
- `PhoneFan` — three phones (`.Start` / `.Front` / `.End`) fanned on a pausable bobbing stage.
- `CodeStage` / `TerminalPanel` — mono panel from parts (`.Header`, `.Title`, `.Actions`, `.Body`, or `.Tabs`/`.Tab` + `.Panels`/`.Panel`; `variant`, `language`, `lineNumbers`).
- `InstallTabs` — radio dialect strip from parts (`.Option`, `.Label`, `.Panel`, `.Command`; no JS).
- `TabbedStage` — tabs or a vertical rail controlling a media panel from parts (`.Item`, `.Tab`, `.Label`, `.Description`, `.Panel`; no JS).
- `SegmentedStage` — a segmented control over a media stage from parts (`.Item`, `.Label`, `.Panel`; no JS).
- `CheckList`, `CheckRow` — checked claims (`orientation`: `stacked` | `horizontal`).
- `IconWell` — landing glyph tile (`tone`: `quiet` | `brand`; `sm` | `md` | `lg`).
- `Bento`, `Bento.Cell`, `Bento.Media` — cards or a hairline mosaic in equal columns.
- `StepList` — numbered steps or a `timeline` from parts (`.Item`, `.Title`, `.Body`, `.Meta`, `.Media`).
- `AnnouncementChip`, `AccentText` — announcement label; marked phrase inside a headline (`color` | `swash` | `highlight`).
- `RotatingText` — a headline word cycling through `items`, each drawn by its render function, settling on the first.

### Docs (`@sdxc/ui/docs`)

The docs shell, navigation and content blocks. Islands load as `@sdxc/ui/docs/<name>`; map each
one the page uses in the browser entry.

- `DocsLayout` — docs shell from `toc` and `dock`: `.Header`, `.Shell` (`.Sidebar`, `.Content` with `.Bar`/`.Menu`/`.BarOutline` and `.Article`, `.Rail`/`.Outline`, `.Footer`), `.Drawer` (`.DrawerHeader`, `.DrawerTitle`, `.DrawerClose`, `.DrawerContent`).
- `DocsHub` — docs home: `.Header` (`.Intro`, `.Eyebrow`, `.Title`, `.Lead`, `.Search`, `.Topics`/`.Topic`), `.Block kind` (`start` | `sections` | `popular`) with `.BlockTitle`, `.List` and `.Card` parts.
- `DocsNotFound` — docs 404 body: `.Header` (`.Eyebrow`, `.Title`, `.Body`, `.Path`), `.Search` (pre-fill with `searchQueryFromPath`), `.Links`/`.LinksTitle`/`.List`/`.Link`.
- `Steps`, `Steps.Item`, `Steps.Title` — numbered procedure with CSS counters and a rail; each `.Title` is a heading with an optional `id`.
- `FileTree` — project layout: a `.Title` and a `.List` of `items` whose render function draws `.Directory` (`<details>`, nested through `childrenOf`), `.File` (per-type icon, `highlight` pill, comment as children) and `.More`.
- `UiLabel`, `UiPath` — a product control's name as a sans chip, and a click path of `UiLabel` children joined by `→`.
- `PlanNotice` — the one-sentence plan or role box under a help page's title.
- `CodeTabs` — `.List` of `.Tab`s over `.Panels` of `.Panel`s paired by `value`; `syncKey` switches every set together and `persist` (`cookie` | `local`) remembers it.
- `InstallCommand` — `packages` (and `dev`) spelled for npm, pnpm, yarn and bun in `CodeTabs` synced on `package-manager`; children title each block.
- `PropsTable` — `items` drawn as `.Row`s (name/type/default/required, description as children); `childrenOf` nests fields that expand in place, rows stack below 36rem.
- `CodeTabsSync` — the island `CodeTabs` hydrates (`@sdxc/ui/docs/code-tabs-sync`).
- `DocsPageHeader` — `.Crumbs`/`.Crumb`, `.Title` (`<h1>`), `.Description`, and a `.Meta` row with `.Updated` and page actions.
- `DocsFooter` — closing `.Content` over a `.Meta` row of `.Legal` and `.Links`/`.Link`; write it in `DocsLayout.Footer`.
- `PageActions` — "Copy page" split button: `.Copy` (the island `@sdxc/ui/docs/page-actions`), `.More`, `.Menu` of `.Link`s (`.LinkText`, `.LinkTitle`, `.LinkDescription`).
- `NextSteps` — hand-written "Next steps": `.Title`, `.List` of `.Item`/`.Link` (`.LinkTitle`, `.Description`), as `cards` or a `list`.
- `DocsFeedback` — "Was this helpful?" form without JavaScript: `.Thanks`, `.Form` (`.Vote`, `.Question`, `.Choices`/`.Choice`, `.Note`, `.NoteField`, `.Send`); `state="sent"` thanks.
- `DocsPager` — previous/next whole-card `.Link`s (`.Label`, `.Section`, `.Title`) from `findNeighbours(tree, path, { boundary })`.
- `DocsNav` — docs sidebar from a `DocsTree`: current page marked and scrolled into view, `<details>` groups, a `.Filter` (`.FilterLabel`, `.FilterInput`, `.FilterEmpty`) read back through `query`, `.Footer`; island `@sdxc/ui/docs/docs-nav-tools`.
- `DocsTree`, `flattenDocsTree(tree)`, `findNeighbours(tree, path, { boundary: "section" | "none" })` —
  the sidebar's data, walked in reading order by the pager.

| Helper                       | Host                     | Adds                                                                 |
| ---------------------------- | ------------------------ | -------------------------------------------------------------------- |
| `docsNavTools()`             | an element in `DocsNav`  | The current page scrolled into view; the title filter.               |
| `codeTabsSync(key, persist)` | an element in `CodeTabs` | Every set sharing `key` switches together; the choice is remembered. |
| `copyFromUrl(href, failed?)` | a copy button            | Fetches `href` and copies its body; dispatches `ui:copy`.            |

### Chat (`@sdxc/ui/chat`)

- `MessageScroller` — a `role="log"` frame with `.Viewport`, `.Content`, `.Item` and a
  jump-to-latest `.Button`.
- `Message`, `Bubble`, `Marker`, `Attachment` — a turn, its framed content, an inline event between
  turns, and an attached-file card.
- `ScrollFollowModel({ pinned? })` — whether the log follows the live edge, visible messages, and
  pending scroll requests.
- `Activity` — what an assistant did before replying: a "Thinking" disclosure with `.Summary`
  (`.Busy`, `.Done`), `.Note`, `.Steps` and `.Step` (`.StepIcon`, `.StepDetails`, `.StepSummary`).
- `Composer` — the message form, with `.Input` (grows to twelve lines), `.Toolbar` and `.Hint`;
  `ComposerSubmit` is its send button, Enter to send, and Stop while a reply streams.
- `ComposerFormat`, `MentionMenu` — composer islands: Markdown buttons and shortcuts (`applyFormat`)
  and `@` suggestions (`mentionQuery`). Emoji pickers come from `@sdxc/emoji/ui`.
- `MessageGroup`, `ReactionBar`, `TypingIndicator` — a team chat's runs of messages, reaction chips
  that post as forms (`reactionSync()` flips them in place), and who is typing.
- `revealStream(root)` — replays a server-rendered reply word by word; `streamTarget()` styles it.

| Helper                  | Host                                       | Adds                                                  |
| ----------------------- | ------------------------------------------ | ----------------------------------------------------- |
| `messageFollow(model)`  | `MessageScroller.Viewport`                 | Follows new turns through a `ScrollFollowModel`.      |
| `attachmentTrigger()`   | `Attachment.Trigger`                       | The whole card as one activation target.              |
| `composerSend(options)` | an element around a composer's send button | Enter to send, clearing, the reply's replay and Stop. |

### Color (`@sdxc/ui/color`)

- `ColorSwatch`, `ColorSwatchPicker` — a color preview, and preset colors as native radios.
- `ColorArea`, `ColorWheel`, `ColorSlider` — saturation/brightness, hue, and single-channel pickers
  built from range inputs.
- `ColorField`, `ColorPicker` — a color text field with a live swatch and the same field parts,
  and a trigger row with a popover (`ColorPicker.Dialog`) hosting any of the pickers above.
- `rtlAwareGradientDirection(propertyName)` and `HUE_GRADIENT_STOPS` — the gradient direction and
  hue stops the sliders and wheel paint.

| Helper             | Host         | Adds                                          |
| ------------------ | ------------ | --------------------------------------------- |
| `colorAreaDrag()`  | `ColorArea`  | A 2D drag across the paired thumbs.           |
| `colorPreview()`   | `ColorField` | The swatch updated as the typed value parses. |
| `colorWheelDrag()` | `ColorWheel` | An angular drag around the ring.              |

### App (`@sdxc/ui/app`)

Dashboard and workspace components.

- `Chart` — an SVG coordinate space (`width`, `height`, `xDomain`, `yDomain`) for `.Line` and
  `.Area` series, plus standalone `.Bar` and `.Pie`, a `.Legend`, and the `.Tooltip` surface that
  `chartTooltip()` drives; every point is a labeled, focusable marker. Its scales and paths are
  `linearScale`, `bandScale`, `ticks`, `linePath`, `areaPath`, `arcPath`, `pieAngles` and
  `computeMarkerIndices`; `chartPalette()` and `legendToggle()` style its series.
- `Table` — a table whose sortable `.Column` holds a `.SortLink` and whose `.LoadMore` row holds a `.LoadMoreLink`.
- `GridList`, `Tree` — an interactive row list, and nested `<details>`. `Tree.Leaf` file rows, `Tree.Filter` (with `Tree.NoMatches`) and `Tree.Navigation` make it a file browser.
- `DropIndicator` — the bar marking where a dragged row will land.
- `Toast` — a notification stacked by `Toast.Region`, queued by a `Toaster`.
- `Skeleton`, `Empty` — a loading block, and an empty-state panel whose `.Icon` replaces the
  kind's icon; `Skeleton.Text` bars real content laid out unseen, so a placeholder wraps like its text.
- `TabBar` — a phone's bottom tab bar of `.Item`s (`.ItemIcon`, `.ItemLabel`) that reserves its height and hides where the sidebar shows.
- `Board` — kanban columns (`.Column` holding `.ColumnHeader`, `.ColumnEmpty` and `.Cards`) of cards, built on the `sortable()` mixin: a drag or Shift+Arrow moves a
  card and posts the card's own move form, which its menu also submits without script.
- `Gantt` — a Gantt chart: grouped projects as bars on a month and week axis, with progress, today's line and a
  hatched tail for a late projection; each `.Item` holds an `.ItemLabel` (icon, name, meta) and an `.ItemBar`.
- `RouteDialog` — a dialog the address opens (`?edit=42`): open without script, a modal once
  hydrated, and closing follows a link back to the address without it.
- `Toolbar`, `Menubar`, `ContextMenu` — a row of controls, a row of menu triggers, and a
  pointer-positioned menu.
- `PageHeader` — a screen's `.Crumbs`/`.Parent`, `.Title`, `.Status`, `.Description`, `.Actions` and `.Tabs`; tabs that overflow fold into a More menu.
- `ProfilePicker` — a shared account's "who is using this?" `.Title`, `.Profiles` grid and `.Footer`; each `.Profile` (`.Avatar`, `.Name`) is a submit button.
- `CommandPalette` — a ⌘K `.List` of `.Recent`, `.Group`s (`.GroupHeading`) and `.Item`s (`.ItemIcon`, `.ItemTitle`, `.ItemDescription`), then an `.Empty` quoting the `.Query`; `CommandPalette.Finder` is a fuzzy file finder page.
- `FilterMenu` — a `.Trigger` and a `.Popover` of `.Title`, `.List` (links, radios or checkboxes, posted as a form on close) and `.Footer`.
- `CheckRuns`, `MergeBox` — a commit's checks (`items`, `stateOf`, and a render function drawing each `.Run` from `.Name`, `.Workflow`, `.Duration` and `.Details`) summarised by state, and a merge box of `.Row`s
  then a `.Control` (or a settled `.Outcome`) that says why it is blocked.
- `ContributionGraph` — a year of daily counts as a grid of cells, with a `.Summary` and a `.Legend`.
- `CodeEditor` — a highlighted `<textarea>` with a line gutter, Tab indentation by `indent` (spaces, or tabs drawn `tabSize` wide), optional `wrap` and `lineNumbers`, and a `--go-to-line` command (island `@sdxc/ui/app/code-editor`).
- `CodeView` — a whole file with line links from `?L=`, a line menu and blame, under a `.Header` of `.Meta` and `.Actions` (island `@sdxc/ui/app/code-view`).
- `Diff`, `ReviewThread` — a change unified or split with comment links and `threads` placed by `threadAt` and drawn by `renderThread`, and a resolvable thread anchored to its lines, built from `.Summary`, `.Excerpt`, `.Comments`, `.Suggestion` and `.Footer` (island `@sdxc/ui/app/diff`).
- `LogViewer` — a CI job's log as `.Step`s (`.StepName`, `.StepDuration`), with search and timestamps.
- `Resizable` — split panes.
- `SplitView` — `.Sidebar`, `.List` and `.Detail` panes, each scrolling on its own, with j/k through the list;
  `scrollKey` keys the list's remembered scroll (default the pathname), so pages sharing one list
  keep it in place.
- `ShortcutList` — a `<dl>` of `.Item`s pairing an `.Action` with its `.Keys` caps.
- `FileTrigger`, `DropZone` — a button opening the file picker, and a drop target, both over a
  native file input.
- `DragSession<Data>()` — the dragged `source`, the `target` under the pointer with its
  `"before" | "after" | "on"` position, and `drop()`.
- `ResizeSession()` — panel sizes during a resize, cascading into neighbors at their limits.
- `SelectionModel({ mode?, keys?, selectedKeys? })` — `toggle`, `selectRange`, `selectAll` over a
  key set.
- `Toaster<Data>({ defaultDuration? })` — `add(data, options?)`, `toasts`, `dismiss(id)`,
  `pause`/`resume`, with each toast's timer owned by the queue.

| Helper                        | Host                  | Adds                                                               |
| ----------------------------- | --------------------- | ------------------------------------------------------------------ |
| `chartTooltip()`              | a chart series        | `Chart.Tooltip` filled from the nearest point to pointer or focus. |
| `contextMenu(id, options?)`   | `ContextMenu.Trigger` | Opens popover `id` at the pointer on right-click or the menu key.  |
| `dragReorder(session)`        | `GridList` / `Tree`   | Pointer reordering through a `DragSession`.                        |
| `dropZone(session)`           | `DropZone`            | File drag-and-drop through a `DragSession`.                        |
| `gridListKeys(model)`         | `GridList`            | The ARIA grid keyboard pattern over a `SelectionModel`.            |
| `menubarKeys(options?)`       | `Menubar`             | The ARIA menubar pattern, handing off into each open `Menu`.       |
| `resizeHandle(axis, session)` | `Resizable.Handle`    | Pointer resizing through a `ResizeSession`.                        |
| `treeKeys(model)`             | `Tree`                | The ARIA tree pattern over a `SelectionModel`.                     |

### Video (`@sdxc/ui/video`)

- `VideoPlayer` — a native `<video>` whose chapters and transcript are written once as data and
  feed its WebVTT tracks, `.Scrubber`, `.Chapters` and `.Transcript`; every time is a `#t=` link
  into the first `.Source`. `.Controls` holds `.Progress`, `.Play`, `.Time`, `.CaptionsToggle`,
  `.Settings`, `.Theater` and `.Fullscreen`, rendered `hidden` behind the native controls until the
  `VideoPlayerSync` island swaps them. `.Settings` takes `.CaptionsMenu`, `.SpeedMenu`,
  `.QualityMenu`, and the page's own `.SettingsToggle` checkboxes and `.SettingsMenu` radio groups,
  which the page reads by `name` from `change` events.
  `layout="stage"` fills the box it is given for a film or episode: `.Overlay` floats over the top,
  the bar and overlay fade while it plays and the pointer rests, and `.Group` (`start`, `center`,
  `end`), `.Skip`, `.Mute` and `.Heading` arrange the bar; the page's keys play, skip, mute and
  go full screen. `.Caption` holds `.Title` and `.Meta`; `.Chapters` and `.Transcript` take an
  `aria-label` and a `.SideLabel`.
- `VideoCard` — a title as one link with a watched bar: `.Art` (with a `.Badge`), `.Title`, `.Meta`.
- `VideoShelf` — `.Title`, `.Action` and a `.Scroller` of `.Item`s that scrolls sideways;
  `VideoShelfSync` reveals paging buttons at its edges.
- `EpisodeList` — a season as an `<ol>` of `.Item` links with `.Still`, `.Title`, `.Duration`,
  `.Synopsis`, its number and a watched bar.
- `TitleHero` — `.Art` edge to edge under the top bar, faded into the page, with `.Eyebrow`,
  `.Title`, `.Facts`, `.Rating`, `.Summary` and `.Actions`.
- `ReelFeed` — a full-height `.Scroller` of `.Item` videos (`.Backdrop`, `.Overlay`), one per
  screen on scroll snap; `ReelFeedSync` preloads the next reel, pauses the rest, steps one reel
  per key or wheel flick and follows each reel's address.
- `StoryViewer` — full-screen `.Group`s of timed `.Segment`s under progress bars, with a
  `.Header`, a `.Footer` and link tap zones; `StoryViewerSync` advances, pauses on hold and
  closes on a swipe down.
- `StoryRing` — a picture in a seen or unseen story ring.
- `TimecodeStrip` — a runtime as film or a plain track, with a linked `.Mark` at each moment.

### Audio (`@sdxc/ui/audio`)

- `TrackList` — a track table: `.Header` of `.Heading`s, `.Body` of `.Row`s with `.Index` (a
  `.PlayButton` covering the row), `.Main` (`.Art`, `.Title`, `.Artists`, `.Explicit`), `.Album`,
  `.Added`, `.Duration` and `.Trailing`; the playing row shows an `Equalizer`. A record's
  `.Side`s each open with a `.SideHeader` and its total, and `.Note` sets a margin note beside
  a track, or under it on a narrow table.
- `RecordShelf` — records spine out as links (`items` drawn as `.Spine`s with `.Title` and
  `.Artist`), each at its format's height in its own colours, rising under the pointer.
- `SleeveStack` — a `.Sleeve` with its `.Disc` half out, sliding further out under motion-safe.
- `MediaTile` — an album, playlist (square) or artist (round): a `.Link` with `.Art`, `.Title`,
  `.Subtitle`, and a `.Play` over the art outside the link.
- `PlayerBar` — the bar along a music app's foot: `.Track` (`.Art`, `.Title`, `.Subtitle`),
  `.Controls`, `.Extras`, `.Button` (`pressed`, `primary`), `.Seek` and `.Range`; `.Mini` is its
  phone form with `.Expand` and `.Actions`.
- `QueueList` — a `.Heading` over `.Items` of `.Item`s (`.Art`, `.Title`, `.Subtitle`,
  `.Duration`, `.Action`) or an `.Empty` line.
- `Equalizer` — the playing mark, still inside any `[data-audio-paused]` ancestor.
- `createPlayQueue`, `nextInQueue`, `previousInQueue`, `toggleShuffle`, `cycleRepeat`,
  `jumpTo`, `upcoming` — the play order as data; `syncMediaSession` hands a track and the
  player's commands to the system's media controls.

### Commerce (`@sdxc/ui/commerce`)

Ordering something to be delivered, such as food from a restaurant.

Every component here is a root that lays out the parts you write (`CartLine.Name`, `.Price`, `.Action`…);
visible words are children, and accessible names stay props.

- `MenuItemCard` — an item on a menu (`.Name`, `.Description`, `.Meta`, `.Price`, `.Media`); the whole
  card opens its options dialog through Invoker Commands.
- `ItemOptionsDialog` — a native dialog (a bottom sheet on a phone): a scrolling `.Body` (`.Media`,
  `.Content`, `.Header`, `.Title`, `.Quantity`…) over a `.Footer` whose `.Submit` carries the running `.Total`.
- `OptionGroup` — priced choices: `.Legend` (`.Title`, `.Hint`, `.Required`) and `.Choice` rows with a
  `.Cost`, radios for a required pick, checkboxes up to `max` for extras. The `OptionsLive` island
  (`@sdxc/ui/commerce/option-group`) reprices the form and enforces the limit.
- `CartLine`, `QuantityStepper` — a cart's line (`.Media`, `.Name`, `.Details`, `.Price`, `.Action`), and a
  − count + control whose buttons are form posts.
- `OrderSteps`, `OrderLive` — an order's status timeline drawing each of `items` as a `.Step` (ids read by `stepOf`), and an island
  (`@sdxc/ui/commerce/order-tracker`) that follows a `step progress minutes` text stream to move the
  steps, headline, estimate and any map marker.

### Map (`@sdxc/ui/map`)

Places on a map, with the list they belong to.

- `MapCanvas` — a drawn map in one SVG viewBox: `.Art`, `.Route` (travelled share solid, the rest
  dashed), `.Marker` (a glyph along a path at `progress`) and `.Pin` price pills as links or buttons;
  `MapCanvasSync` lights a pin and the list row sharing its `mapKey`.
- `GeoMap` — a real map by longitude and latitude: server SVG with HTML `.Marker`s (clusters, `.Popup`),
  `.Route` and `.RouteMarker`, `.Area` for "search this area", `.Controls` with `.ZoomIn`, `.ZoomOut`,
  `.Reset`, `.Locate` and `.Fullscreen`, and a `.Fallback` under a style basemap; the `@sdxc/ui/map/map` island runs it
  on MapLibre (an optional peer) over OpenFreeMap's light and dark styles by default (allow
  `https://tiles.openfreemap.org` in `connect-src` and `img-src`, and `blob:` in `worker-src`), or
  your own GeoJSON basemap or style URL.
- `PlottingChart` — a plotting sheet with no basemap: `.Graticule`, `.Course` arcs, `.Pin`s as
  links and a `.CompassRose`, projected from real longitude and latitude.
- `RouteMap` — one trip fitted to its stops (`items` drawn as numbered `.Stop`s), moving pins and
  labels that would cover a neighbour.
- `mapLink(key)`, `mapLinks()` — mixins that light every element sharing a `data-map-key` while one
  is hovered or focused, so a list row and its pin highlight together.

### Travel (`@sdxc/ui/travel`)

Booking a stay or a trip.

- `RatingBreakdown` — a `.Score` with its `.Count` over `.Group` lists of `.Bar` meters, per star or
  per category.
- `PriceBreakdown` — a receipt: `.Lines` (a `<dl>`) of `.Line`s with a `.Detail`, `tone="discount"`
  and a named `<output>`, a bold `.Total`, and a `.Note` under it.
- `FlightRoute` — times, codes and a track with a dot per stop: `.End`s (`.Time`, `.DayOffset`,
  `.Place`, `.Code`) either side of a `.Path` (`.Duration`, `.Track`, `.Stops`).
- `FlightSegment` — one leg: a `.Carrier` (`.Mark`, `.Airline`, `.Number`), a `FlightRoute` and a
  `.Meta` line of `.MetaItem`s.
- `FlightItinerary` — a journey: a `.Header` (`.Title`, `.Airline`, `.Totals`) and a `FlightRoute` over
  `.Details` with a `.Toggle` and `.Legs` of `.Segment`s and `.Layover`s (`tone="warning"`, `.LayoverNote`).
- `FlightOption` — a flight results row: `.Badges`, `.Journeys` of `.Journey`s, a `.Price` column
  (`.Amount`, `.PriceDetail`, `.Action`) and `.Details`.
- `FareOptions` — fare classes as radio cards: a `.Legend` and a `.List` of `.Option`s (`.Ribbon`,
  `.Title`, `.Price`, `.Features` of `.Feature included`).
- `FareCalendar` — flexible dates: a month of day links with each day's fare, the cheapest tinted and
  named so; `variant="strip"` is a scrolling row of `days` around `selected`.
- `SeatMap` — a cabin seat picker: a fuselage of native radios under one `name` (`layout="ABC DEF"`,
  taken seats disabled, tinted kinds, exits, wing), `.Deck` and `.Section` titles, scrolling in its
  box; a `.Legend` of `.LegendItem` swatches.
- `BoardingPass` — a wallet-style pass: a `.Main` (`.Band`, `.Route` of `.Place`s, `.Fields` of
  `.Field`s) over a perforated `.Stub`; `PassCode` draws the deterministic code-like art it carries.
- `CarOffer` — a rental car result: `.Art`, `.Details` (`.Title`, `.Specs`, `.Perks`, `.Vendor`) and a
  `.Price` column (`.Amount`, `.Total`, `.Actions`).
- `PackageSavings` — `.Parts` with struck-through `.Separate` prices beside a `.Bundle` with a
  `.Savings` badge and the bundled `.Amount`.
- `TripTimeline` — a whole trip on a rail: `.Day`s (`.DayHeader`, `.Items`) of `.Item`s (flight, stay,
  car, activity, note) with a `.Time` and a `.Body` (`.Title`, `.Status`, `.Details`, `.Actions`).

### Finance (`@sdxc/ui/finance`)

Banking, budgeting and wallets.

- `Ledger` — money movements grouped by day: `.Day` with a sticky `.DayHeader` (`.DayTitle`, `.DayTotal`)
  over `.Entries`, each `.Entry` one link laying out its `.EntryMark`, `.EntryTitle`, `.EntryMeta`,
  `.EntryAmount` and `.EntryAmountMeta`.
- `PaymentCard` — a drawn card face with a chip by `kind`, and `.Brand`, `.Tag`, `.Number` (masked to
  the last four), `.Holder`, `.Expiry`, `.Network` and a frosting `.Frozen` part.

### Schedule (`@sdxc/ui/schedule`)

Calendars, schedules and finding a time together.

- `TimeGrid` — day, multi-day or week columns of hours: overlapping events side by side, an all-day
  lane, an hour column per time zone and a moving now line; with `edit`, a drag creates, moves or
  resizes an event and Alt+arrows move the focused one, each posting a form; with `pages`, a swipe
  on a touch screen follows the previous or next range.
- `MonthView`, `Agenda`, `DayStrip` — a month of day cells with bars and "+N more", an agenda of
  `.Days` and `.Day`s whose `.Event`s lay out `.Time`, `.Title`, `.Detail` and a `.Popover` (or an
  `.Empty`), and a phone's scrolling strip of `.Day` cells with a `.Note` under each.
- `YearView` — twelve small months whose day dots weigh how busy each day is, every day a link.
- `FreeBusy` — people's busy times side by side over one day, with outside-hours hatching and the
  free slots everyone can make; `items` with a render function drawing each `.Person` row from
  `.Avatar`, `.Name` and `.Detail`.
- `layoutTimedItems()`, `layoutSpanItems()` — the overlap columns and all-day rows the views place
  events with, for a custom view.

### Blog (`@sdxc/ui/blog`)

The parts of a blog, each a root and the pieces you write inside it: the root shares what its
parts need (a locale, an outline) and lays out whichever parts it gets, so a blog arranges, leaves
out or reorders pieces instead of setting props that move them. Dates are `YYYY-MM-DD` days rendered
as `<time>` in UTC for a `locale`, and every word a reader sees is a part's children, with an
English default where a part has one. Each component lists the custom properties its parts read in
its `CustomProperties` type; set them on the root through `mix` or `style`, and a caller's
`data-slot` replaces any part's.

- `PostEntry` — one post in a list, an `<article>` laid out as a `stack`, a `margin` log with the kind
  in a gutter, or a dense `row` with the date in a column of its own; `featured` tints it. Parts:
  `.Kind` (with `.KindLink`), `.Date` (`date`, `locale`, `format`), `.Title` (with `.TitleLink`, and
  anything else such as a `LinkHost` beside it), `.Lead`, `.Body` and `.Meta`.
- `PostStream` — entries ruled apart by hairlines, grouped into `.Section`s whose `.Heading` sticks
  while its section scrolls.
- `PostByline` — who wrote a post and when, standing alone wherever a byline goes: `.Portrait`
  (`image`, `initials`, or your own children), `.Author` (`href`, linked with `rel="author"`) and
  `.Facts`, a line of `.Date` (`date`, children before it), `.Updated`, `.Minutes` and any `.Fact`,
  joined by middots (or any `--ui-post-byline-separator`); `locale` and `dateStyle` on the root reach
  every date.
- `TagList` — a post's tags as a labelled `<ul>` of `.Tag` links, each led by a `prefix` (`#`), as
  plain links, chips or a separated row through its properties.
- `TagCloud` — every tag as a `.Tag` (`href`, `count`) sized in `steps` sizes (five by default) across
  the `range` of counts, times `scale`; `.Count` shows the number and `.CountLabel` the words a
  screen reader hears.
- `GrowthStage` — a note's maturity (`stage`: `seedling`, `budding`, `evergreen`) as a glyph before
  its name, a `chip` or `plain`; without children the glyph stands alone, named by `aria-label`.
- `Backlinks` — the notes linking to this one: a `<section>` named by its `.Title`, listing `items`
  drawn by `renderItem` as `.Item`s holding a `.Link` and an `.Excerpt`, or showing `.Empty`.
- `LinkGraph` — notes (`items`, `idOf`) and their `links` as a map of `.Node` links holding a
  `.Glyph` and a `.Label`, placed by `positionOf` or a deterministic layout that pulls linked notes
  together.
- `LinkHost` — an outbound link's host without `www.` and an arrow out, on one line; `variant="chip"`.
- `SeriesNav` — a post's place in a series, a `<nav>` sharing `current` and `total`: `.Header` holding
  `.Label` and `.Progress` ("Part n of m", or your function of both), `.Title` (`href`), `.Parts` of
  `.Part`s (`href`, `current`, the current one unlinked, with an optional `.CurrentLabel`), then
  `.Next` or `.Last`; `.Disclosure` with a `.Summary` folds the parts into a `<details>`.
- `ArchiveList` — every post one dense line each, days in its `locale`: an optional `.Jump` of
  `.JumpLink`s, `.Group`s (`id`) with a `.Heading` and `.Count`, and `.Entries` of `.Entry` lines holding
  `.Day` (`date`), `.Kind`, `.Main` with the `.Title` (`href`) and any `.Extra`.
- `CommentThread` — a post's comments as an `<ol>` of `.Comment`s (`byAuthor` marks the post author's
  own) holding a `.Header` of the commenter's avatar, `.Author` (`href`) and a `.Permalink` around the
  `.Date`, a `.Body`, a `.Footer` for actions and nested `.Replies`, each comment's `data-depth` set
  by the reply lists around it.
- `Widget` — a sidebar `<section>` named by its `.Heading`, an uppercase heading under a brand rule,
  then its content.
- `BlogMasthead` — the blog's `<header>`: a `.Mark` beside the `.Title` (a paragraph, with a
  `.TitleLink` home, so each page keeps its own `h1`) and `.Tagline`, and an `.Art` band.
- `AuthorCard` — an `<aside>` named "About the author" (or your `aria-label`): `.Portrait` beside
  `.Details` in a `row` or above them in a `stack`, `.Details` holding `.Name` (`href`), `.Subtitle`,
  `.Bio` and `.Links` of `.Link`s, and a `.Footer` across the card, such as a sign-up form; `plain`
  opens on a rule, `tinted` sits on a surface.
- `NewsletterForm` — a `method="post"` form to `action`: a `.Field` holding `.Label` and `.Input`
  (a required email field named `email`), and a `.Submit` button, side by side when the form is wide
  enough.
- `ArticleLayout` — a post's page around an `outline` of headings, with the reading column at a
  `measure` holding `.Header` (`span="full"` crosses the rail), `.Bar` (the outline as a sticky bar
  on a narrow layout), `.Body` and `.Footer` in the order written, and a sticky `.Rail` beside it on a
  wide one holding `.Outline` and anything else; `stickyTop` clears a sticky site header.

### Reading (`@sdxc/ui/reading`)

The parts of long-form and serial reading, set like a printed book and drawn without script.
Each component lists its custom properties in its `CustomProperties` type.

- `SerialContents` — a serial's `items` drawn by a render function of `.Entry`s (`tone`, `marked`,
  `current`) holding `.Label`, `.Title` (`href`), `.Meta` and `.Note`; `order="reading"` groups
  them by `partOf` under `renderPart`'s `.Part` (with `.PartLabel`), `order="published"` sorts by
  `publishedOf`. `.OrderSwitch` (`order`) of `.OrderLink`s (`value`) switches between them.
- `ProgressTrack` — a `<nav>` of a `.Caption` and `.Steps` of `.Step` bars (`href`, `current`),
  every step before the current one filled.
- `ReadingProgress` — a rule across the top that fills on the `scroller`'s scroll timeline.
- `ReaderSettings` — a `method="post"` form of `.Choice` fieldsets (`name`, `value`) with a
  `.Legend` and `.Option` radios (`value`), each holding text and an optional `.Sample`, then `.Actions`.
- `BookCover` — a 2:3 jacket around its art, shaded at the spine, an image when named.
- `Bookshelf` — a wrapping `<ul>` of `.Book`s on a ledge per row, each holding a `.Spine`
  (`cloth`, `height`, `thickness`, `href`).
- `BookProse` — text set as a book page: indents, a drop cap and small-caps `opening`, asterism breaks.
- `MarginEntry` — an `<article>` with a `.Margin` (`.Label`, `.Date`) beside its `.Body`.

### Personal (`@sdxc/ui/personal`)

The parts of a personal site and its collections, drawn as the objects they stand for and
working without script. Each component lists its custom properties in its `CustomProperties` type.

- `Wall` — a twelve-column `<ul>` of `.Piece`s (`span`, `rows`, `tilt`, `drop`), one column on a
  phone; `dense` packs a salon hang. `Pinned` (`tilt`) leans any piece and `Tape` (`at`) holds one up.
- `SpecimenTray` — compartments on felt (`scale`), each `.Compartment` (`size`) holding a
  `.Specimen` drawn at its real length; `Ruler` (`length`, `major`, `mid`, `step`) measures at the same scale.
- `ContactSheet` — `.Frame`s (`pick`) of a `.Print` and its `.Number` on black paper; `FilmStrip`
  sets `.Frame`s along sprocketed film.
- `CatalogueCard` — a typed, ruled card of `.Call`, `.Heading`, `.Body` and `.Note`.
- `RecipeCard` — an index card of `.Title`, `.Meta`, `.Heading`s, `.Ingredients` (`items`, render
  function of `.Ingredient` with `.Amount`), `.Method` and a `.Margin` of `.Note`s.
- `Guestbook` — an open book of `.Page`s holding a POST `.Form`, a `.Thanks` status and
  `.Entries` (`items`, render function) of `.Entry` with `.Message` and `.Signature`.
- `NowPage` — a `<dl>` (`variant="list" | "note"`) of `.Row`s (`.Label`, `.Text`, `.Aside`) and an
  `.Updated` day.
- `ChangeLog` — `items` drawn by a render function of `.Row`s (`.Date`, `.Tag`, `.Text`), grouped
  into headed `.Group`s by `group`, in a `row` or `stack` `layout`.
- `CrossRefs` — `items` drawn as linked `.Item` labels of `.Kind`, `.Title` and `.Reason`; empty, it
  renders nothing.

### Component helpers

- `readFormContext(handle): Form.Context | undefined` and
  `resolveFieldIssue(handle, name, errorMessage?): FieldIssueState` — how a custom field joins
  `Form`'s issues.
- `readAmbientLevel(handle)`, `resolveHeadingLevel(handle, level?)` and `TAG_BY_LEVEL` — how a
  custom heading joins `HeadingScope`.
- `tabIndicatorMix(orientation, activeIndex, tabSize)` — positions `Tabs.List`'s sliding indicator
  for fixed-size tabs.

### Mixins

Each mixin module documents why it needs JavaScript and what still works without it.

| Mixin                           | Host                            | Adds                                                                                |
| ------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `activeDescendantKeys()`        | a combobox input                | Arrows over its `aria-controls` options; Enter follows the chosen link.             |
| `ariaChecked()`                 | checkbox, switch or radio       | `aria-checked` kept in step with the live control.                                  |
| `calendarKeys(model)`           | `Calendar.Grid`                 | Arrow/Page/Home/End navigation over a `CalendarModel`.                              |
| `carouselControls()`            | `Carousel.Viewport`             | `--ui-prev`, `--ui-next` and `--ui-goto` commands.                                  |
| `channelSync()`                 | a `ColorSlider` group           | Sibling channel gradients that follow each other.                                   |
| `clearField()`                  | `SearchField` clear button      | Empties its `commandfor` input.                                                     |
| `comboboxFilter()`              | `ComboBox.Input`                | As-you-type narrowing.                                                              |
| `comboboxToggle()`              | `ComboBox.Button`               | Opens and closes the list, a `<datalist>` included.                                 |
| `commandFilter(model)`          | `Command`                       | Items hidden by a `FilterModel` query.                                              |
| `commandKeys(model)`            | `Command`                       | Arrow keys over matches; Enter activates the active item's link/button.             |
| `copyFeedback(copiedLabel)`     | a copy button                   | `data-copied` for 2s and the label announced after a copy.                          |
| `copyToClipboard()`             | a button                        | Copies the text of its `commandfor` target, minus `data-copy-exclude`.              |
| `dialogDismiss()`               | an element in a `<dialog>`      | Closes the dialog on a backdrop press or a followed link.                           |
| `dismiss(options?)`             | an alert or toast               | Auto-dismiss countdown paused on hover, plus a `--ui-dismiss` command.              |
| `dualRange()`                   | a two-thumb `Slider`            | Thumbs that cannot cross.                                                           |
| `frameRefresh(options)`         | any host in a frame             | Its frame reloaded on a schedule or an event, resting while hidden.                 |
| `frameSubmit(options?)`         | a `<form>` in a frame           | The form posted through its frame, answered in place in one request.                |
| `headingLevelFallback(options)` | an island's `HeadingScope`      | Reports the page's heading depth to `onLevel` once on attach.                       |
| `hotkey(combo)`                 | a `<dialog>`/`[popover]`        | A document-wide shortcut toggling its host.                                         |
| `imageFallback()`               | an `Avatar`/`Logo` image        | Shows the fallback when the image fails, cached images included.                    |
| `invokerFields()`               | an element in a target          | Presets the target's fields from the opening button's `name`/`value`.               |
| `keymap(bindings)`              | any host                        | Page-wide shortcuts that stand down in fields and foreign dialogs.                  |
| `liveFrame(options)`            | a text input in a frame         | The frame reloaded from `src(value)` once typing pauses.                            |
| `listboxKeys()`                 | `ListBox`                       | Arrow, Home/End and typeahead navigation.                                           |
| `longPress(options?)`           | any element                     | Fires after a pointer holds still for `duration`.                                   |
| `menuKeys(options?)`            | `Menu`                          | The ARIA menu pattern: roving focus, arrows, typeahead.                             |
| `mirrorSelectedOption()`        | a `<selectedcontent>`           | Keeps the customizable select's trigger showing the chosen option.                  |
| `otpSlots()`                    | an `OtpField` group             | Focus moving across slots, and pasted or autofilled codes split.                    |
| `persist(key)`                  | `Sidebar`                       | The collapsed state saved to a cookie, plus a `--ui-toggle` command.                |
| `pressToggle()`                 | `ToggleButton`                  | Flips `aria-pressed` on click.                                                      |
| `rangePreview(model)`           | `RangeCalendar.Grid`            | Hover and focus preview of the pending range.                                       |
| `revealPassword()`              | a button                        | Shows and hides the password in its `commandfor` input.                             |
| `sortable(options?)`            | an element in `[data-sortable]` | Drag and Shift+Arrow moves within and between lists, posting each item's move form. |
| `stepper(options?)`             | `NumberField.Group`             | Press-and-hold repeat on the step buttons.                                          |
| `tabKeys(options?)`             | `Tabs.List`                     | Arrow, Home/End tab activation.                                                     |
| `themeToggle(options?)`         | any host                        | `--ui-theme-light`/`-dark`/`-system` commands saved to a cookie.                    |
| `tocSpy()`                      | a `TableOfContents` list        | Sections on screen marked, the marker slid over them, the lead named.               |
| `validate(schema)`              | a form control                  | A `remix/data-schema` check through `setCustomValidity()`.                          |
| `viewTransition()`              | a `SharedElement` island        | A View Transition across a same-document reload.                                    |

Helpers for writing your own:

- `whileLive(handle, subscribe)` — returns a function that subscribes to a model, session or frame
  only while the mixin or island is live in a document, aborting on unmount.
- `trackHostNode(handle)` — returns a getter for the mixin's current host node.
- `bindKeymap(document, bindings, { signal, scope? })` — `keymap` without a host, with the same
  stand-down rules as `isClaimedKeystroke(event, scope?)`.
- `chooseOption(combobox, index)` and `chosenOption(combobox)` — set and read the option
  `activeDescendantKeys` has chosen, after a reload replaces the options.
- `prefetchOption(combobox, index, strategy)` — loads an option's link ahead, as
  `activeDescendantKeys({ prefetch })` does for a resting choice, e.g. the top result once it settles.
- `syncAriaChecked(control)` — refreshes `ariaChecked` after a programmatic checked write or reset.
- `colorChannelProperty(channel)` and `getCommandItemId(item, index)` — the custom property and the
  item id `channelSync` and `commandFilter` read.

Mixins that emit DOM events export their `Event` subclass (`DismissEvent`, `LiveFrameEvent`, `ReorderEvent`,
`ThemeChangeEvent`, …), and those that read markup export the `data-*` attribute and command names
they use (`DRAG_REORDER_ROW_ATTRIBUTE`, `SEARCH_FIELD_CLEAR_COMMAND`, …).

### Behavior classes

DOM-free state that dispatches `change`; an island subscribes and re-renders.

- `Announcer({ hold? })` — an `aria-live` queue: `announce(text, priority?)`, `current`, `next()`.
- `CalendarModel({ focusedDate?, min?, max?, isDateDisabled? })` — the focused day, visible month,
  and an in-progress range (`beginRange`, `completeRange`).
- `FilterModel({ options?, query?, match? })` — query, `matches`, and the active match.

### Animations

CSS-only factories keyed off `[open]`/`:popover-open` (or a `when` selector), each collapsing to an
opacity fade under reduced motion.

- `enterExit(options?)` — the composer behind the rest; `exit` sets quieter leaving values.
- `fade(options?)`, `zoom(options?)`, `slide({ from, ... })` — a fade, a fade with scale, and a fade
  with an offset from `"top" | "right" | "bottom" | "left"`.
- `spin()`, `pulse()`, `shimmer()`, `textShimmer()` — continuous motion for busy and loading states.
- `scrollShadow()`, `scrollProgress()`, `scrollFade()`, `viewReveal()` — scroll- and view-timeline
  effects.
- `durations` — `fast` 150, `normal` 200, `slow` 300, `slower` 400 (ms); `easings` — `standard`,
  `decelerate`, `accelerate`, `linear`.

### Styles

Recipes for a `mix` array: `floatingSurface()`, `surfaceInset()`, `hitArea()`, `panelChrome()`,
`semanticColorPanel()`, `interactiveTransition()`, `fieldStackLayout()`, `outputCaptionText()`,
`rangeThumbAppearance(sizeVar, borderWidthVar)`, `typewriterText()`, which hides the text a
`Typewriter` has not revealed yet, and `codeBlockText({ lineNumbers?, digits?, prompt? })`, which
sets the `pre > code` inside its host the way `CodeBlock` does, `[data-line][data-mark]` tints
included, for code a card draws itself, such as an editor's.

Landing recipes (same entry), shared because general components use them too: `landingContainer()`,
`landingSectionSpace("hero" | "normal" | "compact")`,
`landingBandTone("plain" | "tinted" | "grid" | "inverse")`, `displayHeading(1 | 2 | 3)`,
`landingLead()`, `landingHairline()`, `logoCloudMark()`, `landingCtaChrome()`. They read
the `--ui-landing-*` tokens and optional `--ui-font-display` from `theme.css`. Apply
`viewReveal()` from `@sdxc/ui/animations` on band hosts for scroll entry; reduced-motion is
handled there — no separate landing animation system.

### Utilities

- **Color** — `parseColor(input): RGBAColor | null`, `formatHex`, `formatRgb`, `formatHsl`,
  `rgbToHsl`, `hslToRgb`, `rgbToHsv`, `hsvToRgb`, `clampChannel`, `roundChannel`.
- **Geometry** — `normalizedPointerPosition`, `angleFromCenter`, `angleToHue`, `hueToAngle`,
  `resolveFillPercent`, `FULL_TURN_RADIANS`.
- **Keys** — `parseKeyCombo`, `matchesKeyCombo(event, combo)`, `keyComboGlyphs(combo, apple)`,
  `isTypingTarget`, `TYPING_TARGET_SELECTOR`. A combo is spelled once (`"mod+k"`, `"escape"`,
  `"?"`); `mod` is Command on Apple keyboards and Control elsewhere.
- **Fields** — `resolveFieldWiring(id, options)`, `findPairedRangeInputs`.
- **DOM** — `asCommandEvent`, `dispatchChange`, `isNewPrimaryPress`, `isPrintableKey`, `focusItem`,
  `queryItems`, `setRovingTabindex`, `labelFor`, `hasAccessibleText`, `glyphEdges`, `mergeStyle`, `prefersReducedMotion`, `writeCookie(name, value, { maxAgeSeconds?, path? })`,
  `DISABLED_SELECTOR`, `DEFAULT_ICON_ARIA_HIDDEN`, `ONE_YEAR_SECONDS`.
- **Input** — `moveFocus(root, 1 | -1)` steps focus through a container's visible controls for a
  D-pad or remote, `gamepadPresses(previous, current)` reports the gamepad buttons that went down
  between two polls, and `swipeDirection(dx, dy, threshold?)` reads a pointer's travel as a swipe
  or a tap (`null`).
- **Typing** — `new Typewriter(element)` hides an element's text through the `ui-typewriter` CSS
  highlight and `start(charactersPerSecond)` reveals it with the DOM untouched, so the layout holds
  and a screen reader gets the whole text; `finish()`, `dispose()` and `done` end it. Elements
  marked `data-typewriter-pause="ms"` hold the typing and `data-typewriter-speed="0.5"` scales it.
- **Code** — `codeLines(runs)` splits a highlighter's runs into lines, and `fileIcon(path)` picks a file's icon.
- **Accessibility checks** — `warnIfNoAccessibleName(props, children, message)` and
  `warnIfNoAccessibleLabel(props, message)`, development-only warnings.

### Types

`SemanticColor`, `FieldColor`, `AnchorPlacement`, `AriaInvalid`, `AriaInvalidToken`, `CSSStyles`,
`StyleProp`, `StyleDeclarations`, `HeadingLevel`, `FieldIssueState`, `FieldWiring`,
`FieldWiringOptions`, `FieldPartsProps`, `AccessibleNameProps`, `SemanticColorPanelStyle`,
`KeyCombo`, `Point`, `Rect`, `RGBColor`, `RGBAColor`, `HSLColor`, `HSVColor`, and the option
namespaces `LinearScale`, `BandScale`, `ArcPath` and `PieAngles` from `./utils`. Each component,
mixin, behavior and animation also exposes its option types on its own namespace (`Toaster.Init`,
`Dismiss.Options`, `Fade.Options`).

## Pattern: A Validated Form

`Form` hands a failed parse's issues to each field by `name`; the field renders its `FieldError`,
sets `aria-invalid`, and the first invalid one takes focus. Native constraints still block bad
input before any JavaScript runs.

```tsx
import type { Handle } from "remix/component";

import { Button, Form, TextField } from "@sdxc/ui";
import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";
import * as f from "remix/data-schema/form-data";

export let ContactSchema = f.object({
	email: f.field(s.string().pipe(checks.minLength(1), checks.email())),
});

export function ContactPage(handle: Handle<{ issues?: ReadonlyArray<Form.Issue> }>) {
	return () => (
		<Form method="post" issues={handle.props.issues}>
			<TextField name="email" type="email" required>
				<TextField.Label>Email</TextField.Label>
			</TextField>
			<Button type="submit">Send</Button>
		</Form>
	);
}

// In the POST handler:
// let result = s.parseSafe(ContactSchema, formData);
// if (!result.success) render <ContactPage issues={result.issues} /> with status 400
```

Pass `errorMessage` to a field for a message the schema does not produce, or apply
`validate(schema)` from `@sdxc/ui/mixins` to check a control in the browser as the user types.

## Pattern: A Confirmed Destructive Action

`Confirm.Form` wraps the parts in a real `<form>`, so confirming is an ordinary POST and
cancelling only closes the dialog:

```tsx
import { Button, Confirm } from "@sdxc/ui";

<Button commandfor="revoke-session" command="show-modal" color="danger">
	Revoke session
</Button>
<Confirm id="revoke-session">
	<Confirm.Form action="/sessions/revoke">
		<input type="hidden" name="sessionId" value="42" />
		<Confirm.Header>
			<Confirm.Title>Revoke this session?</Confirm.Title>
			<Confirm.Description>The device is signed out immediately.</Confirm.Description>
		</Confirm.Header>
		<Confirm.Footer>
			<Confirm.Cancel>Cancel</Confirm.Cancel>
			<Confirm.Action>Revoke</Confirm.Action>
		</Confirm.Footer>
	</Confirm.Form>
</Confirm>;
```

Render it outside any other `<form>`. Without `.Form`, the confirm button closes the dialog and your
page decides what confirmation means.

## Pattern: A Toast Queue

A `Toaster` owns the queue and each toast's timer; an island subscribes with `whileLive` and
publishes the queue through context so any descendant can add to it:

```tsx
import type { Handle } from "remix/component";

import { Toast, Toaster } from "@sdxc/ui/app";
import { whileLive } from "@sdxc/ui/mixins";
import { clientEntry } from "remix/component";

export let Toasts = clientEntry("/components/toasts.tsx#Toasts", function Toasts(handle: Handle) {
	let toaster = new Toaster<{ title: string; color?: Toast.Color }>({ defaultDuration: 5000 });

	whileLive(handle, (model: Toaster, signal) =>
		model.addEventListener("change", () => handle.update(), { signal }),
	)(toaster);
	handle.context.set({ toaster });

	return () => (
		<Toast.Region aria-label="Notifications" placement="bottom-end">
			{toaster.toasts.map((toast) => (
				<Toast key={toast.id} color={toast.data.color}>
					<Toast.Content>
						<Toast.Title>{toast.data.title}</Toast.Title>
					</Toast.Content>
				</Toast>
			))}
		</Toast.Region>
	);
});

// Anywhere below it:
// handle.context.get(Toasts).toaster.add({ title: "Saved", color: "success" });
```

## Pattern: Custom Commands From Static Buttons

A `command` starting with `--` reaches its `commandfor` target as a `CommandEvent` with no built-in
behavior, and mixins answer the `--ui-*` ones. The buttons stay server markup anywhere on the page,
outside the island that owns the target; parameters ride the button's `data-*` attributes:

```tsx
import { Button, Carousel } from "@sdxc/ui";
import { carouselControls, themeToggle } from "@sdxc/ui/mixins";

<Carousel aria-label="Product photos">
	<Carousel.Viewport id="photos" mix={carouselControls()}>
		<Carousel.Track>
			<Carousel.Slide>
				<img src="/front.jpg" alt="Front" />
			</Carousel.Slide>
			<Carousel.Slide>
				<img src="/back.jpg" alt="Back" />
			</Carousel.Slide>
		</Carousel.Track>
	</Carousel.Viewport>
	<Carousel.Controls>
		<Carousel.Previous commandfor="photos" aria-label="Previous photo" />
		<Carousel.Next commandfor="photos" aria-label="Next photo" />
	</Carousel.Controls>
</Carousel>
<Button commandfor="photos" command="--ui-goto" data-slide="1">
	Show back
</Button>

<div id="theme" mix={themeToggle()}>
	<Button commandfor="theme" command="--ui-theme-light">Light</Button>
	<Button commandfor="theme" command="--ui-theme-dark">Dark</Button>
	<Button commandfor="theme" command="--ui-theme-system">System</Button>
</div>;
```

`themeToggle` sets `.dark` or `.system` on `<html>` and writes the `ui:theme` cookie, so your server
can render the same class on the next request. `Button` and the invoker parts render
`type="button"` when they carry `command`; a hand-written `<button commandfor>` inside a `<form>`
needs `type="button"` before its `command` attributes, or the platform runs nothing.

## Pattern: Keyboard Shortcuts

`keymap` binds shortcuts on an island's host, a `Modal` lists them with `ShortcutList`, and an
`Announcer` paces what a live region reads:

```tsx
import type { Handle } from "remix/component";

import { Button, Modal } from "@sdxc/ui";
import { ShortcutList } from "@sdxc/ui/app";
import { Announcer } from "@sdxc/ui/behaviors";
import { keymap, whileLive } from "@sdxc/ui/mixins";
import { keyComboGlyphs } from "@sdxc/ui/utils";
import { clientEntry } from "remix/component";

export default clientEntry(
	"/components/shortcuts.tsx#default",
	function Shortcuts(handle: Handle<{ apple: boolean }>) {
		let announcer = new Announcer({ hold: 1200 });
		whileLive(handle, (model: Announcer, signal) =>
			model.addEventListener("change", () => handle.update(), { signal }),
		)(announcer);

		let save = () => announcer.announce("Saved");
		let openHelp = () => document.querySelector<HTMLDialogElement>("#shortcuts")?.showModal();

		return () => (
			<div mix={keymap({ "mod+s": save, "?": openHelp })}>
				<Button commandfor="shortcuts" command="show-modal">
					Keyboard shortcuts
				</Button>
				<Modal id="shortcuts" aria-label="Keyboard shortcuts">
					<ShortcutList>
						<ShortcutList.Item>
							<ShortcutList.Action>Save</ShortcutList.Action>
							<ShortcutList.Keys>
								{keyComboGlyphs("mod+s", handle.props.apple).map((key) => (
									<ShortcutList.Key>{key}</ShortcutList.Key>
								))}
							</ShortcutList.Keys>
						</ShortcutList.Item>
						<ShortcutList.Item>
							<ShortcutList.Action>Show shortcuts</ShortcutList.Action>
							<ShortcutList.Keys>
								<ShortcutList.Key>?</ShortcutList.Key>
							</ShortcutList.Keys>
						</ShortcutList.Item>
					</ShortcutList>
				</Modal>
				<div role="status" aria-live="polite">
					{announcer.current?.text ?? ""}
				</div>
			</div>
		);
	},
);
```

Bindings stand down while the user types in a field, composes with an IME, or works in a dialog
outside the host. `hotkey("mod+k")` on a `<dialog>` or popover is the one-shortcut shorthand.

## Pattern: Restyling A Component

`mix` adds declarations to a component's host, `parts` reaches the inner elements of a wrapper, and
the style recipes and animation factories compose with your own `css()` in one array:

```tsx
import { css } from "remix/component";

import { Card, TextField } from "@sdxc/ui";
import { zoom } from "@sdxc/ui/animations";
import { floatingSurface } from "@sdxc/ui/styles";

<Card mix={css({ maxInlineSize: "32rem" })} style={{ "--ui-radius-lg": "1rem" }}>
	<TextField name="username" mix={css({ "& input": { fontFamily: "var(--ui-font-mono)" } })}>
		<TextField.Label>Username</TextField.Label>
	</TextField>
</Card>

<div
	id="account-menu"
	popover="auto"
	mix={[floatingSurface(), zoom({ scale: 0.95 }), css({ paddingBlock: "0.5rem" })]}
>
	Signed in as Ada
</div>;
```

A `@sdxc/u` utility in `mix` overrides the component's own utility for the same property:
`<Text mix={text("xs")}>` renders extra-small text. To change a declaration the component sets
another way, override its `--ui-*` variable (as above), use `style`, or write the rule in a cascade
layer declared after `rmx`. When `parts` is not enough,
compose the underlying pieces (`Label`, `Input`, `Description`, `FieldError`) directly.

## Pattern: A Chart With A Legend

Charts render as accessible SVG on the server: every point is a focusable marker whose `label` is its
native tooltip. A `Chart.Legend` placed after the chart pairs its items with the series by order:

```tsx
import type { Handle } from "remix/component";

import { Chart } from "@sdxc/ui/app";
import { css } from "remix/component";

interface Point {
	x: number;
	y: number;
	label: string;
}

export function RevenueChart(handle: Handle<{ revenue: Point[]; refunds: Point[] }>) {
	return () => (
		<>
			<Chart
				width={480}
				height={240}
				xDomain={[0, 11]}
				yDomain={[0, 5000]}
				aria-label="Revenue by month"
			>
				<Chart.Line color={1} points={handle.props.revenue} />
				<Chart.Line
					color={3}
					points={handle.props.refunds}
					mix={[css({ "--ui-chart-line-dash": "4 4" })]}
				/>
			</Chart>
			<Chart.Legend aria-label="Series">
				<Chart.Legend.Item color={1}>Revenue</Chart.Legend.Item>
				<Chart.Legend.Item color={3}>Refunds</Chart.Legend.Item>
			</Chart.Legend>
		</>
	);
}
```

`color` picks one of the eight `--ui-chart-*` colors. `Chart.Area` plots inside a `Chart` the same
way; `Chart.Bar` and `Chart.Pie` are standalone SVGs sized by their own `width` and `height`.

## Pattern: A Message Thread That Follows New Turns

`messageFollow` keeps the log pinned to the newest turn until the reader scrolls away, then reveals
the jump-to-latest button:

```tsx
import type { Handle } from "remix/component";

import { Bubble, Message, MessageScroller, ScrollFollowModel, messageFollow } from "@sdxc/ui/chat";
import { clientEntry, css } from "remix/component";

interface Turn {
	id: string;
	text: string;
	mine: boolean;
}

export default clientEntry(
	"/components/thread.tsx#default",
	function Thread(handle: Handle<{ turns: Turn[] }>) {
		let model = new ScrollFollowModel({ pinned: true });

		return () => (
			<MessageScroller mix={css({ blockSize: "32rem" })}>
				<MessageScroller.Viewport mix={messageFollow(model)}>
					<MessageScroller.Content>
						{handle.props.turns.map((turn) => (
							<MessageScroller.Item key={turn.id} messageId={turn.id}>
								<Message>
									<Message.Content>
										<Bubble align={turn.mine ? "end" : "start"} variant="muted">
											<Bubble.Content>{turn.text}</Bubble.Content>
										</Bubble>
									</Message.Content>
								</Message>
							</MessageScroller.Item>
						))}
					</MessageScroller.Content>
				</MessageScroller.Viewport>
				<MessageScroller.Button aria-label="Jump to latest">Latest</MessageScroller.Button>
			</MessageScroller>
		);
	},
);
```

`messageId` is unique per turn; `scrollAnchor` on an item keeps that turn in place while earlier ones
load above it.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/ui": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
