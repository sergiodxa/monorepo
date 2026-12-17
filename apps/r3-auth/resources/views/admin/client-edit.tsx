/**
 * The client edit form: the registration fields, both ways the app can hear about a
 * sign-out, where an administrator's visit to it starts, and where it answers AI tools.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Form } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";
import type { ClientFormLabels } from "~/app/http/view-models/client-form";
import type { LogoFieldProps } from "~/resources/components/logo-field";

import AdminLayout from "~/resources/layouts/admin";
import { AdminForm, CheckboxRow } from "~/resources/views/admin/admin-form";
import { ClientFields, UrlRow } from "~/resources/views/admin/client-fields";

namespace ClientEditView {
	/** A section's heading and the sentence under it. */
	export interface Section {
		title: string;
		description: string;
	}

	export interface Labels extends ClientFormLabels {
		notifications: Section & {
			backchannelLogoutUri: ClientFields.Field;
			backchannelSessionRequired: string;
			frontchannelLogoutUri: ClientFields.Field;
			frontchannelSessionRequired: string;
			securityEventsUri: ClientFields.Field;
		};
		support: Section & { supportUri: ClientFields.Field };
		agents: Section & { resourceUri: ClientFields.Field };
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		client: AdminView.ClientDetail;
		/** Where cancel goes. */
		detailHref: string;
		/** The logo control, filled for this client. */
		logo: LogoFieldProps;
		/** Why the previous submission was refused. */
		issues?: Form.Issue[];
	}
}

/** Renders the client edit form. */
export default function ClientEditView(handle: Handle<ClientEditView.Props>) {
	return () => {
		let { chrome, assets, labels, client, logo, detailHref, issues } = handle.props;
		let { notifications, support, agents } = labels;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<AdminForm
					labels={labels.form}
					cancelHref={detailHref}
					issues={issues}
					encType="multipart/form-data"
				>
					<ClientFields labels={labels} logo={logo} values={client} />

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{notifications.title}</SettingsSection.Title>
							<SettingsSection.Description>{notifications.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<UrlRow
								name="backchannelLogoutUri"
								field={notifications.backchannelLogoutUri}
								value={client.backchannelLogoutUri}
							/>
							<CheckboxRow
								name="backchannelLogoutSessionRequired"
								checked={client.backchannelLogoutSessionRequired}
							>
								{notifications.backchannelSessionRequired}
							</CheckboxRow>
							<UrlRow
								name="frontchannelLogoutUri"
								field={notifications.frontchannelLogoutUri}
								value={client.frontchannelLogoutUri}
							/>
							<CheckboxRow
								name="frontchannelLogoutSessionRequired"
								checked={client.frontchannelLogoutSessionRequired}
							>
								{notifications.frontchannelSessionRequired}
							</CheckboxRow>
							<UrlRow
								name="securityEventsUri"
								field={notifications.securityEventsUri}
								value={client.securityEventsUri}
							/>
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{support.title}</SettingsSection.Title>
							<SettingsSection.Description>{support.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<UrlRow name="supportUri" field={support.supportUri} value={client.supportUri} />
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{agents.title}</SettingsSection.Title>
							<SettingsSection.Description>{agents.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<UrlRow name="resourceUri" field={agents.resourceUri} value={client.resourceUri} />
						</SettingsSection.Card>
					</SettingsSection>
				</AdminForm>
			</AdminLayout>
		);
	};
}
