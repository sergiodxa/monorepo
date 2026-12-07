/**
 * Offers the note this window shows to Handoff and Spotlight while the window is key, and
 * ends the offer when the page moves on. It draws nothing; outside the app the calls fail
 * quietly and the page is the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import * as handoff from "@sdxc/desktop/macos/handoff";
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

/** Notes' Handoff activity, also listed in Spotlight while its window is key. */
const NOTES = handoff.createActivity({ type: NOTE_ACTIVITY, search: true });

/**
 * Keeps the window's activity on the note it shows, the note it shows now after a reload in
 * place. The island's signal ends the activity once the page moves on; a later `set` with new
 * props replaces it.
 */
export const NoteActivity: EntryComponent<NoteActivityProps> = clientEntry(
	"~/resources/components/note-activity#NoteActivity",
	function NoteActivity(handle) {
		let offered: string | undefined;

		return () => {
			let props = handle.props;
			handle.queueTask(async () => {
				if (handle.signal.aborted || offered === props.path) return;
				offered = props.path;
				await NOTES.set(
					{
						title: props.title,
						path: props.path,
						keywords: props.body.split(/\s+/).filter((word) => word.length > 3),
					},
					{ signal: handle.signal },
				);
			});
			return <span hidden data-slot="note-activity" />;
		};
	},
);
