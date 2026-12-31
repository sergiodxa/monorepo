/**
 * The button of Encore's header that turns the page's sounds on, on Encore's own ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { EncoreSoundToggle } from "~/resources/components/encore-sound-toggle";

export default {
	off: () => encoreBand(<EncoreSoundToggle label="Sound effects" />),
} satisfies Stories;
