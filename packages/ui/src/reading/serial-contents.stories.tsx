/**
 * A serial's contents in the order it reads, grouped into parts with an interlude set aside and a
 * chapter still to come, and the same chapters in the order they came out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { HeadingScope } from "../components/heading-scope.js";

import { SerialContents } from "./serial-contents.js";

/** One chapter of the serial. */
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

/** The contents in one order, under the switch between both. */
function Contents(handle: Handle<{ order: SerialContents.Order }>) {
	return () => (
		<HeadingScope
			level={2}
			mix={css({
				display: "grid",
				gap: "1.5rem",
				maxInlineSize: "36rem",
				fontFamily: "var(--ui-font-serif)",
			})}
		>
			<SerialContents.OrderSwitch order={handle.props.order} aria-label="Order of the contents">
				<SerialContents.OrderLink value="reading" href="/contents">
					Reading order
				</SerialContents.OrderLink>
				<SerialContents.OrderLink value="published" href="/contents">
					Order of publication
				</SerialContents.OrderLink>
			</SerialContents.OrderSwitch>
			<SerialContents
				items={CHAPTERS}
				order={handle.props.order}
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
						<SerialContents.Title
							href={chapter.published === undefined ? undefined : `/chapters/${chapter.slug}`}
						>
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
	);
}

export default {
	readingOrder: () => <Contents order="reading" />,
	orderOfPublication: () => <Contents order="published" />,
} satisfies Stories;
