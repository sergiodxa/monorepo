/**
 * A band of Encore's landing, the nights the game is for, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Details } from "~/resources/views/encore/landing/details";

export default {
	english: () => encoreBand(<Details />),
	spanish: () => encoreBand(<Details />, "es-AR"),
	japanese: () => encoreBand(<Details />, "ja"),
} satisfies Stories;
