/**
 * A profile card on a mention inside a sentence: hover the name or reach it with the keyboard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CalendarIcon, MapPinIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Avatar } from "./avatar.js";
import { Button } from "./button.js";
import { HoverCard } from "./hover-card.js";
import { Link } from "./link.js";
import { Text } from "./text.js";

export default {
	mention: () => (
		<Text mix={maxIs("26rem")}>
			Merged by{" "}
			<HoverCard>
				<HoverCard.Trigger>
					<Link href="/users/sergiodxa">@sergiodxa</Link>
				</HoverCard.Trigger>
				<HoverCard.Content placement="bottom-start" aria-label="About @sergiodxa">
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<div mix={hstack({ gap: 3, align: "center" })}>
							<Avatar size="lg">
								<Avatar.Fallback>SX</Avatar.Fallback>
							</Avatar>
							<div mix={vstack({ gap: 0, align: "start" })}>
								<span mix={[text("sm"), weight("semibold")]}>Sergio Xalambrí</span>
								<span mix={[text("xs"), fg("neutral")]}>@sergiodxa</span>
							</div>
						</div>
						<span mix={text("sm")}>Writes small packages built on web standards.</span>
						<div mix={hstack({ gap: 4, align: "center" })}>
							<span mix={[hstack({ gap: 1, align: "center" }), text("xs"), fg("neutral")]}>
								<MapPinIcon size={14} aria-hidden="true" />
								Lima, Peru
							</span>
							<span mix={[hstack({ gap: 1, align: "center" }), text("xs"), fg("neutral")]}>
								<CalendarIcon size={14} aria-hidden="true" />
								Joined March 2011
							</span>
						</div>
						<Button size="sm">Follow</Button>
					</div>
				</HoverCard.Content>
			</HoverCard>{" "}
			two hours ago.
		</Text>
	),
} satisfies Stories;
