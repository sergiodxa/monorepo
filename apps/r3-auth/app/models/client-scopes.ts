/**
 * The permissions an app offers whoever acts for a person in it, in the words its people read. An app with none listed
 * offers the two general ones, so this table only holds what an administrator wrote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";

import { clientScopes } from "~/database/schema";

export const ClientScopes = createModel(clientScopes, {
	generateId: generateUUID,

	methods: {
		/** A client's permissions in the order they were added, which is the order people see. */
		listByClient(clientId: string) {
			return this.query()
				.where({ client_id: clientId })
				.orderBy("created_at", "asc")
				.orderBy("id", "asc")
				.all();
		},

		/** Removes one of a client's permissions, answering whether it held it. */
		async remove(clientId: string, id: string): Promise<boolean> {
			let held = this.query().where({ client_id: clientId, id });
			return (await held.delete()).affectedRows > 0;
		},
	},
});

/** A permission as reads return it. */
export type ClientScope = ModelRow<typeof ClientScopes>;

export default ClientScopes;
