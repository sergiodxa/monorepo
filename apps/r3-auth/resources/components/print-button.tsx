/**
 * Client island: an icon that opens the browser's print dialog for the page. A page with a
 * print sheet prints that alone, so the browser's own Print command gives the same paper.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { PrinterIcon } from "@sdxc/icons";
import { p } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client
 * entry's props are checked against.
 */
type PrintButtonProps = {
	/** What the button does, as its name and tooltip. */
	label: string;
};

/** Renders the button, the size of the copy button it sits beside. */
export const PrintButton = clientEntry(
	import.meta.url,
	function PrintButton(handle: Handle<PrintButtonProps>) {
		return () => (
			<Button
				type="button"
				size="sm"
				color="neutral"
				variant="ghost"
				aria-label={handle.props.label}
				title={handle.props.label}
				mix={[p(2), on("click", () => window.print())]}
			>
				<PrinterIcon size={16} aria-hidden="true" />
			</Button>
		);
	},
);

export default PrintButton;
