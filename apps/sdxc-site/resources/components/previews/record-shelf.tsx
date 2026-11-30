/**
 * Live preview for `RecordShelf`: seven records spine out on one shelf, LPs, singles and a
 * cassette at their own heights and in their own sleeve colours. Hover or tab along the row
 * and each spine rises out of it; on a phone the shelf scrolls sideways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { RecordShelf } from "@sdxc/ui/audio";

/** The source the page shows, matching the markup below. */
const CODE = `import { RecordShelf } from "@sdxc/ui/audio";

<RecordShelf items={records} aria-label="The record shelf, spine out">
	{(record) => (
		<RecordShelf.Spine
			key={record.slug}
			href={\`/records/\${record.slug}\`}
			height={record.format}
			thickness={record.thickness}
			color={record.paper}
			ink={record.ink}
			accent={record.accent}
		>
			<RecordShelf.Title>{record.title}</RecordShelf.Title>
			<RecordShelf.Artist>{record.artist}</RecordShelf.Artist>
		</RecordShelf.Spine>
	)}
</RecordShelf>`;

/** The records on the preview's shelf. */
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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "40rem" })]}>
			<RecordShelf
				items={RECORDS}
				aria-label="The record shelf, spine out"
				mix={[raw({ "--ui-record-shelf-height": "16rem" })]}
			>
				{(record) => (
					<RecordShelf.Spine
						href={`#${record.slug}`}
						height={record.format}
						thickness={record.thickness}
						color={record.paper}
						ink={record.ink}
						accent={record.accent}
					>
						<RecordShelf.Title>{record.title}</RecordShelf.Title>
						<RecordShelf.Artist>{record.artist}</RecordShelf.Artist>
					</RecordShelf.Spine>
				)}
			</RecordShelf>
		</div>
	),
};
