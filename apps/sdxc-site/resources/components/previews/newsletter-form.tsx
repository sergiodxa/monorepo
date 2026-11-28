/**
 * Live preview for `NewsletterForm`: a blog's sign-up with its email field and button side by
 * side, and the same form in a narrow sidebar column, where the button drops below the field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { NewsletterForm } from "@sdxc/ui/blog";

/** The source the page shows, matching the markup below. */
const CODE = `<NewsletterForm action="/subscribe">
	<NewsletterForm.Field>
		<NewsletterForm.Label>Email address</NewsletterForm.Label>
		<NewsletterForm.Input />
	</NewsletterForm.Field>
	<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
</NewsletterForm>

{/* In a narrow sidebar the button drops below the field */}
<NewsletterForm action="/subscribe">
	<NewsletterForm.Field>
		<NewsletterForm.Label>Get the monthly letter</NewsletterForm.Label>
		<NewsletterForm.Input />
	</NewsletterForm.Field>
	<NewsletterForm.Submit>Send it to me</NewsletterForm.Submit>
</NewsletterForm>`;

/** What the preview registry reads: the source to show, and the two forms to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				vstack({ gap: 8, align: "stretch" }),
				raw({ inlineSize: "100%", maxInlineSize: "36rem" }),
			]}
		>
			<NewsletterForm action="#">
				<NewsletterForm.Field>
					<NewsletterForm.Label>Email address</NewsletterForm.Label>
					<NewsletterForm.Input />
				</NewsletterForm.Field>
				<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
			</NewsletterForm>
			<div mix={[raw({ maxInlineSize: "18rem" })]}>
				<NewsletterForm action="#">
					<NewsletterForm.Field>
						<NewsletterForm.Label>Get the monthly letter</NewsletterForm.Label>
						<NewsletterForm.Input />
					</NewsletterForm.Field>
					<NewsletterForm.Submit>Send it to me</NewsletterForm.Submit>
				</NewsletterForm>
			</div>
		</div>
	),
};
