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
const CODE = `<NewsletterForm action="/subscribe" />

{/* In a narrow sidebar the button drops below the field */}
<NewsletterForm action="/subscribe" label="Get the monthly letter" submitLabel="Send it to me" />`;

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
			<NewsletterForm action="#" />
			<div mix={[raw({ maxInlineSize: "18rem" })]}>
				<NewsletterForm action="#" label="Get the monthly letter" submitLabel="Send it to me" />
			</div>
		</div>
	),
};
