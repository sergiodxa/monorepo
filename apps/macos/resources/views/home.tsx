/**
 * The home page: the form that adds a note, and the notes already held. The
 * list is the proof a POST reached the action, because the next GET reads it back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { css } from "remix/component";

import type { Note } from "~/app/models/notes";

import routes from "~/routes/web";

namespace HomeView {
	export interface Props {
		/** Notes newest first. */
		notes: Note[];
		/** Why the last submission was refused, when it was. */
		error?: string;
	}
}

/** Renders the form and the list. An empty list says so, instead of an empty box. */
export default function HomeView(handle: Handle<HomeView.Props>) {
	return () => {
		let { error, notes } = handle.props;
		let alert =
			error === undefined ? null : (
				<p role="alert" mix={[problem]}>
					{error}
				</p>
			);
		let list =
			notes.length === 0 ? (
				<p mix={[quiet]}>No notes yet.</p>
			) : (
				<ul mix={[items]}>
					{notes.map((note) => (
						<li>{note.body}</li>
					))}
				</ul>
			);

		return (
			<div mix={[vstack({ gap: 4 })]}>
				<h1 mix={[text("3xl"), heading]}>Notes</h1>
				<p mix={[lede]}>A note stays in this window until you quit.</p>
				<form method="post" action={routes.home.action.href()} mix={[vstack({ gap: 3 })]}>
					{alert}
					<label htmlFor="note" mix={[label]}>
						Note
					</label>
					<input id="note" name="body" type="text" required autoComplete="off" mix={[field]} />
					<button type="submit" mix={[button]}>
						Add note
					</button>
				</form>
				{list}
			</div>
		);
	};
}

/** The page heading. `text()` sets the size; this clears the browser's default margin. */
const heading = css({ margin: "0" });

/** The sentence under the heading. */
const lede = css({ margin: "0", color: "GrayText" });

/** The refusal, when the action sends the form back. */
const problem = css({ margin: "0", color: "#b42318" });

/** The field's label. */
const label = css({ fontWeight: "600" });

/** The text field, using the system field colors. */
const field = css({
	width: "100%",
	boxSizing: "border-box",
	font: "inherit",
	padding: "0.45rem 0.6rem",
	border: "1px solid GrayText",
	borderRadius: "6px",
	background: "Field",
	color: "FieldText",
});

/** The submit button. `align-self` keeps it the width of its label inside the column. */
const button = css({
	alignSelf: "start",
	font: "inherit",
	padding: "0.4rem 0.85rem",
	border: "0",
	borderRadius: "6px",
	background: "AccentColor",
	color: "white",
});

/** The empty list. */
const quiet = css({ margin: "0", color: "GrayText" });

/** The notes, stacked with a little room between them. */
const items = css({
	margin: "0",
	paddingInlineStart: "1.25rem",
	display: "flex",
	flexDirection: "column",
	gap: "0.5rem",
});
