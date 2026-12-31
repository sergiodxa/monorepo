/**
 * The app's description box: blank, with the text an app already has, and refused for being too long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Form } from "@sdxc/ui";

import { STORY_CONTEXT } from "~/app/test/stories";
import ClientDescriptionField from "~/resources/components/client-description-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The props every story of this field shares. */
const FIELD = {
	label: t("admin.clients.form.description.label"),
	help: t("admin.clients.form.description.help"),
	placeholder: t("admin.clients.form.description.placeholder"),
};

export default {
	empty: () => <ClientDescriptionField {...FIELD} />,
	filled: () => (
		<ClientDescriptionField
			{...FIELD}
			defaultValue="Follow the sites you like and read their new posts in one place, on every device."
		/>
	),
	refused: () => (
		<Form
			method="post"
			issues={[{ message: t("admin.clients.form.errors.description"), path: ["description"] }]}
		>
			<ClientDescriptionField
				{...FIELD}
				defaultValue={"Follow the sites you like and read their new posts in one place. ".repeat(5)}
			/>
		</Form>
	),
} satisfies Stories;
