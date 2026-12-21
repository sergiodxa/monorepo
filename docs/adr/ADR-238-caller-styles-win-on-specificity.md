# ADR-238: A Caller's `mix` Wins on Specificity in One Shared Cascade Layer

## Status

**Implemented** - 2026-12-21

## Background

`@remix-run/component` 1.5.0 changed where `css()` rules land. Up to 1.4.0 every generated class
had its own cascade layer, `@layer rmx.<class>`, declared in the order the page first used each
class, so when two classes set the same property on one element the class used later won,
whatever either selector's specificity. From 1.5.0 every rule goes into one shared `@layer rmx`
block, and the cascade resolves by specificity, then by insertion order.

Upgrading to Remix 3.5.0 brought that change into every app and package.

## Context

- `mergeMix` in `@sdxc/u` merges a component's own utilities with the caller's `mix` into one
  class. It put the component's styles in `@layer defaults` and the caller's in `@layer overrides`,
  nested inside that class. Under 1.4.0 those were sub-layers of the class's own layer. Under 1.5.0
  they become `rmx.defaults` and `rmx.overrides`, and a layer's own rules beat its sub-layers, so
  every plain `css()` rule on the page outranked every caller's `mix`. A guide's section heading
  lost its spacing to the Typeset flow rule this way.
- Many rules written under the old model only worked by page order. A `data-size="lg"` button
  drew at the small text size, `Split.Copy`'s checklist kept markdown list padding, a stuck agenda
  marker never took its brand color. Under specificity each of these now draws as written.
- A few rules only looked right because of page order and now lose: a colored toast's variant
  background outranked its frosted background, and `Split.Copy`'s `& li` reached the items of an
  ordered list nested in the copy.
- A `@keyframes` rule is valid only outside a style rule. The runtime lifts one out from the top
  of a `css()` object or from inside a top-level conditional at-rule, not from under a selector.

## Decision

- `mergeMix` keeps the component's utilities as plain rules of the merged class and nests the
  caller's under `&:not(#\#)`. That selector matches every element and carries an ID's
  specificity, so the caller's utilities beat any class-based selector: the component's own
  states and an ancestor's descendant rules alike.
- `mergeMix` lifts definition at-rules (`@keyframes`, `@property`, `@font-face`) out of the
  caller's tree before nesting it, keeping the conditional at-rules around them.
- Everywhere else, specificity is the contract. A rule that must win is written as the more
  specific one: a variant sets a custom property and the base rule reads it once, and a
  descendant rule names exactly the elements it means.

## Consequences

### Positive

- Which rule wins no longer depends on which component a page happened to render first.
- Every variant and state selector written as `&[data-…]` now applies wherever it matches.

### Negative

- A caller's `mix` outranks every class-based rule, so an ancestor can no longer restyle an
  element whose caller passed the same property.
- Pages shift wherever the old order hid a rule. The sdxc site and Uptime's public pages were
  compared element by element against 1.4.0; apps whose pages need local data were not.

## Alternatives Considered

- **Hold `@remix-run/component` at 1.4.0.** It would keep the page-order behavior, but every later
  Remix release builds on 1.5.0.
- **One combined `css()` call per element.** It would settle conflicts between utilities on the
  same element, at the cost of class reuse, and still leave an ancestor's descendant rule able to
  beat the element's own class.
