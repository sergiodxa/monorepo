/**
 * How grown a note is, from seedling to evergreen: as chips, inside a sentence, and as a glyph
 * beside each title of a list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { listStyle } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";

import { GrowthStage } from "./growth-stage.js";

/** A few notes in a garden, with how grown each is. */
const NOTES = [
	{ title: "Index cards, one idea each", href: "/garden/index-cards", stage: "evergreen" },
	{ title: "Why levain likes a cold night", href: "/garden/levain", stage: "budding" },
	{ title: "Portuguese verbs by feel", href: "/garden/verbs", stage: "seedling" },
] as const;

/** Names for each stage, as a page shows them. */
const NAMES = { seedling: "Seedling", budding: "Budding", evergreen: "Evergreen" } as const;

export default {
	chips: () => (
		<div mix={[hstack({ gap: 2, align: "center" }), flexWrap()]}>
			<GrowthStage stage="seedling">Seedling</GrowthStage>
			<GrowthStage stage="budding">Budding</GrowthStage>
			<GrowthStage stage="evergreen">Evergreen</GrowthStage>
		</div>
	),
	inSentence: () => (
		<p mix={m(0)}>
			<GrowthStage stage="budding" variant="plain">
				Budding
			</GrowthStage>
			, last tended March 3
		</p>
	),
	glyphInList: () => (
		<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 2, align: "stretch" })]}>
			{NOTES.map((note) => (
				<li key={note.href} mix={hstack({ gap: 2, align: "center" })}>
					<GrowthStage stage={note.stage} variant="plain" aria-label={NAMES[note.stage]} />
					<a href={note.href} mix={fg("neutral.emphasis")}>
						{note.title}
					</a>
				</li>
			))}
		</ul>
	),
} satisfies Stories;
