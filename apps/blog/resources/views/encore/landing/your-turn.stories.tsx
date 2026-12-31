/**
 * A band of Encore's landing, the three cards a visitor can draw, in each language it is written
 * in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { YourTurn } from "~/resources/views/encore/landing/your-turn";

export default {
	english: () => encoreBand(<YourTurn />),
	spanish: () => encoreBand(<YourTurn />, "es-AR"),
	japanese: () => encoreBand(<YourTurn />, "ja"),
} satisfies Stories;
