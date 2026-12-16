/**
 * Turns a refused submission into what a form shows beside its fields: one sentence per
 * field, in the reader's language, saying how to fix it. A validator's own messages are
 * written for developers, so they stay out of the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { ValidationError } from "@sdxc/validate";

import { ConstraintViolation } from "@sdxc/data-model";

/**
 * Whether a write was refused because another row already holds this value in `column`,
 * which a form answers on the field; every other failure is a fault to report.
 */
export function isTaken(error: unknown, column: string): boolean {
	return error instanceof ConstraintViolation && error.kind === "unique" && error.column === column;
}

/**
 * Keeps one issue per refused field, in the order the validator reported them, worded by
 * `messages`. A field missing from `messages` is one the form shows no error beside, so it
 * carries `otherwise`. An issue inside a list keeps its position, marking that entry alone.
 *
 * @param messages - What to say beside each field, keyed by the name it posts under.
 * @param otherwise - What to say about a refusal no visible field accounts for.
 */
export function explainIssues(
	issues: ValidationError["issues"],
	messages: Readonly<Record<string, string>>,
	otherwise: string,
): Form.Issue[] {
	let explained = new Map<string, Form.Issue>();

	for (let issue of issues) {
		let path = (issue.path ?? []).map((segment) =>
			typeof segment === "object" ? segment.key : segment,
		);
		explained.set(path.join("."), {
			message: messages[String(path[0] ?? "")] ?? otherwise,
			path: path.length > 0 ? path : undefined,
		});
	}

	return [...explained.values()];
}
