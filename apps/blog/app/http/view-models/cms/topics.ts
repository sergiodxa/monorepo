/**
 * View model for the CMS topic form: a topic's columns and its collection metadata as the form
 * shows them, and submitted metadata as each collection model writes it, where a blank optional
 * field is `null` so a save clears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Notebook } from "~/app/models/notebooks";
import type { Project } from "~/app/models/projects";
import type { Story } from "~/app/models/stories";
import type { SelectTopic } from "~/database/schema";

import { NOTEBOOK_COLORS } from "~/app/models/notebooks";
import { PROJECT_KINDS, PROJECT_STATUSES } from "~/app/models/projects";
import { STORY_STATUSES } from "~/app/models/stories";

/** Payload contracts between stored topics, the topic form and the collection models. */
export namespace TopicViewModel {
	/** A topic's type, fixed once the topic is created. */
	export type Type = SelectTopic["type"];

	/** Every field the topic form sends, as strings; only the type's own metadata is read. */
	export interface Values {
		type: Type;
		title: string;
		slug: string;
		query: string;
		description: string;
		color: string;
		subject: string;
		sections: string;
		cover: string;
		synopsis: string;
		genres: string;
		fandom: string;
		story_status: string;
		project_kind: string;
		project_status: string;
		logo: string;
		repository: string;
		website: string;
	}

	/** A notebook's metadata as the model writes it. */
	export interface NotebookMeta {
		color: (typeof NOTEBOOK_COLORS)[number];
		subject: string | null;
		sections: string | null;
	}

	/** A story's metadata as the model writes it. */
	export interface StoryMeta {
		cover: string | null;
		synopsis: string | null;
		genres: string | null;
		fandom: string | null;
		status: (typeof STORY_STATUSES)[number];
	}

	/** A project's metadata as the model writes it. */
	export interface ProjectMeta {
		kind: (typeof PROJECT_KINDS)[number];
		status: (typeof PROJECT_STATUSES)[number];
		logo: string | null;
		repository: string | null;
		website: string | null;
	}

	/** A topic's columns, as every type stores them. */
	export interface Columns {
		type: Type;
		title: string;
		slug: string;
		query: string;
		description: string;
	}
}

/** Every topic type, each with the name the form and the index call it, the plain search first. */
export const TOPIC_TYPE_LABELS: Readonly<Record<TopicViewModel.Type, string>> = {
	topic: "Topic",
	notebook: "Notebook",
	story: "Story",
	project: "Project",
	series: "Series",
};

/**
 * Shapes topic form values and collection metadata, so the controller writes each type through
 * its own model with the same rules on create and update.
 */
export class TopicViewModel {
	/**
	 * A new topic's form: the type picked, its query prefilled, and every metadata field at the
	 * default its model reads when nothing is stored.
	 *
	 * @param type The type the picker chose.
	 * @param query The search "Save as topic" sent, if any.
	 */
	static blank(type: TopicViewModel.Type, query = ""): TopicViewModel.Values {
		return {
			type,
			title: "",
			slug: "",
			query,
			description: "",
			color: "green",
			subject: "",
			sections: "",
			cover: "",
			synopsis: "",
			genres: "",
			fandom: "",
			story_status: "ongoing",
			project_kind: "library",
			project_status: "active",
			logo: "",
			repository: "",
			website: "",
		};
	}

	/**
	 * A stored topic's form values, its type's metadata filled in from what the collection
	 * model reads.
	 *
	 * @param topic The topic's columns.
	 * @param meta The collection's metadata; a plain topic and a series have none.
	 */
	static values(
		topic: TopicViewModel.Columns,
		meta?: Notebook["meta"] | Story["meta"] | Project["meta"],
	): TopicViewModel.Values {
		let values = { ...this.blank(topic.type), ...pick(topic) };
		if (meta === undefined) return values;
		if ("color" in meta) {
			return { ...values, color: meta.color, subject: meta.subject ?? "", sections: meta.sections };
		}
		if ("synopsis" in meta) {
			return {
				...values,
				cover: meta.cover ?? "",
				synopsis: meta.synopsis,
				genres: meta.genres,
				fandom: meta.fandom ?? "",
				story_status: meta.status,
			};
		}
		return {
			...values,
			project_kind: meta.kind,
			project_status: meta.status,
			logo: meta.logo ?? "",
			repository: meta.repository ?? "",
			website: meta.website ?? "",
		};
	}

	/**
	 * A notebook's submitted metadata; an unknown color falls back to the default folder.
	 *
	 * @param data The submitted form.
	 */
	static notebookMeta(data: TopicViewModel.Values): TopicViewModel.NotebookMeta {
		return {
			color: oneOf(NOTEBOOK_COLORS, data.color) ?? "green",
			subject: blankToNull(data.subject),
			sections: blankToNull(data.sections),
		};
	}

	/**
	 * A story's submitted metadata; an unknown status reads as ongoing.
	 *
	 * @param data The submitted form.
	 */
	static storyMeta(data: TopicViewModel.Values): TopicViewModel.StoryMeta {
		return {
			cover: blankToNull(data.cover),
			synopsis: blankToNull(data.synopsis),
			genres: blankToNull(data.genres),
			fandom: blankToNull(data.fandom),
			status: oneOf(STORY_STATUSES, data.story_status) ?? "ongoing",
		};
	}

	/**
	 * A project's submitted metadata. An address is passed on as typed, so the model refuses
	 * one that is not http(s) with its own reason.
	 *
	 * @param data The submitted form.
	 */
	static projectMeta(data: TopicViewModel.Values): TopicViewModel.ProjectMeta {
		return {
			kind: oneOf(PROJECT_KINDS, data.project_kind) ?? "library",
			status: oneOf(PROJECT_STATUSES, data.project_status) ?? "active",
			logo: blankToNull(data.logo),
			repository: blankToNull(data.repository),
			website: blankToNull(data.website),
		};
	}

	/**
	 * Whether a value names a topic type, which a `?type=` from the address must before the
	 * picker trusts it.
	 */
	static isType(value: string | undefined): value is TopicViewModel.Type {
		return value !== undefined && Object.hasOwn(TOPIC_TYPE_LABELS, value);
	}
}

/** A topic's own columns, without whatever else a read returns. */
function pick(topic: TopicViewModel.Columns): TopicViewModel.Columns {
	return {
		type: topic.type,
		title: topic.title,
		slug: topic.slug,
		query: topic.query,
		description: topic.description,
	};
}

/** A trimmed value, or `null` for a blank one; multi-line text keeps its inner lines. */
function blankToNull(value: string): string | null {
	return value.trim() === "" ? null : value.trim();
}

/** The value when the list holds it, else `null`. */
function oneOf<Value extends string>(values: ReadonlyArray<Value>, value: string): Value | null {
	return values.find((candidate) => candidate === value.trim()) ?? null;
}
