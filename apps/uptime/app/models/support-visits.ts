/**
 * The open support visits: who is using the app as whom, what they may do, and until when. The
 * row is the visit, so every way one ends (the visitor ends it, the person or the identity
 * provider does, its time runs out) comes down to the row being gone or past its time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, lte } from "remix/data-table";

import type { NewVisit } from "~/app/services/support/visit";
import type { SelectSupportVisit } from "~/database/schema";

import { supportVisits } from "~/database/schema";

export const SupportVisits = createModel(supportVisits, {
	generateId: generateUUID,

	methods: {
		/**
		 * Records a visit the moment it starts. Starting one again under the same id replaces it,
		 * so a visitor who signs in twice has one visit. Visits already over are deleted on the way.
		 */
		async open(visit: NewVisit): Promise<void> {
			await this.query().where(lte("ends_at", Date.now())).delete();
			await this.upsert(visit, { conflict: ["id"] });
		},

		/** The visit while it lasts, and `null` from the moment it ends. */
		async findOpen(id: string): Promise<SelectSupportVisit | null> {
			return await this.query().where({ id }).where(gt("ends_at", Date.now())).first();
		},

		/** Ends a visit at once; ending one that is already over changes nothing. */
		async end(id: string): Promise<void> {
			await this.query().where({ id }).delete();
		},
	},
});

/** An open support visit, as reads return it. */
export type SupportVisit = ModelRow<typeof SupportVisits>;

export default SupportVisits;
