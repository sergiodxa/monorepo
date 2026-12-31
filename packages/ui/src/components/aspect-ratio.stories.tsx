/**
 * Pictures held to three shapes beside each other, and the space a picture reserves while it loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { bg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { bs, fit, is, m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { storyPhoto } from "../test/story-page.js";

import { AspectRatio } from "./aspect-ratio.js";
import { Badge } from "./badge.js";

/** What one tile of the media row shows. */
interface TileProps {
	title: string;
	detail: string;
	ratio: AspectRatio.Props["ratio"];
	width: string;
	hue: number;
}

/** A captioned picture cropped to its tile's shape. */
function Tile(handle: Handle<TileProps>) {
	return () => (
		<figure mix={[vstack({ gap: 2, align: "stretch" }), is(handle.props.width), m(0)]}>
			<AspectRatio ratio={handle.props.ratio} mix={rounded("lg")}>
				<img
					src={storyPhoto(handle.props.hue)}
					alt=""
					mix={[is("100%"), bs("100%"), fit("cover")]}
				/>
			</AspectRatio>
			<figcaption mix={vstack({ gap: 1, align: "start" })}>
				<span mix={[text("sm"), weight("medium")]}>{handle.props.title}</span>
				<Badge variant="secondary" color="neutral">
					{handle.props.detail}
				</Badge>
			</figcaption>
		</figure>
	);
}

export default {
	ratios: () => (
		<div mix={[hstack({ gap: 5, align: "start" }), flexWrap()]}>
			<Tile
				title="Opening keynote"
				detail="16 / 9 · 42 min"
				ratio="16 / 9"
				width="13rem"
				hue={230}
			/>
			<Tile title="Season 3 cover" detail="1 / 1 · cover art" ratio="1 / 1" width="9rem" hue={15} />
			<Tile title="Slide deck" detail="4 / 3 · 24 slides" ratio={4 / 3} width="11rem" hue={150} />
		</div>
	),
	reservedSpace: () => (
		<div mix={is("16rem")}>
			<AspectRatio ratio={4 / 3} mix={[rounded("lg"), bg("neutral.bg-tint-pressed")]} />
		</div>
	),
} satisfies Stories;
