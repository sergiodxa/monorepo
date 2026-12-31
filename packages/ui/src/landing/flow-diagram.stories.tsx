/**
 * A deploy set off by a push: its steps pass in turn along the rail and the outcome settles before
 * the loop starts again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { BellIcon, GitBranchIcon } from "@sdxc/icons";

import { FlowDiagram } from "./flow-diagram.js";

export default {
	deploy: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<FlowDiagram
				aria-label="A deploy, step by step"
				pauseLabel="Pause the animation"
				trigger={{
					icon: <GitBranchIcon size={14} aria-hidden="true" />,
					title: "A push to main starts a deploy",
					detail: "Every commit, in order",
				}}
				steps={[
					{ title: "Install", code: "bun install --frozen-lockfile" },
					{ title: "Check", code: "bun check" },
					{ title: "Test", code: "bun run test" },
					{ title: "Ship", code: "sdxc deploy" },
				]}
			>
				<FlowDiagram.Outcome>Deployed</FlowDiagram.Outcome>
				<FlowDiagram.Footnote>
					<BellIcon size={14} aria-hidden="true" />
					A failed step pages the on-call
				</FlowDiagram.Footnote>
			</FlowDiagram>
		</div>
	),
} satisfies Stories;
