/**
 * The profile overview: who the subject is to the apps they sign in to, and the address
 * they sign in with, led by the resend panel while that address is unconfirmed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import {
	ClockIcon,
	EyeOffIcon,
	IdCardIcon,
	ImageOffIcon,
	LifeBuoyIcon,
	LanguagesIcon,
	MailIcon,
	MailWarningIcon,
} from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { Alert, Avatar, Badge, Button, Form, LinkButton, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { EmailVerificationViewModel } from "~/app/http/view-models/email-verification";

import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";
import FallbackImage from "~/resources/components/fallback-image";
import { PageNotice } from "~/resources/components/page-notice";
import { NARROW_CARD } from "~/resources/components/row-end";
import { SupportNotice } from "~/resources/components/support-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

/** A picture waiting for its check, or refused by it when there is an `action`. */
export interface PictureNotice {
	title: string;
	description: string;
	/** The link to choose another one. */
	action: string | null;
}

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
		/** The address that gets them back in, and whether someone is using it to do so. */
		backupEmail: { address: string | null; recovering: boolean };
		/** Where the subject's picture is. */
		avatar: string;
		/** Shown instead whenever a picture hosted elsewhere is unreachable. */
		letter: string;
		/** Badge text for a subject who is an admin, or `null` for everyone else. */
		adminBadge: string | null;
		/** The language and time zone they chose, as they read it, or `null` for none. */
		locale: string | null;
		timezone: string | null;
		/** Support requests waiting for an answer, over everything else. */
		support: SupportNotice.Props | null;
		/** What became of the last picture, while there is something to say. */
		picture: PictureNotice | null;
		/** What a person gives whoever helps them, so their account is found. */
		accountNumber: string;
		labels: {
			email: string;
			/** The link to the page that changes the address, and its name away from its row. */
			changeEmail: { label: string; name: string };
			/** The row for the backup address; each button has a name that reads away from its row. */
			backupEmail: {
				label: string;
				none: string;
				recovering: string;
				add: string;
				addName: string;
				manage: string;
				manageName: string;
			};
			locale: string;
			timezone: string;
			notSet: string;
			accountNumber: { label: string; copy: string; copied: string };
			/** The way to a copy of the person's data. */
			download: { title: string; description: string; action: string };
			/** The way to deleting the account. */
			delete: { title: string; description: string; action: string };
		};
	}
}

/** Renders the signed-in subject's profile, in the same terms an app they sign in to sees it. */
export default function ProfileView(handle: Handle<ProfileView.Props>) {
	return () => {
		let { displayName, username, email, avatar, letter, adminBadge, labels, emailVerification } =
			handle.props;
		let { support, picture, accountNumber, locale, timezone, backupEmail } = handle.props;

		return (
			<>
				{support && <SupportNotice {...support} />}
				{picture && (
					<PageNotice color={picture.action ? "danger" : "neutral"}>
						<Alert.Icon>{picture.action ? <ImageOffIcon /> : <EyeOffIcon />}</Alert.Icon>
						<Alert.Content>
							<Alert.Title>{picture.title}</Alert.Title>
							<Alert.Description>{picture.description}</Alert.Description>
						</Alert.Content>
						{picture.action && (
							<Alert.Action>
								<LinkButton href={routes.account.profileEdit.index.href()} color="danger" size="sm">
									{picture.action}
								</LinkButton>
							</Alert.Action>
						)}
					</PageNotice>
				)}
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
									<Avatar.Fallback aria-hidden="true">{letter}</Avatar.Fallback>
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

						<SettingsSection.Row layout="action">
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
							<SettingsSection.Control
								mix={[
									hstack({ gap: 3, align: "center" }),
									raw({ [NARROW_CARD]: { inlineSize: "100%", justifyContent: "space-between" } }),
								]}
							>
								<Badge
									color={emailVerification.verified ? "success" : "warning"}
									variant="secondary"
								>
									{emailVerification.badge}
								</Badge>
								<LinkButton
									href={routes.account.email.index.href()}
									color="neutral"
									variant="surface"
									size="sm"
									aria-label={labels.changeEmail.name}
								>
									{labels.changeEmail.label}
								</LinkButton>
							</SettingsSection.Control>
						</SettingsSection.Row>

						<SettingsSection.Row layout="action">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<LifeBuoyIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{labels.backupEmail.label}</SettingsSection.Label>
							<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
								{backupEmail.address ?? labels.backupEmail.none}
							</SettingsSection.Help>
							<SettingsSection.Control
								mix={[
									hstack({ gap: 3, align: "center" }),
									raw({ [NARROW_CARD]: { inlineSize: "100%", justifyContent: "space-between" } }),
								]}
							>
								{backupEmail.recovering && (
									<Badge color="warning" variant="secondary">
										{labels.backupEmail.recovering}
									</Badge>
								)}
								<LinkButton
									href={routes.account.backupEmail.index.href()}
									color="neutral"
									variant="surface"
									size="sm"
									aria-label={
										backupEmail.address ? labels.backupEmail.manageName : labels.backupEmail.addName
									}
								>
									{backupEmail.address ? labels.backupEmail.manage : labels.backupEmail.add}
								</LinkButton>
							</SettingsSection.Control>
						</SettingsSection.Row>

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<LanguagesIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{labels.locale}</SettingsSection.Label>
							<SettingsSection.Help>{locale ?? labels.notSet}</SettingsSection.Help>
						</SettingsSection.Row>

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<ClockIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{labels.timezone}</SettingsSection.Label>
							<SettingsSection.Help>{timezone ?? labels.notSet}</SettingsSection.Help>
						</SettingsSection.Row>

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Logo size="lg">
									<Logo.Fallback>
										<IdCardIcon size={20} aria-hidden="true" />
									</Logo.Fallback>
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{labels.accountNumber.label}</SettingsSection.Label>
							<SettingsSection.Help>
								<CodeValue>{accountNumber}</CodeValue>
							</SettingsSection.Help>
							<SettingsSection.Control>
								<CopyButton
									value={accountNumber}
									label={labels.accountNumber.copy}
									copiedLabel={labels.accountNumber.copied}
								/>
							</SettingsSection.Control>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none" aria-label={labels.download.title}>
					<SettingsSection.Card>
						<SettingsSection.Row layout="action">
							<SettingsSection.Label>{labels.download.title}</SettingsSection.Label>
							<SettingsSection.Help>{labels.download.description}</SettingsSection.Help>
							<SettingsSection.Control>
								<LinkButton
									href={routes.account.download.index.href()}
									color="neutral"
									variant="surface"
									size="sm"
								>
									{labels.download.action}
								</LinkButton>
							</SettingsSection.Control>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none" aria-label={labels.delete.title}>
					<SettingsSection.Card>
						<SettingsSection.Row layout="action">
							<SettingsSection.Label>{labels.delete.title}</SettingsSection.Label>
							<SettingsSection.Help>{labels.delete.description}</SettingsSection.Help>
							<SettingsSection.Control>
								<LinkButton
									href={routes.account.delete.index.href()}
									color="danger"
									variant="outline"
									size="sm"
								>
									{labels.delete.action}
								</LinkButton>
							</SettingsSection.Control>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
