/**
 * What guests thought of a stay: its score over the share of each star and a score per
 * category, and the stars alone for a place opinions split on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import {
	CircleCheckIcon,
	KeyRoundIcon,
	MapPinIcon,
	MessageCircleIcon,
	SparklesIcon,
	TagIcon,
} from "@sdxc/icons";

import { RatingBreakdown } from "./rating-breakdown.js";

/** Share of a well-liked stay's reviews at each star level, five stars first. */
const LIKED = [
	{ label: "5 stars", share: 0.89 },
	{ label: "4 stars", share: 0.08 },
	{ label: "3 stars", share: 0.02 },
	{ label: "2 stars", share: 0.01 },
	{ label: "1 star", share: 0 },
];

/** The same for a place some loved and some left early. */
const SPLIT = [
	{ label: "5 stars", share: 0.38 },
	{ label: "4 stars", share: 0.14 },
	{ label: "3 stars", share: 0.09 },
	{ label: "2 stars", share: 0.12 },
	{ label: "1 star", share: 0.27 },
];

export default {
	starsAndCategories: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<RatingBreakdown>
				<RatingBreakdown.Score score={4.86}>
					<RatingBreakdown.Count>128 reviews</RatingBreakdown.Count>
				</RatingBreakdown.Score>
				<RatingBreakdown.Group kind="stars" aria-label="Ratings by star">
					{LIKED.map((star) => (
						<RatingBreakdown.Bar
							key={star.label}
							value={star.share}
							display={`${Math.round(star.share * 100)}%`}
						>
							{star.label}
						</RatingBreakdown.Bar>
					))}
				</RatingBreakdown.Group>
				<RatingBreakdown.Group kind="categories" aria-label="Ratings by category">
					<RatingBreakdown.Bar value={4.9} display="4.9">
						<SparklesIcon />
						Cleanliness
					</RatingBreakdown.Bar>
					<RatingBreakdown.Bar value={4.9} display="4.9">
						<CircleCheckIcon />
						Accuracy
					</RatingBreakdown.Bar>
					<RatingBreakdown.Bar value={5} display="5.0">
						<KeyRoundIcon />
						Check-in
					</RatingBreakdown.Bar>
					<RatingBreakdown.Bar value={4.8} display="4.8">
						<MessageCircleIcon />
						Communication
					</RatingBreakdown.Bar>
					<RatingBreakdown.Bar value={4.7} display="4.7">
						<MapPinIcon />
						Location
					</RatingBreakdown.Bar>
					<RatingBreakdown.Bar value={4.6} display="4.6">
						<TagIcon />
						Value
					</RatingBreakdown.Bar>
				</RatingBreakdown.Group>
			</RatingBreakdown>
		</div>
	),
	starsOnly: () => (
		<div mix={css({ maxInlineSize: "22rem" })}>
			<RatingBreakdown>
				<RatingBreakdown.Score score={3.24}>
					<RatingBreakdown.Count>1,406 reviews</RatingBreakdown.Count>
				</RatingBreakdown.Score>
				<RatingBreakdown.Group kind="stars" aria-label="Ratings by star">
					{SPLIT.map((star) => (
						<RatingBreakdown.Bar
							key={star.label}
							value={star.share}
							display={`${Math.round(star.share * 100)}%`}
						>
							{star.label}
						</RatingBreakdown.Bar>
					))}
				</RatingBreakdown.Group>
			</RatingBreakdown>
		</div>
	),
} satisfies Stories;
