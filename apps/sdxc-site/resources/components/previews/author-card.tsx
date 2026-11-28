/**
 * Live preview for `AuthorCard`: the card that closes a post, with a portrait, role, bio,
 * links and a sign-up form under it, and a tinted, stacked card as a sidebar draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { AuthorCard, NewsletterForm } from "@sdxc/ui/blog";

/** The source the page shows, matching the markup below. */
const CODE = `<AuthorCard
	name="Maren Holt"
	initials="MH"
	subtitle="Writes about small tools and slow software"
	bio="Maren builds command lines for a living and keeps a notebook of the ones she wishes existed."
	href="/about"
	links={[
		{ label: "Website", href: "https://maren.example.com" },
		{ label: "RSS feed", href: "/feed.xml" },
	]}
>
	<NewsletterForm action="/subscribe" label="Get the monthly letter" />
</AuthorCard>

{/* In a sidebar */}
<AuthorCard name="Maren Holt" initials="MH" subtitle="Editor" layout="stack" variant="tinted" href="/about" />`;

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
				<AuthorCard
					name="Maren Holt"
					initials="MH"
					subtitle="Writes about small tools and slow software"
					bio="Maren builds command lines for a living and keeps a notebook of the ones she wishes existed."
					href="#"
					links={[
						{ label: "Website", href: "#" },
						{ label: "RSS feed", href: "#" },
					]}
				>
					<NewsletterForm action="#" label="Get the monthly letter" />
				</AuthorCard>
			</div>
			<div mix={[vstack({ gap: 0 }), raw({ flex: "0 1 14rem" })]}>
				<AuthorCard
					name="Maren Holt"
					initials="MH"
					subtitle="Editor"
					layout="stack"
					variant="tinted"
					href="#"
				/>
			</div>
		</div>
	),
};
