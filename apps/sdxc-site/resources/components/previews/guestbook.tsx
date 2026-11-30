/**
 * Live preview for `Guestbook`: a book laid open, the page to sign with a plain POST form on
 * one side and the signatures so far on the other, stacking into one column on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Button, Label, TextArea, TextField } from "@sdxc/ui";
import { Guestbook } from "@sdxc/ui/personal/guestbook";

/** The source the page shows, matching the markup below. */
const CODE = `import { Button, Label, TextArea, TextField } from "@sdxc/ui";
import { Guestbook } from "@sdxc/ui/personal";

<Guestbook aria-label="The guestbook">
	<Guestbook.Page>
		<h2>Sign the book</h2>
		{signed ? <Guestbook.Thanks>Thank you for signing.</Guestbook.Thanks> : null}
		<Guestbook.Form action="/guestbook">
			<TextField name="name" required>
				<TextField.Label>Your name</TextField.Label>
			</TextField>
			<Label htmlFor="line">Your line</Label>
			<TextArea id="line" name="message" required rows={3} />
			<Button type="submit" color="brand">Sign the guestbook</Button>
		</Guestbook.Form>
	</Guestbook.Page>
	<Guestbook.Page>
		<h2>Who came by</h2>
		<Guestbook.Entries items={entries}>
			{(entry) => (
				<Guestbook.Entry>
					<Guestbook.Message>{entry.message}</Guestbook.Message>
					<Guestbook.Signature>
						<span>{entry.name}</span>
						<span>from {entry.from}, <time datetime={entry.date}>{entry.day}</time></span>
					</Guestbook.Signature>
				</Guestbook.Entry>
			)}
		</Guestbook.Entries>
	</Guestbook.Page>
</Guestbook>`;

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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "60rem", paddingBlock: "1.5rem" })]}>
			<Guestbook aria-label="The guestbook">
				<Guestbook.Page>
					<h3>Sign the book</h3>
					<Guestbook.Thanks>
						Thank you for signing. Your line goes in by hand on Sunday.
					</Guestbook.Thanks>
					<Guestbook.Form action="#">
						<TextField name="name" required>
							<TextField.Label>Your name</TextField.Label>
						</TextField>
						<div mix={[raw({ display: "grid", gap: "0.4rem" })]}>
							<Label htmlFor="guestbook-preview-line">Your line</Label>
							<TextArea id="guestbook-preview-line" name="message" required rows={3} />
						</div>
						<Button type="submit" color="brand">
							Sign the guestbook
						</Button>
					</Guestbook.Form>
				</Guestbook.Page>
				<Guestbook.Page>
					<h3>Who came by</h3>
					<Guestbook.Entries items={ENTRIES}>
						{(entry) => (
							<Guestbook.Entry>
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
		</div>
	),
};
