/**
 * Swaps the shared, cached thread for the reader's own as soon as it loads when they are signed
 * in, so their comments come with Edit and Delete without pressing Reply first. Everyone else
 * keeps the cached thread and costs the server nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

import { SIGNED_IN_COOKIE } from "~/config/signed-in";

/** Props of {@link CommentReader}, serialized into the thread for hydration. */
export type CommentReaderProps = {
	/** The reader's version of the thread. */
	src: string;
};

/** Whether the server has told this browser the reader is signed in. */
function isSignedIn(): boolean {
	return document.cookie.split("; ").some((pair) => pair.startsWith(`${SIGNED_IN_COOKIE}=`));
}

/**
 * Reloads its frame as the reader's own once the browser holds the signed-in cookie, which on a
 * first visit may arrive with another frame of the page after the thread is already up.
 */
export const CommentReader = clientEntry(
	import.meta.url,
	function CommentReader(handle: Handle<CommentReaderProps>) {
		let asked = false;

		/** Asks for the reader's thread once; a failed load leaves the shared one up. */
		function swap(): void {
			if (asked || !isSignedIn()) return;
			asked = true;
			void handle.frame.reload({ src: handle.props.src }).catch(() => {});
		}

		return () => (
			<span
				hidden
				mix={ref((_node, signal) => {
					swap();
					if ("cookieStore" in window) cookieStore.addEventListener("change", swap, { signal });
				})}
			/>
		);
	},
);
