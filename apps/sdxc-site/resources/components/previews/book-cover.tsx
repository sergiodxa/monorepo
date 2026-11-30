/**
 * Live preview for `BookCover`: three jackets side by side, each drawn in SVG, with the shade
 * along the spine edge and an accessible name saying whose cover it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { BookCover } from "@sdxc/ui/reading/book-cover";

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

namespace Jacket {
	export interface Props {
		title: string;
		ground: string;
		mark: string;
		ink: string;
	}
}

/** A plain press jacket: a ground, a circle of colour and the title set across it. */
function Jacket(handle: Handle<Jacket.Props>) {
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

/** The source the page shows, matching the markup below. */
const CODE = `import { BookCover } from "@sdxc/ui/reading";

<BookCover aria-label="Cover of The Weir at Hollin">
	<svg viewBox="0 0 200 300">…</svg>
</BookCover>

// Beside its own title, the cover is decoration.
<a href="/weir">
	<BookCover><img src="/covers/weir.jpg" alt="" /></BookCover>
	The Weir at Hollin
</a>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gridTemplateColumns: "repeat(3, minmax(0, 9rem))",
					gap: "1.5rem",
					paddingBlock: "2rem",
					paddingInline: "1rem",
				}),
			]}
		>
			{BOOKS.map((book) => (
				<BookCover aria-label={`Cover of ${book.title}`}>
					<Jacket title={book.title} ground={book.ground} mark={book.mark} ink={book.ink} />
				</BookCover>
			))}
		</div>
	),
};
