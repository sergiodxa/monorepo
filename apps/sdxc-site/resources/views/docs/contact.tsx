/**
 * The page a docs reader the guides did not help writes to the author from: the form, the form
 * with what to correct or why it was held back, and the thank-you.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Honeypot } from "@sdxc/honeypot";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Button, FieldError, Label, TextArea, TextField } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import { CONTACT_INBOX, DISCORD_URL } from "~/config/constants";
import routes from "~/routes/web";

/** The fields a reader may get wrong, each with the message it shows. */
export const FIELD_MESSAGES = {
	email: "Enter the email address the reply should go to.",
	message: "Write your question before sending.",
} as const;

/** What the page shows: the reader's own words back, and which fields need another look. */
export interface ContactState {
	values: { name: string; email: string; message: string; page: string };
	errors: Partial<Record<keyof typeof FIELD_MESSAGES, string>>;
	/** `sent` thanks the reader; `expired` and `failed` keep the form with a notice above it. */
	state: "form" | "sent" | "expired" | "failed";
}

/** The notice each refused-but-kept state opens the form with. */
const NOTICES = {
	expired: "This form was open too long to send. Check your message and send it again.",
	failed: `Your message couldn’t be sent right now. Try again in a moment, or email ${CONTACT_INBOX} directly.`,
} as const;

namespace ContactView {
	export interface Props {
		contact: ContactState;
		/** The hidden fields that tell a person from a script, absent when they cannot be issued. */
		trap?: Honeypot.Fields;
	}
}

/** The form, or the thank-you once the message is sent. */
export default function ContactView(handle: Handle<ContactView.Props>) {
	return () => {
		let { contact, trap } = handle.props;
		let { errors, state, values } = contact;
		let sent = state === "sent";

		return (
			<>
				<DocsPageHeader>
					<DocsPageHeader.Crumbs>
						<DocsPageHeader.Crumb href={routes.docs.index.href()}>
							Documentation
						</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>Contact</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>
						{sent ? "Thanks, your message is on its way" : "Contact"}
					</DocsPageHeader.Title>
					<DocsPageHeader.Description>
						{sent
							? "The reply comes from a person, to the address you gave, usually within a few days."
							: "Still stuck after reading the guides? Ask here and the reply goes to your inbox."}
					</DocsPageHeader.Description>
				</DocsPageHeader>

				<p mix={[m("1.5rem", 0, 0, 0), text("base")]}>
					Join the{" "}
					<a href={DISCORD_URL} mix={[fg("brand"), weight("medium")]}>
						Discord community
					</a>
					.
				</p>

				{sent ? (
					<p mix={[m("2rem", 0, 0, 0), text("base")]}>
						<a href={values.page || routes.docs.index.href()} mix={[fg("brand"), weight("medium")]}>
							{values.page ? "Back to the page you were reading" : "Back to the documentation"}
						</a>
					</p>
				) : (
					<form
						method="post"
						action={routes.docs.contact.action.href()}
						noValidate
						mix={[
							vstack({ gap: 5, align: "stretch" }),
							m("2rem", 0, 0, 0),
							raw({ maxInlineSize: "36rem" }),
						]}
					>
						{trap ? <HoneypotFields {...trap} /> : null}
						<input type="hidden" name="page" value={values.page} />
						{state === "expired" || state === "failed" ? (
							<p role="alert" mix={[m(0), text("sm"), fg("warning")]}>
								{NOTICES[state]}
							</p>
						) : null}
						<TextField name="name" defaultValue={values.name} autoComplete="name">
							<TextField.Label>Name (optional)</TextField.Label>
						</TextField>
						<TextField
							type="email"
							name="email"
							defaultValue={values.email}
							autoComplete="email"
							required
							color={errors.email ? "danger" : undefined}
						>
							<TextField.Label>Email</TextField.Label>
							<TextField.Description>Where the reply should go.</TextField.Description>
							<TextField.Error>{errors.email}</TextField.Error>
						</TextField>
						<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
							<Label htmlFor="docs-contact-message">Message</Label>
							<TextArea
								id="docs-contact-message"
								name="message"
								rows={6}
								required
								defaultValue={values.message}
								color={errors.message ? "danger" : undefined}
								aria-invalid={errors.message ? "true" : undefined}
								aria-describedby={errors.message ? "docs-contact-message-error" : undefined}
							/>
							{errors.message ? (
								<FieldError id="docs-contact-message-error">{errors.message}</FieldError>
							) : null}
						</div>
						<div>
							<Button type="submit" variant="solid" color="brand">
								Send message
							</Button>
						</div>
					</form>
				)}
			</>
		);
	};
}
