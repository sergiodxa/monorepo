/**
 * A record collection spine out: LPs, singles and a cassette at their own heights and in their own
 * colors, each rising under the pointer, and a shelf with its measures and its board changed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { RecordShelf } from "./record-shelf.js";

/** The records on the shelf. */
const RECORDS: {
	slug: string;
	title: string;
	artist: string;
	format: RecordShelf.Height;
	thickness: RecordShelf.Thickness;
	paper: string;
	ink: string;
	accent: string;
}[] = [
	{
		slug: "saudade",
		title: "Saudade for Machines",
		artist: "Tram Bell",
		format: "lp",
		thickness: "thick",
		paper: "#f2e3c4",
		ink: "#1d1a16",
		accent: "#d4682f",
	},
	{
		slug: "harbour",
		title: "Harbour Fog",
		artist: "Night Ferry",
		format: "lp",
		thickness: "medium",
		paper: "#1f3b57",
		ink: "#f4efe4",
		accent: "#8fc1e3",
	},
	{
		slug: "seven",
		title: "Seven Hills",
		artist: "Lumen Harbor",
		format: "single",
		thickness: "thin",
		paper: "#c8352b",
		ink: "#fff6ea",
		accent: "#1d1a16",
	},
	{
		slug: "felt",
		title: "Felt Hammers",
		artist: "Achterberg Trio",
		format: "lp",
		thickness: "medium",
		paper: "#e9e4d8",
		ink: "#2b2925",
		accent: "#3a6b4f",
	},
	{
		slug: "kitchen",
		title: "Kitchen Tape",
		artist: "Noor",
		format: "cassette",
		thickness: "thick",
		paper: "#f6c445",
		ink: "#1d1a16",
		accent: "#1d1a16",
	},
	{
		slug: "rain",
		title: "Rain on Zinc",
		artist: "Velvet Cartography",
		format: "lp",
		thickness: "thin",
		paper: "#3d2f4f",
		ink: "#f2e9ff",
		accent: "#f6c445",
	},
	{
		slug: "bells",
		title: "Bells",
		artist: "Contour Lines",
		format: "single",
		thickness: "medium",
		paper: "#d9e7dc",
		ink: "#18322a",
		accent: "#c8352b",
	},
];

/** One record in its own sleeve's colors. */
function RecordSpine(handle: Handle<{ record: (typeof RECORDS)[number] }>) {
	return () => {
		let { accent, artist, format, ink, paper, slug, thickness, title } = handle.props.record;
		return (
			<RecordShelf.Spine
				href={`/records/${slug}`}
				height={format}
				thickness={thickness}
				color={paper}
				ink={ink}
				accent={accent}
			>
				<RecordShelf.Title>{title}</RecordShelf.Title>
				<RecordShelf.Artist>{artist}</RecordShelf.Artist>
			</RecordShelf.Spine>
		);
	};
}

export default {
	collection: () => (
		<RecordShelf
			items={RECORDS}
			aria-label="The record shelf, spine out"
			mix={css({ maxInlineSize: "40rem", "--ui-record-shelf-height": "16rem" })}
		>
			{(record) => <RecordSpine key={record.slug} record={record} />}
		</RecordShelf>
	),
	oakBoard: () => (
		<RecordShelf
			items={RECORDS.slice(0, 4)}
			aria-label="Played this week"
			mix={css({
				maxInlineSize: "24rem",
				"--ui-record-shelf-height": "14rem",
				"--ui-record-shelf-gap": "0.5rem",
				"--ui-record-shelf-board-color": "oklch(0.6 0.08 65)",
				"--ui-record-shelf-board-width": "24px",
				"--ui-record-shelf-bookend-color": "oklch(0.45 0.07 60)",
			})}
		>
			{(record) => <RecordSpine key={record.slug} record={record} />}
		</RecordShelf>
	),
} satisfies Stories;
