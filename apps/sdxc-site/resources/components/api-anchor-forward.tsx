/**
 * Client island: sends a link to a heading of a package's API section on to the API page. A
 * package's reference used to be one page, so an old `#<anchor>` link lands on its entry page,
 * and the fragment never reaches the server to be redirected there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry } from "remix/component";

/** Props must be a `type` rather than an `interface` to satisfy `SerializableProps`. */
type ApiAnchorForwardProps = {
	/** The heading ids the API page renders. */
	ids: string[];
	/** The API page's address, which a matching fragment is appended to. */
	href: string;
};

/**
 * Replaces the address with the API page's when the fragment names one of its headings and no
 * element on this page, so the back button skips the entry page the reader never saw.
 */
export const ApiAnchorForward = clientEntry(
	import.meta.url,
	function ApiAnchorForward(handle: Handle<ApiAnchorForwardProps>) {
		handle.queueTask(() => {
			let id = decodeURIComponent(location.hash.slice(1));
			if (!id || document.getElementById(id) !== null) return;
			if (handle.props.ids.includes(id)) location.replace(`${handle.props.href}${location.hash}`);
		});

		return () => <span hidden />;
	},
);

export default ApiAnchorForward;
