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
	Dashboard: () => (
		<PublicPart>
			<ProductMockup area="dashboard" t={STORY_T} />
		</PublicPart>
	),
	Monitor: () => (
		<PublicPart>
			<ProductMockup area="monitor" t={STORY_T} />
		</PublicPart>
	),
	Alerts: () => (
		<PublicPart>
			<ProductMockup area="alerts" t={STORY_T} />
		</PublicPart>
	),
	"Status page": () => (
		<PublicPart>
			<ProductMockup area="status-page" t={STORY_T} />
		</PublicPart>
	),
	DNS: () => (
		<PublicPart>
			<ProductMockup area="dns" t={STORY_T} />
		</PublicPart>
	),
	TCP: () => (
		<PublicPart>
			<ProductMockup area="tcp" t={STORY_T} />
		</PublicPart>
	),
	SSL: () => (
		<PublicPart>
			<ProductMockup area="ssl" t={STORY_T} />
		</PublicPart>
	),
	"Cron jobs": () => (
		<PublicPart>
			<ProductMockup area="cron" t={STORY_T} />
		</PublicPart>
	),
	Flow: () => (
		<PublicPart>
			<ProductMockup area="flow" t={STORY_T} />
		</PublicPart>
	),
	Maintenance: () => (
		<PublicPart>
			<ProductMockup area="maintenance" t={STORY_T} />
		</PublicPart>
	),
	Reports: () => (
		<PublicPart>
			<ProductMockup area="reports" t={STORY_T} />
		</PublicPart>
	),
	Team: () => (
		<PublicPart>
			<ProductMockup area="team" t={STORY_T} />
		</PublicPart>
	),
	"API keys": () => (
		<PublicPart>
			<ProductMockup area="api-keys" t={STORY_T} />
		</PublicPart>
	),
} satisfies Stories;
