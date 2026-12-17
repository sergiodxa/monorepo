/**
 * The field for a 6-digit one-time code, set large enough to check at a glance. It takes the
 * browser's one-time-code autofill, and shows why the last code was refused under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { bs } from "@sdxc/u/size";
import { text, tracking } from "@sdxc/u/typography";
import { FieldError, Label, OtpField } from "@sdxc/ui";

namespace CodeField {
	export interface Props {
		/** The input's id, unique on the page. */
		id: string;
		/** The caption over the field, left out where the page labels `id` itself. */
		label?: string;
		placeholder?: string;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		/** Whether the page exists to take this code, so typing can start at once. */
		focusOnLoad?: boolean;
	}
}

/** Renders the labelled field, posted as `code`. */
export default function CodeField(handle: Handle<CodeField.Props>) {
	return () => {
		let { id, label, placeholder = "123456", error, focusOnLoad = false } = handle.props;
		let errorId = `${id}-error`;

		return (
			<div mix={[flex(), flexCol(), gap(2)]}>
				{label && <Label htmlFor={id}>{label}</Label>}
				<OtpField
					id={id}
					name="code"
					required
					// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only where the page exists to take this code.
					autoFocus={focusOnLoad}
					pattern="[0-9]{6}"
					placeholder={placeholder}
					aria-invalid={error ? "true" : undefined}
					aria-describedby={error ? errorId : undefined}
					mix={[bs("3.25rem"), text("2xl"), tracking("0.3em")]}
				/>
				{error && (
					<FieldError id={errorId} role="alert">
						{error}
					</FieldError>
				)}
			</div>
		);
	};
}
