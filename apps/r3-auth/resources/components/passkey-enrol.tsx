/**
 * Client island: enrols a passkey from the account page. It runs the browser's passkey
 * ceremony with the options the server issued and posts the response through a plain
 * form, so the server's redirect back to the list is an ordinary navigation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Passkey } from "@sdxc/passkey/client";
import { isFailure } from "@sdxc/result";
import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { text, textAlign } from "@sdxc/u/typography";
import { Button, Text } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

import { PasskeyFailedEvent } from "~/resources/components/passkey-notice";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type PasskeyEnrolProps = {
	/** Where the form posts, the account passkeys action. */
	action: string;
	/** Enrolment options the server issued, as JSON. */
	options: string;
	/** Button label. */
	label: string;
	/** Shown when this browser cannot create passkeys. */
	unsupported: string;
	/** Shown when the ceremony ends without a passkey, such as the person dismissing it. */
	failed: string;
	/** Why the server refused the last passkey, shown under the button. */
	error?: string | null;
	/**
	 * Stretches the button across its column, for a page whose one task is this. Such a page shows
	 * why there is no passkey in a `PasskeyNotice` above it.
	 */
	fill?: boolean;
};

/**
 * The enrol button and the hidden form it submits. A dismissed or refused ceremony shows a
 * sentence and leaves the button ready for another try with the same options.
 */
export const PasskeyEnrol = clientEntry(
	import.meta.url,
	function PasskeyEnrol(handle: Handle<PasskeyEnrolProps>) {
		let message = handle.props.error ?? null;
		let pending = false;

		/** Says why there is no passkey, in the page's notice or under the button. */
		function explain(form: HTMLFormElement, reason: string) {
			if (handle.props.fill) form.dispatchEvent(new PasskeyFailedEvent(reason));
			else message = reason;
			void handle.update();
		}

		/** Runs the ceremony and submits the response, or explains why there is none. */
		async function enrol(form: HTMLFormElement | null) {
			if (!form || pending) return;
			if (!Passkey.isSupported()) {
				explain(form, handle.props.unsupported);
				return;
			}

			pending = true;
			message = null;
			void handle.update();

			let result = await Passkey.register(
				JSON.parse(handle.props.options) as PublicKeyCredentialCreationOptionsJSON,
			);
			pending = false;

			if (isFailure(result)) {
				explain(form, handle.props.failed);
				return;
			}

			let field = form.elements.namedItem("credential");
			if (field instanceof HTMLInputElement) field.value = JSON.stringify(result.data);
			form.requestSubmit();
		}

		return () => (
			<form
				method="post"
				action={handle.props.action}
				data-rmx-document=""
				mix={[flex(), flexCol(), gap(2), items(handle.props.fill ? "stretch" : "center")]}
			>
				<input type="hidden" name="intent" value="enrol" />
				<input type="hidden" name="credential" value="" />
				<Button
					type="button"
					color="brand"
					disabled={pending}
					mix={on("click", (event) => void enrol(event.currentTarget.form))}
				>
					{handle.props.label}
				</Button>
				{message && (
					<Text role="alert" mix={[text("sm"), fg("danger"), textAlign("center")]}>
						{message}
					</Text>
				)}
			</form>
		);
	},
);

export default PasskeyEnrol;
