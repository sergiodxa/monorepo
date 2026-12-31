/**
 * A guestbook laid open, the form on one page and the signatures on the other: before signing, just
 * after with the thank-you in place, and with nobody in it yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";
import { Label } from "../components/label.js";
import { TextField } from "../components/text-field.js";
import { TextArea } from "../components/textarea.js";

import { Guestbook } from "./guestbook.js";

/** Two signatures, newest first. */
const ENTRIES = [
	{
		name: "Wren",
		from: "Bristol",
		date: "2026-11-21",
		day: "21 November",
		message: "The garden made me want to plant beans in December, which is not the time.",
	},
	{
		name: "Oskar",
		from: "a narrowboat",
		date: "2026-11-02",
		day: "2 November",
		message: "Left a biscuit on the step for whoever reads this next.",
	},
];

/** The open book; `children` go over the form, and `entries` fill the page beside it. */
function OpenBook(handle: Handle<{ entries: typeof ENTRIES; children?: RemixNode }>) {
	return () => (
		<Guestbook
			aria-label="The guestbook"
			mix={css({
				maxInlineSize: "60rem",
				"& h2": { fontSize: "1.125rem", fontWeight: "600" },
			})}
		>
			<Guestbook.Page>
				<h2>Sign the book</h2>
				{handle.props.children}
				<Guestbook.Form action="/guestbook">
					<TextField name="name" required>
						<TextField.Label>Your name</TextField.Label>
					</TextField>
					<div mix={css({ display: "grid", gap: "0.4rem" })}>
						<Label htmlFor="guestbook-line">Your line</Label>
						<TextArea id="guestbook-line" name="message" required rows={3} />
					</div>
					<Button type="submit" color="brand">
						Sign the guestbook
					</Button>
				</Guestbook.Form>
			</Guestbook.Page>
			<Guestbook.Page>
				<h2>Who came by</h2>
				{handle.props.entries.length === 0 ? <p>Nobody yet. The first line is yours.</p> : null}
				<Guestbook.Entries items={handle.props.entries}>
					{(entry) => (
						<Guestbook.Entry key={entry.date}>
							<Guestbook.Message>{entry.message}</Guestbook.Message>
							<Guestbook.Signature>
								<span>{entry.name}</span>
								<span>
									from {entry.from}, <time datetime={entry.date}>{entry.day}</time>
								</span>
							</Guestbook.Signature>
						</Guestbook.Entry>
					)}
				</Guestbook.Entries>
			</Guestbook.Page>
		</Guestbook>
	);
}

export default {
	open: () => <OpenBook entries={ENTRIES} />,
	signed: () => (
		<OpenBook entries={ENTRIES}>
			<Guestbook.Thanks>
				Thank you for signing. Your line goes in by hand on Sunday.
			</Guestbook.Thanks>
		</OpenBook>
	),
	empty: () => <OpenBook entries={[]} />,
} satisfies Stories;
