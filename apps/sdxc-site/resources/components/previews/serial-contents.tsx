/**
 * Live preview for `SerialContents`: a serial's contents in reading order, grouped into two
 * parts, with an interlude set aside, the reader's kept place marked and the next chapter still
 * to come, under the switch to order of publication.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { SerialContents } from "@sdxc/ui/reading/serial-contents";

/** One chapter of the preview's serial. */
interface Chapter {
	slug: string;
	label: string;
	title: string;
	part: { label: string; title: string };
	published?: string;
	meta: string;
	tone?: SerialContents.Tone;
	note?: string;
}

/** The two parts the chapters belong to. */
const PART_ONE = { label: "Part One", title: "The Low Water" };
const PART_TWO = { label: "Part Two", title: "The Sluice Gates" };

/** A serial whose interlude came out last but reads second, with a chapter still to come. */
const CHAPTERS: Chapter[] = [
	{
		slug: "one",
		label: "Chapter One",
		title: "Candlemas",
		part: PART_ONE,
		published: "2026-09-04",
		meta: "4 Sep · 9 min",
	},
	{
		slug: "interlude",
		label: "Interlude",
		title: "The Ferryman’s Count",
		part: PART_ONE,
		published: "2026-10-30",
		meta: "30 Oct · 4 min",
		tone: "aside",
		note: "Out of order on purpose: it came out last and reads here.",
	},
	{
		slug: "two",
		label: "Chapter Two",
		title: "What the River Kept",
		part: PART_TWO,
		published: "2026-09-18",
		meta: "Your place · 11 min",
	},
	{
		slug: "three",
		label: "Chapter Three",
		title: "High Water",
		part: PART_TWO,
		meta: "expected 12 Dec",
		tone: "forthcoming",
	},
];

/** The source the page shows, matching the markup below. */
const CODE = `import { SerialContents } from "@sdxc/ui/reading";

<SerialContents.OrderSwitch order="reading" aria-label="Order of the contents">
	<SerialContents.OrderLink value="reading" href="?">Reading order</SerialContents.OrderLink>
	<SerialContents.OrderLink value="published" href="?order=published">Order of publication</SerialContents.OrderLink>
</SerialContents.OrderSwitch>

<SerialContents
	items={chapters}
	order="reading"
	partOf={(chapter) => chapter.part}
	publishedOf={(chapter) => chapter.published}
	renderPart={(part) => (
		<SerialContents.Part>
			<SerialContents.PartLabel>{part.label}</SerialContents.PartLabel>
			{part.title}
		</SerialContents.Part>
	)}
>
	{(chapter) => (
		<SerialContents.Entry key={chapter.slug} tone={chapter.tone} marked={chapter.slug === place}>
			<SerialContents.Label>{chapter.label}</SerialContents.Label>
			<SerialContents.Title href={chapter.published ? \`/weir/\${chapter.slug}\` : undefined}>
				{chapter.title}
			</SerialContents.Title>
			<SerialContents.Meta>{chapter.meta}</SerialContents.Meta>
			{chapter.note ? <SerialContents.Note>{chapter.note}</SerialContents.Note> : null}
		</SerialContents.Entry>
	)}
</SerialContents>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<HeadingScope
			level={3}
			mix={[
				raw({
					display: "flex",
					flexDirection: "column",
					gap: "1.5rem",
					inlineSize: "100%",
					maxInlineSize: "36rem",
					paddingBlock: "1.5rem",
					paddingInline: "1rem",
					fontFamily: "var(--ui-font-serif)",
				}),
			]}
		>
			<SerialContents.OrderSwitch order="reading" aria-label="Order of the contents">
				<SerialContents.OrderLink value="reading" href="#">
					Reading order
				</SerialContents.OrderLink>
				<SerialContents.OrderLink value="published" href="#">
					Order of publication
				</SerialContents.OrderLink>
			</SerialContents.OrderSwitch>
			<SerialContents
				items={CHAPTERS}
				order="reading"
				partOf={(chapter) => chapter.part}
				publishedOf={(chapter) => chapter.published}
				renderPart={(part) => (
					<SerialContents.Part>
						<SerialContents.PartLabel>{part.label}</SerialContents.PartLabel>
						{part.title}
					</SerialContents.Part>
				)}
			>
				{(chapter) => (
					<SerialContents.Entry
						key={chapter.slug}
						tone={chapter.tone}
						marked={chapter.slug === "two"}
					>
						<SerialContents.Label>{chapter.label}</SerialContents.Label>
						<SerialContents.Title href={chapter.published === undefined ? undefined : "#"}>
							{chapter.title}
						</SerialContents.Title>
						<SerialContents.Meta>{chapter.meta}</SerialContents.Meta>
						{chapter.note === undefined ? null : (
							<SerialContents.Note>{chapter.note}</SerialContents.Note>
						)}
					</SerialContents.Entry>
				)}
			</SerialContents>
		</HeadingScope>
	),
};
