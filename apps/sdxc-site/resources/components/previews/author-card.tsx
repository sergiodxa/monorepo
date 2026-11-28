/**
 * Live preview for `AuthorCard`: the card that closes a post, with a portrait, subtitle, bio,
 * links and a sign-up form in its footer, and a tinted, stacked card as a sidebar draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { AuthorCard, NewsletterForm } from "@sdxc/ui/blog";

/** The source the page shows, matching the markup below. */
const CODE = `<AuthorCard>
	<AuthorCard.Portrait initials="MH" />
	<AuthorCard.Details>
		<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
		<AuthorCard.Subtitle>Writes about small tools and slow software</AuthorCard.Subtitle>
		<AuthorCard.Bio>
			Maren builds command lines for a living and keeps a notebook of the ones she wishes existed.
		</AuthorCard.Bio>
		<AuthorCard.Links>
			<AuthorCard.Link href="https://maren.example.com">Website</AuthorCard.Link>
			<AuthorCard.Link href="/feed.xml">RSS feed</AuthorCard.Link>
		</AuthorCard.Links>
	</AuthorCard.Details>
	<AuthorCard.Footer>
		<NewsletterForm action="/subscribe">
			<NewsletterForm.Field>
				<NewsletterForm.Label>Get the monthly letter</NewsletterForm.Label>
				<NewsletterForm.Input />
			</NewsletterForm.Field>
			<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
		</NewsletterForm>
	</AuthorCard.Footer>
</AuthorCard>

{/* In a sidebar */}
<AuthorCard layout="stack" variant="tinted">
	<AuthorCard.Portrait initials="MH" />
	<AuthorCard.Details>
		<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
		<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
	</AuthorCard.Details>
</AuthorCard>`;

/** What the preview registry reads: the source to show, and the two cards to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				hstack({ gap: 8, align: "start" }),
				raw({ inlineSize: "100%", flexWrap: "wrap", paddingBlock: "1rem" }),
			]}
		>
			<div mix={[raw({ flex: "1 1 24rem", maxInlineSize: "40rem" })]}>
				<AuthorCard>
					<AuthorCard.Portrait initials="MH" />
					<AuthorCard.Details>
						<AuthorCard.Name href="#">Maren Holt</AuthorCard.Name>
						<AuthorCard.Subtitle>Writes about small tools and slow software</AuthorCard.Subtitle>
						<AuthorCard.Bio>
							Maren builds command lines for a living and keeps a notebook of the ones she wishes
							existed.
						</AuthorCard.Bio>
						<AuthorCard.Links>
							<AuthorCard.Link href="#">Website</AuthorCard.Link>
							<AuthorCard.Link href="#">RSS feed</AuthorCard.Link>
						</AuthorCard.Links>
					</AuthorCard.Details>
					<AuthorCard.Footer>
						<NewsletterForm action="#">
							<NewsletterForm.Field>
								<NewsletterForm.Label>Get the monthly letter</NewsletterForm.Label>
								<NewsletterForm.Input />
							</NewsletterForm.Field>
							<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
						</NewsletterForm>
					</AuthorCard.Footer>
				</AuthorCard>
			</div>
			<div mix={[vstack({ gap: 0 }), raw({ flex: "0 1 14rem" })]}>
				<AuthorCard layout="stack" variant="tinted">
					<AuthorCard.Portrait initials="MH" />
					<AuthorCard.Details>
						<AuthorCard.Name href="#">Maren Holt</AuthorCard.Name>
						<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
					</AuthorCard.Details>
				</AuthorCard>
			</div>
		</div>
	),
};
