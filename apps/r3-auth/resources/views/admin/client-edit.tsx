/**
 * The client edit form: the registration fields, both ways the app can hear about a sign-out,
 * and the opt-in that replaces the secret, followed by the new secret's one-time reveal.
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

import AdminLayout from "~/resources/layouts/admin";
import { AdminForm, CheckboxRow } from "~/resources/views/admin/admin-form";
import { ClientFields, UrlRow } from "~/resources/views/admin/client-fields";
import SecretReveal from "~/resources/views/admin/secret-reveal";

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
		};
		secret: Section & { regenerate: string };
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		client: AdminView.ClientDetail;
		/** Where cancel and the post-rotation link go. */
		detailHref: string;
		/** Set only on the render that follows a secret rotation. */
		newSecret?: string;
		/** Whether the rotation box starts ticked, as a refused submission left it. */
		regenerateSecret?: boolean;
		/** Why the previous submission was refused. */
		issues?: Form.Issue[];
	}
}

/** Renders the client edit form, or the replaced secret's one-time reveal. */
export default function ClientEditView(handle: Handle<ClientEditView.Props>) {
	return () => {
		let { chrome, assets, labels, client, detailHref, newSecret, issues, regenerateSecret } =
			handle.props;
		let { notifications, secret } = labels;

		if (newSecret) {
			return (
				<AdminLayout chrome={chrome} assets={assets}>
					<SecretReveal
						labels={labels.reveal}
						clientId={client.id}
						secret={newSecret}
						href={detailHref}
					/>
				</AdminLayout>
			);
		}

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<AdminForm labels={labels.form} cancelHref={detailHref} issues={issues}>
					<ClientFields labels={labels} values={client} />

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
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{secret.title}</SettingsSection.Title>
							<SettingsSection.Description>{secret.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<CheckboxRow name="regenerateSecret" checked={regenerateSecret}>
								{secret.regenerate}
							</CheckboxRow>
						</SettingsSection.Card>
					</SettingsSection>
				</AdminForm>
			</AdminLayout>
		);
	};
}
