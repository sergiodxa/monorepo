/**
 * The username field: empty, with the person's current name, and refused by the server. Typing
 * asks a route the stories server does not have, so the field shows how it handles no answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import UsernameField from "~/resources/components/username-field";

/** The props every story of this field shares. */
const FIELD = {
	label: "Username",
	description: "Letters, numbers and dashes.",
	placeholder: "ada",
	value: "",
	current: "ada",
	checkHref: "/account/username",
	required: true,
	autoComplete: "username",
	labels: {
		available: "Available",
		taken: "Taken",
		invalid: "Use only letters, numbers and dashes.",
	},
	error: null,
	focusOnLoad: false,
};

export default {
	empty: () => <UsernameField {...FIELD} />,
	current: () => <UsernameField {...FIELD} value="ada" />,
	refused: () => <UsernameField {...FIELD} value="grace" error="That name is taken." focusOnLoad />,
} satisfies Stories;
