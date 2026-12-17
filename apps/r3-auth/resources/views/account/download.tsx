/**
 * The page someone downloads their data from: what the file has, what it leaves out, and the
 * button. The form is sent as a plain one, so the browser saves the answer and the page stays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { DownloadIcon } from "@sdxc/icons";
import { hstack } from "@sdxc/u/layout";
import { Button, Form } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import routes from "~/routes/web";

export namespace DownloadView {
	export interface Props {
		title: string;
		items: string[];
		/** Says that passwords and codes are left out. */
		secrets: string;
		/** Says where to ask for what the apps have. */
		apps: string;
		submit: string;
	}
}

/** Renders the list and the button under it. */
export default function DownloadView(handle: Handle<DownloadView.Props>) {
	return () => {
		let { title, items, secrets, apps, submit } = handle.props;

		return (
			<>
				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{title}</SettingsSection.Title>
						<SettingsSection.Description>{secrets}</SettingsSection.Description>
						<SettingsSection.Description>{apps}</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Card role="list">
						{items.map((item) => (
							<SettingsSection.Row key={item} layout="inline-switch" role="listitem">
								<SettingsSection.Label>{item}</SettingsSection.Label>
							</SettingsSection.Row>
						))}
					</SettingsSection.Card>
				</SettingsSection>

				<Form method="post" action={routes.account.download.action.href()} data-rmx-document="">
					<div mix={[hstack({ align: "center" })]}>
						<Button type="submit" color="brand">
							<DownloadIcon size={16} aria-hidden="true" />
							{submit}
						</Button>
					</div>
				</Form>
			</>
		);
	};
}
