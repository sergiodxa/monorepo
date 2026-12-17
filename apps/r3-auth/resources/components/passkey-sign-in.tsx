/**
 * Client island: signs in with a passkey on the sign-in page. Where the browser supports
 * it, passkeys appear in the email field's autofill menu as the page loads; the button
 * opens the browser's passkey prompt everywhere else. Either way the assertion is posted
 * through a plain form, so the authorization response is an ordinary navigation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { KeyRoundIcon } from "@sdxc/icons";
import { CancelledError, Passkey } from "@sdxc/passkey/client";
import { isFailure, isSuccess } from "@sdxc/result";
import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Button, Text } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type PasskeySignInProps = {
	/** Where the form posts, the passkey sign-in action. */
	action: string;
	/** Sign-in options the server issued, as JSON. */
	options: string;
	/** Button label. */
	label: string;
	/** Shown when the prompt ends without a passkey for a reason other than dismissal. */
	failed: string;
	/** Why the server refused the last passkey, or `null`. */
	error: string | null;
};

/**
 * The passkey button and the hidden form both paths submit. The autofill ceremony is
 * released when the island goes away, and the button's prompt cancels it while open.
 */
export const PasskeySignIn = clientEntry(
	import.meta.url,
	function PasskeySignIn(handle: Handle<PasskeySignInProps>) {
		let message = handle.props.error;
		let options = JSON.parse(handle.props.options) as PublicKeyCredentialRequestOptionsJSON;
		let formId = `${handle.id}-form`;

		/** Posts an assertion through the hidden form. */
		function submit(assertion: AuthenticationResponseJSON) {
			let form = document.getElementById(formId);
			if (!(form instanceof HTMLFormElement)) return;
			let field = form.elements.namedItem("assertion");
			if (field instanceof HTMLInputElement) field.value = JSON.stringify(assertion);
			form.requestSubmit();
		}

		handle.queueTask(async () => {
			if (!Passkey.isSupported() || !(await Passkey.isAutofillSupported())) return;
			let result = await Passkey.autofill(options, {
				signal: handle.signal,
			});
			if (isSuccess(result)) submit(result.data);
		});

		/** Opens the browser's passkey prompt; a dismissal leaves the page as it was. */
		async function prompt() {
			let result = await Passkey.authenticate(options);
			if (isSuccess(result)) return submit(result.data);
			if (isFailure(result) && result.error instanceof CancelledError) return;
			message = handle.props.failed;
			void handle.update();
		}

		return () => (
			<form
				method="post"
				action={handle.props.action}
				id={formId}
				data-rmx-document=""
				mix={[flex(), flexCol(), gap(2)]}
			>
				<input type="hidden" name="assertion" value="" />
				<Button
					type="button"
					color="neutral"
					variant="surface"
					mix={[is("100%"), on("click", () => void prompt())]}
				>
					<KeyRoundIcon size={16} aria-hidden="true" />
					{handle.props.label}
				</Button>
				{message && (
					<Text role="alert" mix={[text("sm"), fg("danger.emphasis")]}>
						{message}
					</Text>
				)}
			</form>
		);
	},
);

export default PasskeySignIn;
