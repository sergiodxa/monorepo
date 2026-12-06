/**
 * Marks the window as holding unsaved changes while the note field has text, which puts
 * the dot in its close button, and clears the mark once the form is sent or the page goes.
 * It draws nothing; the field works the same before it hydrates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import * as windows from "@sdxc/desktop/macos/windows";
import { isSuccess } from "@sdxc/result";
import { clientEntry } from "remix/component";

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type EditedMarkerProps = {
	/** The `id` of the field whose text counts as an unsaved change. */
	for: string;
};

/** Follows the field named by `for` and tells this window whether it holds a draft. */
export const EditedMarker: EntryComponent<EditedMarkerProps> = clientEntry(
	"~/resources/components/edited-marker#EditedMarker",
	function EditedMarker(handle) {
		let edited = false;
		let window: Promise<windows.AppWindow | null> | undefined;

		/** Sets the window's mark to `next`, calling macOS only when the mark changes. */
		async function mark(next: boolean) {
			if (next === edited) return;
			edited = next;
			window ??= windows.current().then((win) => (isSuccess(win) ? win.data : null));
			let win = await window;
			if (win !== null) await win.setEdited(next);
		}

		/** Reads the field: text in it is a draft the window has not saved. */
		function sync() {
			let field = document.getElementById(handle.props.for);
			if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
				void mark(field.value.trim() !== "");
			}
		}

		handle.queueTask(() => {
			if (handle.signal.aborted) return;
			let { signal } = handle;
			document.addEventListener("input", sync, { signal });
			document.addEventListener("submit", () => void mark(false), { signal });
			signal.addEventListener("abort", () => void mark(false));
			sync();
		});

		return () => <span hidden data-slot="edited-marker" />;
	},
);
