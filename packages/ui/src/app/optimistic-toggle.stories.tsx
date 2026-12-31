/**
 * Toggles that flip before the server answers: star and read marks on an inbox's rows, and a solid
 * Follow button on and off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { CircleCheckIcon, CircleIcon, StarIcon } from "@sdxc/icons";
import { border, fg } from "@sdxc/u/color";
import { listStyle } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { divide } from "@sdxc/u/overflow";
import { m, minIs, p } from "@sdxc/u/size";
import { text, truncate, weight } from "@sdxc/u/typography";

import { OptimisticToggle } from "./optimistic-toggle.js";

/** The inbox's conversations, covering each mark on and off. */
const CONVERSATIONS = [
	{
		id: "4821",
		from: "Ana Ruiz",
		subject: "Status page shows the wrong time zone",
		starred: true,
		read: false,
	},
	{
		id: "4819",
		from: "Kenji Mori",
		subject: "Can we pause checks during a deploy?",
		starred: false,
		read: true,
	},
	{
		id: "4817",
		from: "Lea Novak",
		subject: "Webhook retries look duplicated",
		starred: false,
		read: false,
	},
];

/** One person followed and one still to follow. */
const PEOPLE = [
	{ handle: "hana", name: "Hana Sato", following: false },
	{ handle: "tomas", name: "Tomás Novák", following: true },
];

export default {
	starAndRead: () => (
		<ul
			mix={[
				vstack({ gap: 0, align: "stretch" }),
				m(0),
				p(0),
				listStyle(),
				border({ color: "neutral", width: 1 }),
				divide("block", "neutral"),
			]}
		>
			{CONVERSATIONS.map((conversation) => (
				<li key={conversation.id} mix={[hstack({ gap: 2, align: "center" }), p(2, 3)]}>
					<OptimisticToggle
						action="?"
						name="starred"
						pressed={conversation.starred}
						labels={{ label: "Star", failed: "Failed" }}
					>
						<OptimisticToggle.On>
							<StarIcon size={16} fill="currentColor" aria-hidden="true" />
						</OptimisticToggle.On>
						<OptimisticToggle.Off>
							<StarIcon size={16} aria-hidden="true" />
						</OptimisticToggle.Off>
					</OptimisticToggle>
					<OptimisticToggle
						action="?"
						name="read"
						pressed={conversation.read}
						labels={{ label: "Read", failed: "Failed" }}
					>
						<OptimisticToggle.On>
							<CircleCheckIcon size={16} aria-hidden="true" />
						</OptimisticToggle.On>
						<OptimisticToggle.Off>
							<CircleIcon size={16} aria-hidden="true" />
						</OptimisticToggle.Off>
					</OptimisticToggle>
					<span
						mix={[
							vstack({ gap: 0, align: "stretch" }),
							css({ flex: "1 1 0%" }),
							minIs(0),
							text("sm"),
						]}
					>
						<span mix={[weight(conversation.read ? "normal" : "semibold"), fg("neutral.emphasis")]}>
							{conversation.from}
						</span>
						<span mix={[truncate(), fg("neutral.muted")]}>{conversation.subject}</span>
					</span>
				</li>
			))}
		</ul>
	),
	solid: () => (
		<div mix={hstack({ gap: 3, align: "center" })}>
			{PEOPLE.map((person) => (
				<OptimisticToggle
					key={person.handle}
					action="?"
					name="following"
					pressed={person.following}
					variant="solid"
					labels={{
						label: `Follow ${person.name}`,
						pressed: `Unfollow ${person.name}`,
						failed: "Failed",
					}}
				>
					<OptimisticToggle.On>Following</OptimisticToggle.On>
					<OptimisticToggle.Off>Follow</OptimisticToggle.Off>
				</OptimisticToggle>
			))}
		</div>
	),
} satisfies Stories;
