/**
 * A set of expand/collapse sections built on {@link Disclosure}, stacked into
 * one divider-separated list. Each section holds its state on its native
 * `<details>` element; giving sibling {@link Accordion.Item}s the same `name`
 * makes the set exclusive through the platform's `<details name>` behavior,
 * closing whichever section was open as another opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { bg, borderEdge, fg } from "@sdxc/u/color";
import { opacity, rounded, transition, transitionDuration } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { justify, shrink } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, pb, pbe, pi } from "@sdxc/u/size";
import { hover, open, when } from "@sdxc/u/state";
import { rotate } from "@sdxc/u/transform";
import { pretty, text, textDecoration } from "@sdxc/u/typography";

import { Disclosure } from "./disclosure.js";

/**
 * Prop types for {@link Accordion} and its compound parts.
 */
export namespace Accordion {
	/**
	 * Props accepted by {@link Accordion}.
	 */
	export interface Props extends TagProps<"div"> {
		/** One or more {@link Accordion.Item} sections to stack into a list. */
		children: RemixNode;
	}

	/**
	 * Every prop {@link Disclosure.Props} accepts, unchanged: the section's
	 * `open` state and, when set to the same value across siblings, the
	 * `name` that makes the group exclusive.
	 */
	export interface ItemProps extends Disclosure.Props {}

	/** Every prop {@link Disclosure.TriggerProps} accepts, unchanged. */
	export interface TriggerProps extends Disclosure.TriggerProps {}

	/** Every prop {@link Disclosure.PanelProps} accepts, unchanged. */
	export interface ContentProps extends Disclosure.PanelProps {}
}

/**
 * Renders the list's root host: a plain `<div>` that stacks
 * {@link Accordion.Item} sections in normal block flow under one top rule, each
 * drawing the divider below it, so the list reads as one group. A landing FAQ
 * lays two of these in a container-query grid under a {@link LandingHeader},
 * sharing one `name` across columns so only one item opens at a time.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <Accordion>
 * 	<Accordion.Item>
 * 		<Accordion.Trigger>
 * 			{t("faq.refunds.question")}
 * 			<ChevronDownIcon data-slot="icon" aria-hidden />
 * 		</Accordion.Trigger>
 * 		<Accordion.Content>
 * 			<p>{t("faq.refunds.answer")}</p>
 * 		</Accordion.Content>
 * 	</Accordion.Item>
 * 	<Accordion.Item>
 * 		<Accordion.Trigger>
 * 			{t("faq.shipping.question")}
 * 			<ChevronDownIcon data-slot="icon" aria-hidden />
 * 		</Accordion.Trigger>
 * 		<Accordion.Content>
 * 			<p>{t("faq.shipping.answer")}</p>
 * 		</Accordion.Content>
 * 	</Accordion.Item>
 * </Accordion>
 * @example
 * <Accordion>
 * 	<Accordion.Item name="faq" open>
 * 		<Accordion.Trigger>
 * 			{t("faq.refunds.question")}
 * 			<ChevronDownIcon data-slot="icon" aria-hidden />
 * 		</Accordion.Trigger>
 * 		<Accordion.Content>
 * 			<p>{t("faq.refunds.answer")}</p>
 * 		</Accordion.Content>
 * 	</Accordion.Item>
 * 	<Accordion.Item name="faq">
 * 		<Accordion.Trigger>
 * 			{t("faq.shipping.question")}
 * 			<ChevronDownIcon data-slot="icon" aria-hidden />
 * 		</Accordion.Trigger>
 * 		<Accordion.Content>
 * 			<p>{t("faq.shipping.answer")}</p>
 * 		</Accordion.Content>
 * 	</Accordion.Item>
 * </Accordion>
 */
export function Accordion(handle: Handle<Accordion.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				mix={mergeMix(
					[is("full"), borderEdge("block-start", { color: "neutral", width: 1, style: "solid" })],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}

/**
 * Renders one section as {@link Disclosure} restyled into a flush list row:
 * only a block-end divider survives, and {@link Accordion} draws the top rule, so
 * every closed section is the same height. A trigger marked `aria-disabled="true"`
 * dims the whole section.
 *
 * @param handle Runtime handle carrying the host `<details>`'s props.
 * @returns The render function producing the section's markup.
 * @example
 * <Accordion.Item>
 * 	<Accordion.Trigger>
 * 		{t("faq.refunds.question")}
 * 		<ChevronDownIcon data-slot="icon" aria-hidden />
 * 	</Accordion.Trigger>
 * 	<Accordion.Content>
 * 		<p>{t("faq.refunds.answer")}</p>
 * 	</Accordion.Content>
 * </Accordion.Item>
 * @example
 * <Accordion.Item name="faq" open>
 * 	<Accordion.Trigger>
 * 		{t("faq.refunds.question")}
 * 		<ChevronDownIcon data-slot="icon" aria-hidden />
 * 	</Accordion.Trigger>
 * 	<Accordion.Content>
 * 		<p>{t("faq.refunds.answer")}</p>
 * 	</Accordion.Content>
 * </Accordion.Item>
 */
Accordion.Item = function AccordionItem(handle: Handle<Accordion.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<Disclosure
				{...rest}
				mix={mergeMix(
					[
						rounded("none"),
						borderEdge("inline-start", { width: "0", noStyleDefault: true }),
						borderEdge("inline-end", { width: "0", noStyleDefault: true }),
						borderEdge("block-start", { width: "0", noStyleDefault: true }),
						open(when('& summary [data-slot="icon"]', rotate(180))),
						when('&:has(> summary[aria-disabled="true"])', opacity(50)),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders {@link Accordion.TriggerProps.children} as the section's label row,
 * spread to opposite ends and underlined on hover. An icon element carrying
 * `data-slot="icon"` rotates 180 degrees while its section is open.
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the label row's markup.
 * @example
 * <Accordion.Trigger>
 * 	{t("faq.refunds.question")}
 * 	<ChevronDownIcon data-slot="icon" aria-hidden />
 * </Accordion.Trigger>
 * @example
 * <Accordion.Trigger aria-disabled="true">
 * 	{t("faq.archived.question")}
 * 	<ChevronDownIcon data-slot="icon" aria-hidden />
 * </Accordion.Trigger>
 */
Accordion.Trigger = function AccordionTrigger(handle: Handle<Accordion.TriggerProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<Disclosure.Trigger
				{...rest}
				mix={mergeMix(
					[
						justify("between"),
						pb(4),
						pi(0),
						rounded("sm"),
						/**
						 * The row runs flush to the column edge, so the focus ring is drawn inside it
						 * where an outer offset would be clipped by the band.
						 */
						when("&:focus-visible", raw({ outlineOffset: "-2px" })),
						hover([bg("transparent"), textDecoration("underline")]),
						when('& [data-slot="icon"]', [
							is(4),
							bs(4),
							shrink(),
							transition("transform", { duration: "200ms" }),
						]),
						media(
							"(prefers-reduced-motion: reduce)",
							when('& [data-slot="icon"]', transitionDuration("0s")),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders {@link Accordion.ContentProps.children} as the section's revealed body:
 * {@link Disclosure.Panel} running edge to edge like its trigger, with block-end
 * padding and small, muted text sized for supporting copy.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body's markup.
 * @example
 * <Accordion.Content>
 * 	<p>{t("faq.refunds.answer")}</p>
 * </Accordion.Content>
 */
Accordion.Content = function AccordionContent(handle: Handle<Accordion.ContentProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<Disclosure.Panel
				{...rest}
				mix={mergeMix([pi(0), pbe(4), fg("neutral"), text("sm"), pretty()], mix)}
			/>
		);
	};
};
