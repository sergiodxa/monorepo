/**
 * A band of Encore's landing, the questions a group asks, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Questions } from "~/resources/views/encore/landing/questions";

export default {
	english: () => encoreBand(<Questions />),
	spanish: () => encoreBand(<Questions />, "es-AR"),
	japanese: () => encoreBand(<Questions />, "ja"),
} satisfies Stories;
