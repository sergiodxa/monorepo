/**
 * Offers the note this window shows to Handoff and Spotlight while the window is key, and
 * ends the offer when the page moves on. It draws nothing; outside the app the calls fail
 * quietly and the page is the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import * as activity from "@sdxc/desktop/macos/activity";
import * as windows from "@sdxc/desktop/macos/windows";
import { isSuccess } from "@sdxc/result";
import { clientEntry } from "remix/component";

import { NOTE_ACTIVITY } from "~/config/notes";

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type NoteActivityProps = {
	/** What Handoff and search show. */
	title: string;
	/** The note's page, which continuing the activity opens. */
	path: string;
	/** The note's text, which search matches beside the title. */
	body: string;
};

/** Makes the note window `id`'s current activity, searchable and offered to other devices. */
async function offer(id: string, { body, path, title }: NoteActivityProps): Promise<void> {
	await activity.set(id, {
		type: NOTE_ACTIVITY,
		title,
		path,
		keywords: body.split(/\s+/).filter((word) => word.length > 3),
		searchable: true,
	});
}

/** Keeps the window's activity on the note it shows, the note it shows now after a reload in place. */
export const NoteActivity: EntryComponent<NoteActivityProps> = clientEntry(
	"~/resources/components/note-activity#NoteActivity",
	function NoteActivity(handle) {
		let offered: string | undefined;
		let window: Promise<string | null> | undefined;

		/** The window this page is in, asked once. */
		function windowId() {
			window ??= windows.current().then((win) => (isSuccess(win) ? (win.data?.id ?? null) : null));
			return window;
		}

		handle.signal.addEventListener("abort", () => {
			void windowId().then((id) => (id === null ? undefined : activity.clear(id)));
		});

		return () => {
			let props = handle.props;
			handle.queueTask(async () => {
				if (handle.signal.aborted || offered === props.path) return;
				offered = props.path;
				let id = await windowId();
				if (id !== null) await offer(id, props);
			});
			return <span hidden data-slot="note-activity" />;
		};
	},
);
