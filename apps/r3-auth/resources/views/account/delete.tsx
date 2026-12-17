/**
 * The page before an account is deleted: the apps the person loses, what this server deletes,
 * and the button. While a plan still renews, the page cancels it first and the button waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CircleAlertIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { Alert, Badge, Button, Confirm, Form, LinkButton, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { PlanRow } from "~/app/http/view-models/account-plan";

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

	/** Why the account cannot be deleted yet, and where to go on when this page cannot settle it. */
	export interface Blocker {
		title: string;
		description: string;
		action: { label: string; href: string } | null;
		/** Set when what the person just did went wrong. */
		failed?: boolean;
	}

	/** What the person pays for; the section is left out when there is nothing. */
	export interface Plans {
		title: string;
		items: PlanRow[];
		cancel: string;
		/** Marks a plan that no longer renews. */
		ended: string;
		confirm: { confirm: string; cancel: string };
	}

	export interface Props {
		blocker: Blocker | null;
		plans: Plans;
		apps: { title: string; description: string; none: string; items: App[] };
		/** What this server deletes, and what stays elsewhere for someone who bought something. */
		own: { title: string; items: string[]; note: string | null };
		submit: string;
		cancel: string;
	}
}

/** What the person pays for, each with the button that stops it from renewing. */
function PaidPlans(handle: Handle<{ plans: DeleteAccountView.Plans }>) {
	return () => {
		let { title, items, cancel, ended, confirm } = handle.props.plans;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{title}</SettingsSection.Title>
				</SettingsSection.Header>
				<SettingsSection.Card role="list">
					{items.map((plan) => {
						let dialogId = `cancel-plan-${plan.id}`;
						return (
							<SettingsSection.Row key={plan.id} layout="action" role="listitem">
								<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere" })]}>
									{plan.name}
								</SettingsSection.Label>
								<SettingsSection.Help>{plan.detail}</SettingsSection.Help>
								{plan.renews ? (
									<SettingsSection.Control>
										<Button
											type="button"
											commandfor={dialogId}
											command="show-modal"
											color="danger"
											variant="outline"
											size="sm"
											aria-label={`${cancel}: ${plan.name}`}
										>
											{cancel}
										</Button>
										<Confirm id={dialogId} color="danger">
											<Confirm.Form action={routes.account.delete.action.href()}>
												<input type="hidden" name="intent" value="cancel-plan" />
												<input type="hidden" name="planId" value={plan.id} />
												<Confirm.Header>
													<Confirm.Title>{plan.confirm.title}</Confirm.Title>
													<Confirm.Description>{plan.confirm.description}</Confirm.Description>
												</Confirm.Header>
												<Confirm.Footer>
													<Confirm.Cancel>{confirm.cancel}</Confirm.Cancel>
													<Confirm.Action>{confirm.confirm}</Confirm.Action>
												</Confirm.Footer>
											</Confirm.Form>
										</Confirm>
									</SettingsSection.Control>
								) : (
									<SettingsSection.Control>
										<Badge color="neutral" variant="secondary">
											{ended}
										</Badge>
									</SettingsSection.Control>
								)}
							</SettingsSection.Row>
						);
					})}
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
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
		let { blocker, plans, apps, own, submit, cancel } = handle.props;

		return (
			<>
				{blocker && (
					<PageNotice
						color={blocker.failed ? "danger" : "warning"}
						role={blocker.failed ? "alert" : undefined}
						titled
					>
						<Alert.Icon>
							<CircleAlertIcon />
						</Alert.Icon>
						<Alert.Content>
							<Alert.Title>{blocker.title}</Alert.Title>
							<Alert.Description>{blocker.description}</Alert.Description>
						</Alert.Content>
						{blocker.action && (
							<Alert.Action>
								<LinkButton href={blocker.action.href} color="warning" size="sm">
									{blocker.action.label}
								</LinkButton>
							</Alert.Action>
						)}
					</PageNotice>
				)}

				{plans.items.length > 0 && <PaidPlans plans={plans} />}

				<Apps apps={apps} />

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{own.title}</SettingsSection.Title>
						{own.note && <SettingsSection.Description>{own.note}</SettingsSection.Description>}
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
