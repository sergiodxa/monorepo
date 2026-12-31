/**
 * Stored facts as rows: with ones to copy and several values under one label, missing ones, and a
 * value longer than its column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Badge } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { STORY_CONTEXT } from "~/app/test/stories";
import Facts, { Fact } from "~/resources/views/admin/facts";

const { t } = STORY_CONTEXT.intl;

/** Names of the control that copies a value. */
const COPY = {
	label: t("admin.clients.actions.copy"),
	copied: t("admin.clients.actions.copied"),
};

/** The settings card the rows sit in. */
function FactsCard(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<Facts>{handle.props.children}</Facts>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	typical: () => (
		<FactsCard>
			<Fact
				label={t("admin.clients.detail.id")}
				value="0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55"
				copy={COPY}
				mono
			/>
			<Fact label={t("admin.clients.detail.authorizedUsers")} value="1,284" />
			<Fact
				label={t("admin.clients.form.redirectUri.label")}
				value={["https://reader.example.com/callback", "http://localhost:3000/callback"]}
				mono
			/>
			<Fact
				label={t("admin.clients.form.securityEventsUri.label")}
				value="https://reader.example.com/.well-known/security-events"
				mono
			>
				<Badge color="neutral" variant="secondary">
					{t("admin.clients.detail.defaultAddress")}
				</Badge>
			</Fact>
		</FactsCard>
	),
	missing: () => (
		<FactsCard>
			<Fact
				label={t("admin.clients.form.websiteUrl.label")}
				value={null}
				empty={t("admin.clients.detail.notSet")}
				mono
			/>
			<Fact
				label={t("admin.subjects.detail.emailVerifiedAt")}
				value={null}
				empty={t("admin.subjects.detail.notVerified")}
			/>
		</FactsCard>
	),
	long: () => (
		<FactsCard>
			<Fact
				label={t("admin.clients.form.frontchannelLogoutUri.label")}
				value="https://staging.reader.example.com/internal/authentication/frontchannel-logout?environment=staging&region=south-america&tenant=analytical-engine"
				copy={COPY}
				mono
			>
				<Badge color="neutral" variant="secondary">
					{t("admin.clients.detail.sessionRequired")}
				</Badge>
			</Fact>
		</FactsCard>
	),
} satisfies Stories;
