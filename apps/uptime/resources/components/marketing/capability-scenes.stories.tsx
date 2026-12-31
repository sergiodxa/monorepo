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
	Certificates: () => (
		<PublicPart>
			<SslScene t={STORY_T} />
		</PublicPart>
	),
	"DNS records": () => (
		<PublicPart>
			<DnsScene t={STORY_T} />
		</PublicPart>
	),
	Integrations: () => (
		<PublicPart>
			<IntegrationsScene t={STORY_T} />
		</PublicPart>
	),
	Flow: () => (
		<PublicPart>
			<FlowScene t={STORY_T} />
		</PublicPart>
	),
	Browser: () => (
		<PublicPart>
			<BrowserScene />
		</PublicPart>
	),
	"MCP tools": () => (
		<PublicPart>
			<McpScene />
		</PublicPart>
	),
} satisfies Stories;
