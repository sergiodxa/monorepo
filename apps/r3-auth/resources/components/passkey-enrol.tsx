/**
 * Client island: adds a passkey. It runs the browser's passkey ceremony with the options the
 * server issued and posts the response through a plain form, so the server's redirect is an
 * ordinary navigation. A page that renders it shows why there is no passkey in a `PasskeyNotice`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Passkey } from "@sdxc/passkey/client";
import { isFailure } from "@sdxc/result";
import { flex, flexCol, items } from "@sdxc/u/layout";
import { Button } from "@sdxc/ui";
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
	/** Stretches the button across its column, for a page whose one task is this. */
	fill?: boolean;
};

/**
 * The enrol button and the hidden form it submits. A dismissed or refused ceremony is announced
 * with a {@link PasskeyFailedEvent} and leaves the button ready for another try with the same
 * options.
 */
export const PasskeyEnrol = clientEntry(
	import.meta.url,
	function PasskeyEnrol(handle: Handle<PasskeyEnrolProps>) {
		let pending = false;

		/** Runs the ceremony and submits the response, or announces why there is none. */
		async function enrol(form: HTMLFormElement | null) {
			if (!form || pending) return;
			if (!Passkey.isSupported()) {
				form.dispatchEvent(new PasskeyFailedEvent(handle.props.unsupported));
				return;
			}

			pending = true;
			void handle.update();

			let result = await Passkey.register(
				JSON.parse(handle.props.options) as PublicKeyCredentialCreationOptionsJSON,
			);
			pending = false;
			void handle.update();

			if (isFailure(result)) {
				form.dispatchEvent(new PasskeyFailedEvent(handle.props.failed));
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
				mix={[flex(), flexCol(), items(handle.props.fill ? "stretch" : "center")]}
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
			</form>
		);
	},
);

export default PasskeyEnrol;
