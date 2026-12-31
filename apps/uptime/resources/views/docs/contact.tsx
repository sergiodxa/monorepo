/**
 * The form a docs reader asks a person with, and the confirmation that replaces it once the
 * question was sent. A refused form keeps the reader's own words and says what to change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Button, FieldError, Label, TextArea, TextField } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import routes from "~/routes/web";

/** The fields a reader may get wrong, each with the message it shows. */
export type ContactFieldName = "email" | "message";

/** What the form shows: the reader's own words back, and which fields need another look. */
export interface ContactState {
	values: { name: string; email: string; message: string; page: string };
	errors: Partial<Record<ContactFieldName, string>>;
	sent: boolean;
	/** Set when the honeypot token expired, which asks the reader to send the form again. */
	expired?: boolean;
	/** Set when the email could not be sent, which asks the reader to try again or later. */
	failed?: boolean;
}

namespace DocsContactView {
	export interface Props {
		view: ContactState;
		/** The form's honeypot fields, issued per request. */
		honeypot: HoneypotFields.Props;
		t: Translate;
	}
}

/** Renders the form, or the confirmation with the way back to the page it was asked from. */
export default function DocsContactView(handle: Handle<DocsContactView.Props>) {
	return () => {
		let { honeypot, t, view } = handle.props;
		let { errors, values } = view;

		return (
			<>
				{" "}
				<DocsPageHeader>
					<DocsPageHeader.Crumbs aria-label={t("app.layout.breadcrumbs.label")}>
						<DocsPageHeader.Crumb href={routes.docs.index.href()}>
							{t("docs.shell.root")}
						</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>{t("docs.contact.title")}</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>
						{view.sent ? t("docs.contact.sent.title") : t("docs.contact.title")}
					</DocsPageHeader.Title>
					<DocsPageHeader.Description>
						{view.sent ? t("docs.contact.sent.body") : t("docs.contact.lead")}
					</DocsPageHeader.Description>
				</DocsPageHeader>
				{view.sent ? (
					<p mix={[m(0), text("base")]}>
						<a href={values.page || routes.docs.index.href()} mix={[fg("brand"), weight("medium")]}>
							{values.page ? t("docs.contact.sent.back") : t("docs.contact.sent.hub")}
						</a>
					</p>
				) : (
					<form
						method="post"
						action={routes.docs.contact.action.href()}
						noValidate
						mix={[vstack({ gap: 5, align: "stretch" }), raw({ maxInlineSize: "36rem" })]}
					>
						<HoneypotFields {...honeypot} />
						<input type="hidden" name="page" value={values.page} />
						{view.expired || view.failed ? (
							<p role="alert" mix={[m(0), text("sm"), fg("warning")]}>
								{view.expired ? t("docs.contact.errors.expired") : t("docs.contact.errors.send")}
							</p>
						) : null}
						<TextField name="name" defaultValue={values.name} autoComplete="name">
							<TextField.Label>{t("docs.contact.name")}</TextField.Label>
						</TextField>
						<TextField
							type="email"
							name="email"
							defaultValue={values.email}
							autoComplete="email"
							required
							color={errors.email ? "danger" : undefined}
						>
							<TextField.Label>{t("docs.contact.email")}</TextField.Label>
							<TextField.Description>{t("docs.contact.emailHint")}</TextField.Description>
							<TextField.Error>{errors.email}</TextField.Error>
						</TextField>
						<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
							<Label htmlFor="docs-contact-message">{t("docs.contact.message")}</Label>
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
								{t("docs.contact.submit")}
							</Button>
						</div>
					</form>
				)}
			</>
		);
	};
}
