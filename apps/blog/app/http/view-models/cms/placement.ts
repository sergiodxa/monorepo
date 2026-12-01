/**
 * View model for where a post sits in the house, shared by every CMS form that files a post:
 * the collections offered grouped by type, the stored placement and outside reference as form
 * values, and submitted values as meta, where a blank field clears what was stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RoomSlug } from "~/config/rooms";
import type { SelectTopic } from "~/database/schema";

import {
	EXTERNAL_PROVIDERS,
	EXTERNAL_TYPES,
	serializeTopicIds,
	topicIdsOf,
} from "~/app/models/placement";
import { ROOM_SLUGS } from "~/config/rooms";

/** Payload contracts between stored meta, the placement fields and model writes. */
export namespace PlacementViewModel {
	/** A topic's type. */
	export type TopicType = SelectTopic["type"];

	/** A collection type, every topic type but the plain saved search. */
	export type CollectionType = Exclude<TopicType, "topic">;

	/** One collection a post can be filed in. */
	export interface Option {
		id: string;
		title: string;
	}

	/** The collections of one type, under the heading the form shows them with. */
	export interface Group {
		type: CollectionType;
		label: string;
		options: Array<Option>;
	}

	/** The placement fields' values. */
	export interface Values {
		/** The ids of the collections the post is filed in. */
		topics: Array<string>;
		/** The room slug, or empty for the kind's own room. */
		room: string;
		section: string;
	}

	/** The "About" fields' values, every one a string the form shows as typed. */
	export interface AboutValues {
		external_provider: string;
		external_type: string;
		external_id: string;
		external_activity_id: string;
		external_episode: string;
		external_title: string;
		external_url: string;
		external_image: string;
		spoilers: boolean;
	}

	/** Everything the placement fields render: what can be picked and what is picked. */
	export interface Form {
		groups: Array<Group>;
		values: Values;
	}

	/** The placement meta as a filed post stores it. */
	export interface StoredPlacement {
		topics?: string | null;
		room?: string | null;
		section?: string | null;
	}

	/** The outside reference meta as a note, an article or a chapter stores it. */
	export interface StoredAbout {
		external_provider?: string | null;
		external_type?: string | null;
		external_id?: string | null;
		external_activity_id?: string | null;
		external_episode?: number | null;
		external_title?: string | null;
		external_url?: string | null;
		external_image?: string | null;
		spoilers?: boolean | null;
	}

	/** The placement fields as `PlacementSchema` parses them. */
	export interface SubmittedPlacement {
		topics?: string | Array<string>;
		room: string;
		section: string;
	}

	/** The "About" fields as `AboutSchema` parses them. */
	export interface SubmittedAbout {
		external_provider: string;
		external_type: string;
		external_id: string;
		external_activity_id: string;
		external_episode: string;
		external_title: string;
		external_url: string;
		external_image: string;
		spoilers?: string;
	}

	/** Placement meta ready for a model write; `null` clears a field. */
	export interface PlacementInput {
		topics: string | null;
		room: RoomSlug | null;
		section: string | null;
	}

	/** Outside reference meta ready for a model write; `null` clears a field. */
	export interface AboutInput {
		external_provider: (typeof EXTERNAL_PROVIDERS)[number] | null;
		external_type: (typeof EXTERNAL_TYPES)[number] | null;
		external_id: string | null;
		external_activity_id: string | null;
		external_episode: number | null;
		external_title: string | null;
		external_url: string | null;
		external_image: string | null;
		spoilers: boolean;
	}
}

/** Collection types in the order the form groups them, each with its group's heading. */
const COLLECTION_GROUPS: ReadonlyArray<{ type: PlacementViewModel.CollectionType; label: string }> =
	[
		{ type: "project", label: "Projects" },
		{ type: "series", label: "Series" },
		{ type: "notebook", label: "Notebooks" },
		{ type: "story", label: "Stories" },
	];

/**
 * Turns stored placement into form values and submitted fields into meta, so every filing
 * form reads and writes a post's place the same way.
 */
export class PlacementViewModel {
	/**
	 * The collections a post can be filed in, grouped by type with empty groups left out; plain
	 * saved searches list what they find, so none can be picked.
	 *
	 * @param topics Every topic, in the order each group lists them.
	 */
	static groups(
		topics: ReadonlyArray<{ id: string; title: string; type: PlacementViewModel.TopicType }>,
	): Array<PlacementViewModel.Group> {
		return COLLECTION_GROUPS.map(({ type, label }) => ({
			type,
			label,
			options: topics
				.filter((topic) => topic.type === type)
				.map((topic) => ({ id: topic.id, title: topic.title })),
		})).filter((group) => group.options.length > 0);
	}

	/**
	 * The placement fields' render data, nothing picked until `values` says otherwise, as a new
	 * post's form and a missing post's 404 show it.
	 *
	 * @param topics Every topic, which `groups` narrows to collections.
	 * @param values What the post is filed in.
	 */
	static form(
		topics: ReadonlyArray<{ id: string; title: string; type: PlacementViewModel.TopicType }>,
		values: PlacementViewModel.Values = { topics: [], room: "", section: "" },
	): PlacementViewModel.Form {
		return { groups: this.groups(topics), values };
	}

	/**
	 * A stored post's placement as the form shows it.
	 *
	 * @param meta The post's meta; a post saved before placement existed shows nothing picked.
	 */
	static values(meta: PlacementViewModel.StoredPlacement): PlacementViewModel.Values {
		return {
			topics: topicIdsOf(meta.topics ?? undefined),
			room: meta.room ?? "",
			section: meta.section ?? "",
		};
	}

	/**
	 * A submission's placement as the form shows it again after a refused save.
	 *
	 * @param data The parsed placement fields.
	 */
	static submitted(data: PlacementViewModel.SubmittedPlacement): PlacementViewModel.Values {
		return { topics: listOf(data.topics), room: data.room, section: data.section };
	}

	/**
	 * Submitted placement as meta: the checked collections as the stored JSON list, a room the
	 * house declares, and a section, each blank or unknown value written as `null` to clear it.
	 *
	 * @param data The parsed placement fields.
	 */
	static input(data: PlacementViewModel.SubmittedPlacement): PlacementViewModel.PlacementInput {
		return {
			topics: serializeTopicIds(listOf(data.topics)),
			room: oneOf(ROOM_SLUGS, data.room),
			section: blankToNull(data.section),
		};
	}

	/**
	 * A stored post's outside reference as the form shows it.
	 *
	 * @param meta The post's meta.
	 */
	static about(meta: PlacementViewModel.StoredAbout = {}): PlacementViewModel.AboutValues {
		return {
			external_provider: meta.external_provider ?? "",
			external_type: meta.external_type ?? "",
			external_id: meta.external_id ?? "",
			external_activity_id: meta.external_activity_id ?? "",
			external_episode:
				meta.external_episode === null || meta.external_episode === undefined
					? ""
					: String(meta.external_episode),
			external_title: meta.external_title ?? "",
			external_url: meta.external_url ?? "",
			external_image: meta.external_image ?? "",
			spoilers: meta.spoilers === true,
		};
	}

	/**
	 * A submission's outside reference as the form shows it again after a refused save.
	 *
	 * @param data The parsed "About" fields.
	 */
	static submittedAbout(data: PlacementViewModel.SubmittedAbout): PlacementViewModel.AboutValues {
		let { spoilers, ...fields } = data;
		return { ...fields, spoilers: spoilers !== undefined };
	}

	/**
	 * Submitted outside reference as meta. A provider or type outside the known lists, an
	 * episode that is not a whole number and an address that is not http(s) are cleared with
	 * the blanks, so a save never fails on a field the browser already checks.
	 *
	 * @param data The parsed "About" fields.
	 */
	static aboutInput(data: PlacementViewModel.SubmittedAbout): PlacementViewModel.AboutInput {
		return {
			external_provider: oneOf(EXTERNAL_PROVIDERS, data.external_provider),
			external_type: oneOf(EXTERNAL_TYPES, data.external_type),
			external_id: blankToNull(data.external_id),
			external_activity_id: blankToNull(data.external_activity_id),
			external_episode: wholeNumber(data.external_episode),
			external_title: blankToNull(data.external_title),
			external_url: webUrl(data.external_url),
			external_image: webUrl(data.external_image),
			spoilers: data.spoilers !== undefined,
		};
	}
}

/** One checked value or several as a list; nothing checked is an empty list. */
function listOf(value: string | Array<string> | undefined): Array<string> {
	if (value === undefined) return [];
	return typeof value === "string" ? [value] : value;
}

/** A trimmed value, or `null` for a blank one. */
function blankToNull(value: string): string | null {
	let trimmed = value.trim();
	return trimmed === "" ? null : trimmed;
}

/**
 * The value when the list holds it, else `null`.
 *
 * @param values The accepted values.
 * @param value The submitted value.
 */
function oneOf<Value extends string>(values: ReadonlyArray<Value>, value: string): Value | null {
	let trimmed = value.trim();
	return values.find((candidate) => candidate === trimmed) ?? null;
}

/** A whole number at least zero, or `null` for anything else. */
function wholeNumber(value: string): number | null {
	let trimmed = value.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	let number = Number(trimmed);
	return Number.isSafeInteger(number) ? number : null;
}

/** An http or https address, or `null` for a blank or anything else. */
function webUrl(value: string): string | null {
	let trimmed = value.trim();
	if (!/^https?:\/\//i.test(trimmed) || !URL.canParse(trimmed)) return null;
	return trimmed;
}
