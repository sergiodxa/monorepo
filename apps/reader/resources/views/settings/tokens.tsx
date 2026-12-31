/**
 * The reader's tokens for an agent: the address one connects to, every token minted and what
 * became of it, and the form that mints another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Alert, Button, Input, LinkButton, Select, Text } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { UserStore } from "~/app/models/user-store";
import type { SectionNote as SectionNoteView } from "~/resources/views/settings/section-note";

import { exactDate, shortDate } from "~/app/http/controllers/timeline-entries";
import { TOKEN_NAME_FIELD, TOKEN_SCOPE_FIELD } from "~/app/http/fields";
import { AGENT_SCOPES } from "~/database/schema";
import { SETTINGS_ANCHORS, SettingsCode, SettingsNote } from "~/resources/components/settings-area";
import SectionNote from "~/resources/views/settings/section-note";
import routes from "~/routes/web";

/** The longest name the form accepts, matching what the token row will hold. */
const TOKEN_NAME_MAX = 80;

/** Ties the name box to the label naming it. */
const NAME_ID = "settings-token-name";

/** Ties the scope picker to its own label, beside the name. */
const SCOPE_ID = "settings-token-scope";

/** The anchor of the form that mints a token, which the agent page's button jumps to. */
export const NEW_TOKEN_ANCHOR = "new-token";

/**
 * Whether a token still answers, which is what decides how its row reads.
 *
 * @param token - The token as the RPC boundary reported it.
 * @param now - Epoch milliseconds the row is drawn at.
 */
function isLive(token: UserStore.AgentToken, now: number): boolean {
	return token.revokedAt === null && token.expiresAt > now;
}

/**
 * What one token's row says about its state, which is the one sentence a reader decides to
 * revoke from.
 *
 * @param ctx - The request being answered, read for its dictionary and locale.
 * @param token - The token the row is drawn for.
 * @param now - Epoch milliseconds the row is drawn at.
 */
function stateOf(intl: I18n, locale: string, token: UserStore.AgentToken, now: number): string {
	if (token.revokedAt !== null) {
		return intl.t("agent.tokens.state.revoked", {
			date: shortDate(token.revokedAt, locale, now),
		});
	}

	if (token.expiresAt <= now) {
		return intl.t("agent.tokens.state.expired", {
			date: shortDate(token.expiresAt, locale, now),
		});
	}

	if (token.lastUsedAt === null) return intl.t("agent.tokens.state.never");

	return intl.t("agent.tokens.state.used", {
		date: shortDate(token.lastUsedAt, locale, now),
	});
}

export namespace TokensSection {
	export interface Props {
		intl: I18n;
		locale: string;
		/** The moment the page is rendered at, which every state is read against. */
		now: number;
		/** Every token minted, newest first. */
		tokens: UserStore.AgentToken[];
		/** Whether the reader's plan lets an agent connect. */
		entitled: boolean;
		/** The address an agent connects to. */
		endpoint: string;
		/** What the last token action did, or `null` for an ordinary visit. */
		note: SectionNoteView.Note | null;
	}
}

/**
 * Renders the tokens a reader holds and, where their plan carries agents, the form for one
 * more. A plan that lapsed keeps the list, so what was connected can still be revoked.
 */
export default function TokensSection(handle: Handle<TokensSection.Props>) {
	return () => {
		let { endpoint, entitled, intl, locale, note, now, tokens } = handle.props;

		return (
			<>
				<SettingsSection id={SETTINGS_ANCHORS.agents} save="instant">
					<SettingsSection.Header>
						<SettingsSection.Title>{intl.t("agent.legend")}</SettingsSection.Title>
						<SettingsSection.Description>{intl.t("agent.description")}</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<SectionNote note={note} />

						{!entitled && (
							<SettingsNote color="warning">
								<Alert.Description>{intl.t("agent.locked")}</Alert.Description>
							</SettingsNote>
						)}

						{entitled && (
							<SettingsSection.Row layout="stacked">
								<SettingsSection.Label>{intl.t("agent.address")}</SettingsSection.Label>
								<SettingsSection.Control>
									<div mix={[vstack({ gap: 2, align: "start" })]}>
										<SettingsCode>{endpoint}</SettingsCode>
										<LinkButton
											href={routes.mcp.index.href()}
											color="neutral"
											variant="outline"
											size="sm"
										>
											{intl.t("agent.connect")}
										</LinkButton>
									</div>
								</SettingsSection.Control>
							</SettingsSection.Row>
						)}

						{tokens.length === 0 ? (
							<div mix={[p(4)]}>
								<Text mix={[text("sm"), fg("neutral.muted")]}>{intl.t("agent.tokens.none")}</Text>
							</div>
						) : (
							tokens.map((token) => (
								<SettingsSection.Row key={token.id} layout="inline-switch">
									<SettingsSection.Label>{token.name}</SettingsSection.Label>
									<SettingsSection.Help>
										{[
											intl.t(`agent.scopes.${token.scope}`),
											stateOf(intl, locale, token, now),
											isLive(token, now)
												? intl.t("agent.tokens.expires", {
														date: exactDate(token.expiresAt, locale),
													})
												: null,
										]
											.filter((part) => part !== null)
											.join(" · ")}
									</SettingsSection.Help>
									<SettingsSection.Control>
										{isLive(token, now) && (
											/**
											 * A method override rather than a `DELETE` a form cannot send, which is how
											 * every other revocation on this app's surface reaches its route.
											 */
											<form method="post" action={routes.tokens.revoke.href({ tokenId: token.id })}>
												<input type="hidden" name="_method" value="DELETE" />

												<Button type="submit" size="sm" color="neutral" variant="outline">
													{intl.t("agent.tokens.revoke")}
												</Button>
											</form>
										)}
									</SettingsSection.Control>
								</SettingsSection.Row>
							))
						)}
					</SettingsSection.Card>
				</SettingsSection>

				{entitled && (
					<SettingsSection id={NEW_TOKEN_ANCHOR} save="explicit">
						<SettingsSection.Header>
							<SettingsSection.Title>{intl.t("agent.mint.legend")}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Form action={routes.tokens.create.href()}>
							<SettingsSection.Row>
								<SettingsSection.Label for={NAME_ID}>
									{intl.t("agent.mint.name")}
								</SettingsSection.Label>
								<SettingsSection.Control>
									<Input
										id={NAME_ID}
										name={TOKEN_NAME_FIELD}
										required
										maxLength={TOKEN_NAME_MAX}
										placeholder={intl.t("agent.mint.placeholder")}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>

							<SettingsSection.Row>
								<SettingsSection.Label for={SCOPE_ID}>
									{intl.t("agent.mint.scope")}
								</SettingsSection.Label>
								<SettingsSection.Help>{intl.t("agent.mint.scopeHint")}</SettingsSection.Help>
								<SettingsSection.Control>
									<Select id={SCOPE_ID} name={TOKEN_SCOPE_FIELD}>
										{AGENT_SCOPES.map((scope) => (
											<Select.Option key={scope} value={scope} selected={scope === "read"}>
												{intl.t(`agent.scopes.${scope}`)}
											</Select.Option>
										))}
									</Select>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Footer>
								<SettingsSection.Save>{intl.t("agent.mint.submit")}</SettingsSection.Save>
							</SettingsSection.Footer>
						</SettingsSection.Form>
					</SettingsSection>
				)}
			</>
		);
	};
}
