/**
 * The notes the window is holding. They live in the hidden WebKit view's JavaScript
 * heap: quitting the app drops them, and each store is its own list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** One note, as the visitor wrote it. */
export interface Note {
	body: string;
}

/** The list the home page reads and the form appends to. */
export interface NoteStore {
	/** Notes newest first. */
	list(): Note[];
	/** Remembers `body` at the front of the list. */
	add(body: string): void;
}

/**
 * A fresh list. The shell keeps one for the life of the process; a caller that
 * wants an empty window builds another, so the two never share notes.
 */
export function createNoteStore(): NoteStore {
	let notes: Note[] = [];
	return {
		list() {
			return notes.slice();
		},
		add(body: string) {
			notes.unshift({ body });
		},
	};
}
