/**
 * The about page's invitations to get in touch, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Connect } from "~/resources/views/about/connect";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => (
		<Connect
			title={ENGLISH.labels.connect}
			note={ENGLISH.labels.connectNote}
			invitations={ENGLISH.connect}
		/>
	),
	spanish: () => (
		<Connect
			title={SPANISH.labels.connect}
			note={SPANISH.labels.connectNote}
			invitations={SPANISH.connect}
		/>
	),
} satisfies Stories;
