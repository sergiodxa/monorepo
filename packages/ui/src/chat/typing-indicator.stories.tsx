/**
 * The line that says who is typing, for one, two and many people.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { TypingIndicator, typingLabel } from "./typing-indicator.js";

/** The sentences each case reads. */
const LABELS: TypingIndicator.Labels = {
	one: (name) => `${name} is typing…`,
	two: (first, second) => `${first} and ${second} are typing…`,
	many: (count) => `${count} people are typing…`,
};

export default {
	oneTwoAndMany: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" })]}>
			<TypingIndicator>{typingLabel(["Mira"], LABELS)}</TypingIndicator>
			<TypingIndicator>{typingLabel(["Mira", "Theo"], LABELS)}</TypingIndicator>
			<TypingIndicator>{typingLabel(["Mira", "Theo", "Kenji"], LABELS)}</TypingIndicator>
		</div>
	),
} satisfies Stories;
