# ADR-209: `@sdxc/ui` Components Are Composable Pieces

## Status

**Accepted** - 2026-11-28

## Background

The components in `@sdxc/ui/blog` (ADR-208) kept gaining props while five demo blogs were
built on them. Each blog wanted the parts in a slightly different arrangement, and each
arrangement became one more prop on one component: a slot for something beside the title,
a choice of where the date sits, a label override, an attribute bag for an inner link. The
same thing had already happened elsewhere in the package. Several components in `/app`,
`/docs` and `/landing` are a single function that takes a dozen props and draws five or six
distinct things inside, so an app that needs a different arrangement either adds another
prop to the package or copies the component.

The rule, as stated for the whole package: every component is composable. Each individual
piece is a separate small component, the combination is made per app, and context carries
data or behaviour between the pieces when they need it.

## Context

### What already works

Much of the package is already compound. `PostEntry` with `PostEntry.Kind`, `.Title`,
`.Date`, `.Lead` and `.Meta`; `Sidebar`, `Table`, `Card`, `Dialog`, `StatStrip`,
`StepList`, `Feature` and about forty others put the root in a function named after the
component and attach each part to it as a static. The prop types live in a type-only
namespace of the same name. `StatStrip`, `StepList`, `Feature`, `LandingSection`,
`TabbedStage` and `VideoPlayer` pass resolved values from the root to the parts through
`handle.context`.

### What breaks the rule

| Symptom                                                         | Example shape                                    |
| --------------------------------------------------------------- | ------------------------------------------------ |
| Slot props that take markup for a fixed place                   | `header`, `footer`, `extra`, `lead`, `aside`     |
| Placement props that move an inner part                         | `datePosition`, `iconSide`, `narrow="meta"`      |
| Label props that set visible text inside                        | `title`, `description`, `ctaLabel`, `emptyLabel` |
| Config arrays mapped to markup                                  | `links: { label, href, icon }[]`, `actions`      |
| Attribute bags forwarded to an inner element                    | `link={{ rel, "aria-current" }}`                 |
| Several distinct, separately useful things drawn by one element | header + nav + search + footer in one component  |

Each of these makes the package, not the app, decide the arrangement. Every new
arrangement is a package change, a breaking release, and one more branch in the
component.

## Decision

### 1. Compound shape: the root is the component, parts are statics

A composable component is a root function named after the component, with each part
attached to it as a static, and the prop types in a type-only namespace of the same name:

```tsx
export namespace Masthead {
	export interface Props extends TagProps<"header"> {
		size?: Size;
	}
	export interface TitleProps extends TagProps<"p"> {
		href?: string;
	}
	export interface Context {
		size: Size;
	}
}

export function Masthead(handle: Handle<Masthead.Props, Masthead.Context>) {
	return () => {
		let { children, mix, size = "md", ...rest } = handle.props;
		handle.context.set({ size });
		return (
			<header data-slot="masthead" {...rest} mix={mergeMix([…], mix)}>
				{children}
			</header>
		);
	};
}

Masthead.Title = function MastheadTitle(handle: Handle<Masthead.TitleProps>) {
	return () => {
		let context = handle.context.get(Masthead) as Masthead.Context | undefined;
		…
	};
}
```

- **The root is `X`, never `X.Root`.** It renders the outer element and provides context.
  This is what `PostEntry`, `Sidebar`, `Table`, `StatStrip` and the rest already do.
- **Parts are `X.Part` statics** whose function is named `XPart`, so a stack trace and the
  catalogue name the part. A part draws one thing: one element and what that element
  needs to be correct (its icon, its focus ring), never a second, separately useful thing.
- **A piece that stands on its own is a named export**, not a static. When the same piece
  makes sense outside the root (a tag list, a byline, a pager), it is its own component
  and the root's parts compose it; a static is for a part that only means something
  inside its root.
- **Every part forwards native attributes and `mix` to its element** and sets
  `data-slot="x-part"`, so a caller styles or wires a part directly instead of asking the
  root for an attribute bag. Layout selectors the root owns key on a separate marker
  (`data-x-part`), so a caller's own `data-slot` never breaks the layout.
- **Order and presence are the caller's.** The root lays out whichever parts it is given,
  in the order given; a part that is left out leaves no gap and no empty element.

### 2. Context carries resolved values and shared models, never callbacks

- The root declares its context as the second `Handle` type parameter and calls
  `handle.context.set(value)` **inside render**, every render, so parts always read the
  current value. Parts read it inside render with
  `handle.context.get(X) as X.Context | undefined` and fall back to the same defaults the
  root uses, so a part rendered alone in a test or a story still draws.
- **Data in context** is what the root resolves once for every part: a variant, a size,
  a layout, a heading level, generated ids that tie a label to its control
  (`aria-labelledby`, `aria-controls`), a group `name`.
- **Behaviour in context** is a stable model object set once in setup, a
  `TypedEventTarget` subclass from `remix/component`, which parts read once and subscribe
  to with `handle.signal`. It holds shared state (the selected tab, the open item) and
  dispatches change events, so only the parts that listen render again.
- **Parts report what happened with typed bubbling DOM events**, declared on
  `HTMLElementEventMap` and heard with `mix={on("x:change", …)}`. Context never carries a
  callback, and no part or root takes an `onX` prop.
- A nested part that provides its own context (a menu inside a player) is keyed by that
  part, `handle.context.get(X.Menu)`, so nested instances shadow each other correctly.
- Context does not cross sibling client entries, so an interactive compound hydrates as
  one client entry, or wires its parts through the platform (`commandfor`, `popovertarget`,
  ids) when they hydrate apart.

### 3. A prop for a variant, a piece for everything else

| Prop kind                                          | Verdict                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------- |
| One visual variant of the element itself           | Fine: `variant`, `size`, `tone`, `layout`, `featured`, `density`          |
| Data a component computes from, not maps to markup | Fine: chart points, a calendar month, a colour value, a date              |
| List the component needs whole, each item drawn    | Collection: `items` plus a render function as children (section 3.1)      |
| Native attributes and the accessible name          | Fine, passed natively: `href`, `aria-label`, `name`, `value`              |
| Slot for markup at a fixed place                   | Missing piece: `header`, `footer`, `extra`, `lead`, `aside` become parts  |
| Placement of an inner part                         | Missing piece: the caller places the part; the root lays out what it gets |
| Visible text inside the component                  | Missing piece: `title`, `description`, `ctaLabel` become parts' children  |
| Array whose entries each render markup             | Missing piece: `items`/`links`/`actions` become a list of item parts      |
| Attribute bag for an inner element                 | Missing piece: the inner element is a part taking its own attributes      |

A component whose only job is to arrange content it is handed (a section with a heading,
a lead and a body) is the root of a compound, not a component with three props.

### 3.1 Collections: the root owns the list, the caller owns each item

Some components need the whole list to do their job: they count it, group it, page or
navigate through it with the keyboard, open one item of it, or decide the empty state from
it. Such a component takes the list as `items` and its children as a function that draws
one item, the shape React Aria's collections use:

```tsx
<CheckRuns items={runs} stateOf={(run) => run.state}>
	{(run) => (
		<CheckRuns.Run key={run.id} state={run.state}>
			<CheckRuns.Name>{run.name}</CheckRuns.Name>
		</CheckRuns.Run>
	)}
</CheckRuns>
```

- **The root is generic over the item.** Its props are `X.Props<T>` with
  `items: readonly T[]` and `children: (item: T, index: number) => RemixNode`, so the
  render function's argument is typed from the list the caller passed, whatever shape the
  app's records have. The package names no required fields on `T`; anything the root
  computes from an item (a group, a status to count) is read through a part's props or an
  accessor prop such as `stateOf={(run) => run.state}`.
- **The root calls the function for every item**, wraps nothing around what it returns
  beyond what its layout needs, and places each result where the list goes. A tree calls it
  for every node at every depth and draws the nesting itself, passing the node's children
  list on to the next level.
- **When `children` already holds the root's parts**, the render function is a named
  prop, `renderX`, beside the list it draws (`Diff.File`'s `threads` and `renderThread`).
- **The caller draws the item from the root's item parts** and sets `key` on the element it
  returns. There is no default render: an item drawn the same way on several screens is a
  preset in the app.
- **A list the root never reads is plain children.** When the component only lays out
  whatever item parts it is given (a footer's columns, a menu's links), the caller writes
  the parts, mapping its own array if it has one; `items` exists only where the root needs
  the data.
- **Data the component draws itself stays data.** Chart points, calendar days, seat
  geometry and diagram steps have no per-item markup a caller chooses, so they remain a
  plain prop with no render function.

### 4. Apps assemble; presets live in the app

- Each app composes the pieces it needs. A combination used on several screens of one
  app becomes a thin component in that app's `resources/components/`, made only of
  package parts; the package ships no preset, no `Simple*` wrapper and no "batteries
  included" variant alongside the compound.
- The catalogue on sdxc.dev and each namespace's docs show the composition itself, so a
  reader copies the arrangement and changes it.
- A conversion breaks the API: the old props are removed in the same release, with no
  alias and no deprecated path, and every consumer in the repo is updated in the same
  pass. The release note lists the before and after for each removed prop.

## Consequences

### Positive

- **New arrangements need no package change** - an app reorders, drops or adds a part
  itself, so the components stop growing props per consumer.
- **Each part is small and testable** - a part has one element and one job, and renders
  alone with context defaults.
- **Styling and wiring are direct** - a caller puts `mix`, `aria-*` or `data-*` on the
  part it means instead of on an attribute bag.

### Negative

- **More markup at the call site** - the simplest use of a converted component is a few
  lines longer than its old one-prop form.
- **Breaking releases** - every converted component changes its API, and each app and
  demo that uses one is rewritten in the same pass.
- **Order is no longer enforced** - a caller can put parts in an order the design did not
  intend; the root's layout tolerates any order but cannot fix a poor one.

### Neutral

- Variant props stay, so a component with one element and a few looks is unchanged.
- Components that are already compound keep their shape; only leftover slot, label and
  placement props on them are converted.

## Alternatives Considered

### 1. Separate named exports for every part (`MastheadTitle`, `MastheadNav`)

**Rejected because**: forty-odd components already use statics, and a static keeps a
part discoverable from its root (`Masthead.` completes every part) without growing the
barrel. Named exports remain the shape for a piece that stands on its own.

### 2. `X.Root` plus parts

**Rejected because**: nothing in the package uses it, and `<X>` reads as the thing
itself where `<X.Root>` adds a word to every use.

### 3. Keep slot props and add parts beside them

**Rejected because**: two ways to fill one place means every component keeps both code
paths, and the props keep growing for the next arrangement.

### 4. Collection as a separate generic component

**Rejected because**: `<Collection items>` around plain item parts gives the caller nothing
an array's `map` does not, and leaves the root without the list it needs. The list belongs
on the component that reads it.

## References

- [ADR-186: `@sdxc/ui` namespaces](./ADR-186-ui-component-namespaces.md)
- [ADR-190: Remix markup helpers are components](./ADR-190-remix-components-not-remixnode-helpers.md)
- [ADR-208: `@sdxc/ui/blog`](./ADR-208-ui-blog-namespace.md)
- `docs/vendor/@remix-run/component/README.md`, section "Context"
