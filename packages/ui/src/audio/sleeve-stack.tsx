/**
 * A record in its sleeve with the disc half out: the sleeve in front, the disc behind it showing
 * at the open edge. Under the pointer or focus, its own or a link's around it, the disc slides
 * further out and turns, when the reader allows motion, so a cover reads as an object.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** Prop types for {@link SleeveStack} and its parts. */
export namespace SleeveStack {
	/**
	 * The custom properties the stack reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** How far the disc shows at rest, as a share of its width; 28% by default. */
		"--ui-sleeve-stack-rest"?: string;
		/** How far the disc slides out under the pointer or focus; 40% by default. */
		"--ui-sleeve-stack-pull"?: string;
		/** How far the disc turns as it slides; 90deg by default. */
		"--ui-sleeve-stack-turn"?: string;
		/** The room kept beside the sleeve for the disc; 24% by default. */
		"--ui-sleeve-stack-room"?: string;
		/** The shadow under the sleeve. */
		"--ui-sleeve-stack-shadow"?: string;
		/** The sleeve's corner radius. */
		"--ui-sleeve-stack-radius"?: string;
	}

	/** Every native `<div>` attribute; holds a {@link SleeveStack.Disc} and a {@link SleeveStack.Sleeve}. */
	export interface Props extends TagProps<"div"> {}
}

/**
 * Renders the square stack, keeping room at its inline end for the disc. The disc moves when
 * the stack, or a link or button holding it, is under the pointer or has focus, so a sleeve
 * inside a card's link reacts to the whole card.
 *
 * @example
 * <SleeveStack>
 * 	<SleeveStack.Disc><VinylArt /></SleeveStack.Disc>
 * 	<SleeveStack.Sleeve><img src={cover} alt="Sleeve of Saudade for Machines" /></SleeveStack.Sleeve>
 * </SleeveStack>
 */
export function SleeveStack(handle: Handle<SleeveStack.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="sleeve-stack" {...rest} mix={mergeMix([stackStyles()], mix)} />;
	};
}

/** The disc behind the sleeve, clipped round; its art fills it. */
SleeveStack.Disc = function SleeveStackDisc(handle: Handle<TagProps<"div">>) {
	return () => (
		<div data-slot="sleeve-stack-disc" {...handle.props} data-sleeve-stack-part="disc" />
	);
};

/** The sleeve in front of the disc; its art, an image or a drawing, fills the square. */
SleeveStack.Sleeve = function SleeveStackSleeve(handle: Handle<TagProps<"div">>) {
	return () => (
		<div data-slot="sleeve-stack-sleeve" {...handle.props} data-sleeve-stack-part="sleeve" />
	);
};

/** Selects the disc while it slides out: under the stack's own hover and focus, or a holding link's. */
const ACTIVE_DISC =
	"&:is(:hover, :focus-within) [data-sleeve-stack-part=disc], :is(a, button):is(:hover, :focus-visible) & [data-sleeve-stack-part=disc]";

/** The stack's look: the square, the disc's rest and pulled positions, and the sleeve's shadow. */
function stackStyles() {
	return raw({
		"--sleeve-stack-side": "1",
		"&:dir(rtl)": { "--sleeve-stack-side": "-1" },
		position: "relative",
		display: "grid",
		aspectRatio: "1",
		marginInlineEnd: "var(--ui-sleeve-stack-room, 24%)",
		"& > *": { gridArea: "1 / 1" },
		"& [data-sleeve-stack-part=disc]": {
			"--ui-sleeve-stack-offset": "var(--ui-sleeve-stack-rest, 28%)",
			"--ui-sleeve-stack-angle": "0deg",
			margin: "3%",
			overflow: "clip",
			borderRadius: "50%",
			translate: "calc(var(--ui-sleeve-stack-offset) * var(--sleeve-stack-side)) 0",
			rotate: "calc(var(--ui-sleeve-stack-angle) * var(--sleeve-stack-side))",
		},
		[ACTIVE_DISC]: {
			"--ui-sleeve-stack-offset": "var(--ui-sleeve-stack-pull, 40%)",
			"--ui-sleeve-stack-angle": "var(--ui-sleeve-stack-turn, 90deg)",
		},
		"& [data-sleeve-stack-part=sleeve]": {
			position: "relative",
			overflow: "clip",
			borderRadius: "var(--ui-sleeve-stack-radius, 2px)",
			boxShadow: "var(--ui-sleeve-stack-shadow, 0 26px 40px -26px rgb(0 0 0 / 0.7))",
		},
		"& [data-sleeve-stack-part] > *": {
			display: "block",
			inlineSize: "100%",
			blockSize: "100%",
			objectFit: "cover",
		},
		"@media (prefers-reduced-motion: no-preference)": {
			"& [data-sleeve-stack-part=disc]": {
				transition: "translate 600ms cubic-bezier(0.3, 0.7, 0.4, 1), rotate 1400ms ease",
			},
		},
	});
}
