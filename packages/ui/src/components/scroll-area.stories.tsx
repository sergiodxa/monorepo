/**
 * A log taller than its frame, whose edges fade where more waits, and a row of covers that scrolls
 * sideways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { hstack, sticky, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { scrollFade, scrollShadow } from "../animations/index.js";
import { storyPhoto } from "../test/story-page.js";

import { Badge } from "./badge.js";
import { ScrollArea } from "./scroll-area.js";
import { Separator } from "./separator.js";
import { Text } from "./text.js";

/** One row of the log. */
interface Deploy {
	sha: string;
	summary: string;
	environment: string;
	status: "success" | "warning" | "danger";
	at: string;
}

/** Enough history that the frame has to scroll. */
const DEPLOYS: Deploy[] = [
	{
		sha: "d9fc7d9",
		summary: "Second-factor backoff",
		environment: "production",
		status: "success",
		at: "12:41",
	},
	{
		sha: "26cb3ca",
		summary: "Per-subject password backoff",
		environment: "production",
		status: "success",
		at: "11:58",
	},
	{
		sha: "e37b40e",
		summary: "Management API reference",
		environment: "staging",
		status: "success",
		at: "11:12",
	},
	{
		sha: "8950280",
		summary: "Tenants and domains routes",
		environment: "staging",
		status: "warning",
		at: "10:47",
	},
	{
		sha: "c5959d3",
		summary: "Audit events route",
		environment: "staging",
		status: "success",
		at: "10:02",
	},
	{
		sha: "a1b7f04",
		summary: "Session cookie rotation",
		environment: "production",
		status: "danger",
		at: "09:35",
	},
	{
		sha: "7c2de91",
		summary: "Rate limit headers",
		environment: "preview",
		status: "success",
		at: "09:04",
	},
	{
		sha: "4fe0a3b",
		summary: "Drop the legacy token table",
		environment: "preview",
		status: "success",
		at: "08:48",
	},
	{
		sha: "b03cc17",
		summary: "Sign-in throttle metrics",
		environment: "preview",
		status: "warning",
		at: "08:21",
	},
	{
		sha: "f61d5aa",
		summary: "Passkey enrollment copy",
		environment: "preview",
		status: "success",
		at: "07:56",
	},
];

/** Hues of the covers in the sideways row. */
const COVERS = [10, 60, 110, 160, 210, 260, 310];

export default {
	log: () => (
		<ScrollArea aria-label="Deploy history" mix={[is("full"), maxIs("26rem"), bs("16rem")]}>
			<ScrollArea.Viewport mix={scrollFade({ size: "2rem" })}>
				<header
					mix={[
						sticky(),
						scrollShadow({ distance: "48px" }),
						css({ insetBlockStart: "0", zIndex: "1" }),
						hstack({ gap: 2, align: "center", justify: "between" }),
						p(3),
						bg(),
						text("sm"),
						weight("medium"),
					]}
				>
					Deploy history
					<Text>{DEPLOYS.length} deploys today</Text>
				</header>
				<div mix={vstack({ gap: 0, align: "stretch" })}>
					{DEPLOYS.map((deploy) => (
						<div key={deploy.sha}>
							<div mix={[hstack({ gap: 3, align: "center" }), p(3)]}>
								<code mix={[text("xs"), fg("neutral"), css({ flex: "0 0 4rem" })]}>
									{deploy.sha}
								</code>
								<span mix={[text("sm"), css({ flexGrow: "1" })]}>{deploy.summary}</span>
								<Badge color={deploy.status} variant="secondary">
									{deploy.environment}
								</Badge>
								<Text mix={text("xs")}>{deploy.at}</Text>
							</div>
							<Separator />
						</div>
					))}
				</div>
			</ScrollArea.Viewport>
		</ScrollArea>
	),
	sideways: () => (
		<ScrollArea aria-label="Lake at dawn" mix={[is("full"), maxIs("32rem")]}>
			<ScrollArea.Viewport orientation="horizontal">
				<div mix={[hstack({ gap: 3 }), p(3), css({ inlineSize: "max-content" })]}>
					{COVERS.map((hue, index) => (
						<img
							key={hue}
							src={storyPhoto(hue, 300, 200)}
							alt={`Lake at dawn ${index + 1}`}
							width={180}
							height={120}
							mix={rounded("md")}
						/>
					))}
				</div>
			</ScrollArea.Viewport>
		</ScrollArea>
	),
} satisfies Stories;
