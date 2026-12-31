/**
 * Bubbles from both sides of a support thread with reactions to press, every variant in one
 * column, and a formatted reply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { gap, vstack } from "@sdxc/u/layout";
import { bs, maxIs, minBs, pi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { ToggleButton } from "../components/toggle-button.js";
import { Typeset } from "../components/typeset.js";
import { pressToggle } from "../mixins/index.js";

import { Bubble } from "./bubble.js";

/** Every variant, from the loudest to the frameless one. */
const VARIANTS = [
	"default",
	"secondary",
	"muted",
	"tinted",
	"outline",
	"ghost",
	"destructive",
] as const;

/** One reaction chip that toggles as it is pressed. */
function Reaction(handle: Handle<{ emoji: string; label: string; count: number; mine: boolean }>) {
	return () => (
		<ToggleButton
			size="sm"
			variant="outline"
			aria-pressed={handle.props.mine ? "true" : "false"}
			aria-label={handle.props.label}
			mix={[
				pressToggle(),
				minBs("1.5rem"),
				bs("1.5rem"),
				pi(2),
				gap(1),
				rounded("full"),
				text("xs"),
			]}
		>
			{handle.props.emoji} {handle.props.count}
		</ToggleButton>
	);
}

/** The thread as an island, so each reaction toggles. */
export const SupportThread = clientEntry(import.meta.url, function SupportThread() {
	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("30rem")]}>
			<Bubble align="start" variant="muted">
				<Bubble.Content>
					Morning! Invoice 4821 came through twice this month — once on the 2nd and once on the
					14th. Can you take a look?
				</Bubble.Content>
			</Bubble>

			<Bubble.Group>
				<Bubble align="end">
					<Bubble.Content>Found it: the retry fired after the first charge settled.</Bubble.Content>
				</Bubble>
				<Bubble align="end">
					<Bubble.Content>
						The duplicate is refunded, back on the card in three to five business days.
					</Bubble.Content>
				</Bubble>
			</Bubble.Group>

			<Bubble align="start" variant="muted">
				<Bubble.Content>Perfect, thank you.</Bubble.Content>
				<Bubble.Reactions aria-label="Reactions to this message">
					<Reaction emoji="👍" label="Thumbs up, 3 people" count={3} mine />
					<Reaction emoji="🎉" label="Party, 1 person" count={1} mine={false} />
				</Bubble.Reactions>
			</Bubble>

			<Bubble align="start" variant="ghost">
				<Bubble.Content mix={[text("xs"), fg("neutral.muted")]}>
					Conversation closed by Ana Souza · 09:41
				</Bubble.Content>
			</Bubble>
		</div>
	);
});

export default {
	conversation: () => <SupportThread />,
	variants: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("30rem")]}>
			{VARIANTS.map((variant) => (
				<Bubble key={variant} variant={variant}>
					<Bubble.Content>Could you resend the invoice for September? ({variant})</Bubble.Content>
				</Bubble>
			))}
		</div>
	),
	formattedReply: () => (
		<div mix={[maxIs("34rem")]}>
			<Bubble variant="ghost" align="start">
				<Bubble.Content>
					<Typeset preset="chat">
						<p>To invite a teammate to Acme:</p>
						<ol>
							<li>
								Open <strong>Settings → Members</strong>.
							</li>
							<li>
								Choose <strong>Invite</strong> and enter their email.
							</li>
							<li>Pick a role, then send the invitation.</li>
						</ol>
						<p>
							The link stays valid for <code>7</code> days.
						</p>
					</Typeset>
				</Bubble.Content>
			</Bubble>
		</div>
	),
} satisfies Stories;
