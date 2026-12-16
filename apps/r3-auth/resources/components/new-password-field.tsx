/**
 * Client island: the field a new password is typed in, with a meter that reads its strength
 * on every keystroke. The reading happens in this browser and is advice; the server's
 * policy decides when the form is submitted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PasswordStrength } from "@sdxc/password-policy/strength";
import type { SegmentedMeter as SegmentedMeterTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { checkLength } from "@sdxc/password-policy/length";
import { estimatePasswordStrength } from "@sdxc/password-policy/strength";
import { isSuccess } from "@sdxc/result";
import { raw } from "@sdxc/u/general";
import { SegmentedMeter, TextField } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

/** How full the meter is and its color, per reading. */
const READINGS: Record<PasswordStrength, { value: number; color: SegmentedMeterTypes.Color }> = {
	weak: { value: 1, color: "danger" },
	fair: { value: 2, color: "warning" },
	strong: { value: 3, color: "success" },
};

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type NewPasswordFieldProps = {
	label: string;
	/** Shortest password the server accepts, the same floor the browser holds. */
	minLength: number;
	/** The rule shown until the password is long enough to read. */
	rule: string;
	/** Accessible name of the meter. */
	strengthLabel: string;
	/** What to say beside the meter for each reading. */
	strengths: Record<PasswordStrength, string>;
	/** The account's address, which makes a password built from it read as weak. */
	identifiers: string[];
	/** Why the server refused the last password, shown until the person types again. */
	error: string | null;
};

/** Renders the password field, its meter, and one line that follows what is typed. */
export const NewPasswordField = clientEntry(
	import.meta.url,
	function NewPasswordField(handle: Handle<NewPasswordFieldProps>) {
		let password = "";
		let error = handle.props.error;

		/** Reads the password again and drops the refusal, which was about another one. */
		function read(event: Event) {
			if (!(event.target instanceof HTMLInputElement)) return;
			password = event.target.value;
			error = null;
			void handle.update();
		}

		return () => {
			let { label, minLength, rule, strengthLabel, strengths, identifiers } = handle.props;
			let long = isSuccess(checkLength(password, { minLength }));
			let strength = long ? estimatePasswordStrength(password, { identifiers }) : null;
			let reading = strength ? READINGS[strength] : { value: 0, color: "neutral" as const };
			let message = strength ? strengths[strength] : rule;

			return (
				<TextField
					type="password"
					name="password"
					required
					// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only after a refused password, so the person lands on the field to fix.
					autoFocus={Boolean(handle.props.error)}
					autoComplete="new-password"
					minLength={minLength}
					mix={[on<HTMLDivElement, "input">("input", read)]}
				>
					<TextField.Label>{label}</TextField.Label>
					{error && <TextField.Error>{error}</TextField.Error>}
					{!error && (
						<>
							<SegmentedMeter
								value={reading.value}
								max={3}
								segments={3}
								color={reading.color}
								aria-label={strengthLabel}
								aria-valuetext={message}
								mix={[
									raw({
										"--ui-segmented-meter-block-size": "0.25rem",
										"--ui-segmented-meter-gap": "0.25rem",
										"--ui-segmented-meter-radius": "999px",
									}),
								]}
							/>
							<TextField.Description role="status">{message}</TextField.Description>
						</>
					)}
				</TextField>
			);
		};
	},
);

export default NewPasswordField;
