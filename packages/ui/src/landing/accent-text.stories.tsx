/**
 * Display headlines that stress one phrase: with a swash, a marker or the brand color, and as a
 * sheen, a pill or a chip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { HeadingScope } from "../components/heading-scope.js";
import { Heading } from "../components/heading.js";
import { displayHeading } from "../styles/landing.js";

import { AccentText } from "./accent-text.js";

export default {
	inHeadlines: () => (
		<HeadingScope>
			<div mix={vstack({ gap: 8, align: "stretch" })}>
				<Heading size="display">
					Know it is down <AccentText variant="swash">before</AccentText> your users do
				</Heading>
				<Heading size="display">
					Incidents that write <AccentText variant="highlight">their own postmortem</AccentText>
				</Heading>
				<Heading size="display">
					Status pages your customers <AccentText>actually read</AccentText>
				</Heading>
			</div>
		</HeadingScope>
	),
	displayTreatments: () => (
		<div mix={vstack({ gap: 6, align: "start" })}>
			<p mix={displayHeading(2)}>
				Email for <AccentText variant="sheen">developers</AccentText>
			</p>
			<p mix={displayHeading(2)}>
				The <AccentText variant="pill">AI</AccentText> gateway
			</p>
			<p mix={displayHeading(2)}>
				Docs <AccentText variant="chip">for teams</AccentText>
			</p>
		</div>
	),
} satisfies Stories;
