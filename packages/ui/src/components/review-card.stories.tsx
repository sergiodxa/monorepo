/**
 * What buyers wrote about a product: one review with every part, and a run of them with less to say.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "./button.js";
import { ReviewCard } from "./review-card.js";

export default {
	withEverything: () => (
		<div style={{ maxInlineSize: "34rem" }}>
			<ReviewCard>
				<ReviewCard.Header>
					<ReviewCard.Rating value={5} />
					<ReviewCard.Title>Better in person</ReviewCard.Title>
				</ReviewCard.Header>
				<ReviewCard.Body>
					<p>Heavy paper, rich colour, and the oak frame came without a scratch.</p>
				</ReviewCard.Body>
				<ReviewCard.Footer>
					<ReviewCard.Author>Maya R.</ReviewCard.Author>
					<ReviewCard.Date>2 weeks ago</ReviewCard.Date>
					<ReviewCard.Verified>Verified buyer</ReviewCard.Verified>
					<ReviewCard.Meta>50×70 · Oak frame</ReviewCard.Meta>
					<ReviewCard.Helpful>
						<form method="post" action="/reviews/maya/helpful">
							<Button type="submit" variant="outline" color="neutral" size="sm">
								Helpful (12)
							</Button>
						</form>
					</ReviewCard.Helpful>
				</ReviewCard.Footer>
			</ReviewCard>
		</div>
	),
	list: () => (
		<div style={{ maxInlineSize: "34rem" }}>
			<ReviewCard>
				<ReviewCard.Header>
					<ReviewCard.Rating value={4} />
				</ReviewCard.Header>
				<ReviewCard.Body>Lovely print. Took a week longer than I hoped to arrive.</ReviewCard.Body>
				<ReviewCard.Footer>
					<ReviewCard.Author>Tomás</ReviewCard.Author>
					<ReviewCard.Date>1 month ago</ReviewCard.Date>
					<ReviewCard.Meta>30×40 · Unframed</ReviewCard.Meta>
				</ReviewCard.Footer>
			</ReviewCard>
			<ReviewCard>
				<ReviewCard.Header>
					<ReviewCard.Rating value={2} />
					<ReviewCard.Title>The frame I ordered was not the frame I got</ReviewCard.Title>
				</ReviewCard.Header>
				<ReviewCard.Body>
					<p>
						I chose walnut and received black. Support answered the same day and offered to swap it,
						but that meant packing a 70×100 print back into its tube on my own.
					</p>
					<p>The print itself is sharp, with deep blacks and no banding in the sky.</p>
				</ReviewCard.Body>
				<ReviewCard.Footer>
					<ReviewCard.Author>Ingrid Sørensen</ReviewCard.Author>
					<ReviewCard.Date>3 months ago</ReviewCard.Date>
					<ReviewCard.Verified>Verified buyer</ReviewCard.Verified>
				</ReviewCard.Footer>
			</ReviewCard>
		</div>
	),
} satisfies Stories;
