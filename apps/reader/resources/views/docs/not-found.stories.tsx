/**
 * Stories of the answer to an address in the help that holds no guide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_T_ES } from "~/app/test/stories";
import { StoryHelp } from "~/app/test/story-help";
import HelpNotFound from "~/resources/views/docs/not-found";

export default {
	notFound: () => (
		<StoryHelp path="/docs/keyboard-shortcut">
			<HelpNotFound t={STORY_T} query="keyboard shortcut" />
		</StoryHelp>
	),
	longAddress: () => (
		<StoryHelp path="/docs/how" spanish>
			<HelpNotFound
				t={STORY_T_ES}
				query="como importo todas las suscripciones que tenia en otro lector_de_feeds_antes_de_que_cerrara"
			/>
		</StoryHelp>
	),
} satisfies Stories;
