/**
 * The page before an account is deleted: the apps the person loses, what this server deletes,
 * and the button. A notice takes the button's place while a plan has to be cancelled first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CircleAlertIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { Alert, Button, Form, Link, LinkButton, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import FallbackImage from "~/resources/components/fallback-image";
import { PageNotice } from "~/resources/components/page-notice";
import routes from "~/routes/web";

export namespace DeleteAccountView {
	/** An app the person allowed, and what happens to the data it has. */
	export interface App {
		id: string;
		name: string;
		logoUrl: string | null;
		data: string;
	}

	/** Why the account cannot be deleted yet, and where to settle it. */
	export interface Blocker {
		title: string;
		description: string;
		action: { label: string; href: string };
	}

	export interface Props {
		blocker: Blocker | null;
		apps: { title: string; description: string; none: string; items: App[] };
		/** What this server deletes, and what stays elsewhere for someone who bought something. */
		own: { title: string; items: string[]; download: string; note: string | null };
		submit: string;
		cancel: string;
	}
}

/** The apps, or one line saying there are none. */
function Apps(handle: Handle<{ apps: DeleteAccountView.Props["apps"] }>) {
	return () => {
		let { title, description, none, items } = handle.props.apps;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{title}</SettingsSection.Title>
					<SettingsSection.Description>
						{items.length > 0 ? description : none}
					</SettingsSection.Description>
				</SettingsSection.Header>
				{items.length > 0 && (
					<SettingsSection.Card role="list">
						{items.map((app) => (
							<SettingsSection.Row key={app.id} layout="inline-switch" role="listitem">
								<SettingsSection.Media>
									<Logo>
										{app.logoUrl && <FallbackImage whole src={app.logoUrl} />}
										<Logo.Fallback aria-hidden="true">
											{app.name.charAt(0).toUpperCase()}
										</Logo.Fallback>
									</Logo>
								</SettingsSection.Media>
								<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere" })]}>
									{app.name}
								</SettingsSection.Label>
								<SettingsSection.Help>{app.data}</SettingsSection.Help>
							</SettingsSection.Row>
						))}
					</SettingsSection.Card>
				)}
			</SettingsSection>
		);
	};
}

/** Renders what is lost, then the way to go on or back. */
export default function DeleteAccountView(handle: Handle<DeleteAccountView.Props>) {
	return () => {
		let { blocker, apps, own, submit, cancel } = handle.props;

		return (
			<>
				{blocker && (
					<PageNotice color="warning" titled>
						<Alert.Icon>
							<CircleAlertIcon />
						</Alert.Icon>
						<Alert.Content>
							<Alert.Title>{blocker.title}</Alert.Title>
							<Alert.Description>{blocker.description}</Alert.Description>
						</Alert.Content>
						<Alert.Action>
							<LinkButton href={blocker.action.href} color="warning" size="sm">
								{blocker.action.label}
							</LinkButton>
						</Alert.Action>
					</PageNotice>
				)}

				<Apps apps={apps} />

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{own.title}</SettingsSection.Title>
						{own.note && <SettingsSection.Description>{own.note}</SettingsSection.Description>}
						<SettingsSection.Description>
							<Link href={routes.account.download.index.href()}>{own.download}</Link>
						</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Card role="list">
						{own.items.map((item) => (
							<SettingsSection.Row key={item} layout="inline-switch" role="listitem">
								<SettingsSection.Label>{item}</SettingsSection.Label>
							</SettingsSection.Row>
						))}
					</SettingsSection.Card>
				</SettingsSection>

				{!blocker && (
					<Form method="post" action={routes.account.delete.action.href()} data-rmx-document="">
						<div mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
							<Button type="submit" color="danger">
								{submit}
							</Button>
							<LinkButton href={routes.account.profile.href()} color="neutral" variant="ghost">
								{cancel}
							</LinkButton>
						</div>
					</Form>
				)}
			</>
		);
	};
}
