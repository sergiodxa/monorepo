/**
 * Stories for the support form: empty, refused, expired, not delivered and sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, STORY_HONEYPOT, DocsPage } from "~/app/test/stories-public";
import DocsContactView from "~/resources/views/docs/contact";

const EMPTY = { name: "", email: "", message: "", page: "/docs/quickstart" };

const TYPED = {
	name: "Ana",
	email: "ana@example.com",
	message: "The monitor for our store says degraded, but the page opens right away for us.",
	page: "/docs/quickstart",
};

export default {
	Empty: () => (
		<DocsPage>
			<DocsContactView
				view={{ values: EMPTY, errors: {}, sent: false }}
				honeypot={STORY_HONEYPOT}
				t={STORY_T}
			/>
		</DocsPage>
	),
	Refused: () => (
		<DocsPage>
			<DocsContactView
				view={{
					values: { ...EMPTY, name: "Ana", email: "ana@" },
					errors: {
						email: STORY_T("docs.contact.errors.email"),
						message: STORY_T("docs.contact.errors.message"),
					},
					sent: false,
				}}
				honeypot={STORY_HONEYPOT}
				t={STORY_T}
			/>
		</DocsPage>
	),
	Expired: () => (
		<DocsPage>
			<DocsContactView
				view={{ values: TYPED, errors: {}, sent: false, expired: true }}
				honeypot={STORY_HONEYPOT}
				t={STORY_T}
			/>
		</DocsPage>
	),
	"Not delivered": () => (
		<DocsPage>
			<DocsContactView
				view={{ values: TYPED, errors: {}, sent: false, failed: true }}
				honeypot={STORY_HONEYPOT}
				t={STORY_T}
			/>
		</DocsPage>
	),
	Sent: () => (
		<DocsPage>
			<DocsContactView
				view={{ values: EMPTY, errors: {}, sent: true }}
				honeypot={STORY_HONEYPOT}
				t={STORY_T}
			/>
		</DocsPage>
	),
} satisfies Stories;
