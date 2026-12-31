/**
 * The text area empty, with more than it first had room for, refused, and locked, plus a review that
 * counts what is typed and reports the browser's own verdict.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Label } from "./label.js";
import { Text } from "./text.js";
import { TextArea } from "./textarea.js";

/** The longest review the form takes. */
const MAX_LENGTH = 400;

/** A review form that counts its text and shows why the browser refused it. */
export const ReviewForm = clientEntry(import.meta.url, function ReviewForm(handle: Handle) {
	let length = 0;
	let message = "";

	/** Keeps the count, and any error already shown, current with the text. */
	function readText(event: Event) {
		let field = event.currentTarget;
		if (!(field instanceof HTMLTextAreaElement)) return;
		length = field.value.length;
		if (message !== "") message = field.validationMessage;
		void handle.update();
	}

	/** Shows the browser's verdict under the field in place of its own bubble. */
	function report(event: Event) {
		event.preventDefault();
		let field = event.currentTarget;
		if (!(field instanceof HTMLTextAreaElement)) return;
		message = field.validationMessage;
		void handle.update();
	}

	return () => (
		<form
			method="post"
			action="/reviews"
			mix={[vstack({ gap: 2, align: "stretch" }), is("full"), maxIs("26rem")]}
		>
			<Label htmlFor="review">Your review</Label>
			<TextArea
				id="review"
				name="review"
				required
				rows={3}
				minLength={30}
				maxLength={MAX_LENGTH}
				placeholder="What did you think of it?"
				aria-describedby="review-hint review-error"
				aria-invalid={message === "" ? undefined : "true"}
				mix={[
					on<HTMLTextAreaElement, "input">("input", readText),
					on<HTMLTextAreaElement, "invalid">("invalid", report),
				]}
			/>
			<Description id="review-hint">Reviews are public and show your display name.</Description>
			<FieldError id="review-error" hidden={message === ""}>
				{message}
			</FieldError>
			<div mix={hstack({ gap: 3, align: "center", justify: "between" })}>
				<Text>
					{length} / {MAX_LENGTH}
				</Text>
				<Button type="submit" size="sm">
					Post review
				</Button>
			</div>
		</form>
	);
});

export default {
	empty: () => (
		<TextArea
			name="comment"
			aria-label="Comment"
			color="brand"
			placeholder="Leave a comment for the Acme team…"
		/>
	),
	longText: () => (
		<TextArea
			name="notes"
			aria-label="Release notes"
			defaultValue={
				"Acme 4.2 rewrites the deploy pipeline.\n\n- Builds start in half the time.\n- Previews stay warm between pushes, so the first visit is as fast as the tenth.\n- A failed deploy keeps the last good one serving and says why it failed.\n\nNothing to change on your side: the next push takes the new path."
			}
		/>
	),
	refused: () => (
		<div mix={vstack({ gap: 2, align: "stretch" })}>
			<Label htmlFor="notes">Release notes</Label>
			<TextArea
				id="notes"
				name="notes"
				defaultValue="Acme 4.2 rewrites the deploy pipeline. Builds start in half the time and previews stay warm between pushes."
				aria-describedby="notes-error"
				aria-invalid="true"
			/>
			<FieldError id="notes-error">Keep release notes under 80 characters.</FieldError>
		</div>
	),
	disabled: () => (
		<TextArea
			name="reason"
			aria-label="Reason"
			disabled
			defaultValue="Closed by the owner on 12 September."
		/>
	),
	review: () => <ReviewForm />,
} satisfies Stories;
