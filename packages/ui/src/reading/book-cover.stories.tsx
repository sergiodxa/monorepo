/**
 * Book jackets with the shade along their spine: drawn covers side by side, a photograph
 * edge to edge, and the cloth that stands in while there is no art.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { BookCover } from "./book-cover.js";

/** Three jackets: a ground, a mark and two lines of title. */
const BOOKS = [
	{
		title: "The Weir at Hollin",
		ground: "oklch(0.3 0.05 230)",
		mark: "oklch(0.64 0.17 35)",
		ink: "oklch(0.95 0.02 85)",
	},
	{
		title: "Small Hours",
		ground: "oklch(0.88 0.05 85)",
		mark: "oklch(0.3 0.04 260)",
		ink: "oklch(0.25 0.03 260)",
	},
	{
		title: "A Grammar of Moths",
		ground: "oklch(0.42 0.07 150)",
		mark: "oklch(0.9 0.06 95)",
		ink: "oklch(0.96 0.02 95)",
	},
];

/** A plain press jacket: a ground, a circle of color and the title set across it. */
function Jacket(handle: Handle<(typeof BOOKS)[number]>) {
	return () => {
		let { ground, ink, mark, title } = handle.props;
		let [first, ...rest] = title.split(" ");
		return (
			<svg viewBox="0 0 200 300">
				<rect width="200" height="300" fill={ground} />
				<circle cx="100" cy="128" r="46" fill={mark} />
				<text
					x="100"
					y="228"
					fill={ink}
					font-size="22"
					font-family="Georgia, serif"
					text-anchor="middle"
				>
					{first}
				</text>
				<text
					x="100"
					y="254"
					fill={ink}
					font-size="15"
					font-style="italic"
					font-family="Georgia, serif"
					text-anchor="middle"
				>
					{rest.join(" ")}
				</text>
			</svg>
		);
	};
}

export default {
	jackets: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(3, minmax(0, 9rem))",
				gap: "1.5rem",
			})}
		>
			{BOOKS.map((book) => (
				<BookCover key={book.title} aria-label={`Cover of ${book.title}`}>
					<Jacket title={book.title} ground={book.ground} mark={book.mark} ink={book.ink} />
				</BookCover>
			))}
		</div>
	),
	photo: () => (
		<BookCover aria-label="Cover of High Water" mix={css({ maxInlineSize: "14rem" })}>
			<img src={storyPhoto(210, 800, 1200)} alt="" />
		</BookCover>
	),
	withoutArt: () => (
		<BookCover aria-label="Cover of an untitled proof" mix={css({ maxInlineSize: "9rem" })} />
	),
} satisfies Stories;
