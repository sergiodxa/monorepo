/**
 * The arrow on each side of a surface, pointing at what the surface belongs to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { bg, border, fg, fill } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flexWrap, hstack, relative, vstack } from "@sdxc/u/layout";
import { bs, is, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { OverlayArrow } from "./overlay-arrow.js";

/** A surface with its arrow, named after the side of the trigger it sits on. */
function Surface(handle: Handle<{ placement: OverlayArrow.Placement }>) {
	return () => (
		<div
			mix={[
				relative(),
				p(3),
				rounded("lg"),
				bg("neutral.solid"),
				fg("neutral.onSolid"),
				text("sm"),
				weight("medium"),
			]}
		>
			<OverlayArrow placement={handle.props.placement} mix={fill("neutral.solid")}>
				<svg width={8} height={8} viewBox="0 0 8 8" aria-hidden="true">
					<path d="M0 0 L4 4 L8 0" />
				</svg>
			</OverlayArrow>
			{handle.props.placement}
		</div>
	);
}

/** The square standing for what the surface belongs to. */
function Trigger() {
	return () => (
		<div mix={[is(10), bs(10), rounded("md"), border({ color: "neutral", width: 1 })]} />
	);
}

export default {
	placements: () => (
		<div mix={[hstack({ gap: 8, align: "center" }), flexWrap()]}>
			<div mix={vstack({ gap: 3, align: "center" })}>
				<Surface placement="top" />
				<Trigger />
			</div>
			<div mix={vstack({ gap: 3, align: "center" })}>
				<Trigger />
				<Surface placement="bottom" />
			</div>
			<div mix={hstack({ gap: 3, align: "center" })}>
				<Surface placement="left" />
				<Trigger />
			</div>
			<div mix={hstack({ gap: 3, align: "center" })}>
				<Trigger />
				<Surface placement="right" />
			</div>
		</div>
	),
} satisfies Stories;
