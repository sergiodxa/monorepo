/**
 * A conversation on a line of code: open with its reply box, folded once resolved, outdated beside
 * the code it was about, and with a suggested change to apply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { diffLines } from "@sdxc/diff";
import { EllipsisIcon } from "@sdxc/icons";
import { is, m, maxIs } from "@sdxc/u/size";

import { Avatar } from "../components/avatar.js";
import { Button } from "../components/button.js";
import { Timeline } from "../components/timeline.js";

import { ReviewThread } from "./review-thread.js";

/** Every string a thread shows or announces. */
const LABELS: ReviewThread.Labels = {
	reply: "Reply",
	replyPlaceholder: "Reply…",
	resolve: "Resolve conversation",
	unresolve: "Unresolve conversation",
	suggestion: "Suggested change",
	applySuggestion: "Apply suggestion",
	columns: {
		oldNumber: "Original file line number",
		newNumber: "Diff line number",
		oldText: "Original file line",
		change: "Diff line change",
	},
};

/** The file on `main`, reading UTF-16 code units. */
const BEFORE = `/** Reads one identifier starting at \`offset\`. */
export function readIdentifier(source: string, offset: number): Token | undefined {
	if (!isIdentifierStart(source.charCodeAt(offset))) return undefined;

	let end = offset + 1;
	while (end < source.length && isIdentifierPart(source.charCodeAt(end))) end++;

	return { kind: "identifier", value: source.slice(offset, end) };
}
`;

/** The file as the first push left it, which read code points at the start only. */
const FIRST_PUSH = BEFORE.replace("source.charCodeAt(offset)", "source.codePointAt(offset) ?? 0");

/** The file on the branch, reading whole code points. */
const AFTER = `/** Reads one identifier starting at \`offset\`. */
export function readIdentifier(source: string, offset: number): Token | undefined {
	let first = source.codePointAt(offset);
	if (first === undefined || !isIdentifierStart(first)) return undefined;

	let end = offset + (first > 0xffff ? 2 : 1);
	while (end < source.length) {
		let code = source.codePointAt(end) ?? 0;
		if (!isIdentifierPart(code)) break;
		end += code > 0xffff ? 2 : 1;
	}

	return { kind: "identifier", value: source.slice(offset, end) };
}
`;

/** The branch's file with the suggestion applied. */
const SUGGESTED = AFTER.replace(
	"offset + (first > 0xffff ? 2 : 1)",
	"offset + codePointLength(first)",
);

/** What one comment card says. */
interface CommentProps {
	id: string;
	initials: string;
	author: string;
	/** What the author did, "commented" when left out. */
	action?: string;
	time: string;
	/** Marks a comment held in a review its author has yet to submit. */
	pending?: boolean;
	children: RemixNode;
}

/** One comment of a thread, with its menu and a badge while pending. */
function Comment(handle: Handle<CommentProps>) {
	return () => {
		let { id, initials, author, action = "commented", time, pending, children } = handle.props;
		return (
			<Timeline.Comment id={id}>
				<Timeline.Avatar>
					<Avatar size="sm">
						<Avatar.Fallback>{initials}</Avatar.Fallback>
					</Avatar>
				</Timeline.Avatar>
				<Timeline.Card>
					<Timeline.Header>
						<Timeline.Line>
							<Timeline.Actor>{author}</Timeline.Actor>
							<Timeline.Description>
								{action}
								{pending ? (
									<>
										{" "}
										<ReviewThread.Pending>Pending</ReviewThread.Pending>
									</>
								) : null}
							</Timeline.Description>
							<Timeline.Time>{time}</Timeline.Time>
						</Timeline.Line>
						<Timeline.Menu>
							<Button variant="ghost" size="sm" aria-label="More actions">
								<EllipsisIcon aria-hidden="true" />
							</Button>
						</Timeline.Menu>
					</Timeline.Header>
					<Timeline.Body>
						<p mix={m(0)}>{children}</p>
					</Timeline.Body>
				</Timeline.Card>
			</Timeline.Comment>
		);
	};
}

export default {
	open: () => (
		<ReviewThread id="thread-open" labels={LABELS} mix={[is("full"), maxIs("48rem")]}>
			<ReviewThread.Comments>
				<Comment id="open-1" initials="AS" author="ana" time="yesterday">
					The same <code>&gt; 0xffff ? 2 : 1</code> check shows up again on line 10. Worth a{" "}
					<code>codePointLength()</code> helper?
				</Comment>
				<Comment id="open-2" initials="SX" author="sergio" time="2 hours ago">
					Agreed, the string lexer needs it too. I'll add it to unicode.ts.
				</Comment>
			</ReviewThread.Comments>
			<ReviewThread.Footer>
				<ReviewThread.Reply action="?" />
				<ReviewThread.Resolve action="?" />
			</ReviewThread.Footer>
		</ReviewThread>
	),
	resolved: () => (
		<ReviewThread id="thread-resolved" resolved labels={LABELS} mix={[is("full"), maxIs("48rem")]}>
			<ReviewThread.Summary>sergio marked this conversation as resolved</ReviewThread.Summary>
			<ReviewThread.Comments>
				<Comment id="resolved-1" initials="AS" author="ana" time="yesterday">
					Nothing imports <code>./chars.js</code> after this. Can it go?
				</Comment>
				<Comment id="resolved-2" initials="SX" author="sergio" time="yesterday">
					Deleted in <a href="/acme/delta/commit/b81d3e7">b81d3e7</a>.
				</Comment>
			</ReviewThread.Comments>
			<ReviewThread.Footer>
				<ReviewThread.Resolve action="?" />
			</ReviewThread.Footer>
		</ReviewThread>
	),
	outdated: () => (
		<ReviewThread id="thread-outdated" outdated labels={LABELS} mix={[is("full"), maxIs("48rem")]}>
			<ReviewThread.Summary>
				<ReviewThread.Outdated>Outdated</ReviewThread.Outdated>
				<ReviewThread.Path>src/lexer/identifier.ts</ReviewThread.Path>
			</ReviewThread.Summary>
			<ReviewThread.Excerpt
				path="src/lexer/identifier.ts"
				hunks={diffLines(BEFORE, FIRST_PUSH, { context: 2 }).hunks}
				language="ts"
			/>
			<ReviewThread.Comments>
				<Comment id="outdated-1" initials="MC" author="mei" time="3 days ago">
					This reads <code>𝑥</code> as a start, but <code>end = offset + 1</code> below still lands
					inside its surrogate pair.
				</Comment>
			</ReviewThread.Comments>
			<ReviewThread.Footer>
				<ReviewThread.Reply action="?" />
			</ReviewThread.Footer>
		</ReviewThread>
	),
	suggestion: () => (
		<ReviewThread id="thread-suggestion" labels={LABELS} mix={[is("full"), maxIs("48rem")]}>
			<ReviewThread.Comments>
				<Comment
					id="suggestion-1"
					initials="AS"
					author="ana"
					action="suggested a change"
					time="yesterday"
				>
					Line 10 repeats this check. With a helper in <code>unicode.ts</code> both read the same:
				</Comment>
				<Comment id="suggestion-2" initials="SX" author="sergio" time="just now" pending>
					Applying it, and the same on line 10.
				</Comment>
			</ReviewThread.Comments>
			<ReviewThread.Suggestion
				path="src/lexer/identifier.ts"
				hunks={diffLines(AFTER, SUGGESTED, { context: 0 }).hunks}
				language="ts"
				applyAction="?"
			/>
			<ReviewThread.Footer>
				<ReviewThread.Reply action="?" />
				<ReviewThread.Resolve action="?" />
			</ReviewThread.Footer>
		</ReviewThread>
	),
} satisfies Stories;
