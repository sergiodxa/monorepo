/**
 * Asking a person to let an administrator open one of their apps as them, with the requests
 * already made and the way into the ones they allowed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Form } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Button, HeadingScope, LinkButton } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";
import type { SupportRequestRow } from "~/app/http/view-models/support-request";
import type { AppScope } from "~/app/services/app-scopes";

import { SupportRequestItem } from "~/resources/components/support-request-item";
import AdminLayout from "~/resources/layouts/admin";
import { AdminForm } from "~/resources/views/admin/admin-form";
import {
	SupportAppRow,
	SupportReasonRow,
	SupportScopesRow,
} from "~/resources/views/admin/support-fields";

export namespace SubjectSupportView {
	/** A refused form's fields, as they were typed. */
	export interface Values {
		clientId: string;
		reason: string;
		/** Each ticked permission, as its app's id and its scope. */
		scopes: string[];
	}

	export interface Labels {
		/** Heading of the form. */
		ask: string;
		app: { label: string; help: string };
		reason: { label: string; help: string; placeholder: string };
		scopes: { label: string; help: string };
		form: AdminForm.Labels;
		/** Why there is no form, when nothing of this person's can be opened. */
		unavailable: { title: string; description: string };
		requests: string;
		open: string;
		end: string;
		/** Takes back a request nobody answered yet. */
		cancelRequest: string;
	}

	/** A request, with where to open it when this administrator can right now. */
	export interface Request extends SupportRequestRow {
		openHref: string | null;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		/** The apps to choose from; empty when none can be opened. */
		apps: { id: string; name: string; scopes: AppScope[] }[];
		requests: Request[];
		values?: Values;
		issues?: Form.Issue[];
		cancelHref: string;
	}
}

/** Renders the form, or why there is none, above the requests. */
export function SubjectSupportView(handle: Handle<SubjectSupportView.Props>) {
	return () => {
		let { chrome, assets, labels, apps, requests, values, issues, cancelHref } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				{apps.length === 0 ? (
					<SettingsSection save="none">
						<SettingsSection.Card>
							<HeadingScope level={2}>
								<Empty size="compact">
									<Empty.Title>{labels.unavailable.title}</Empty.Title>
									<Empty.Description>{labels.unavailable.description}</Empty.Description>
								</Empty>
							</HeadingScope>
						</SettingsSection.Card>
					</SettingsSection>
				) : (
					<AdminForm labels={labels.form} cancelHref={cancelHref} issues={issues}>
						<SettingsSection save="none">
							<SettingsSection.Header>
								<SettingsSection.Title>{labels.ask}</SettingsSection.Title>
							</SettingsSection.Header>
							<SettingsSection.Card>
								<SupportAppRow label={labels.app} apps={apps} value={values?.clientId} />
								<SupportReasonRow label={labels.reason} value={values?.reason} />
								<SupportScopesRow label={labels.scopes} apps={apps} ticked={values?.scopes} />
							</SettingsSection.Card>
						</SettingsSection>
					</AdminForm>
				)}

				{requests.length > 0 && (
					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{labels.requests}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card role="list">
							{requests.map((request) => (
								<SupportRequestItem key={request.id} request={request}>
									{(request.state === "waiting" || request.state === "allowed") && (
										<>
											<form method="post" mix={[vstack({ gap: 0 })]}>
												<input type="hidden" name="intent" value="end" />
												<input type="hidden" name="requestId" value={request.id} />
												<Button type="submit" color="neutral" variant="surface" size="sm">
													{request.state === "waiting" ? labels.cancelRequest : labels.end}
												</Button>
											</form>
											{request.openHref && (
												<LinkButton
													href={request.openHref}
													target="_blank"
													rel="noreferrer"
													data-rmx-document=""
													color="brand"
													size="sm"
												>
													{labels.open}
												</LinkButton>
											)}
										</>
									)}
								</SupportRequestItem>
							))}
						</SettingsSection.Card>
					</SettingsSection>
				)}
			</AdminLayout>
		);
	};
}
