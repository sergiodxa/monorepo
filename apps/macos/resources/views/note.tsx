/**
 * One note on its own: the page a note's window shows, with a live map of the places it
 * names, Copy, Share, Remind Me Tomorrow and Read Aloud, a link to the rest of the notes, and
 * the note offered to Handoff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { overflowWrap, text, whiteSpace } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";

import type { NotePlace } from "~/app/services/note-places";
import type { Notice } from "~/app/services/notice";
import type { ListedNote } from "~/resources/views/home";

import { noteTitle } from "~/app/services/desktop";
import { NoteActivity } from "~/resources/components/note-activity";
import { NoteMap } from "~/resources/components/note-map";
import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

namespace NoteView {
	export interface Props {
		note: ListedNote;
		/** What the last button on this page did. */
		notice?: Notice | undefined;
		/** The places the note names, pinned on a live map when there are any. */
		places?: NotePlace[];
	}
}

/** Renders the note large enough to read across the room, with its actions under it. */
export default function NoteView(handle: Handle<NoteView.Props>) {
	return () => {
		let { note, notice, places = [] } = handle.props;
		let index = String(note.index);
		let { t } = intl(handle);
		return (
			<div mix={vstack({ gap: 4, align: "stretch" })}>
				<NoteActivity
					title={noteTitle(note.body)}
					path={routes.note.href({ index })}
					body={note.body}
				/>
				<Heading size="display">{t("note.heading", { number: note.index + 1 })}</Heading>
				<NoticeCallout notice={notice} />
				<p mix={[m(0), text("lg"), overflowWrap("anywhere"), whiteSpace("pre-line")]}>
					{note.body}
				</p>
				{places.length > 0 ? <NoteMap places={places} /> : null}
				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
					<form method="post" action={routes.copy.href()}>
						<input type="hidden" name="index" value={String(note.index)} />
						<Button type="submit" size="sm">
							{t("note.copy")}
						</Button>
					</form>
					<form method="post" action={routes.noteShare.href({ index })}>
						<Button type="submit" size="sm">
							{t("note.share")}
						</Button>
					</form>
					<form method="post" action={routes.noteRemind.href({ index })}>
						<Button type="submit" size="sm">
							{t("note.remind")}
						</Button>
					</form>
					<form method="post" action={routes.noteContact.href({ index })}>
						<Button type="submit" size="sm">
							{t("note.contact")}
						</Button>
					</form>
					<form method="post" action={routes.noteSpeech.href({ index })} mix={hstack({ gap: 2 })}>
						<Button type="submit" name="intent" value="read" size="sm">
							{t("note.read")}
						</Button>
						<Button type="submit" name="intent" value="stop" size="sm">
							{t("note.stop")}
						</Button>
					</form>
					<Link href={routes.home.index.href()}>{t("note.all")}</Link>
				</div>
			</div>
		);
	};
}
