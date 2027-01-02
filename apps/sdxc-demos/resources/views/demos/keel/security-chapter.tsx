/**
 * The fourth numbered chapter of Keel's page: the controls a procurement review asks for, listed
 * where a reviewer can tick them off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	FileTextIcon,
	FlaskConicalIcon,
	GlobeIcon,
	KeyRoundIcon,
	LockIcon,
	ShieldCheckIcon,
} from "@sdxc/icons";
import { HeadingScope } from "@sdxc/ui";
import { Feature, LandingHeader, Rails } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/**
 * Chapter 04, security: six controls a procurement review asks about, as an un-carded
 * icon list, so the chapter reads as a specification rather than a wall of cards.
 *
 * @returns The render function producing the chapter.
 */
export function SecurityChapter() {
	return () => (
		<Rails id="security" ruled marks="corners" mix={[renderNearView(800, 1300)]}>
			<HeadingScope level={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>04 / Security</LandingHeader.Eyebrow>
					<LandingHeader.Title>Built to pass your audit</LandingHeader.Title>
					<LandingHeader.Description>
						Billing data is financial data. Keel is held to the same controls as{" "}
						<strong>the ledger it feeds</strong>.
					</LandingHeader.Description>
				</LandingHeader>
				<Feature.Grid variant="list" columns={3}>
					<Feature>
						<Feature.Icon>
							<ShieldCheckIcon />
						</Feature.Icon>
						<Feature.Title>SOC 2 Type II</Feature.Title>
						<Feature.Description>
							Audited every year, with the report and a bridge letter <strong>on request</strong>.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<LockIcon />
						</Feature.Icon>
						<Feature.Title>SSO and SCIM</Feature.Title>
						<Feature.Description>
							Sign in through your identity provider and remove access the moment someone leaves.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<FileTextIcon />
						</Feature.Icon>
						<Feature.Title>Audit log</Feature.Title>
						<Feature.Description>
							Every price change, credit and refund records <strong>who made it and why</strong>.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<KeyRoundIcon />
						</Feature.Icon>
						<Feature.Title>Scoped API keys</Feature.Title>
						<Feature.Description>
							Give a service the right to send events and nothing else, and rotate keys without
							downtime.
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<FlaskConicalIcon />
						</Feature.Icon>
						<Feature.Title>Sandbox workspaces</Feature.Title>
						<Feature.Description>
							Replay production traffic against a draft plan, with{" "}
							<strong>no customer billed</strong>
						</Feature.Description>
					</Feature>
					<Feature>
						<Feature.Icon>
							<GlobeIcon />
						</Feature.Icon>
						<Feature.Title>Data residency</Feature.Title>
						<Feature.Description>
							Keep each workspace's events in the United States or the European Union.
						</Feature.Description>
					</Feature>
				</Feature.Grid>
			</HeadingScope>
		</Rails>
	);
}
