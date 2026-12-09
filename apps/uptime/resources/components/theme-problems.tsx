/**
 * The theme editor's problem lists and per-file counts as client islands. Each renders the
 * problems a refused save found, then follows the ones the editor's live check reports as
 * the author types, so a fix clears its problem before the theme is saved again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { fontSize, textAlign } from "@sdxc/u/typography";
import { Badge } from "@sdxc/ui";
import { clientEntry, ref } from "remix/component";

/**
 * The document event the editor's live check dispatches, its `detail` the problems of every
 * file by file key; a key missing from it has none.
 */
export const THEME_PROBLEMS_EVENT = "theme-editor:problems";

/** The command a problem's button sends the code editor it points into. */
const GO_TO_LINE = "--go-to-line";

/** One problem as the lists show it; `line` and `column` are 1-based and absent together. */
export type ThemeProblemItem = { message: string; line: number | null; column: number | null };

/** What {@link THEME_PROBLEMS_EVENT} carries: each file's problems by its key. */
export type ThemeProblemsDetail = Record<string, ThemeProblemItem[]>;

/** Props are declared as a `type` alias to satisfy `SerializableProps`. */
type ThemeProblemListProps = {
	/** The file these problems belong to, as the editor keys its files. */
	fileKey: string;
	/** The code editor a problem with a position jumps into; `null` for the whole theme. */
	editorId: string | null;
	problems: ThemeProblemItem[];
	/** A positioned problem's text with `{line}`, `{column}` and `{message}` left to fill in. */
	positionLabel: string;
};

/** Fills a label's `{name}` placeholders, translated on the server with the names left in. */
function fill(label: string, values: Record<string, string | number>): string {
	return label.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

/**
 * Subscribes an island to the live check's reports for its file, re-rendering it with each.
 *
 * @param handle - The island's handle, updated on every report
 * @param fileKey - The file whose problems the island shows
 * @param apply - Stores the reported problems before the update
 * @returns A ref mixin to attach to the island's root element
 */
function followProblems(
	handle: Handle<unknown>,
	fileKey: string,
	apply: (problems: ThemeProblemItem[]) => void,
) {
	return ref<HTMLElement>((_node, signal) => {
		document.addEventListener(
			THEME_PROBLEMS_EVENT,
			(event) => {
				let detail = (event as CustomEvent<ThemeProblemsDetail>).detail;
				apply(detail[fileKey] ?? []);
				void handle.update();
			},
			{ signal },
		);
	});
}

/**
 * A file's problems, each a button that moves the caret to the line and column it names, so
 * the author goes from the message straight to the code.
 */
export const ThemeProblemList = clientEntry(
	import.meta.url,
	function ThemeProblemList(handle: Handle<ThemeProblemListProps>) {
		let problems = handle.props.problems;
		let follow = followProblems(handle, handle.props.fileKey, (next) => {
			problems = next;
		});

		return () => {
			let { editorId, positionLabel } = handle.props;
			return (
				<div mix={[follow]} role="status" aria-live="polite">
					{problems.length > 0 && (
						<ul
							mix={[
								m(0),
								p(2, 3),
								vstack({ gap: 1 }),
								fontSize("sm"),
								fg("danger"),
								raw({ listStyle: "none" }),
							]}
						>
							{problems.map((problem, index) => (
								<li key={index}>
									{editorId !== null && problem.line !== null && problem.column !== null ? (
										<button
											type="button"
											commandfor={editorId}
											command={GO_TO_LINE}
											value={`${problem.line}:${problem.column}`}
											mix={[
												m(0),
												p(0),
												textAlign("start"),
												fg("danger"),
												raw({
													background: "none",
													border: 0,
													font: "inherit",
													cursor: "pointer",
													textDecoration: "underline",
													textDecorationStyle: "dotted",
													textUnderlineOffset: "3px",
												}),
											]}
										>
											{fill(positionLabel, {
												line: problem.line,
												column: problem.column,
												message: problem.message,
											})}
										</button>
									) : (
										problem.message
									)}
								</li>
							))}
						</ul>
					)}
				</div>
			);
		};
	},
);

/** Props are declared as a `type` alias to satisfy `SerializableProps`. */
type ThemeProblemCountProps = {
	fileKey: string;
	count: number;
	/** The count's accessible name with `{count}` left to fill in. */
	label: string;
};

/** A file's problem count beside its name in the file list, hidden while it has none. */
export const ThemeProblemCount = clientEntry(
	import.meta.url,
	function ThemeProblemCount(handle: Handle<ThemeProblemCountProps>) {
		let count = handle.props.count;
		let follow = followProblems(handle, handle.props.fileKey, (next) => {
			count = next.length;
		});

		return () => {
			return (
				<span mix={[follow]}>
					{count > 0 && (
						<Badge color="danger" aria-label={fill(handle.props.label, { count })}>
							{count}
						</Badge>
					)}
				</span>
			);
		};
	},
);
