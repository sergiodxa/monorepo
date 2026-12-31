/**
 * The pieces the Malfoid Puzzle pages share: the header, the call to the App Store before and
 * after release, a framed screenshot and an illustration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs, p } from "@sdxc/u/size";

import { puzzleBand } from "~/app/test/story-bands";
import { PUZZLE_COPY } from "~/resources/content/malfoid/puzzle";
import {
	PuzzleAppStoreCall,
	PuzzleArt,
	PuzzleHeader,
	PuzzlePhone,
} from "~/resources/views/malfoid/puzzle/parts";

const ENGLISH = PUZZLE_COPY["en"];

const SPANISH = PUZZLE_COPY["es-AR"];

export default {
	header: () => puzzleBand(<PuzzleHeader copy={ENGLISH} />),
	headerInSpanish: () => puzzleBand(<PuzzleHeader copy={SPANISH} />, "es-AR"),
	comingSoon: () => puzzleBand(<PuzzleAppStoreCall copy={ENGLISH} href={null} />),
	appStore: () =>
		puzzleBand(<PuzzleAppStoreCall copy={ENGLISH} href="https://apps.apple.com/app/example/id1" />),
	phone: () =>
		puzzleBand(
			<div mix={[p(4), maxIs("18rem")]}>
				<PuzzlePhone screen="play-at-your-pace" copy={ENGLISH} sizes="280px" />
			</div>,
		),
	art: () =>
		puzzleBand(
			<div mix={[p(4), maxIs("18rem")]}>
				<PuzzleArt art="greenhouse-garden" copy={ENGLISH} sizes="280px" />
			</div>,
		),
} satisfies Stories;
