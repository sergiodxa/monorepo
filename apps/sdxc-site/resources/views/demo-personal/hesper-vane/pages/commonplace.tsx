/**
 * The commonplace book: dated entries in a margin, each kind set its own way (a thought in
 * roman, a quotation in italic with its source, something overheard between quotation marks,
 * a list run in), and a page per entry so one can be linked to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";

import type { Note } from "~/resources/views/demo-personal/hesper-vane/data";
import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { formatDate, NOTES } from "~/resources/views/demo-personal/hesper-vane/data";
import {
	Fleuron,
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	quietLink,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Trail } from "~/resources/views/demo-personal/hesper-vane/pages/library";

/** How each kind of entry is named in the margin. */
const KIND_LABELS: Record<Note["kind"], string> = {
	thought: "A thought",
	quotation: "Copied out",
	overheard: "Overheard",
	list: "A list",
};

namespace CommonplacePage {
	export interface Props {
		view: View;
	}
}

/** Every entry, newest first, its date and kind in the margin like a hand-kept book. */
export function CommonplacePage(handle: Handle<CommonplacePage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs} current="commonplace">
				<div mix={[pageColumn("50rem")]}>
					<PageTitle
						eyebrow="Commonplace"
						title="Things worth writing down"
						dek="A commonplace book, kept the old way: what I thought, what I copied out, what I overheard on the ferry. Short, dated, never revised."
					/>
					<ol
						data-slot="hesper-vane-commonplace"
						mix={[raw({ listStyle: "none", margin: "0", padding: "0" })]}
					>
						{NOTES.map((note) => (
							<li>
								<Entry note={note} linked />
							</li>
						))}
					</ol>
				</div>
			</Frame>
		);
	};
}

namespace Entry {
	export interface Props {
		note: Note;
		/** Makes the date a link to the entry's own page. */
		linked?: boolean;
	}
}

/** One commonplace entry: the margin with its date and kind, and the entry set by its kind. */
export function Entry(handle: Handle<Entry.Props>) {
	return () => {
		let { linked = false, note } = handle.props;
		let date = formatDate(note.date, "short");
		return (
			<article
				mix={[
					raw({
						display: "grid",
						gap: "0.5rem",
						paddingBlock: "1.75rem",
						borderBlockEnd: "1px solid var(--hv-rule)",
					}),
					media(
						"(min-width: 40rem)",
						raw({ gridTemplateColumns: "8.5rem minmax(0, 1fr)", gap: "2rem" }),
					),
				]}
			>
				<p
					mix={[
						vstack({ gap: 0, align: "start" }),
						raw({ margin: "0", paddingBlockStart: "0.25rem" }),
					]}
				>
					<span mix={[smallCaps(), raw({ color: "var(--hv-accent)" })]}>
						{KIND_LABELS[note.kind]}
					</span>
					{linked ? (
						<a
							href={siteHref(`commonplace/${note.slug}`)}
							mix={[
								quietLink(),
								raw({
									fontSize: "0.9375rem",
									color: "var(--hv-soft)",
									fontVariantNumeric: "oldstyle-nums",
								}),
							]}
						>
							{date}
						</a>
					) : (
						<span
							mix={[
								raw({
									fontSize: "0.9375rem",
									color: "var(--hv-soft)",
									fontVariantNumeric: "oldstyle-nums",
								}),
							]}
						>
							{date}
						</span>
					)}
				</p>
				<div mix={[vstack({ gap: 2, align: "start" })]}>
					<h2
						mix={[
							raw({ margin: "0", fontWeight: "400", fontSize: "1.3125rem", lineHeight: "1.3" }),
						]}
					>
						{note.title}
					</h2>
					{note.kind === "quotation" || note.kind === "overheard" ? (
						<blockquote
							mix={[
								raw({
									margin: "0",
									fontStyle: "italic",
									fontSize: "1.25rem",
									lineHeight: "1.55",
									maxInlineSize: "34rem",
								}),
							]}
						>
							<p mix={[raw({ margin: "0" })]}>{note.text}</p>
						</blockquote>
					) : (
						<p
							mix={[
								raw({
									margin: "0",
									fontSize: "1.125rem",
									lineHeight: "1.65",
									maxInlineSize: "34rem",
									textWrap: "pretty",
								}),
							]}
						>
							{note.text}
						</p>
					)}
					{note.source === undefined ? null : (
						<p mix={[raw({ margin: "0", color: "var(--hv-soft)", fontSize: "0.9375rem" })]}>
							— {note.source}
						</p>
					)}
				</div>
			</article>
		);
	};
}

namespace NotePage {
	export interface Props {
		view: View;
		note: Note;
	}
}

/** One entry on its own page, with the entries either side of it in the book. */
export function NotePage(handle: Handle<NotePage.Props>) {
	return () => {
		let { note, view } = handle.props;
		let index = NOTES.indexOf(note);
		let newer = NOTES[index - 1];
		let older = NOTES[index + 1];
		return (
			<Frame prefs={view.prefs} current="commonplace">
				<div mix={[pageColumn("50rem")]}>
					<Trail
						items={[{ label: "Commonplace", href: siteHref("commonplace") }, { label: note.title }]}
					/>
					<div mix={[raw({ paddingBlock: "3rem 2rem" })]}>
						<Entry note={note} />
					</div>
					<nav
						aria-label="More entries"
						mix={[vstack({ gap: 4, align: "center" }), raw({ textAlign: "center" })]}
					>
						<Fleuron />
						<p mix={[raw({ margin: "0", fontStyle: "italic", color: "var(--hv-soft)" })]}>
							{newer === undefined ? null : (
								<>
									Newer:{" "}
									<a href={siteHref(`commonplace/${newer.slug}`)} mix={[inkLink()]}>
										{newer.title}
									</a>
								</>
							)}
							{newer !== undefined && older !== undefined ? " · " : null}
							{older === undefined ? null : (
								<>
									Older:{" "}
									<a href={siteHref(`commonplace/${older.slug}`)} mix={[inkLink()]}>
										{older.title}
									</a>
								</>
							)}
						</p>
					</nav>
				</div>
			</Frame>
		);
	};
}
