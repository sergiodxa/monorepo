/**
 * A band of Encore's landing, the five cards of the deck, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Deck } from "~/resources/views/encore/landing/deck";

export default {
	english: () => encoreBand(<Deck />),
	spanish: () => encoreBand(<Deck />, "es-AR"),
	japanese: () => encoreBand(<Deck />, "ja"),
} satisfies Stories;
