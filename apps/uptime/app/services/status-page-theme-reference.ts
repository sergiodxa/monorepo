/**
 * The reference for writing a status page theme: the variables a template reads, the
 * elements it places with their attributes, the limits a save enforces, the filters and
 * what the page strips. The editor, the MCP tools and the docs page all read this one list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { STANDARD_FILTERS } from "@sdxc/liquid";

import type { ThemeVariables } from "~/app/services/status-page-theme-variables";
import type { ThemeComponentName } from "~/resources/views/status-pages/theme-components";

import {
	BLOCKED_ELEMENTS,
	BLOCKED_PROPS,
	LINK_SCHEMES,
	MAX_PARTIALS,
	MAX_TEMPLATE_LENGTH,
	PARTIAL_NAME_PATTERN,
	THEME_LIMITS,
} from "~/app/services/status-page-theme";
import { LAYOUT_TEMPLATE } from "~/app/services/status-page-theme-template";

/** One field of an object variable, or of each item of an array variable. */
export interface ThemeReferenceField {
	name: string;
	type: string;
}

/** A variable a template reads, with the fields it holds when it is an object or a list. */
export interface ThemeReferenceVariable {
	name: string;
	type: string;
	description: string;
	fields: ThemeReferenceField[];
}

/** An attribute an element reads. */
export interface ThemeReferenceAttribute {
	name: string;
	type: string;
	description: string;
}

/** An element a template places, written like an HTML tag. */
export interface ThemeReferenceComponent {
	name: ThemeComponentName;
	description: string;
	attributes: ThemeReferenceAttribute[];
}

/** Everything a theme author needs beside the Liquid language itself. */
export interface ThemeReference {
	variables: ThemeReferenceVariable[];
	components: ThemeReferenceComponent[];
	limits: {
		/** The template the page renders; every other template is a partial. */
		layoutTemplate: string;
		maxPartials: number;
		/** Characters in one template's source. */
		maxTemplateLength: number;
		/** The pattern a partial's name must match. */
		partialName: string;
		/** Nodes run per render, each loop iteration counted. */
		renderScore: number;
		/** Characters assigned or captured per render. */
		assignScore: number;
		/** Characters of output per render. */
		outputBytes: number;
		/** Nesting of partials and blocks. */
		depth: number;
	};
	/** Every filter a template may call, alphabetically. */
	filters: string[];
	/** What the published page leaves out of a theme's markup. */
	removed: {
		elements: string[];
		/** Attributes dropped from every element; `on*` stands for every event handler. */
		attributes: string[];
		/** The schemes a link or image URL may use; a relative URL is kept too. */
		linkSchemes: string[];
	};
}

/** The fields of an object, or of each item of a list, each with its type as a theme sees it. */
type FieldTypes<Value> =
	Value extends ReadonlyArray<infer Item>
		? FieldTypes<Item>
		: Value extends object
			? { [Key in keyof Value]-?: string }
			: never;

/** How the reference describes one variable: an object or a list names every field it holds. */
type VariableShape<Value> = Value extends object
	? { type: string; fields: FieldTypes<Value> }
	: { type: string };

/**
 * Every variable a template reads, in the order the reference lists them. Typed against
 * {@link ThemeVariables}, so a variable or field added there fails to compile until it is
 * listed here.
 */
const VARIABLES: { [Name in keyof ThemeVariables]-?: VariableShape<ThemeVariables[Name]> } = {
	page: {
		type: "object",
		fields: {
			name: "string",
			title: "string",
			description: "string | null",
			logo_url: "string | null",
			url: "string",
		},
	},
	overall_status: { type: "string" },
	overall_status_label: { type: "string" },
	show_overall_status: { type: "boolean" },
	monitors: {
		type: "array",
		fields: {
			id: "string",
			kind: '"http" | "dns" | "tcp" | "flow"',
			name: "string",
			status: "string",
			status_label: "string",
			uptime: "string | null",
			history: "array of { date, status, total_checks, successful_checks }",
		},
	},
	cron_jobs: {
		type: "array",
		fields: {
			id: "string",
			name: "string",
			status: "string",
			status_label: "string",
			schedule: "string",
			last_ping_at: "string | null",
			last_ping_label: "string",
		},
	},
	incidents: {
		type: "array",
		fields: {
			name: "string",
			status: "string",
			status_label: "string",
			since: "string | null",
		},
	},
	maintenance: {
		type: "array",
		fields: {
			id: "string",
			name: "string",
			starts_at: "string",
			ends_at: "string",
			in_progress: "boolean",
			when: "string",
			affects: "array of string",
			affects_label: "string",
			calendar_url: "string",
		},
	},
	calendar: {
		type: "object",
		fields: { feed_url: "string", webcal_url: "string", google_url: "string" },
	},
	updated_at: { type: "string" },
	home_url: { type: "string" },
	labels: {
		type: "object",
		fields: {
			maintenance_title: "string",
			maintenance_none: "string",
			maintenance_in_progress: "string",
			add_to_calendar: "string",
			subscribe: "string",
			subscribe_calendar: "string",
			subscribe_google: "string",
			feed_url: "string",
			empty: "string",
			cron_jobs_title: "string",
			schedule: "string",
			last_ping: "string",
			dns_coverage: "string",
			last_updated: "string",
			powered_by: "string",
		},
	},
};

/** The status values a `status` attribute accepts. */
const STATUS_TYPE = '"operational" | "degraded" | "down" | "unknown"';

/** Every element a template places, with the attributes each reads, in the order listed. */
const COMPONENTS: Record<ThemeComponentName, Record<string, string>> = {
	"uptime-bar": { history: "array of { date, status, total_checks, successful_checks }" },
	"status-badge": { status: STATUS_TYPE },
	"status-icon": { status: STATUS_TYPE },
	"status-banner": { status: STATUS_TYPE },
};

/**
 * Builds the theme reference with its descriptions in one language.
 *
 * @param t - Translates each variable, element and attribute description
 */
export function themeReference(t: Translate): ThemeReference {
	return {
		variables: Object.entries(VARIABLES).map(([name, shape]) => ({
			name,
			type: shape.type,
			description: t(
				`page.editStatusPage.theme.reference.variable.${name as keyof ThemeVariables}`,
			),
			fields:
				"fields" in shape
					? Object.entries(shape.fields as Record<string, string>).map(([field, type]) => ({
							name: field,
							type,
						}))
					: [],
		})),
		components: (Object.keys(COMPONENTS) as ThemeComponentName[]).map((name) => ({
			name,
			description: t(`page.editStatusPage.theme.reference.element.${name}`),
			attributes: Object.entries(COMPONENTS[name]).map(([attribute, type]) => ({
				name: attribute,
				type,
				description: t(
					`page.editStatusPage.theme.reference.attribute.${attribute as "history" | "status"}`,
				),
			})),
		})),
		limits: {
			layoutTemplate: LAYOUT_TEMPLATE,
			maxPartials: MAX_PARTIALS,
			maxTemplateLength: MAX_TEMPLATE_LENGTH,
			partialName: PARTIAL_NAME_PATTERN.source,
			...THEME_LIMITS,
		},
		filters: Object.keys(STANDARD_FILTERS).sort(),
		removed: {
			elements: [...BLOCKED_ELEMENTS].sort(),
			attributes: ["on*", ...[...BLOCKED_PROPS].sort()],
			linkSchemes: [...LINK_SCHEMES],
		},
	};
}
