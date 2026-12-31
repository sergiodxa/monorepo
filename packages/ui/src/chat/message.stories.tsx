/**
 * A support thread of messages from two people, with a grouped pair and a message to copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { CopyIcon, ReplyIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Avatar } from "../components/avatar.js";
import { Button } from "../components/button.js";
import { COPY_COMMAND, copyToClipboard } from "../mixins/index.js";

import { Bubble } from "./bubble.js";
import { Message } from "./message.js";

/** The thread as an island, so the copy action writes to the clipboard. */
export const SupportMessages = clientEntry(import.meta.url, function SupportMessages() {
	return () => (
		<div mix={[vstack({ gap: 6, align: "stretch" }), maxIs("30rem")]}>
			<Message>
				<Message.Avatar>
					<Avatar>
						<Avatar.Fallback>AR</Avatar.Fallback>
					</Avatar>
				</Message.Avatar>
				<Message.Header>
					<strong>Ana Ruiz</strong>
					<time dateTime="2026-09-21T14:02">14:02</time>
				</Message.Header>
				<Message.Content>
					<Bubble variant="muted">
						<Bubble.Content id="message-text">
							The deploy finished but the worker is still serving the old bundle. Is there a cache I
							should be busting?
						</Bubble.Content>
					</Bubble>
				</Message.Content>
				<Message.Footer>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						aria-label="Copy message"
						commandfor="message-text"
						command={COPY_COMMAND}
						mix={[copyToClipboard()]}
					>
						<CopyIcon />
					</Button>
					<Button type="button" variant="ghost" size="sm" aria-label="Reply to Ana Ruiz">
						<ReplyIcon />
					</Button>
				</Message.Footer>
			</Message>

			<Message>
				<Message.Avatar>
					<Avatar>
						<Avatar.Fallback>SX</Avatar.Fallback>
					</Avatar>
				</Message.Avatar>
				<Message.Header>
					<strong>Sergio</strong>
					<time dateTime="2026-09-21T14:05">14:05</time>
				</Message.Header>
				<Message.Content>
					<Bubble align="end">
						<Bubble.Content>
							The bundle is fingerprinted, so that is the CDN holding a stale index.
						</Bubble.Content>
					</Bubble>
				</Message.Content>
			</Message>

			<Message.Group>
				<Message>
					<Message.Avatar aria-hidden="true">
						<span mix={[is("2.5rem")]} />
					</Message.Avatar>
					<Message.Header>
						<strong>Ana Ruiz</strong>
						<time dateTime="2026-09-21T14:07">14:07</time>
					</Message.Header>
					<Message.Content>
						<Bubble variant="muted">
							<Bubble.Content>Purging it now.</Bubble.Content>
						</Bubble>
					</Message.Content>
				</Message>
				<Message>
					<Message.Avatar>
						<Avatar>
							<Avatar.Fallback>AR</Avatar.Fallback>
						</Avatar>
					</Message.Avatar>
					<Message.Content>
						<Bubble variant="muted">
							<Bubble.Content>That did it — thank you.</Bubble.Content>
						</Bubble>
					</Message.Content>
				</Message>
			</Message.Group>
		</div>
	);
});

export default {
	thread: () => <SupportMessages />,
} satisfies Stories;
