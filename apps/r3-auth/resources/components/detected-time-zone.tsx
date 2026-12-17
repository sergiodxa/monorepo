/**
 * Client island: sends the time zone this device is set to along with the form it sits in. With
 * no script the field stays blank, and the account keeps the zone guessed from its address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/** Declared as a `type` to satisfy the constraint a client entry's props are checked against. */
type DetectedTimeZoneProps = {
	/** The name the zone is posted under. */
	name: string;
};

/** Renders a hidden field, filled in once the page is running. */
export const DetectedTimeZone = clientEntry(
	import.meta.url,
	function DetectedTimeZone(handle: Handle<DetectedTimeZoneProps>) {
		let timezone = "";
		handle.queueTask(() => {
			timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
			void handle.update();
		});

		return () => <input type="hidden" name={handle.props.name} value={timezone} />;
	},
);

export default DetectedTimeZone;
