/**
 * The account page for a backup address that is set: the address with the button that removes
 * it, led by whoever is getting in with it and the button that stops them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LifeBuoyIcon, MailWarningIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Alert, Button, Form, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { PageNotice } from "~/resources/components/page-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

namespace BackupEmailView {
	export interface Props {
		address: string;
		/** What the recovery under way can do and when, or `null` when there is none. */
		recovery: string | null;
		labels: {
			help: string;
			remove: string;
			/** The remove button's name, which reads away from its row. */
			removeName: string;
			stop: string;
		};
	}
}

/** Renders the address, and the notice while a recovery is under way. */
export default function BackupEmailView(handle: Handle<BackupEmailView.Props>) {
	return () => {
		let { address, recovery, labels } = handle.props;
		let action = routes.account.backupEmail.action.href();

		return (
			<>
				{recovery && (
					<PageNotice color="warning">
						<Alert.Icon>
							<MailWarningIcon />
						</Alert.Icon>
						<Alert.Content>
							<Alert.Description>{recovery}</Alert.Description>
						</Alert.Content>
						<Alert.Action>
							<Form method="post" action={action}>
								<input type="hidden" name="intent" value="stop" />
								<Button type="submit" color="warning" size="sm">
									{labels.stop}
								</Button>
							</Form>
						</Alert.Action>
					</PageNotice>
				)}

				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card>
						<SettingsSection.Row layout="action">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<LifeBuoyIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere" })]}>
								{address}
							</SettingsSection.Label>
							<SettingsSection.Help>{labels.help}</SettingsSection.Help>
							<SettingsSection.Control>
								<Form method="post" action={action}>
									<input type="hidden" name="intent" value="remove" />
									<Button
										type="submit"
										color="danger"
										variant="surface"
										size="sm"
										aria-label={labels.removeName}
									>
										{labels.remove}
									</Button>
								</Form>
							</SettingsSection.Control>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
