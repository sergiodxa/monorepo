/**
 * The home page: the form that adds a note, and the notes already held. The
 * list is the proof a POST reached the action, because the next GET reads it back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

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

import type { Note } from "~/app/models/notes";

/** A note with its place in the stored list, which the Copy button posts back. */
export interface ListedNote extends Note {
	index: number;
}

import { NOTE_MAX_LENGTH } from "~/config/notes";
import routes from "~/routes/web";

/** The id the field's refusal takes, so the field can name it as its description. */
const ERROR_ID = "note-error";

namespace HomeView {
	export interface Props {
		/** Notes in the order the settings pick. */
		notes: ListedNote[];
		/** The note the last POST added, confirmed once above the form. */
		added?: string;
		/** The note the last Copy put on the clipboard, confirmed once above the form. */
		copied?: string;
		/** Why the last submission was refused, when it was. */
		error?: string;
		/** The refused submission's text, put back in the field so nothing typed is lost. */
		value?: string;
	}
}

namespace NoteList {
	export interface Props {
		/** Notes in the order the settings pick. */
		notes: ListedNote[];
	}
}

/**
 * The notes held so far, each with a Copy button that posts its stored index. An empty
 * list says so, instead of an empty box.
 */
function NoteList(handle: Handle<NoteList.Props>) {
	return () => {
		let { notes } = handle.props;
		if (notes.length === 0) return <Text>No notes yet.</Text>;
		return (
			<ul mix={[vstack({ gap: 2, align: "stretch" }), m(0), pis(5), overflowWrap("anywhere")]}>
				{notes.map((note) => (
					<li>
						<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
							<span>{note.body}</span>
							<form method="post" action={routes.copy.href()}>
								<input type="hidden" name="index" value={String(note.index)} />
								<Button type="submit" size="sm" aria-label={`Copy “${note.body}”`}>
									Copy
								</Button>
							</form>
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
		let { added, copied, error, notes, value = "" } = handle.props;
		let invalid = error !== undefined;

		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
						<Heading size="display">Notes</Heading>
						<form method="post" action={routes.settings.href()}>
							<Button type="submit" size="sm">
								Settings…
							</Button>
						</form>
					</div>
					<Text>Notes are kept on this Mac, so they are here after you quit.</Text>
				</div>
				{copied === undefined ? null : (
					<Callout kind="tip">
						<Callout.Title>Copied to the clipboard</Callout.Title>
						<p>{copied}</p>
					</Callout>
				)}
				{added === undefined ? null : (
					<Callout kind="tip">
						<Callout.Title>Note added</Callout.Title>
						<p>{added}</p>
					</Callout>
				)}
				<form
					method="post"
					action={routes.home.action.href()}
					mix={vstack({ gap: 2, align: "stretch" })}
				>
					<Label htmlFor="note">Note</Label>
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
					<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
						<Button type="submit" color="brand">
							Add note
						</Button>
						<CharacterCount
							for="note"
							max={NOTE_MAX_LENGTH}
							value={value}
							labels={{
								remaining: "{count} characters left",
								over: "{count} characters over the limit",
							}}
						/>
					</div>
				</form>
				<NoteList notes={notes} />
			</div>
		);
	};
}
