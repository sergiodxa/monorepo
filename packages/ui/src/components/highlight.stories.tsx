/**
 * Matched words marked in a search result, in every color and across a long excerpt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Highlight } from "./highlight.js";
import { Link } from "./link.js";

/** Every color a mark takes. */
const COLORS = ["brand", "neutral", "success", "warning", "danger"] as const;

/** The result's title, split where the query matched. */
const TITLE = [
	{ text: "Nested ", match: false },
	{ text: "layouts", match: true },
	{ text: " with shared ", match: false },
	{ text: "layout", match: true },
	{ text: " data", match: false },
];

export default {
	colors: () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			{COLORS.map((color) => (
				<span key={color} mix={text("sm")}>
					<Highlight segments={TITLE} color={color} />
				</span>
			))}
		</div>
	),
	searchResult: () => (
		<article mix={[vstack({ gap: 1, align: "stretch" }), maxIs("34rem")]}>
			<Link href="/guides/routing">
				<Highlight segments={TITLE} color="warning" />
			</Link>
			<p mix={[m(0), text("sm"), fg("neutral")]}>
				<Highlight
					segments={[
						{ text: "A parent ", match: false },
						{ text: "layout", match: true },
						{ text: " loads what every page under it reads, so a child ", match: false },
						{ text: "layout", match: true },
						{ text: " only asks for its own records and the ", match: false },
						{ text: "layouts", match: true },
						{ text: " above it stay on screen while it does.", match: false },
					]}
					color="warning"
				/>
			</p>
		</article>
	),
} satisfies Stories;
