/**
 * A TypeScript file with a cited range of lines, and the same file with the commit that last touched
 * each run of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LinkButton } from "../components/link-button.js";

import { CodeView, codeStats, lineLink } from "./code-view.js";

/** The file both stories show. */
const SOURCE = `import type { Token } from "./tokens.js";

import { isIdentifierStart, isIdentifierPart } from "./chars.js";

/** Reads one identifier starting at \`offset\`, or nothing when none starts there. */
export function readIdentifier(source: string, offset: number): Token | undefined {
	if (!isIdentifierStart(source.charCodeAt(offset))) return undefined;

	let end = offset + 1;
	while (end < source.length && isIdentifierPart(source.charCodeAt(end))) end++;

	return {
		kind: "identifier",
		value: source.slice(offset, end),
		span: { start: offset, end },
	};
}

/** Skips spaces, tabs and line breaks, returning the first offset past them. */
export function skipWhitespace(source: string, offset: number): number {
	let end = offset;
	while (end < source.length && /\\s/.test(source[end] ?? "")) end++;
	return end;
}
`;

/** Every string the view shows. */
const CODE_VIEW_LABELS: CodeView.Labels = {
	lineMenu: "Line options",
	copyLine: "Copy line",
	copyPermalink: "Copy permalink",
	referenceInNewIssue: "Reference in new issue",
	copied: "Copied",
	group: "Code",
	permalinkKey: "Expand URL to its permalink",
	clearSelection: "Clear the selected lines",
};

/** The file's facts as its header prints them, such as "40 lines (34 loc) · 1.04 KB". */
function fileMeta(source: string): string {
	let { lines, loc, bytes } = codeStats(source);
	return `${lines} lines (${loc} loc) · ${(bytes / 1024).toFixed(2)} KB`;
}

/** The file's address. */
const BASE = "/acme/delta/blob/main/src/lexer/identifier.ts";

/** The moment ages count from, so the ages read the same on every visit. */
const NOW = "2026-11-13T12:00:00Z";

/** A commit in the file's history, linked to its page. */
function commit(sha: string, subject: string, author: string, date: string): CodeView.BlameCommit {
	return { sha, subject, author, date, href: `/acme/delta/commit/${sha}` };
}

/** Who last touched each run of lines. */
const HUNKS: CodeView.BlameHunk[] = [
	{
		start: 1,
		end: 3,
		commit: commit("9e1b04d", "Split chars out of the lexer", "ana", "2025-02-11T09:12:00Z"),
	},
	{
		start: 4,
		end: 11,
		commit: commit(
			"4f2a9c1",
			"Read identifiers with Unicode starts",
			"sergio",
			"2026-10-30T16:40:00Z",
		),
	},
	{
		start: 12,
		end: 17,
		commit: commit("b77e3a0", "Give every token a span", "mei", "2026-06-04T11:05:00Z"),
	},
	{
		start: 18,
		end: 24,
		commit: commit("1c09d52", "Add skipWhitespace for the parser", "ana", "2026-11-10T08:22:00Z"),
	},
];

export default {
	citedLines: () => (
		<CodeView
			id="code-view"
			path="src/lexer/identifier.ts"
			language="ts"
			code={SOURCE}
			selected={{ start: 12, end: 16 }}
			lineHref={(line) => lineLink(line, BASE)}
			permalink="/acme/delta/blob/4f2a9c1/src/lexer/identifier.ts"
			issueHref="/acme/delta/issues/new"
			labels={CODE_VIEW_LABELS}
		>
			<CodeView.Header>
				<CodeView.Meta>{fileMeta(SOURCE)}</CodeView.Meta>
				<CodeView.Actions>
					<LinkButton
						href="/acme/delta/raw/main/src/lexer/identifier.ts"
						variant="outline"
						size="sm"
					>
						Raw
					</LinkButton>
					<LinkButton
						href="/acme/delta/blame/main/src/lexer/identifier.ts"
						variant="outline"
						size="sm"
					>
						Blame
					</LinkButton>
				</CodeView.Actions>
			</CodeView.Header>
		</CodeView>
	),
	blame: () => (
		<CodeView
			id="code-view-blame"
			path="src/lexer/identifier.ts"
			language="ts"
			code={SOURCE}
			blame={HUNKS}
			now={NOW}
			locale="en"
			lineHref={(line) => `/acme/delta/blame/main/src/lexer/identifier.ts?L=${line}#L${line}`}
			labels={CODE_VIEW_LABELS}
		>
			<CodeView.Header>
				<CodeView.Meta>{fileMeta(SOURCE)}</CodeView.Meta>
				<CodeView.Actions>
					<CodeView.AgeLegend>
						<CodeView.AgeLabel>Older</CodeView.AgeLabel>
						<CodeView.AgeScale />
						<CodeView.AgeLabel>Newer</CodeView.AgeLabel>
					</CodeView.AgeLegend>
				</CodeView.Actions>
			</CodeView.Header>
		</CodeView>
	),
} satisfies Stories;
