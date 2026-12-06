/**
 * One note on its own: the page a note's window shows, with its Copy and Share buttons
 * and a link to the rest of the notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { overflowWrap, text } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";

import type { ListedNote } from "~/resources/views/home";

import routes from "~/routes/web";

namespace NoteView {
	export interface Props {
		note: ListedNote;
	}
}

/** Renders the note large enough to read across the room, with its actions under it. */
export default function NoteView(handle: Handle<NoteView.Props>) {
	return () => {
		let { note } = handle.props;
		return (
			<div mix={vstack({ gap: 4, align: "stretch" })}>
				<Heading size="display">Note {note.index + 1}</Heading>
				<p mix={[m(0), text("lg"), overflowWrap("anywhere")]}>{note.body}</p>
				<div mix={hstack({ gap: 3, align: "center" })}>
					<form method="post" action={routes.copy.href()}>
						<input type="hidden" name="index" value={String(note.index)} />
						<Button type="submit" size="sm">
							Copy
						</Button>
					</form>
					<form method="post" action={routes.noteShare.href({ index: String(note.index) })}>
						<Button type="submit" size="sm">
							Share…
						</Button>
					</form>
					<Link href={routes.home.index.href()}>All notes</Link>
				</div>
			</div>
		);
	};
}
