/**
 * Client island: puts a dialog the server rendered open behind its backdrop, so a refused
 * form comes back with the person still in it. Without script the dialog shows open in place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type ReopenDialogProps = {
	/** The id of the dialog, rendered with `open`. */
	id: string;
};

/** Renders nothing; the dialog becomes a modal once script runs. */
export const ReopenDialog = clientEntry(
	import.meta.url,
	function ReopenDialog(handle: Handle<ReopenDialogProps>) {
		handle.queueTask(() => {
			let dialog = document.getElementById(handle.props.id);
			if (!(dialog instanceof HTMLDialogElement) || dialog.matches(":modal")) return;
			dialog.close();
			dialog.showModal();
		});

		return () => null;
	},
);

export default ReopenDialog;
