/**
 * Client island: the CMS content of a note or TIL, in the rich-text editor, with how much of
 * X's limit it has left, recounted on every edit over the plain text X would receive. Content
 * the server could not parse opens in a Markdown textarea instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { emojis } from "@sdxc/emoji/catalog";
import { emojiInput } from "@sdxc/emoji/ui";
import { gap, grid } from "@sdxc/u/layout";
import { minBs } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { Description, FieldError, TextArea } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

import { shortBudget, shortContent, xLength } from "~/app/services/share";
import { BodyEditor } from "~/resources/components/cms-body-editor";

/** Props must be a `type` rather than an `interface` to satisfy `SerializableProps`. */
type ShortFieldProps = {
	/** The textarea's id; the count and the error take it as their prefix. */
	id: string;
	kind: "note" | "til";
	/** The content the page rendered with, as Markdown. */
	content: string;
	/**
	 * The content as the server parsed it, as JSON, which opens the rich-text editor; `null`
	 * when it could not be parsed, which keeps the textarea.
	 */
	document: string | null;
	label: string;
	placeholder: string;
	/** Why the last save was refused; empty after a save that went through. */
	error: string;
};

/**
 * What the count says for content weighing `used` against `budget`: the room left, or how
 * much it runs over, which is how much to cut.
 */
export function shortCount(budget: number, used: number): string {
	if (used > budget) return `${String(used - budget)} characters over what X allows.`;
	return `${String(budget - used)} of ${String(budget)} characters left on X; links count 23.`;
}

/** The content editor and its count, announced politely as it changes. */
export const ShortField = clientEntry(
	import.meta.url,
	function ShortField(handle: Handle<ShortFieldProps>) {
		let content = handle.props.content;

		return () => {
			let { document, error, id, kind, label, placeholder } = handle.props;
			let budget = shortBudget(kind);
			let used = xLength(shortContent(content));
			let describedBy = error ? `${id}-count ${id}-error` : `${id}-count`;

			return (
				<div mix={[grid(), gap(1)]}>
					{document === null ? (
						<TextArea
							id={id}
							name="content"
							rows={8}
							required
							defaultValue={handle.props.content}
							aria-describedby={describedBy}
							aria-invalid={used > budget || error ? "true" : undefined}
							mix={[
								font("mono"),
								minBs("12rem"),
								emojiInput({ catalog: emojis, suggest: `${id}-emoji-suggest` }),
								on<HTMLTextAreaElement, "input">("input", (event) => {
									content = event.currentTarget.value;
									void handle.update();
								}),
							]}
						/>
					) : (
						<div
							mix={on<HTMLDivElement, "input">("input", (event) => {
								if (!(event.target instanceof HTMLInputElement)) return;
								if (event.target.name !== "content") return;
								content = event.target.value;
								void handle.update();
							})}
						>
							<BodyEditor
								name="content"
								label={label}
								placeholder={placeholder}
								document={document}
								minHeight="8rem"
								describedBy={describedBy}
								invalid={used > budget || error !== ""}
							/>
						</div>
					)}
					<div id={`${id}-emoji-suggest`} hidden popover="manual" />
					<Description id={`${id}-count`} aria-live="polite">
						{shortCount(budget, used)}
					</Description>
					{error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
				</div>
			);
		};
	},
);
