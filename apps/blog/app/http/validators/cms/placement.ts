/**
 * Normalizes the placement and "About" fields every filed post's CMS form carries: the
 * collections it is filed in, its room and section, and the outside work it is about. Each
 * schema reads the same submission as the kind's own schema, so a form adds them unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { array, defaulted, object, optional, string, union } from "remix/data-schema";

/**
 * Where a post is filed. `topics` is one value per checked collection, so it arrives as a
 * string for one, a list for several and nothing for none; blank fields clear on save.
 */
export const PlacementSchema = object({
	topics: optional(union([string(), array(string())])),
	room: defaulted(string(), ""),
	section: defaulted(string(), ""),
});

/**
 * The outside work a post is about, every field as typed; the view model drops a value the
 * model cannot store, and an unchecked `spoilers` box sends nothing.
 */
export const AboutSchema = object({
	external_provider: defaulted(string(), ""),
	external_type: defaulted(string(), ""),
	external_id: defaulted(string(), ""),
	external_activity_id: defaulted(string(), ""),
	external_episode: defaulted(string(), ""),
	external_title: defaulted(string(), ""),
	external_url: defaulted(string(), ""),
	external_image: defaulted(string(), ""),
	spoilers: optional(string()),
});
