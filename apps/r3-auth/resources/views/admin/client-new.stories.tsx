/**
 * The client registration page: before anything is typed, as a refused form gives it back, and
 * the one time the new client's secret is shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientFormLabels, secretRevealLabels } from "~/app/http/view-models/client-form";
import { logoField } from "~/app/http/view-models/logo-field";
import { adminChrome, STORY_ASSETS, STORY_CONTEXT } from "~/app/test/stories";
import ClientNewView from "~/resources/views/admin/client-new";

/** The props every state of the page shares. */
const PAGE = {
	assets: STORY_ASSETS,
	chrome: adminChrome({
		heading: "Register a client",
		description: "An app that signs people in through this server.",
		section: "clients",
		parents: [{ label: "Clients", href: "/admin/clients" }],
	}),
	labels: {
		...clientFormLabels(STORY_CONTEXT),
		reveal: secretRevealLabels(STORY_CONTEXT, "Client registered"),
	},
	cancelHref: "/admin/clients",
	logo: logoField(STORY_CONTEXT, { name: "" }),
};

export default {
	empty: () => <ClientNewView {...PAGE} />,
	refused: () => (
		<ClientNewView
			{...PAGE}
			logo={logoField(STORY_CONTEXT, { name: "Reader" })}
			issues={[
				{ message: "Enter a full web address, starting with https://.", path: ["websiteUrl"] },
				{ message: "Another client already uses this address.", path: ["redirectUri", 1] },
			]}
			values={{
				name: "Reader",
				description: "",
				websiteUrl: "reader",
				logoUrl: "",
				redirectUris: ["https://reader.example.com/callback", "http://localhost:3000/callback"],
				logoutUris: [],
				secondFactorRequired: true,
				signInMaxAge: null,
			}}
		/>
	),
	secretShown: () => (
		<ClientNewView
			{...PAGE}
			chrome={{
				...PAGE.chrome,
				documentTitle: "Reader",
				heading: "Reader",
				description: undefined,
			}}
			created={{
				id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
				secret: "sample-secret-shown-once-3f9a1c",
				href: "/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
			}}
		/>
	),
} satisfies Stories;
