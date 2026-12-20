/**
 * Stories: serialized fiction with its own pages, parts and chapters. A story reaches readers
 * once it is published and only through its published chapters; the slug is its address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { notNull } from "remix/data-table";

import { stories } from "~/database/schema";

export const Stories = createModel(stories, {
	generateId: generateUUID,
	optional: [
		"summary",
		"fandom",
		"rating",
		"warnings",
		"characters",
		"relationships",
		"tags",
		"status",
		"language",
		"comments",
	],

	scopes: {
		/** Stories readers can open, newest first. */
		visible: (query) => query.where(notNull("published_at")).orderBy("published_at", "desc"),
	},

	methods: {
		/** The story at `slug`, published or not. */
		findBySlug(slug: string) {
			return this.findBy({ slug });
		},
	},
});

/** A story, as reads return it. */
export type Story = ModelRow<typeof Stories>;

export default Stories;
