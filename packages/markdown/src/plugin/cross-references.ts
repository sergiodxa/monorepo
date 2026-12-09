/**
 * Cross-reference syntaxes for `Markdown.parse` (GitHub, GitLab, Linear, wiki links and your own)
 * and the visitor that links what they found. The parser recognizes references once;
 * the walk decides where each one points, so one parse serves any set of URLs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { iife } from "@sdxc/iife";

import type { Markdown } from "../index.js";

import { crossReferenceState, referencesIn } from "../lib/cross-references.js";

/** A reference written right after one of these is part of a word, a path, an email or a fragment. */
const BEFORE = "(?<![\\p{L}\\p{N}_./@#&!~%$-])";

/** A reference followed by one of these continues into a word or a path. */
const AFTER = "(?![\\p{L}\\p{N}_/@-])";

/** A GitHub user or organization name: alphanumerics and single inner hyphens, at most 39 characters. */
const GITHUB_NAME = "[A-Za-z\\d](?:-?[A-Za-z\\d]){0,38}";

/** A GitLab namespace or project segment. */
const GITLAB_SEGMENT = "[A-Za-z\\d_][\\w.-]*";

/** A commit SHA as written, abbreviated or full. */
const SHA = "[\\da-f]{7,40}";

/** An issue, pull request or commit; `owner` and `repo` are absent with no default repository. */
export type GitHubReference =
	| { kind: "issue"; owner?: string; repo?: string; number: number }
	| { kind: "user"; name: string }
	| { kind: "commit"; owner?: string; repo?: string; sha: string };

/** The repository bare references belong to, and the kinds to recognize. */
export interface GitHubOptions {
	/** The `owner/repo` that `#123` and a bare SHA belong to, which the default URLs need. */
	repository?: `${string}/${string}`;
	/** @default ["issue", "user", "commit"] */
	kinds?: readonly GitHubReference["kind"][];
}

/**
 * `#123` and `owner/repo#123` (issues and pull requests share numbers), `@user`, and
 * commits as `owner/repo@sha` or a bare SHA. A bare SHA needs a digit and a letter,
 * since only the repository knows which hex words are commits.
 *
 * @param options - The default repository and the kinds to recognize
 * @returns A syntax for `Markdown.parse`'s `crossReferences`, linking to github.com by default
 * @example Markdown.parse(source, { crossReferences: [github({ repository: "acme/app" })] })
 */
export function github(
	options: GitHubOptions = {},
): Markdown.CrossReferenceSyntax<"github", GitHubReference> {
	let [owner, repo] = splitOnce(options.repository, "/");
	let kinds = new Set<GitHubReference["kind"]>(options.kinds ?? ["issue", "user", "commit"]);

	return {
		source: "github",
		kinds: [...kinds],
		hint: /[#@/\d]/u,
		pattern: new RegExp(
			`${BEFORE}(?:(?<owner>${GITHUB_NAME})/(?<repo>[\\w.-]+?)(?:#(?<crossIssue>\\d+)|@(?<crossCommit>${SHA}))` +
				`|#(?<issue>\\d+)|@(?<user>${GITHUB_NAME})|(?<commit>${SHA}))${AFTER}`,
			"gu",
		),
		read(match) {
			let groups = match.groups ?? {};
			let found = iife((): GitHubReference | undefined => {
				if (groups.crossIssue !== undefined) {
					return {
						kind: "issue",
						owner: groups.owner,
						repo: groups.repo,
						number: Number(groups.crossIssue),
					};
				}
				if (groups.crossCommit !== undefined) {
					return {
						kind: "commit",
						owner: groups.owner,
						repo: groups.repo,
						sha: groups.crossCommit,
					};
				}
				if (groups.issue !== undefined)
					return { kind: "issue", owner, repo, number: Number(groups.issue) };
				if (groups.user !== undefined) return { kind: "user", name: groups.user };
				if (groups.commit !== undefined && isLikelySha(groups.commit)) {
					return { kind: "commit", owner, repo, sha: groups.commit };
				}
				return undefined;
			});
			return found && kinds.has(found.kind) ? found : undefined;
		},
		href(reference) {
			if (reference.kind === "user") return `https://github.com/${reference.name}`;
			if (reference.owner === undefined || reference.repo === undefined) return undefined;
			let base = `https://github.com/${reference.owner}/${reference.repo}`;
			if (reference.kind === "issue") return `${base}/issues/${reference.number}`;
			return `${base}/commit/${reference.sha}`;
		},
	};
}

/**
 * A GitLab reference. `project` is the full path (`group/subgroup/project`), absent for a
 * bare reference with no default project; an epic belongs to a `group` instead.
 */
export type GitLabReference =
	| { kind: "issue"; project?: string; number: number }
	| { kind: "mergeRequest"; project?: string; number: number }
	| { kind: "epic"; group?: string; number: number }
	| { kind: "snippet"; project?: string; number: number }
	| { kind: "milestone"; project?: string; name: string }
	| { kind: "label"; project?: string; name: string }
	| { kind: "user"; name: string }
	| { kind: "commit"; project?: string; sha: string };

/** The project and group bare references belong to, the instance, and the kinds to recognize. */
export interface GitLabOptions {
	/** The full path `#123`, `!42`, `$7`, `%name`, `~label` and a bare SHA belong to. */
	project?: string;
	/** The group `&12` belongs to. @default the project's namespace */
	group?: string;
	/** @default "https://gitlab.com" */
	host?: string;
	/** @default every kind */
	kinds?: readonly GitLabReference["kind"][];
}

/**
 * `#123` issues, `!42` merge requests, `&12` epics, `$7` snippets, `%v1.0` or `%"Name"`
 * milestones, `~bug`, `~"needs docs"` or `~scope::value` labels, `@user`, and commits;
 * issues, merge requests, epics and commits also take a project path, as `group/project!42`.
 *
 * @param options - The default project, the instance and the kinds to recognize
 * @returns A syntax for `Markdown.parse`'s `crossReferences`, linking to the instance by default
 * @example Markdown.parse(source, { crossReferences: [gitlab({ project: "acme/app" })] })
 */
export function gitlab(
	options: GitLabOptions = {},
): Markdown.CrossReferenceSyntax<"gitlab", GitLabReference> {
	let { project } = options;
	let group = options.group ?? namespaceOf(project);
	let host = withoutTrailingSlashes(options.host ?? "https://gitlab.com");
	let kinds = new Set<GitLabReference["kind"]>(
		options.kinds ?? [
			"issue",
			"mergeRequest",
			"epic",
			"snippet",
			"milestone",
			"label",
			"user",
			"commit",
		],
	);

	return {
		source: "gitlab",
		kinds: [...kinds],
		hint: /[#!&$%~@/\d]/u,
		pattern: new RegExp(
			`${BEFORE}(?:(?<path>${GITLAB_SEGMENT}(?:/${GITLAB_SEGMENT})+)` +
				`(?:#(?<pathIssue>\\d+)|!(?<pathMergeRequest>\\d+)|&(?<pathEpic>\\d+)|@(?<pathCommit>${SHA}))` +
				`|#(?<issue>\\d+)|!(?<mergeRequest>\\d+)|&(?<epic>\\d+)|\\$(?<snippet>\\d+)` +
				`|%"(?<quotedMilestone>[^"\\n]+)"|%(?<milestone>[\\w.-]*\\w)` +
				`|~"(?<quotedLabel>[^"\\n]+)"|~(?<label>[\\w-]+(?:::[\\w-]+)?)` +
				`|@(?<user>[A-Za-z\\d_](?:[\\w.-]*[A-Za-z\\d_])?)|(?<commit>${SHA}))${AFTER}`,
			"gu",
		),
		read(match) {
			let groups = match.groups ?? {};
			let found = iife((): GitLabReference | undefined => {
				let { path } = groups;
				if (groups.pathIssue !== undefined)
					return { kind: "issue", project: path, number: Number(groups.pathIssue) };
				if (groups.pathMergeRequest !== undefined) {
					return { kind: "mergeRequest", project: path, number: Number(groups.pathMergeRequest) };
				}
				if (groups.pathEpic !== undefined)
					return { kind: "epic", group: path, number: Number(groups.pathEpic) };
				if (groups.pathCommit !== undefined)
					return { kind: "commit", project: path, sha: groups.pathCommit };
				if (groups.issue !== undefined)
					return { kind: "issue", project, number: Number(groups.issue) };
				if (groups.mergeRequest !== undefined) {
					return { kind: "mergeRequest", project, number: Number(groups.mergeRequest) };
				}
				if (groups.epic !== undefined) return { kind: "epic", group, number: Number(groups.epic) };
				if (groups.snippet !== undefined)
					return { kind: "snippet", project, number: Number(groups.snippet) };
				let milestone = groups.quotedMilestone ?? groups.milestone;
				if (milestone !== undefined) return { kind: "milestone", project, name: milestone };
				let label = groups.quotedLabel ?? groups.label;
				if (label !== undefined) return { kind: "label", project, name: label };
				if (groups.user !== undefined) return { kind: "user", name: groups.user };
				if (groups.commit !== undefined && isLikelySha(groups.commit)) {
					return { kind: "commit", project, sha: groups.commit };
				}
				return undefined;
			});
			return found && kinds.has(found.kind) ? found : undefined;
		},
		href(reference) {
			switch (reference.kind) {
				case "user":
					return `${host}/${reference.name}`;
				case "epic":
					return reference.group && `${host}/groups/${reference.group}/-/epics/${reference.number}`;
				case "issue":
					return reference.project && `${host}/${reference.project}/-/issues/${reference.number}`;
				case "mergeRequest":
					return (
						reference.project && `${host}/${reference.project}/-/merge_requests/${reference.number}`
					);
				case "snippet":
					return reference.project && `${host}/${reference.project}/-/snippets/${reference.number}`;
				case "commit":
					return reference.project && `${host}/${reference.project}/-/commit/${reference.sha}`;
				case "milestone":
					return (
						reference.project &&
						`${host}/${reference.project}/-/milestones?search_title=${encodeURIComponent(reference.name)}`
					);
				case "label":
					return (
						reference.project &&
						`${host}/${reference.project}/-/issues?label_name[]=${encodeURIComponent(reference.name)}`
					);
			}
		},
	};
}

/** A Linear issue, as `ENG-381` names it. */
export interface LinearReference {
	kind: "issue";
	team: string;
	number: number;
}

/** The team keys to recognize, and the workspace the default URLs point into. */
export interface LinearOptions {
	/** Only these keys are issues, so `UTF-8` and `ISO-9001` stay text. */
	teams: readonly string[];
	/** The workspace slug in `linear.app/<workspace>`, which the default URLs need. */
	workspace?: string;
}

/**
 * Linear issue identifiers such as `ENG-381`, for the team keys given.
 *
 * @param options - The team keys and the workspace
 * @returns A syntax for `Markdown.parse`'s `crossReferences`, linking to linear.app with a workspace
 * @example Markdown.parse(source, { crossReferences: [linear({ teams: ["ENG"], workspace: "acme" })] })
 */
export function linear(
	options: LinearOptions,
): Markdown.CrossReferenceSyntax<"linear", LinearReference> {
	let teams = options.teams.filter((team) => /^[A-Za-z\d]+$/u.test(team));

	return {
		source: "linear",
		kinds: ["issue"],
		hint: /-\d/u,
		pattern: new RegExp(
			teams.length === 0 ? "(?!)" : `${BEFORE}(?<team>${teams.join("|")})-(?<number>\\d+)${AFTER}`,
			"gu",
		),
		read(match) {
			let { team, number } = match.groups ?? {};
			if (team === undefined || number === undefined) return undefined;
			return { kind: "issue", team, number: Number(number) };
		},
		href(reference) {
			if (options.workspace === undefined) return undefined;
			return `https://linear.app/${options.workspace}/issue/${reference.team}-${reference.number}`;
		},
	};
}

/** A page a wiki link names, and the text it shows: the label, or the target without one. */
export interface WikiReference {
	kind: "page";
	target: string;
	label: string;
}

/** How wiki links point at pages. */
export interface WikiOptions {
	/** The page's URL when the walk is given none; without it, pages link only through the walk. */
	href?(reference: WikiReference): string | undefined;
}

/** `[[target]]` or `[[target|label]]`, each part on one line and free of brackets. */
const WIKI_LINK = /\[\[(?<target>[^[\]|\n]+)(?:\|(?<label>[^[\]\n]+))?\]\]/gu;

/**
 * `[[Page]]` and `[[Page|label]]`, which link pages by name the way notes and wikis do.
 * Pages have no URL of their own, so they stay text until the walk's `href` (or this
 * syntax's) gives one; a linked page shows its label.
 *
 * @param options - The URL for each page
 * @returns A syntax for `Markdown.parse`'s `crossReferences`
 * @example Markdown.parse(source, { crossReferences: [wiki()] })
 */
export function wiki(
	options: WikiOptions = {},
): Markdown.CrossReferenceSyntax<"wiki", WikiReference> {
	return {
		source: "wiki",
		kinds: ["page"],
		hint: /\[\[/u,
		pattern: WIKI_LINK,
		read(match) {
			let target = match.groups?.target?.trim();
			let label = match.groups?.label?.trim() ?? target;
			if (!target || !label) return undefined;
			return { kind: "page", target, label };
		},
		href(reference) {
			return options.href?.(reference);
		},
		text(reference) {
			return reference.label;
		},
	};
}

/** A reference syntax of your own: a kind, a pattern, and how to read and link a match. */
export interface CustomOptions<Kind extends string, Fields extends object> {
	kind: Kind;
	/** Run over prose like any syntax; write `\b` or a lookbehind to keep it out of words. */
	pattern: RegExp;
	/** @default "custom" */
	source?: string;
	/** @default the `value` group, else the first group, else the whole match, as `{ value }` */
	read?(match: RegExpExecArray): Fields | undefined;
	href?(reference: CustomReference<Kind, Fields>): string | undefined;
}

/**
 * A syntax for references no preset covers, such as `INC-17` or `RFC 9110`.
 *
 * @param options - The kind, the pattern, and optionally how to read and link a match
 * @returns A syntax for `Markdown.parse`'s `crossReferences`
 * @example custom({ kind: "incident", pattern: /\bINC-(\d+)\b/, href: ({ value }) => `/incidents/${value}` })
 */
export function custom<const Kind extends string, Fields extends object = { value: string }>(
	options: CustomOptions<Kind, Fields>,
): Markdown.CrossReferenceSyntax<string, CustomReference<Kind, Fields>> {
	let kinds = [options.kind] as CustomReference<Kind, Fields>["kind"][];

	return {
		source: options.source ?? "custom",
		kinds,
		pattern: options.pattern,
		read(match) {
			let fields = options.read
				? options.read(match)
				: ({ value: match.groups?.value ?? match[1] ?? match[0] } as Fields);
			return fields && { ...fields, kind: options.kind };
		},
		href(reference) {
			return options.href?.(reference);
		},
	};
}

/** What a custom syntax reads: its kind beside the fields its `read` returns. */
type CustomReference<Kind extends string, Fields extends object> = { kind: Kind } & Omit<
	Fields,
	"kind"
>;

/** How the walk links what the parse found. */
export interface CrossReferencesOptions<Syntax extends readonly Markdown.CrossReferenceSyntax[]> {
	/**
	 * The URL for each reference, which replaces the syntax's own; `undefined` keeps the
	 * reference as the text it was written as. Without it, each syntax links its own way.
	 */
	href?(reference: Markdown.CrossReferenceOf<Syntax>): string | undefined;
}

/**
 * Builds the visitor that turns `crossReference` nodes into links. Pass the same syntaxes
 * the parse used: a node no syntax in the list claims stays text, so the reference `href`
 * receives is always one its type describes.
 *
 * @param syntax - The syntaxes the document was parsed with
 * @param options - The URL for each reference
 * @returns A visitor to pass to `Markdown.walk`, alone or composed with others
 * @example Markdown.walk(document, crossReferences(SYNTAX, { href: (ref) => urls.get(ref.written) }))
 */
export function crossReferences<const Syntax extends readonly Markdown.CrossReferenceSyntax[]>(
	syntax: Syntax,
	options: CrossReferencesOptions<Syntax> = {},
) {
	return {
		crossReference(node) {
			let owner = syntax.find(
				(each) => each.source === node.source && each.kinds.includes(node.kind),
			);
			if (owner === undefined) return undefined;

			let reference = {
				...node.fields,
				kind: node.kind,
				source: node.source,
				written: node.written,
				position: node.position,
			} as Markdown.CrossReferenceOf<Syntax>;
			let href = options.href ? options.href(reference) : owner.href?.(reference);
			if (href === undefined || href === "") return undefined;

			let link: Markdown.Link = {
				type: "link",
				href,
				children: [
					{ type: "text", value: owner.text?.(reference) ?? node.written, position: node.position },
				],
				position: node.position,
			};
			return link;
		},
	} satisfies Markdown.Visitor;
}

/**
 * A reference found in a string, typed from the syntaxes that can produce it: its kind's
 * fields beside `source` and `written`, and the offsets it spans in that string.
 *
 * @template Syntax - The syntaxes the matcher was built with
 */
export type ReferenceInText<Syntax extends readonly Markdown.CrossReferenceSyntax[]> =
	ReferenceSpan & FoundIn<Syntax>;

/** Where a reference stands in the string it was found in, and the syntax that found it. */
export interface ReferenceSpan {
	source: string;
	written: string;
	start: number;
	end: number;
}

/** What each syntax reads, beside the name of the syntax that read it. */
type FoundIn<Syntax extends readonly Markdown.CrossReferenceSyntax[]> =
	Syntax[number] extends infer Each
		? Each extends Markdown.CrossReferenceSyntax<infer Source, infer Found>
			? Found & { source: Source }
			: never
		: never;

/**
 * Finds references in a string with exactly the rules `Markdown.parse` applies to prose, so
 * an editor or a preview marks what a render will link. The string is plain prose: run it
 * on text outside code and links, passing the character written before it.
 *
 * @param syntax - The syntaxes to recognize, in the order the parse is given them
 * @returns A function from a string, and the character before it, to its references in order
 * @example let find = referenceMatcher([github()]); find("Fixes #12") // [{ kind: "issue", number: 12, start: 6, end: 9, … }]
 */
export function referenceMatcher<const Syntax extends readonly Markdown.CrossReferenceSyntax[]>(
	syntax: Syntax,
): (text: string, previous?: string) => ReferenceInText<Syntax>[] {
	let state = crossReferenceState(syntax);
	return (text, previous = "") => {
		if (state === undefined || text === "") return [];
		return referencesIn(text, previous, state).map((match) => {
			let { kind, ...rest } = match.found;
			let fields: Record<string, string | number> = {};
			for (let [name, value] of Object.entries(rest)) {
				if (typeof value === "string" || typeof value === "number") fields[name] = value;
			}
			return {
				...fields,
				kind,
				source: match.source,
				written: match.written,
				start: match.start,
				end: match.end,
			} as ReferenceInText<Syntax>;
		});
	};
}

/** `a/b` as its two parts; both `undefined` without a value. */
function splitOnce(
	value: string | undefined,
	separator: string,
): [string | undefined, string | undefined] {
	if (value === undefined) return [undefined, undefined];
	let index = value.indexOf(separator);
	return [value.slice(0, index), value.slice(index + 1)];
}

/** The namespace a project path lives in, `acme` for `acme/app`. */
function namespaceOf(project: string | undefined): string | undefined {
	if (project === undefined || !project.includes("/")) return undefined;
	return project.slice(0, project.lastIndexOf("/"));
}

/** Trims in linear time, so a host made of thousands of slashes costs no more than its length. */
function withoutTrailingSlashes(value: string): string {
	let end = value.length;
	while (end > 0 && value[end - 1] === "/") end -= 1;
	return value.slice(0, end);
}

/** A hex word reads as a commit only with a digit and a letter, so `deadbeef` and `1234567` stay text. */
function isLikelySha(value: string): boolean {
	return /\d/u.test(value) && /[a-f]/u.test(value);
}
