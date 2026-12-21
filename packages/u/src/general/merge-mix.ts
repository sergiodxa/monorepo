/**
 * Merges a component's own `mix` with the one its caller passes, so a caller's
 * utility overrides the component's utility for the same property. Every class
 * shares one cascade layer, so the merge emits one class whose caller styles sit
 * under an ID-strength selector and win on specificity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { MixInput } from "@remix-run/component";

import type { CSSStyles } from "../internal/css-styles.js";
import type { UtilityMixin } from "../internal/descriptor.js";

import { compose, isUtility, merge, nest } from "../internal/descriptor.js";

import { combine } from "./combine.js";

/**
 * The leaves of a `mix` value, split into utilities, whose style trees merge,
 * and every other mixin, which applies unchanged.
 */
interface MixParts<Node extends Element> {
	utilities: UtilityMixin<Node>[];
	others: MixInput<Node>[];
}

/**
 * Flattens `input` the way a `mix` prop does, dropping falsy values and
 * keeping each leaf's position within its group.
 */
function split<Node extends Element>(
	input: MixInput<Node>,
	parts: MixParts<Node> = { utilities: [], others: [] },
): MixParts<Node> {
	if (!input) return parts;
	if (Array.isArray(input)) {
		for (let item of input as ReadonlyArray<MixInput<Node>>) split(item, parts);
		return parts;
	}
	if (isUtility<Node>(input)) parts.utilities.push(input);
	else parts.others.push(input);
	return parts;
}

/**
 * Matches every element with an ID's specificity, since no element's id is `#`. The
 * caller's utilities nest under it, so they win over any class-based selector: the
 * component's own states and an ancestor's descendant rules alike.
 */
const OVERRIDE_SELECTOR = "&:not(#\\#)";

/** At-rules that wrap rules conditionally, which stay valid inside a selector. */
const CONDITIONAL_AT_RULE = /^@(?:media|supports|container|layer|scope|starting-style)(?![-\w])/i;

/** A style tree split into the at-rules that define something and every other rule. */
interface SplitStyles {
	definitions: CSSStyles;
	rules: CSSStyles;
}

/**
 * Lifts definition at-rules (`@keyframes`, `@property`, `@font-face`) out of `styles`,
 * keeping the conditional at-rules around them. A definition is valid only outside a
 * selector, so it must sit beside the override selector rather than inside it.
 */
function splitDefinitions(styles: CSSStyles): SplitStyles {
	let definitions: Record<string, unknown> = {};
	let rules: Record<string, unknown> = {};
	for (let [key, value] of Object.entries(styles as Record<string, unknown>)) {
		let isTree = typeof value === "object" && value !== null;
		if (isTree && key.startsWith("@") && !CONDITIONAL_AT_RULE.test(key)) {
			definitions[key] = value;
		} else if (isTree && CONDITIONAL_AT_RULE.test(key)) {
			let inner = splitDefinitions(value as CSSStyles);
			if (Object.keys(inner.definitions).length > 0) definitions[key] = inner.definitions;
			if (Object.keys(inner.rules).length > 0) rules[key] = inner.rules;
		} else {
			rules[key] = value;
		}
	}
	return { definitions: definitions as CSSStyles, rules: rules as CSSStyles };
}

/** Nests `styles` under the override selector, with its definitions left beside it. */
function overrideStyles(styles: CSSStyles): CSSStyles {
	let { definitions, rules } = splitDefinitions(styles);
	return merge(definitions, nest(OVERRIDE_SELECTOR, rules));
}

/**
 * Applies `mix` on top of `base`: the utilities of both render as one class,
 * `mix`'s under an ID-strength selector, so they win whatever class selector
 * `base` or an ancestor styles the element with. Other mixins apply unchanged;
 * with no utility in `mix`, `base` renders exactly as it would alone.
 *
 * @param base The component's own mixins.
 * @param mix The caller's mixins, which win on any property both set.
 * @returns A value for the host element's `mix` prop.
 * @example <span mix={mergeMix([fg("neutral"), text("sm")], mix)} />
 */
export function mergeMix<Node extends Element = Element>(
	base: MixInput<Node>,
	mix: MixInput<Node>,
): MixInput<Node> {
	let overrides = split(mix);
	if (overrides.utilities.length === 0) return [base, mix];
	let defaults = split(base);
	return [
		...defaults.others,
		...overrides.others,
		combine<Node>([...defaults.utilities, compose<Node>(overrides.utilities, overrideStyles)]),
	];
}
