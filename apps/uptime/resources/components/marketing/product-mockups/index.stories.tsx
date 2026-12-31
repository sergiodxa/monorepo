/**
 * Stories for the product screens landings and guides picture, one for each area.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import ProductMockup from "~/resources/components/marketing/product-mockups";

export default {
	dashboard: () => (
		<PublicPart>
			<ProductMockup area="dashboard" t={STORY_T} />
		</PublicPart>
	),
	monitor: () => (
		<PublicPart>
			<ProductMockup area="monitor" t={STORY_T} />
		</PublicPart>
	),
	alerts: () => (
		<PublicPart>
			<ProductMockup area="alerts" t={STORY_T} />
		</PublicPart>
	),
	statusPage: () => (
		<PublicPart>
			<ProductMockup area="status-page" t={STORY_T} />
		</PublicPart>
	),
	dns: () => (
		<PublicPart>
			<ProductMockup area="dns" t={STORY_T} />
		</PublicPart>
	),
	tcp: () => (
		<PublicPart>
			<ProductMockup area="tcp" t={STORY_T} />
		</PublicPart>
	),
	ssl: () => (
		<PublicPart>
			<ProductMockup area="ssl" t={STORY_T} />
		</PublicPart>
	),
	cronJobs: () => (
		<PublicPart>
			<ProductMockup area="cron" t={STORY_T} />
		</PublicPart>
	),
	flow: () => (
		<PublicPart>
			<ProductMockup area="flow" t={STORY_T} />
		</PublicPart>
	),
	maintenance: () => (
		<PublicPart>
			<ProductMockup area="maintenance" t={STORY_T} />
		</PublicPart>
	),
	reports: () => (
		<PublicPart>
			<ProductMockup area="reports" t={STORY_T} />
		</PublicPart>
	),
	team: () => (
		<PublicPart>
			<ProductMockup area="team" t={STORY_T} />
		</PublicPart>
	),
	apiKeys: () => (
		<PublicPart>
			<ProductMockup area="api-keys" t={STORY_T} />
		</PublicPart>
	),
} satisfies Stories;
