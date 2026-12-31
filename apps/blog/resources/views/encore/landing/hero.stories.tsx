/**
 * A band of Encore's landing, the app's promise and its screens, in each language it is written
 * in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Hero } from "~/resources/views/encore/landing/hero";

export default {
	english: () => encoreBand(<Hero />),
	spanish: () => encoreBand(<Hero />, "es-AR"),
	japanese: () => encoreBand(<Hero />, "ja"),
} satisfies Stories;
