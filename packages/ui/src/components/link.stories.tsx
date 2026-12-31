/**
 * Links inside sentences, one in a danger color and one that leads nowhere yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Link } from "./link.js";

export default {
	inText: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("34rem")]}>
			<p mix={[m(0), text("sm"), fg("neutral")]}>
				Every package is published to npm and documented here: start with the{" "}
				<Link href="/components">component catalogue</Link>, or read the{" "}
				<Link href="/docs">guides</Link> if you are wiring one up for the first time.
			</p>
			<p mix={[m(0), text("sm"), fg("neutral")]}>
				The source lives on{" "}
				<Link href="https://github.com/sergiodxa" target="_blank" rel="noreferrer">
					GitHub
				</Link>
				, and release notes land in the changelog.
			</p>
		</div>
	),
	danger: () => (
		<p mix={[m(0), text("sm"), fg("neutral")]}>
			Deleting removes every issue and comment for everyone at Acme:{" "}
			<Link href="#delete-project" color="danger">
				delete this project
			</Link>
			.
		</p>
	),
	disabled: () => (
		<p mix={[m(0), text("sm"), fg("neutral")]}>
			<Link aria-disabled="true">Billing settings</Link> open once an owner adds a payment method.
		</p>
	),
} satisfies Stories;
