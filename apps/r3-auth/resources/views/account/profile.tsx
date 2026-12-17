/**
 * The profile overview: who the subject is to the apps they sign in to, and the address
 * they sign in with, led by the resend panel while that address is unconfirmed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { MailIcon, MailWarningIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { text } from "@sdxc/u/typography";
import { Alert, Avatar, Badge, Button, Form, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { EmailVerificationViewModel } from "~/app/http/view-models/email-verification";

import FallbackImage from "~/resources/components/fallback-image";
import { PageNotice } from "~/resources/components/page-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";

namespace ProfileView {
	export interface Props {
		/**
		 * The address's verification state, its badge, and the resend panel's copy. The
		 * panel renders only while the address is unconfirmed.
		 */
		emailVerification: EmailVerificationViewModel.Output;
		/** The subject's own name, shown beside their avatar. */
		displayName: string;
		/** The subject's handle, rendered with a leading `@`. */
		username: string;
		email: string;
		/**
		 * Absolute URL of the subject's avatar image; the card shows their initials
		 * whenever an image hosted elsewhere is unreachable.
		 */
		avatar: string;
		/** Badge text for a subject who is an admin, or `null` for everyone else. */
		adminBadge: string | null;
		labels: { email: string };
	}
}

/** Renders the signed-in subject's profile, in the same terms an app they sign in to sees it. */
export default function ProfileView(handle: Handle<ProfileView.Props>) {
	return () => {
		let { displayName, username, email, avatar, adminBadge, labels, emailVerification } =
			handle.props;

		return (
			<>
				{!emailVerification.verified && (
					<PageNotice color="warning">
						<Alert.Icon>
							<MailWarningIcon />
						</Alert.Icon>
						<Alert.Content>
							<Alert.Title>{emailVerification.title}</Alert.Title>
							<Alert.Description>
								{emailVerification.notice ?? emailVerification.description}
							</Alert.Description>
						</Alert.Content>
						<Alert.Action>
							<Form method="post" action={emailVerification.actionHref}>
								<Button type="submit" color="warning" size="sm">
									{emailVerification.action}
								</Button>
							</Form>
						</Alert.Action>
					</PageNotice>
				)}

				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card>
						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Avatar size="lg">
									<FallbackImage src={avatar} />
									<Avatar.Fallback aria-hidden="true">
										{displayName.slice(0, 2).toUpperCase()}
									</Avatar.Fallback>
								</Avatar>
							</SettingsSection.Media>
							<SettingsSection.Label mix={[text("base"), raw({ overflowWrap: "anywhere" })]}>
								{displayName}
							</SettingsSection.Label>
							<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
								@{username}
							</SettingsSection.Help>
							{adminBadge && (
								<SettingsSection.Control>
									<Badge color="brand" variant="secondary">
										{adminBadge}
									</Badge>
								</SettingsSection.Control>
							)}
						</SettingsSection.Row>

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<MailIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{labels.email}</SettingsSection.Label>
							<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
								{email}
							</SettingsSection.Help>
							<SettingsSection.Control>
								<Badge
									color={emailVerification.verified ? "success" : "warning"}
									variant="secondary"
								>
									{emailVerification.badge}
								</Badge>
							</SettingsSection.Control>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
