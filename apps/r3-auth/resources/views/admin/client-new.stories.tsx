/**
 * The client registration form: before anything is typed, and as a refused one comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientFormLabels } from "~/app/http/view-models/client-form";
import { logoField } from "~/app/http/view-models/logo-field";
import { STORY_CONTEXT } from "~/app/test/stories";
import ClientNewView from "~/resources/views/admin/client-new";

const { t } = STORY_CONTEXT.intl;

/** The props every state of the form shares. */
const FORM = {
	labels: clientFormLabels(STORY_CONTEXT),
	cancelHref: "/admin/clients",
	logo: logoField(STORY_CONTEXT, { name: "" }),
};

export default {
	empty: () => <ClientNewView {...FORM} />,
	refused: () => (
		<ClientNewView
			{...FORM}
			logo={logoField(STORY_CONTEXT, { name: "Reader" })}
			issues={[
				{ message: t("admin.clients.form.errors.websiteUrl"), path: ["websiteUrl"] },
				{ message: t("admin.clients.form.errors.redirectUriTaken"), path: ["redirectUri", 1] },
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
} satisfies Stories;
