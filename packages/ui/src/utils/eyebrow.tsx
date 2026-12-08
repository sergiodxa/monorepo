/**
 * The label above a landing headline, shared by band headers, the hero and the
 * announcement chip so every label on a page draws from one set of looks. Given an
 * `href` it renders a link with a trailing arrow that nudges on hover.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { mergeMix } from "@sdxc/u/general";

import type { LandingEyebrowVariant } from "../styles/landing.js";

import { eyebrow } from "../styles/landing.js";

/**
 * Prop types for {@link Eyebrow}.
 */
export namespace Eyebrow {
	/**
	 * Props accepted by {@link Eyebrow}; any other attribute lands on the label's element.
	 */
	export interface Props extends Omit<TagProps<"span">, "children" | "mix" | "slot"> {
		/** Which look the label draws. */
		variant: LandingEyebrowVariant | "special";
		/** Turns the label into a link with a trailing arrow. */
		href?: string;
		/** Index a `numbered` label leads with, such as `"01"`. */
		index?: RemixNode;
		/** The `data-slot` the label carries, for hosts that name it after themselves. */
		slot?: string;
		/** Extra styling, applied after the eyebrow look. */
		mix?: TagProps<"span">["mix"];
		/** The label. */
		children: RemixNode;
	}
}

/**
 * Renders the label as a `span`, or as an `a` ending in an arrow when `href` is set.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the label.
 */
export function Eyebrow(handle: Handle<Eyebrow.Props>) {
	return () => {
		let { children, href, index, mix, slot, variant, ...rest } = handle.props;
		let resolvedSlot = slot ?? "eyebrow";
		let content = (
			<>
				{index !== undefined ? <span data-slot="eyebrow-index">{index}</span> : null}
				{children}
				{href ? <ArrowRightIcon aria-hidden="true" data-slot="eyebrow-arrow" /> : null}
			</>
		);

		if (href) {
			return (
				<a
					{...(rest as Record<string, unknown>)}
					href={href}
					data-slot={resolvedSlot}
					data-variant={variant}
					mix={mergeMix(eyebrow(), mix as TagProps<"a">["mix"])}
				>
					{content}
				</a>
			);
		}

		return (
			<span
				{...rest}
				data-slot={resolvedSlot}
				data-variant={variant}
				mix={mergeMix(eyebrow(), mix)}
			>
				{content}
			</span>
		);
	};
}
