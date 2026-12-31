/**
 * The team's API keys: what each one may do, when it was last used and when it expires. A key that was
 * just created shows once, whole, above the list, since the app keeps only its first characters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { IntlProvider } from "@sdxc/i18n/ui";
import { PlusIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { is, maxIs, mbe, minIs } from "@sdxc/u/size";
import { font, wordBreak } from "@sdxc/u/typography";
import { Alert, Badge, Button, Confirm, LinkButton } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { SelectApiKey } from "~/database/schema";

import CopyButton from "~/resources/components/copy-button";
import RecordName from "~/resources/components/record-name";
import { hugWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** A key as it is shown the one time it can be read whole. */
export interface NewApiKey {
	name: string;
	key: string;
}

export namespace ApiKeyListView {
	export interface Props {
		/** Every API key of the team, in the order to list them. */
		apiKeys: SelectApiKey[];
		/** The key created on the way here, shown this once with a button that copies it. */
		newApiKey?: NewApiKey;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment that decides whether a key expired and its times read relative to. */
		now: number;
	}
}

/** Renders the new key when there is one, over the keys or what keys are for. */
export default function ApiKeyListView(handle: Handle<ApiKeyListView.Props>) {
	return () => {
		let { apiKeys, newApiKey, team, intl, locale, now } = handle.props;
		let { t } = intl;
		let newKeyHref = routes.app.team.apiKeys.new.href({ team: team.slug });

		return (
			<>
				{newApiKey && (
					<Alert color="success" mix={[mbe(6)]}>
						<Alert.Content>
							<Alert.Title>{t("page.apiKeys.newKey.title", { name: newApiKey.name })}</Alert.Title>
							<Alert.Description>{t("page.apiKeys.newKey.description")}</Alert.Description>
							<div mix={[hstack({ gap: 3, align: "center" })]}>
								<code mix={[font("mono"), wordBreak("break-all")]}>{newApiKey.key}</code>
								<IntlProvider intl={intl}>
									<CopyButton value={newApiKey.key} label={t("page.apiKeys.newKey.copyLabel")} />
								</IntlProvider>
							</div>
						</Alert.Content>
					</Alert>
				)}

				{apiKeys.length === 0 ? (
					<Empty kind="first-run">
						<Empty.Title>{t("page.apiKeys.empty.title")}</Empty.Title>
						<Empty.Description>{t("page.apiKeys.empty.description")}</Empty.Description>
						<Empty.Action>
							<LinkButton href={newKeyHref}>
								<PlusIcon size={16} strokeWidth={1.5} />
								{t("page.apiKeys.empty.cta")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<Table aria-label={t("page.apiKeys.table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{t("page.apiKeys.table.columns.name")}</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>
										{t("page.apiKeys.table.columns.expires")}
									</Table.Column>
									<Table.Column>{t("page.apiKeys.table.columns.prefix")}</Table.Column>
									<Table.Column>{t("page.apiKeys.table.columns.scopes")}</Table.Column>
									<Table.Column>{t("page.apiKeys.list.created")}</Table.Column>
									<Table.Column>{t("page.apiKeys.table.columns.lastUsed")}</Table.Column>
									<Table.ActionsColumn label={t("page.apiKeys.table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{apiKeys.map((apiKey) => {
									let isExpired = apiKey.expires_at !== null && apiKey.expires_at < now;
									let deleteDialogId = `delete-api-key-${apiKey.id}`;

									return (
										<Table.Row key={apiKey.id}>
											<Table.Cell mix={[fg("neutral.emphasis"), minIs("9rem")]}>
												<RecordName text={apiKey.name} />
											</Table.Cell>
											{apiKey.expires_at ? (
												<Table.DateCell
													date={apiKey.expires_at}
													now={now}
													locale={locale}
													local
													mix={[isExpired ? fg("danger") : undefined, hugWhenNarrow()]}
												/>
											) : (
												<Table.Cell mix={[fg("neutral.muted"), hugWhenNarrow()]}>
													{t("page.apiKeys.table.expires.never")}
												</Table.Cell>
											)}
											<Table.IdCell value={apiKey.key_prefix} />
											<Table.Cell>
												<div
													mix={[hstack({ gap: 1 }), flexWrap(), is("max-content"), maxIs("20rem")]}
												>
													{apiKey.scopes.map((scope) => (
														<Badge key={scope} color="neutral" variant="outline">
															{scope}
														</Badge>
													))}
												</div>
											</Table.Cell>
											<Table.DateCell date={apiKey.created_at} now={now} locale={locale} local />
											{apiKey.last_used_at ? (
												<Table.DateCell
													date={apiKey.last_used_at}
													now={now}
													locale={locale}
													local
												/>
											) : (
												<Table.Cell mix={[fg("neutral.muted")]}>
													{t("page.apiKeys.table.lastUsed.never")}
												</Table.Cell>
											)}
											<Table.Actions>
												<Button
													type="button"
													size="sm"
													variant="ghost"
													color="danger"
													commandfor={deleteDialogId}
													command="show-modal"
												>
													{t("page.apiKeys.table.actions.delete")}
												</Button>
												<Confirm id={deleteDialogId}>
													<Confirm.Form
														action={routes.teamAdminActions.apiKey.delete.href({
															team: team.slug,
														})}
													>
														<input type="hidden" name="_method" value="DELETE" />
														<input type="hidden" name="api_key_id" value={apiKey.id} />
														<Confirm.Header>
															<Confirm.Title>
																{t("app.confirm.deleteApiKey.title", { name: apiKey.name })}
															</Confirm.Title>
															<Confirm.Description>
																{t("app.confirm.deleteApiKey.description")}
															</Confirm.Description>
														</Confirm.Header>
														<Confirm.Footer>
															<Confirm.Cancel>
																{t("page.apiKeys.form.actions.cancel")}
															</Confirm.Cancel>
															<Confirm.Action>
																{t("page.apiKeys.table.actions.delete")}
															</Confirm.Action>
														</Confirm.Footer>
													</Confirm.Form>
												</Confirm>
											</Table.Actions>
										</Table.Row>
									);
								})}
							</Table.Body>
						</Table>
					</Table.Container>
				)}
			</>
		);
	};
}
