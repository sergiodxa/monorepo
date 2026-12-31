/**
 * Stories for the small pictures of a capability that a landing's cards show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import {
	SslScene,
	DnsScene,
	IntegrationsScene,
	FlowScene,
	BrowserScene,
	McpScene,
} from "~/resources/components/marketing/capability-scenes";

export default {
	certificates: () => (
		<PublicPart>
			<SslScene t={STORY_T} />
		</PublicPart>
	),
	dnsRecords: () => (
		<PublicPart>
			<DnsScene t={STORY_T} />
		</PublicPart>
	),
	integrations: () => (
		<PublicPart>
			<IntegrationsScene t={STORY_T} />
		</PublicPart>
	),
	flow: () => (
		<PublicPart>
			<FlowScene t={STORY_T} />
		</PublicPart>
	),
	browser: () => (
		<PublicPart>
			<BrowserScene />
		</PublicPart>
	),
	mcpTools: () => (
		<PublicPart>
			<McpScene />
		</PublicPart>
	),
} satisfies Stories;
