/**
 * Live preview for `ReviewCard`: two reviews of a print, one verified with what was bought and
 * a helpful vote, one shorter with no title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { ReviewCard } from "@sdxc/ui";

/** The source the page shows. */
const CODE = `<ReviewCard>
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
			<form method="post" action="/reviews/81/helpful">
				<button type="submit">Helpful (12)</button>
			</form>
		</ReviewCard.Helpful>
	</ReviewCard.Footer>
</ReviewCard>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "34rem" })]}>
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
						<form method="post" action="#helpful">
							<button
								type="submit"
								mix={[
									raw({
										padding: "0.25rem 0.625rem",
										border: "1px solid var(--ui-neutral-border)",
										borderRadius: "999px",
										font: "inherit",
										color: "var(--ui-neutral-fg)",
										backgroundColor: "transparent",
										cursor: "pointer",
									}),
								]}
							>
								Helpful (12)
							</button>
						</form>
					</ReviewCard.Helpful>
				</ReviewCard.Footer>
			</ReviewCard>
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
		</div>
	),
};
