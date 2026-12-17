/**
 * Client island: the field a password someone already knows, or is repeating, is typed in,
 * with a button that shows it. The field posts without script; only the button waits for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { TextField } from "@sdxc/ui";
import { clientEntry } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type PasswordFieldProps = {
	name: string;
	label: string;
	/** Name of the button that shows the password. */
	showLabel: string;
	/** Which password a manager should offer. */
	autoComplete: "current-password" | "new-password";
	minLength?: number;
	/** The rule the password has to meet, which a refusal replaces. */
	description?: string;
	/** Why the last password was refused, or `null`. */
	error: string | null;
	/** Whether the page exists to take this password, so typing can start at once. */
	focusOnLoad?: boolean;
};

/** Renders the field; a refused password takes the focus. */
export const PasswordField = clientEntry(
	import.meta.url,
	function PasswordField(handle: Handle<PasswordFieldProps>) {
		return () => {
			let {
				name,
				label,
				showLabel,
				autoComplete,
				minLength,
				description,
				error,
				focusOnLoad = false,
			} = handle.props;

			return (
				<TextField
					type="password"
					name={name}
					required
					// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only where the page exists to take this password, or to fix it.
					autoFocus={focusOnLoad || error !== null}
					autoComplete={autoComplete}
					minLength={minLength}
				>
					<TextField.Label>{label}</TextField.Label>
					<TextField.Reveal aria-label={showLabel} title={showLabel} />
					{error && <TextField.Error>{error}</TextField.Error>}
					{!error && description && <TextField.Description>{description}</TextField.Description>}
				</TextField>
			);
		};
	},
);

export default PasswordField;
