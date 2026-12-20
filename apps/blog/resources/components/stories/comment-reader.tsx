/**
 * Remembers on this device that the reader signs in to comment, so every thread after the first
 * swaps the shared, cached thread for the reader's own as soon as it loads: their comments come
 * with Edit and Delete without pressing Reply first. A thread that finds them signed out forgets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, ref } from "remix/component";

/** The device's note that the reader was signed in when a thread last showed them their own. */
const SIGNED_IN_KEY = "story-comments:signed-in";

/** Props of {@link CommentReader}, serialized into the thread for hydration. */
export type CommentReaderProps = {
	/** On the shared thread, the reader's version to swap in; on the reader's own, `null`. */
	src: string | null;
	/** On the reader's own thread, whether they are signed in. */
	signedIn: boolean;
};

/** Reads or writes the note, which a browser refusing storage treats as never written. */
function remembered(value?: boolean): boolean {
	try {
		if (value === true) localStorage.setItem(SIGNED_IN_KEY, "1");
		if (value === false) localStorage.removeItem(SIGNED_IN_KEY);
		return localStorage.getItem(SIGNED_IN_KEY) === "1";
	} catch {
		return false;
	}
}

/**
 * On the shared thread, reloads its frame as the reader's own when the device remembers them
 * signed in; on the reader's own, records whether they are.
 */
export const CommentReader = clientEntry(
	import.meta.url,
	function CommentReader(handle: Handle<CommentReaderProps>) {
		return () => (
			<span
				hidden
				mix={ref(() => {
					let { src, signedIn } = handle.props;
					if (src === null) {
						remembered(signedIn);
						return;
					}
					if (remembered()) void handle.frame.reload({ src }).catch(() => {});
				})}
			/>
		);
	},
);
