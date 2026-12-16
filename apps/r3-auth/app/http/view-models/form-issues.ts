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
 * carries `otherwise` and still marks the submission as refused.
 *
 * @param messages - What to say beside each field, keyed by the name it posts under.
 * @param otherwise - What to say about a refusal no visible field accounts for.
 */
export function explainIssues(
	issues: ValidationError["issues"],
	messages: Readonly<Record<string, string>>,
	otherwise: string,
): Form.Issue[] {
	let fields = new Set(
		issues.map((issue) => {
			let first = issue.path?.[0];
			return String(typeof first === "object" ? first.key : (first ?? ""));
		}),
	);

	return [...fields].map((field) => ({
		message: messages[field] ?? otherwise,
		path: field === "" ? undefined : [field],
	}));
}
