/**
 * One note on its own: the page a note's window shows, with Copy, Share, Remind Me Tomorrow
 * and Read Aloud, a link to the rest of the notes, and the note offered to Handoff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { overflowWrap, text, whiteSpace } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";

import type { Notice } from "~/app/services/notice";
import type { ListedNote } from "~/resources/views/home";

import { noteTitle } from "~/app/services/desktop";
import { NoteActivity } from "~/resources/components/note-activity";
import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

namespace NoteView {
	export interface Props {
		note: ListedNote;
		/** What the last button on this page did. */
		notice?: Notice | undefined;
	}
}

/** Renders the note large enough to read across the room, with its actions under it. */
export default function NoteView(handle: Handle<NoteView.Props>) {
	return () => {
		let { note, notice } = handle.props;
		let index = String(note.index);
		return (
			<div mix={vstack({ gap: 4, align: "stretch" })}>
				<NoteActivity
					title={noteTitle(note.body)}
					path={routes.note.href({ index })}
					body={note.body}
				/>
				<Heading size="display">Note {note.index + 1}</Heading>
				<NoticeCallout notice={notice} />
				<p mix={[m(0), text("lg"), overflowWrap("anywhere"), whiteSpace("pre-line")]}>
					{note.body}
				</p>
				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
					<form method="post" action={routes.copy.href()}>
						<input type="hidden" name="index" value={String(note.index)} />
						<Button type="submit" size="sm">
							Copy
						</Button>
					</form>
					<form method="post" action={routes.noteShare.href({ index })}>
						<Button type="submit" size="sm">
							Share…
						</Button>
					</form>
					<form method="post" action={routes.noteRemind.href({ index })}>
						<Button type="submit" size="sm">
							Remind Me Tomorrow
						</Button>
					</form>
					<form method="post" action={routes.noteSpeech.href({ index })} mix={hstack({ gap: 2 })}>
						<Button type="submit" name="intent" value="read" size="sm">
							Read Aloud
						</Button>
						<Button type="submit" name="intent" value="stop" size="sm">
							Stop
						</Button>
					</form>
					<Link href={routes.home.index.href()}>All notes</Link>
				</div>
			</div>
		);
	};
}
