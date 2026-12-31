/**
 * A framed window holding a list or a chart, alone and with a count and a line under its body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { p } from "@sdxc/u/size";

import FramedPanel from "~/resources/components/framed-panel";

export default {
	titleAlone: () => (
		<FramedPanel title="github.com/sponsors">
			<p mix={p(4)}>The body brings its own padding.</p>
		</FramedPanel>
	),
	countAndFooter: () => (
		<FramedPanel title="Current sponsors" meta="12" footer="Listed from GitHub Sponsors">
			<p mix={p(4)}>The body brings its own padding.</p>
		</FramedPanel>
	),
	longTitle: () => (
		<FramedPanel
			title="@sdxc/* packages installed in each application running in production"
			meta="1,204"
		>
			<p mix={p(4)}>The title is cut short so the count stays whole.</p>
		</FramedPanel>
	),
} satisfies Stories;
