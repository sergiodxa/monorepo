/**
 * Client island: the field for a 6-digit one-time code, one box per digit. Typing and
 * deleting move between the boxes, and a pasted or autofilled code fills them all. Every box
 * posts as `code`, so without script the digits still arrive together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, gap, grow } from "@sdxc/u/layout";
import { bs, is, maxIs, minIs, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";
import { FieldError, Label, OtpField } from "@sdxc/ui";
import { otpSlots } from "@sdxc/ui/mixins";
import { clientEntry } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type CodeFieldProps = {
	/** The first box's id, unique on the page. */
	id: string;
	/** The caption over the field; where it is left out, the page has an element with the id `<id>-label`. */
	label?: string;
	/** The name of each box, which also says how many there are. */
	digits: string[];
	/** Why the last code was refused, or `null`. */
	error: string | null;
	/** Whether the page exists to take this code, so typing can start at once. */
	focusOnLoad?: boolean;
};

/**
 * A box whose digit was refused. Only all of them together are right or wrong, so the group draws
 * one outline around them and each box keeps its usual border and focus ring.
 */
const REFUSED = ':is(:user-invalid, [aria-invalid="true"])';

/** Width at which six boxes are square, so a wide page leaves them a row of digits. */
const ROW_MEASURE = "22rem";

/** Renders the boxes under their caption, with a refusal under them. */
export const CodeField = clientEntry(
	import.meta.url,
	function CodeField(handle: Handle<CodeFieldProps>) {
		return () => {
			let { id, label, digits, error, focusOnLoad = false } = handle.props;
			let labelId = `${id}-label`;
			let errorId = `${id}-error`;

			return (
				<div mix={[flex(), flexCol(), gap(2)]}>
					{label && (
						<Label id={labelId} htmlFor={id}>
							{label}
						</Label>
					)}
					<div
						role="group"
						aria-labelledby={labelId}
						aria-describedby={error ? errorId : undefined}
						mix={[
							flex(),
							gap(2),
							maxIs(ROW_MEASURE),
							rounded("md"),
							when(`&:has(${REFUSED})`, outline({ color: "danger.ring", offset: 4, width: 2 })),
							otpSlots(),
						]}
					>
						{digits.map((digit, index) => (
							<OtpField
								key={index}
								id={index === 0 ? id : `${id}-${index + 1}`}
								name="code"
								required
								length={index === 0 ? digits.length : 1}
								pattern="[0-9]"
								data-otp-slot=""
								aria-label={digit}
								autoComplete={index === 0 ? "one-time-code" : "off"}
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only where the page exists to take this code.
								autoFocus={index === 0 && focusOnLoad}
								aria-invalid={error ? "true" : undefined}
								aria-describedby={error ? errorId : undefined}
								mix={[
									grow(),
									is(0),
									minIs(0),
									pi(0),
									bs("3.25rem"),
									text("2xl"),
									when(`&${REFUSED}`, border("neutral")),
									when(`&${REFUSED}:not(:focus-visible)`, outline("none")),
									when(`&${REFUSED}:focus-visible`, outline({ color: "brand.ring", offset: 0 })),
								]}
							/>
						))}
					</div>
					{error && (
						<FieldError id={errorId} role="alert">
							{error}
						</FieldError>
					)}
				</div>
			);
		};
	},
);

export default CodeField;
