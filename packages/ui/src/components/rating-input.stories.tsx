/**
 * The stars someone picks a score with, before and after they pick one, in the form that posts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Button } from "./button.js";
import { RatingInput } from "./rating-input.js";

/** One name per star, lowest first. */
const LABELS = [
	"1 star — Poor",
	"2 stars — Fair",
	"3 stars — Good",
	"4 stars — Great",
	"5 stars — Excellent",
];

export default {
	empty: () => (
		<form method="post" action="/reviews" mix={vstack({ gap: 4, align: "start" })}>
			<RatingInput name="rating" required labels={LABELS}>
				<RatingInput.Legend>How would you rate this print?</RatingInput.Legend>
			</RatingInput>
			<Button type="submit">Post review</Button>
		</form>
	),
	picked: () => (
		<RatingInput name="rating" value={4} required labels={LABELS}>
			<RatingInput.Legend>How would you rate this print?</RatingInput.Legend>
		</RatingInput>
	),
} satisfies Stories;
