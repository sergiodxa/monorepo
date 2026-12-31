/**
 * `/docs/contact` is where a docs reader the guides did not help writes to the author: a short
 * form that emails the inbox with the reader's address as reply-to, so an answer goes straight
 * back to them. The page they came from rides along, so the question arrives with its context.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ValidationError } from "@sdxc/validate";

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { ContactState } from "~/resources/views/docs/contact";

import emails from "~/app/emails";
import { DocsContactSchema, sameSitePath } from "~/app/http/validators/docs-contact";
import { NOINDEX } from "~/app/initializers/seo";
import { buildGuidesNav } from "~/app/services/navigation";
import { absoluteUrl, CONTACT_INBOX } from "~/config/constants";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import ContactView, { FIELD_MESSAGES } from "~/resources/views/docs/contact";
import routes from "~/routes/web";

/** The query parameter the success redirect sets, which swaps the form for the thank-you. */
const SENT_PARAM = "sent";

/** The fields a validation failure names, each mapped to the message it shows. */
function errorsOf(error: ValidationError): ContactState["errors"] {
	let errors: ContactState["errors"] = {};
	for (let issue of error.issues) {
		let key = issue.path?.[0];
		let name = typeof key === "object" && key !== null ? key.key : key;
		if (name === "email" || name === "message") errors[name] = FIELD_MESSAGES[name];
	}
	return errors;
}

/** A form field as a string, or empty when it is missing or a file. */
function field(form: FormData, name: string): string {
	let value = form.get(name);
	return typeof value === "string" ? value : "";
}

/**
 * Renders the page inside the guides' shell: the form, or the thank-you once sent. The page is
 * left out of search results, since it answers no question of its own.
 */
async function renderContactPage(view: ContactState, init?: ResponseInit) {
	let ctx = getContext();
	let tree = await buildGuidesNav();
	let fields = view.state === "sent" ? null : await ctx.honeypot.issue();
	if (fields !== null && isFailure(fields))
		ctx.log.fail(fields.error, { docs_contact: "honeypot" });

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title="Contact — sdxc"
			description="Ask the author a question the guides did not answer."
			robots={NOINDEX}
			siteFooter={false}
		>
			<DocsLayout
				tree={tree}
				filterQuery={ctx.url.searchParams.get("filter")}
				activePath={routes.docs.contact.index.href()}
			>
				<ContactView
					contact={view}
					trap={fields === null || isFailure(fields) ? undefined : fields.data}
				/>
			</DocsLayout>
		</DocumentLayout>,
		init,
	);
}

/** The `303` to the thank-you, still carrying the page the reader came from. */
function sentRedirect(page: string): Response {
	let params = new URLSearchParams({ [SENT_PARAM]: "1" });
	if (page) params.set("page", page);
	let location = `${routes.docs.contact.index.href()}?${params}`;
	return new Response(null, { status: 303, headers: { location } });
}

export default createController(routes.docs.contact, {
	actions: {
		/**
		 * GET /docs/contact — the empty form, keeping `?page=` only when it is a path on this
		 * site, or the thank-you after `?sent=1`.
		 */
		index(ctx) {
			let page = sameSitePath(ctx.url.searchParams.get("page") ?? "");
			let sent = ctx.url.searchParams.get(SENT_PARAM) === "1";
			return renderContactPage({
				values: { name: "", email: "", message: "", page },
				errors: {},
				state: sent ? "sent" : "form",
			});
		},

		/**
		 * POST /docs/contact — a trapped bot is thanked without an email, an expired or invalid
		 * form comes back (`400`), a valid one emails the inbox and redirects (`303`), and a
		 * failed delivery keeps the reader's words and names the inbox to write to (`502`).
		 */
		async action(ctx) {
			let values = {
				name: field(ctx.formData, "name"),
				email: field(ctx.formData, "email"),
				message: field(ctx.formData, "message"),
				page: sameSitePath(field(ctx.formData, "page")),
			};

			let trap = ctx.honeypotOutcome;
			if (isFailure(trap)) {
				ctx.log.set({ docs_contact: { refused: "honeypot", reason: trap.error.code } });
				if (trap.error.code === "expired" || trap.error.code === "too-fast") {
					return renderContactPage({ values, errors: {}, state: "expired" }, { status: 400 });
				}
				if (trap.error.code === "misconfigured") {
					return renderContactPage({ values, errors: {}, state: "failed" }, { status: 500 });
				}
				return sentRedirect(values.page);
			}

			let result = await validate(ctx.formData, DocsContactSchema);
			if (isFailure(result)) {
				return renderContactPage(
					{ values, errors: errorsOf(result.error), state: "form" },
					{ status: 400 },
				);
			}

			let { name, email, message, page } = result.data;
			let delivered = await ctx.email.send(emails.docsContact, {
				to: CONTACT_INBOX,
				replyTo: name ? { email, name } : { email },
				props: { name, email, message, page: page ? absoluteUrl(page) : "" },
			});
			if (isFailure(delivered)) {
				ctx.log.fail(delivered.error, { docs_contact: "send_failed" });
				return renderContactPage({ values, errors: {}, state: "failed" }, { status: 502 });
			}

			ctx.log.set({ docs_contact: { sent: true, page } });
			return sentRedirect(page);
		},
	},
});
