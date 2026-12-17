/**
 * The support visits under way: who is using the app as whom, what they may do, and until when.
 * The row is the visit, so every way one ends (the visitor ends it, the reader or the identity
 * provider does, its time runs out) comes down to the row being gone or past its time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { eq, gt, lte, or } from "remix/data-table";

import type { NewVisit } from "~/app/services/support/visit";
import type { SelectSupportVisit } from "~/database/catalog-schema";

import { createModel } from "~/app/models/catalog/context";
import { supportVisits } from "~/database/catalog-schema";

/** The visits under way, one row each, keyed by the visit's `sid`. */
export const SupportVisits = createModel(supportVisits, {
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

		/** Ends every visit a person is part of, on either side of it. */
		async forget(subject: string): Promise<void> {
			await this.query()
				.where(or(eq("subject_id", subject), eq("actor_id", subject)))
				.delete();
		},
	},
});

export default SupportVisits;
