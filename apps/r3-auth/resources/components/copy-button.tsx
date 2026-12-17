/**
 * Client island: an icon that copies a value to the clipboard and turns into a check for a
 * moment once it is there. Its words are the button's name and tooltip, so it stays small
 * beside the value it copies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CopyEvent } from "@sdxc/ui/mixins";
import type { Handle } from "remix/component";

import { CheckIcon, CopyIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { p } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";
import { COPY_COMMAND, copyToClipboard } from "@sdxc/ui/mixins";
import { clientEntry, on } from "remix/component";

/** How long the check stays before the button reads as copyable again. */
const CONFIRMATION_MS = 2000;

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client
 * entry's props are checked against.
 */
type CopyButtonProps = {
	/** The text put on the clipboard, held in a hidden element a screen reader skips. */
	value: string;
	/** What the button does, as its name and tooltip. */
	label: string;
	/** Its name and tooltip for {@link CONFIRMATION_MS} after a successful copy. */
	copiedLabel: string;
	/** Whether it is drawn as a raised button, for a value the page exists to hand over. */
	raised?: boolean;
};

/**
 * Copies {@link CopyButtonProps.value} to the clipboard, confirming briefly in
 * place. The click handler and confirmation timeout each trigger a render via
 * `handle.update()` and are then finished.
 */
export const CopyButton = clientEntry(
	import.meta.url,
	function CopyButton(handle: Handle<CopyButtonProps>) {
		let copied = false;
		let valueId = `${handle.id}-value`;

		/** Says the value was copied, for a moment, once it is on the clipboard. */
		function confirm(event: CopyEvent) {
			if (!event.success) return;
			copied = true;
			void handle.update();
			setTimeout(() => {
				copied = false;
				void handle.update();
			}, CONFIRMATION_MS);
		}

		return () => {
			let { value, label, copiedLabel, raised = false } = handle.props;
			let words = copied ? copiedLabel : label;

			return (
				<Button
					type="button"
					size="sm"
					color="neutral"
					variant={raised ? "surface" : "ghost"}
					aria-label={words}
					title={words}
					commandfor={valueId}
					command={COPY_COMMAND}
					mix={[
						p(2),
						copied ? fg("success") : undefined,
						copyToClipboard(),
						on<HTMLButtonElement, "ui:copy">("ui:copy", confirm),
					]}
				>
					{copied ? (
						<CheckIcon size={16} aria-hidden="true" />
					) : (
						<CopyIcon size={16} aria-hidden="true" />
					)}
					<span id={valueId} hidden>
						{value}
					</span>
				</Button>
			);
		};
	},
);

export default CopyButton;
