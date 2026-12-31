/**
 * The author at the end of a post with a sign-up under the bio, in a sidebar with a picture, and as
 * a name alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { storyPhoto } from "../test/story-page.js";

import { AuthorCard } from "./author-card.js";
import { NewsletterForm } from "./newsletter-form.js";

export default {
	endOfPost: () => (
		<AuthorCard mix={[is("full"), maxIs("40rem")]}>
			<AuthorCard.Portrait initials="MH" />
			<AuthorCard.Details>
				<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
				<AuthorCard.Subtitle>Writes about small tools and slow software</AuthorCard.Subtitle>
				<AuthorCard.Bio>
					Maren builds command lines for a living and keeps a notebook of the ones she wishes
					existed.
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
	),
	sidebar: () => (
		<AuthorCard layout="stack" variant="tinted" mix={[is("full"), maxIs("14rem")]}>
			<AuthorCard.Portrait image={storyPhoto(262, 400, 400)} initials="MH" />
			<AuthorCard.Details>
				<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
				<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
				<AuthorCard.Bio>Small tools, slow software.</AuthorCard.Bio>
			</AuthorCard.Details>
		</AuthorCard>
	),
	nameOnly: () => (
		<AuthorCard mix={[is("full"), maxIs("40rem")]}>
			<AuthorCard.Portrait initials="MH" />
			<AuthorCard.Details>
				<AuthorCard.Name>Maren Holt</AuthorCard.Name>
			</AuthorCard.Details>
		</AuthorCard>
	),
} satisfies Stories;
