/**
 * A run of messages in a team log: one that mentions the reader and carries a thread, whose
 * actions show on hover, and the one an address points at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { EllipsisIcon, MessageSquareTextIcon } from "@sdxc/icons";

import { Avatar } from "../components/avatar.js";
import { Button } from "../components/button.js";

import { MessageGroup } from "./message-group.js";

/** What can be done to the message it sits on. */
function Actions() {
	return () => (
		<MessageGroup.Actions aria-label="Message actions">
			<Button variant="ghost" color="neutral" size="sm" aria-label="Reply in thread">
				<MessageSquareTextIcon size={16} />
			</Button>
			<Button variant="ghost" color="neutral" size="sm" aria-label="More actions">
				<EllipsisIcon size={16} />
			</Button>
		</MessageGroup.Actions>
	);
}

export default {
	mentionAndThread: () => (
		<div mix={css({ maxInlineSize: "34rem", paddingBlockStart: "1rem" })}>
			<MessageGroup>
				<MessageGroup.Item id="m-1">
					<MessageGroup.Avatar>
						<Avatar>
							<Avatar.Fallback>MO</Avatar.Fallback>
						</Avatar>
					</MessageGroup.Avatar>
					<MessageGroup.Header>
						<span>Mira Okafor</span>
						<time dateTime="2026-11-18T10:42">10:42</time>
					</MessageGroup.Header>
					<MessageGroup.Content>
						<p>Store screenshots are final, light and dark.</p>
					</MessageGroup.Content>
					<Actions />
				</MessageGroup.Item>
				<MessageGroup.Item id="m-2" mentioned>
					<MessageGroup.Time dateTime="2026-11-18T10:43">10:43</MessageGroup.Time>
					<MessageGroup.Content>
						<p>
							@Sam can you check the dark one? <MessageGroup.Edited>(edited)</MessageGroup.Edited>
						</p>
						<MessageGroup.Thread href="#thread">
							<MessageGroup.ThreadAvatars>
								<Avatar size="sm">
									<Avatar.Fallback>T</Avatar.Fallback>
								</Avatar>
								<Avatar size="sm">
									<Avatar.Fallback>K</Avatar.Fallback>
								</Avatar>
							</MessageGroup.ThreadAvatars>
							<MessageGroup.ThreadSummary>
								<strong>3 replies</strong> Last reply 10:58
							</MessageGroup.ThreadSummary>
						</MessageGroup.Thread>
					</MessageGroup.Content>
					<Actions />
				</MessageGroup.Item>
				<MessageGroup.Item id="m-3">
					<MessageGroup.Time dateTime="2026-11-18T10:45">10:45</MessageGroup.Time>
					<MessageGroup.Content>
						<p>
							The captions wrap to three lines in German, so I left the longest one a size smaller
							than the rest.
						</p>
					</MessageGroup.Content>
					<Actions />
				</MessageGroup.Item>
			</MessageGroup>
		</div>
	),
	linkedMessage: () => (
		<div mix={css({ maxInlineSize: "34rem" })}>
			<MessageGroup>
				<MessageGroup.Item id="m-4">
					<MessageGroup.Avatar>
						<Avatar>
							<Avatar.Fallback>TL</Avatar.Fallback>
						</Avatar>
					</MessageGroup.Avatar>
					<MessageGroup.Header>
						<span>Theo Lind</span>
						<time dateTime="2026-11-18T11:02">11:02</time>
					</MessageGroup.Header>
					<MessageGroup.Content>
						<p>The build is in review.</p>
					</MessageGroup.Content>
				</MessageGroup.Item>
				<MessageGroup.Item id="m-5" current>
					<MessageGroup.Time dateTime="2026-11-18T11:03">11:03</MessageGroup.Time>
					<MessageGroup.Content>
						<p>It usually takes a day, so Thursday still holds.</p>
					</MessageGroup.Content>
				</MessageGroup.Item>
			</MessageGroup>
		</div>
	),
} satisfies Stories;
