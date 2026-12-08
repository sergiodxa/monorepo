/**
 * A full-width strip above a page or the whole app for state that outlives one action, built
 * from parts: the tone's icon, the message, one fixing action and a close form. It sits in
 * the flow and pushes the frame down, so it never covers what it warns about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, grow, inlineFlex, items, justify, shrink } from "@sdxc/u/layout";
import { bs, is, minIs, pb, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { fontSize, leading, overflowWrap, pretty, weight } from "@sdxc/u/typography";

import type { SemanticColor } from "../utils/semantic-color.js";

import { semanticColorPanel } from "../styles/semantic-color-panel.js";

/** Default {@link Banner.Props.color}: an informational strip. */
const DEFAULT_COLOR: Banner.Color = "brand";

/** Prop types for {@link Banner} and its parts. */
export namespace Banner {
	/** Semantic tone of the strip: warning for billing, danger for a failing integration. */
	export type Color = SemanticColor;

	/** What the strip shares with its parts. */
	export interface Context {
		color: Color;
	}

	/**
	 * Every native `<section>` attribute, plus the tone; name the region landmark with
	 * `aria-label`, such as "Billing".
	 */
	export interface Props extends TagProps<"section"> {
		/** @default "brand" */
		color?: Color;
	}

	/** Every native `<span>` attribute; with no children it draws the tone's own icon. */
	export interface IconProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute. */
	export interface MessageProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute. */
	export interface ActionProps extends TagProps<"div"> {}

	/**
	 * Every native `<form>` attribute, plus the close button's accessible name; hidden inputs
	 * go in as children.
	 */
	export interface DismissProps extends Omit<TagProps<"form">, "method"> {
		/** Accessible name of the close button, such as "Dismiss". */
		closeLabel: string;
		/** @default "post" */
		method?: "get" | "post";
	}
}

/**
 * Renders the strip as a named region laying out whichever parts it holds in a wrapping row.
 * One banner at a time; it wraps on a phone and flows above the app frame, pushing it down.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the strip's markup.
 * @example
 * <Banner color="warning" aria-label="Billing">
 * 	<Banner.Icon />
 * 	<Banner.Message>Your card was declined.</Banner.Message>
 * 	<Banner.Action><LinkButton href="/billing">Update card</LinkButton></Banner.Action>
 * </Banner>
 * @example
 * <Banner aria-label="Maintenance">
 * 	<Banner.Icon />
 * 	<Banner.Message>Checks pause on Sunday.</Banner.Message>
 * 	<Banner.Dismiss action="/banners/dismiss" closeLabel="Dismiss"><input type="hidden" name="id" value="maintenance" /></Banner.Dismiss>
 * </Banner>
 */
export function Banner(handle: Handle<Banner.Props, Banner.Context>) {
	return () => {
		let { color = DEFAULT_COLOR, mix, ...rest } = handle.props;
		handle.context.set({ color });

		return (
			<section
				{...rest}
				data-color={color}
				data-slot="banner"
				mix={mergeMix(
					[
						semanticColorPanel(),
						flex(),
						flexWrap(),
						items("center"),
						gap(3),
						is("full"),
						minIs(0),
						pb("0.5rem"),
						pi("1rem"),
						raw({ borderWidth: "0", borderBlockEndWidth: "1px", borderStyle: "solid" }),
						fontSize("sm"),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The leading icon, hidden from assistive technology: the tone's own glyph, so a warning and a
 * failure read apart before the message does, or the children in its place.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the icon.
 */
Banner.Icon = function BannerIcon(handle: Handle<Banner.IconProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(Banner) as Banner.Context | undefined;
		return (
			<span
				aria-hidden="true"
				data-slot="banner-icon"
				{...rest}
				mix={mergeMix([inlineFlex(), shrink(0), fg("currentcolor")], mix)}
			>
				{children ?? <BannerToneIcon color={context?.color ?? DEFAULT_COLOR} />}
			</span>
		);
	};
};

/**
 * The message: what is wrong and what fixing it changes, in a sentence or two. It takes the
 * row's spare width and wraps above the action on a phone.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the message.
 */
Banner.Message = function BannerMessage(handle: Handle<Banner.MessageProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="banner-message"
				{...rest}
				mix={mergeMix(
					[
						grow(),
						raw({ flexBasis: "16rem" }),
						minIs(0),
						leading("snug"),
						weight("medium"),
						pretty(),
						overflowWrap("anywhere"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The one fixing action, such as an "Update payment method" button or link.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the action's box.
 */
Banner.Action = function BannerAction(handle: Handle<Banner.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="banner-action"
				{...rest}
				mix={mergeMix([flex(), items("center"), shrink(0)], mix)}
			/>
		);
	};
};

/**
 * Picks the icon a tone carries, so a warning and a failure read apart before
 * the message does.
 *
 * @param handle Runtime handle carrying the banner's tone.
 * @returns The render function producing the icon.
 */
function BannerToneIcon(handle: Handle<{ color: Banner.Color }>) {
	return () => {
		let { color } = handle.props;
		if (color === "success") return <CircleCheckIcon size={16} />;
		if (color === "danger") return <CircleAlertIcon size={16} />;
		if (color === "warning") return <TriangleAlertIcon size={16} />;
		return <InfoIcon size={16} />;
	};
}

/**
 * The close control of a dismissible strip: an icon button submitting its form, so the
 * dismissal reaches the server with or without JavaScript and the banner stays gone on the
 * next page. Leave it out for state that needs resolving.
 *
 * @param handle Runtime handle carrying the dismissal form's props.
 * @returns The render function producing the form's markup.
 */
Banner.Dismiss = function BannerDismiss(handle: Handle<Banner.DismissProps>) {
	return () => {
		let { closeLabel, method = "post", children, mix, ...rest } = handle.props;

		return (
			<form
				data-slot="banner-dismiss"
				{...rest}
				method={method}
				mix={mergeMix([flex(), shrink(0), raw({ marginInlineStart: "auto" })], mix)}
			>
				{children}
				<button
					type="submit"
					aria-label={closeLabel}
					title={closeLabel}
					mix={[
						inlineFlex(),
						items("center"),
						justify("center"),
						is("2rem"),
						bs("2rem"),
						rounded("md"),
						border({ width: 0 }),
						bg("transparent"),
						fg("currentcolor"),
						transition("background-color"),
						hover(bg("neutral.bg-tint-hover")),
						when("&:focus-visible", outline({ color: "brand.ring", width: 2 })),
					]}
				>
					<XIcon size={16} />
				</button>
			</form>
		);
	};
};
