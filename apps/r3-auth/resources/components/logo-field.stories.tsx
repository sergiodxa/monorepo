/**
 * The logo control: with the app's initial, with a logo, with the logo about to be removed, and
 * asking again for a file the form lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { logoField } from "~/app/http/view-models/logo-field";
import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import LogoField from "~/resources/components/logo-field";

/** The control as the form for a new app shows it. */
const FIELD = logoField(STORY_CONTEXT, { name: "Reader" });

export default {
	initial: () => <LogoField {...FIELD} />,
	logo: () => <LogoField {...FIELD} src={STORY_PICTURE} />,
	removing: () => <LogoField {...FIELD} src={STORY_PICTURE} removing />,
	refused: () => <LogoField {...FIELD} error="Choose the logo again." focusOnLoad />,
} satisfies Stories;
