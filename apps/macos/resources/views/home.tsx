/**
 * The home page: the form that adds a note, and the notes already held, which take files
 * dropped from Finder. The list is the proof a POST reached the action, because the next
 * GET reads it back, and a live count reloads it when notes arrive from elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, pis } from "@sdxc/u/size";
import { overflowWrap } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui/button";
import { Callout } from "@sdxc/ui/callout";
import { CharacterCount } from "@sdxc/ui/character-count";
import { FieldError } from "@sdxc/ui/field-error";
import { Heading } from "@sdxc/ui/heading";
import { Label } from "@sdxc/ui/label";
import { Text } from "@sdxc/ui/text";
import { TextArea } from "@sdxc/ui/textarea";
import { css } from "remix/component";

import type { Note } from "~/app/models/notes";
import type { Notice } from "~/app/services/notice";

/** A note with its place in the stored list, which the Copy button posts back. */
export interface ListedNote extends Note {
	index: number;
}

import { NOTE_MAX_LENGTH, NOTES_DROP } from "~/config/notes";
import { EditedMarker } from "~/resources/components/edited-marker";
import { NoteCount } from "~/resources/components/note-count";
import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

/** The id the field's refusal takes, so the field can name it as its description. */
const ERROR_ID = "note-error";

namespace HomeView {
	export interface Props {
		/** Notes in the order the settings pick. */
		notes: ListedNote[];
		/** The store's revision the list was read at, which the live count compares to. */
		revision: number;
		/** The note the last POST added, confirmed once above the form. */
		added?: string;
		/** The note the last Copy put on the clipboard, confirmed once above the form. */
		copied?: string;
		/** Why the last submission was refused, when it was. */
		error?: string;
		/** The refused submission's text, put back in the field so nothing typed is lost. */
		value?: string;
		/** What the last export, import or Delete all did. */
		notice?: Notice | undefined;
		/** Whether this session exported, which shows the Show in Finder button. */
		exported?: boolean;
		/** The app that opens the last export, which names the Open in button. */
		openWith?: string;
	}
}

namespace NoteList {
	export interface Props {
		/** Notes in the order the settings pick. */
		notes: ListedNote[];
	}
}

/**
 * The notes held so far, each with Copy and Open in window buttons that post its stored
 * index, and the native `note` menu on right-click, told the same index. Markdown or text
 * files dropped on it are imported, and it is outlined while they hover.
 */
function NoteList(handle: Handle<NoteList.Props>) {
	return () => {
		let { notes } = handle.props;
		let { t } = intl(handle);
		return (
			<div
				data-mac-drop={NOTES_DROP}
				mix={css({
					borderRadius: "8px",
					outlineOffset: "6px",
					"&[data-mac-drop-over]": { outline: "2px dashed var(--ui-brand-fg)" },
				})}
			>
				{notes.length === 0 ? <Text>{t("home.empty")}</Text> : <NoteItems notes={notes} />}
			</div>
		);
	};
}

/** Each note with its buttons, posting its stored index. */
function NoteItems(handle: Handle<NoteList.Props>) {
	return () => {
		let { notes } = handle.props;
		let { t } = intl(handle);
		return (
			<ul mix={[vstack({ gap: 2, align: "stretch" }), m(0), pis(5), overflowWrap("anywhere")]}>
				{notes.map((note) => (
					<li data-mac-context-menu="note" data-mac-context={String(note.index)}>
						<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
							<span>{note.body}</span>
							<div mix={hstack({ gap: 2 })}>
								<form method="post" action={routes.copy.href()}>
									<input type="hidden" name="index" value={String(note.index)} />
									<Button
										type="submit"
										size="sm"
										aria-label={t("home.copyLabel", { note: note.body })}
									>
										{t("home.copy")}
									</Button>
								</form>
								<form method="post" action={routes.noteWindow.href({ index: String(note.index) })}>
									<Button
										type="submit"
										size="sm"
										aria-label={t("home.openLabel", { note: note.body })}
									>
										{t("home.open")}
									</Button>
								</form>
							</div>
						</div>
					</li>
				))}
			</ul>
		);
	};
}

/**
 * Renders the confirmation, the form and the list. A refused submission marks the
 * field invalid and points its description at the reason, so a screen reader reads both.
 */
export default function HomeView(handle: Handle<HomeView.Props>) {
	return () => {
		let {
			added,
			copied,
			error,
			exported = false,
			openWith,
			notice,
			notes,
			revision,
			value = "",
		} = handle.props;
		let invalid = error !== undefined;
		let { t } = intl(handle);

		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
						<Heading size="display">{t("home.heading")}</Heading>
						<form method="post" action={routes.settings.href()}>
							<Button type="submit" size="sm">
								{t("home.settings")}
							</Button>
						</form>
					</div>
					<Text>{t("home.intro")}</Text>
					<NoteCount
						src={routes.noteEvents.href()}
						count={notes.length}
						revision={revision}
						follow
					/>
				</div>
				<NoticeCallout notice={notice} />
				{copied === undefined ? null : (
					<Callout kind="tip">
						<Callout.Title>{t("home.copied")}</Callout.Title>
						<p>{copied}</p>
					</Callout>
				)}
				{added === undefined ? null : (
					<Callout kind="tip">
						<Callout.Title>{t("home.added")}</Callout.Title>
						<p>{added}</p>
					</Callout>
				)}
				<form
					method="post"
					action={routes.home.action.href()}
					mix={vstack({ gap: 2, align: "stretch" })}
				>
					<Label htmlFor="note">{t("home.label")}</Label>
					<TextArea
						id="note"
						name="body"
						rows={3}
						required
						autoComplete="off"
						aria-invalid={invalid ? "true" : undefined}
						aria-describedby={invalid ? ERROR_ID : undefined}
						defaultValue={value}
					/>
					{invalid ? <FieldError id={ERROR_ID}>{error}</FieldError> : null}
					<EditedMarker for="note" />
					<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
						<Button type="submit" color="brand">
							{t("home.submit")}
						</Button>
						<CharacterCount
							for="note"
							max={NOTE_MAX_LENGTH}
							value={value}
							labels={{
								remaining: t("home.remaining"),
								over: t("home.over"),
							}}
						/>
					</div>
				</form>
				<NoteList notes={notes} />
				<div mix={hstack({ gap: 2 })}>
					<form method="post" action={routes.export.href()}>
						<Button type="submit" size="sm">
							{t("home.export")}
						</Button>
					</form>
					<form method="post" action={routes.import.href()}>
						<Button type="submit" size="sm">
							{t("home.import")}
						</Button>
					</form>
					{exported ? (
						<form method="post" action={routes.reveal.href()}>
							<Button type="submit" size="sm">
								{t("home.reveal")}
							</Button>
						</form>
					) : null}
					{exported && openWith !== undefined ? (
						<form method="post" action={routes.reveal.href()}>
							<input type="hidden" name="intent" value="open" />
							<Button type="submit" size="sm">
								{t("home.openWith", { app: openWith })}
							</Button>
						</form>
					) : null}
					{exported ? (
						<form method="post" action={routes.quickLook.href()}>
							<Button type="submit" size="sm">
								{t("home.quickLook")}
							</Button>
						</form>
					) : null}
					<form method="post" action={routes.clear.href()}>
						<Button type="submit" size="sm" color="danger">
							{t("home.clear")}
						</Button>
					</form>
				</div>
			</div>
		);
	};
}
