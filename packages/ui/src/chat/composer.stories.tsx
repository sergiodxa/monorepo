/**
 * Where a message is written: empty, with no hint beside the send button, and grown around a
 * draft of several lines with a file attached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FileTextIcon, PaperclipIcon, XIcon } from "@sdxc/icons";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "../components/button.js";
import { Keyboard } from "../components/keyboard.js";

import { Attachment } from "./attachment.js";
import { ComposerSubmit } from "./composer-submit.js";
import { Composer } from "./composer.js";

/** A draft of several lines, which the field grows to hold. */
const DRAFT = `Three things before the launch on Thursday:

1. The release notes still name the old plan.
2. Checkout needs one more pass on a phone.
3. Who is on call over the weekend?`;

export default {
	empty: () => (
		<Composer method="post" action="/chat" mix={[maxIs("34rem")]}>
			<Composer.Input name="prompt" aria-label="Message" placeholder="Ask anything" />
			<Composer.Toolbar>
				<Button type="button" variant="ghost" size="sm" aria-label="Attach a file">
					<PaperclipIcon />
				</Button>
				<Composer.Hint>
					<Keyboard>Enter</Keyboard> to send
				</Composer.Hint>
				<ComposerSubmit labels={{ send: "Send message", stop: "Stop" }} />
			</Composer.Toolbar>
		</Composer>
	),
	withoutHint: () => (
		<Composer method="post" action="/chat" mix={[maxIs("34rem")]}>
			<Composer.Input name="prompt" aria-label="Message" placeholder="Ask anything" />
			<Composer.Toolbar>
				<Button type="button" variant="ghost" size="sm" aria-label="Attach a file">
					<PaperclipIcon />
				</Button>
				<ComposerSubmit labels={{ send: "Send message", stop: "Stop" }} />
			</Composer.Toolbar>
		</Composer>
	),
	draftWithFile: () => (
		<Composer method="post" action="/chat" mix={[maxIs("34rem")]}>
			<Attachment state="done" mix={[is("17rem"), maxIs("100%")]}>
				<Attachment.Media>
					<FileTextIcon aria-hidden="true" />
				</Attachment.Media>
				<Attachment.Content>
					<Attachment.Title>launch-checklist.pdf</Attachment.Title>
					<Attachment.Description>640 KB · 3 pages</Attachment.Description>
				</Attachment.Content>
				<Attachment.Actions>
					<Attachment.Action aria-label="Remove launch-checklist.pdf">
						<XIcon />
					</Attachment.Action>
				</Attachment.Actions>
			</Attachment>
			<Composer.Input name="prompt" aria-label="Message" defaultValue={DRAFT} />
			<Composer.Toolbar>
				<Button type="button" variant="ghost" size="sm" aria-label="Attach a file">
					<PaperclipIcon />
				</Button>
				<Composer.Hint>
					<Keyboard>Enter</Keyboard> to send
				</Composer.Hint>
				<ComposerSubmit labels={{ send: "Send message", stop: "Stop" }} />
			</Composer.Toolbar>
		</Composer>
	),
} satisfies Stories;
