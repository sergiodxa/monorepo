/**
 * A band of Encore's landing, a round in three screens, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Round } from "~/resources/views/encore/landing/round";

export default {
	english: () => encoreBand(<Round />),
	spanish: () => encoreBand(<Round />, "es-AR"),
	japanese: () => encoreBand(<Round />, "ja"),
} satisfies Stories;
