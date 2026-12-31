/**
 * One source reaching many targets, each lighting in turn, and the same figure turned around: many
 * regions feeding one decision. Both loop, and rest on the delivered state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { BellRingIcon, InboxIcon, RssIcon } from "@sdxc/icons";

import { FanOutDiagram } from "./fan-out-diagram.js";

export default {
	out: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<FanOutDiagram
				aria-label="One feed fetch reaches every reader"
				pauseLabel="Pause the animation"
				source={{
					icon: <RssIcon size={14} aria-hidden="true" />,
					title: "Feed fetched once",
					detail: "GET /blog/feed.xml",
				}}
				targets={[
					{ title: "Ana's queue", detail: "+3 posts" },
					{ title: "Ben's queue", detail: "+3 posts" },
					{ title: "Chen's queue", detail: "+3 posts" },
					{ title: "Dana's queue", detail: "+3 posts" },
					{ title: "Eli's queue", detail: "+3 posts" },
				]}
			>
				<FanOutDiagram.Outcome>Delivered to 5 readers</FanOutDiagram.Outcome>
				<FanOutDiagram.Footnote>
					<InboxIcon size={14} aria-hidden="true" />
					One request, however many follow
				</FanOutDiagram.Footnote>
			</FanOutDiagram>
		</div>
	),
	in: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<FanOutDiagram
				direction="in"
				aria-label="Three regions vote before anyone is paged"
				pauseLabel="Pause the animation"
				source={{
					icon: <BellRingIcon size={14} aria-hidden="true" />,
					title: "Every region agrees",
					detail: "Incident #2114 opens",
				}}
				targets={[
					{ title: "eu-west", detail: "503 in 1.8 s" },
					{ title: "us-east", detail: "503 in 2.1 s" },
					{ title: "ap-south", detail: "503 in 2.4 s" },
				]}
			>
				<FanOutDiagram.Outcome>Ana Ruiz paged</FanOutDiagram.Outcome>
				<FanOutDiagram.Footnote>One failing alone stays quiet</FanOutDiagram.Footnote>
			</FanOutDiagram>
		</div>
	),
} satisfies Stories;
