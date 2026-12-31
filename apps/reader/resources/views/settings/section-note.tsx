/**
 * What a section of the settings has to say about the last thing submitted to it, drawn inside
 * that section's own card so an outcome is read beside the form it is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Alert } from "@sdxc/ui";

import { SettingsNote } from "~/resources/components/settings-area";

export namespace SectionNote {
	/** One outcome in words, and the tone matching how much it cost the reader. */
	export interface Note {
		message: string;
		color: "success" | "warning" | "danger";
	}

	export interface Props {
		/** The outcome to say, or `null` for a section with nothing to report. */
		note: Note | null;
	}
}

/** Renders the note, and nothing at all for an ordinary visit. */
export default function SectionNote(handle: Handle<SectionNote.Props>) {
	return () => {
		let { note } = handle.props;
		if (note === null) return null;

		return (
			<SettingsNote color={note.color}>
				<Alert.Description>{note.message}</Alert.Description>
			</SettingsNote>
		);
	};
}
