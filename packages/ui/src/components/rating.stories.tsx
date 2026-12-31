/**
 * A score drawn in stars, whole and in part, in both sizes and on a scale of ten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Rating } from "./rating.js";

export default {
	withCount: () => (
		<Rating value={4.6}>
			<Rating.Count>(128)</Rating.Count>
		</Rating>
	),
	scores: () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			{[0, 1.5, 2.8, 4, 5].map((value) => (
				<Rating key={value} value={value}>
					<Rating.Count>{value.toFixed(1)}</Rating.Count>
				</Rating>
			))}
		</div>
	),
	small: () => (
		<Rating value={3.5} size="sm">
			<Rating.Count>42 reviews</Rating.Count>
		</Rating>
	),
	outOfTen: () => <Rating value={8.4} max={10} label="{value} out of {max}" />,
} satisfies Stories;
