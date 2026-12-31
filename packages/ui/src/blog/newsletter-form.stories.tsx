/**
 * A sign-up in a post's column, in a sidebar where the button drops below the field, and while it is
 * being sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { NewsletterForm } from "./newsletter-form.js";

/** Props accepted by {@link SignUp}. */
interface SignUpProps {
	label: string;
	submit: string;
	width: string;
	/** Fills the field and shows the button at work. */
	pending?: boolean;
}

/** The form at a column's width. */
function SignUp(handle: Handle<SignUpProps>) {
	return () => {
		let { label, submit, width, pending } = handle.props;
		return (
			<NewsletterForm action="/subscribe" mix={[is("full"), maxIs(width)]}>
				<NewsletterForm.Field>
					<NewsletterForm.Label>{label}</NewsletterForm.Label>
					<NewsletterForm.Input defaultValue={pending ? "maren@example.com" : undefined} />
				</NewsletterForm.Field>
				<NewsletterForm.Submit isPending={pending}>{submit}</NewsletterForm.Submit>
			</NewsletterForm>
		);
	};
}

export default {
	inColumn: () => <SignUp label="Email address" submit="Subscribe" width="36rem" />,
	inSidebar: () => <SignUp label="Get the monthly letter" submit="Send it to me" width="18rem" />,
	pending: () => <SignUp label="Email address" submit="Subscribe" width="36rem" pending />,
} satisfies Stories;
