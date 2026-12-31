/**
 * The list of addresses: starting blank, holding several, and with one the server refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { AddressListField } from "~/resources/components/address-list-field";

/** The props every story of this field shares. */
const FIELD = {
	name: "redirectUri",
	label: "Redirect URIs",
	itemLabel: "Redirect URI",
	placeholder: "https://example.com/callback",
	help: "Add one for each place the app runs.",
	addLabel: "Add another",
	removeLabel: "Remove",
	focusIndex: null,
};

export default {
	empty: () => <AddressListField {...FIELD} values={[]} errors={[]} />,
	several: () => (
		<AddressListField {...FIELD} values={["https://a.com", "https://b.com"]} errors={[]} />
	),
	refused: () => <AddressListField {...FIELD} values={["nope"]} errors={["Not a full address"]} />,
} satisfies Stories;
