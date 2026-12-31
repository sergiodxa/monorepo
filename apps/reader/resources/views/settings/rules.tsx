/**
 * The reader's filters: every rule they wrote read back as a sentence, the form that writes
 * another, and what the one they are still typing would have caught.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { flex, flexWrap, gap, grow, items, vstack } from "@sdxc/u/layout";
import { divide } from "@sdxc/u/overflow";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Alert, Button, Description, Input, Select, Text } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { UserStore } from "~/app/models/user-store";
import type { SectionNote as SectionNoteView } from "~/resources/views/settings/section-note";
import type { Timeline as TimelineView } from "~/resources/views/timeline";

import { exactDate, timelineCopy } from "~/app/http/controllers/timeline-entries";
import {
	RULE_ACTION_FIELD,
	RULE_FEED_FIELD,
	RULE_PART_FIELD,
	RULE_VALUE_FIELD,
} from "~/app/http/fields";
import { RULE_ACTIONS, RULE_FIELDS, RULE_VALUE_LENGTH } from "~/database/schema";
import SectionNote from "~/resources/views/settings/section-note";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** Ties the text field to the label naming it. */
const VALUE_ID = "rule-value";

/** Ties the part-of-post picker to the label naming it. */
const FIELD_ID = "rule-field";

/** Ties the action picker to the label naming it. */
const ACTION_ID = "rule-action";

/** Ties the scope picker to the label naming it. */
const FEED_ID = "rule-feed";

/**
 * One rule read back as the sentence it is, in the reader's own language, with the feed it
 * is scoped to named rather than spelled as an id.
 *
 * @param intl - The request's dictionary.
 * @param rule - The rule being read back.
 * @param feeds - The reader's subscriptions, for naming the one a rule is scoped to.
 */
function sentenceFor(
	intl: I18n,
	rule: UserStore.Rule,
	feeds: readonly UserStore.FeedSummary[],
): { sentence: string; scope: string } {
	let sentence = intl.t("rules.sentence", {
		field: intl.t(`rules.fields.${rule.field}`),
		value: rule.value,
		action: intl.t(`rules.actions.${rule.action}`),
	});

	let feed = feeds.find((followed) => followed.id === rule.feedId);

	let scope =
		rule.feedId === null || feed === undefined
			? intl.t("rules.scope.all")
			: intl.t("rules.scope.feed", { feed: feed.title });

	return { sentence, scope };
}

export namespace RulesPage {
	export interface Props {
		intl: I18n;
		locale: string;
		/** Every rule the reader has written. */
		held: UserStore.Rule[];
		/** The subscriptions a rule can be scoped to. */
		feeds: UserStore.FeedSummary[];
		/** Whether the reader's plan lets them write rules. */
		entitled: boolean;
		/** Whether whoever is here may write and delete rules. */
		changesFilters: boolean;
		/** Whether whoever is here may do to posts what a previewed rule would. */
		changesPosts: boolean;
		/** What the last action did, or `null` for an ordinary visit. */
		note: SectionNoteView.Note | null;
		/** The rule still being typed, which the form is filled with. */
		candidate: UserStore.RuleDraft | null;
		/** What that rule would have caught, or `null` for a page previewing nothing. */
		preview: UserStore.RulePreview | null;
		/** The posts the preview caught, as rows. */
		entries: TimelineView.Entry[];
		/** Whether a previewed post carries the mark that keeps it, which goes with saving. */
		saving: boolean;
		/** The page a row's forms return to, which is the page being rendered. */
		returnTo: string;
	}
}

/** Renders the rules, the form and the preview, in that order. */
export default function RulesPage(handle: Handle<RulesPage.Props>) {
	return () => {
		let {
			candidate,
			changesFilters,
			changesPosts,
			entitled,
			entries,
			feeds,
			held,
			intl,
			locale,
			note,
			preview,
			returnTo,
			saving,
		} = handle.props;

		return (
			<>
				<section mix={[vstack({ gap: 3, align: "stretch" })]}>
					<Description>{intl.t("rules.description")}</Description>
					<Text mix={[text("xs"), fg("neutral.muted")]}>{intl.t("rules.summaryCaveat")}</Text>

					{!entitled && (
						<Alert color="warning">
							<Alert.Content>
								<Alert.Description>{intl.t("rules.notEntitled")}</Alert.Description>
							</Alert.Content>
						</Alert>
					)}
				</section>

				{/**
				 * The rules themselves, each read back as the sentence it is, with the two numbers
				 * that say whether it is doing anything. A rule that has never matched is the most
				 * common real failure, so it says so rather than printing a zero.
				 */}
				<SettingsSection id="filters" save="instant">
					<SettingsSection.Header>
						<SettingsSection.Title>{intl.t("rules.yours")}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<SectionNote note={note} />

						{held.length === 0 && (
							<div mix={[p(4)]}>
								<Text mix={[text("sm"), fg("neutral.muted")]}>{intl.t("rules.empty")}</Text>
							</div>
						)}

						{held.map((rule) => {
							let read = sentenceFor(intl, rule, feeds);
							let matched =
								rule.matches === 0
									? intl.t("rules.neverMatched")
									: intl.t("rules.matched", { count: rule.matches });
							let last =
								rule.lastMatchedAt === null
									? null
									: intl.t("rules.lastMatched", {
											date: exactDate(rule.lastMatchedAt, locale),
										});

							return (
								<SettingsSection.Row key={rule.id} layout="inline-switch">
									<SettingsSection.Label>{read.sentence}</SettingsSection.Label>
									<SettingsSection.Help>
										{[read.scope, matched, last].filter((part) => part !== null).join(" · ")}
									</SettingsSection.Help>
									<SettingsSection.Control>
										{changesFilters && (
											<form method="post" action={routes.rule.delete.href({ ruleId: rule.id })}>
												{/** A browser form sends `GET` and `POST`, so the verb travels in the body. */}
												<input type="hidden" name="_method" value="DELETE" />

												<Button type="submit" size="sm" color="neutral" variant="outline">
													{intl.t("rules.form.delete")}
												</Button>
											</form>
										)}
									</SettingsSection.Control>
								</SettingsSection.Row>
							);
						})}
					</SettingsSection.Card>
				</SettingsSection>

				{/**
				 * One form, used twice: `GET` previews the candidate against the newest posts and
				 * `POST` writes it. Both carry the same four fields, so what a reader entries is
				 * exactly what they save, and the card's footer holds both buttons.
				 */}
				{changesFilters && (
					<SettingsSection id="add-filter" save="instant">
						<SettingsSection.Header>
							<SettingsSection.Title>{intl.t("rules.form.legend")}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<form
								method="get"
								action={routes.rules.index.href()}
								mix={[vstack({ gap: 0, align: "stretch" }), divide("block", "neutral")]}
							>
								<SettingsSection.Row>
									<SettingsSection.Label for={FIELD_ID}>
										{intl.t("rules.fields.legend")}
									</SettingsSection.Label>
									<SettingsSection.Control>
										<Select id={FIELD_ID} name={RULE_PART_FIELD}>
											{RULE_FIELDS.map((offered) => (
												<Select.Option
													key={offered}
													value={offered}
													selected={candidate?.field === offered}
												>
													{intl.t(`rules.fields.${offered}`)}
												</Select.Option>
											))}
										</Select>
									</SettingsSection.Control>
								</SettingsSection.Row>

								<SettingsSection.Row>
									<SettingsSection.Label for={VALUE_ID}>
										{intl.t("rules.form.value")}
									</SettingsSection.Label>
									<SettingsSection.Control>
										<Input
											id={VALUE_ID}
											name={RULE_VALUE_FIELD}
											required
											maxLength={RULE_VALUE_LENGTH}
											value={candidate?.value ?? ""}
											placeholder={intl.t("rules.form.valuePlaceholder")}
										/>
									</SettingsSection.Control>
								</SettingsSection.Row>

								<SettingsSection.Row>
									<SettingsSection.Label for={ACTION_ID}>
										{intl.t("rules.actions.legend")}
									</SettingsSection.Label>
									<SettingsSection.Control>
										<Select id={ACTION_ID} name={RULE_ACTION_FIELD}>
											{RULE_ACTIONS.map((offered) => (
												<Select.Option
													key={offered}
													value={offered}
													selected={candidate?.action === offered}
												>
													{intl.t(`rules.actions.${offered}`)}
												</Select.Option>
											))}
										</Select>
									</SettingsSection.Control>
								</SettingsSection.Row>

								<SettingsSection.Row>
									<SettingsSection.Label for={FEED_ID}>
										{intl.t("rules.form.feed")}
									</SettingsSection.Label>
									<SettingsSection.Control>
										<Select id={FEED_ID} name={RULE_FEED_FIELD}>
											<Select.Option value="" selected={candidate?.feedId == null}>
												{intl.t("rules.form.allFeeds")}
											</Select.Option>

											{feeds.map((feed) => (
												<Select.Option
													key={feed.id}
													value={feed.id}
													selected={candidate?.feedId === feed.id}
												>
													{feed.title}
												</Select.Option>
											))}
										</Select>
									</SettingsSection.Control>
								</SettingsSection.Row>

								<div
									mix={[
										flex(),
										flexWrap("wrap"),
										gap(3),
										items("center"),
										p(3, 4),
										bg("neutral.bg-tint"),
									]}
								>
									{/**
									 * First in the form, so Enter in the text field previews the candidate.
									 */}
									<Button type="submit" size="sm" color="neutral" variant="outline">
										{intl.t("rules.preview.submit")}
									</Button>

									{/**
									 * The same fields, sent to this page's own `POST` rather than to its `GET`,
									 * which is what makes previewing and saving one form with two buttons.
									 */}
									<Button
										type="submit"
										color="brand"
										size="sm"
										formMethod="post"
										formAction={routes.rules.action.href()}
									>
										{intl.t("rules.form.submit")}
									</Button>
								</div>
							</form>
						</SettingsSection.Card>
					</SettingsSection>
				)}

				{/**
				 * What the candidate would have caught, read-only: a list of posts the reader can
				 * still see, which is also the answer to "why is this rule not working".
				 */}
				{preview !== null && preview.ok && (
					<section mix={[vstack({ gap: 3, align: "stretch" })]}>
						{/** Level 2, since the layout's own page heading is the document's only `h1`. */}
						<h2 mix={[m(0), text("base"), weight("semibold"), fg("neutral.emphasis")]}>
							{intl.t("rules.preview.legend")}
						</h2>

						{preview.matched === 0 ? (
							<Text mix={[text("sm")]}>
								{intl.t("rules.preview.none", { scanned: preview.scanned })}
							</Text>
						) : (
							<Text mix={[text("sm")]}>
								{intl.t("rules.preview.result", {
									count: preview.matched,
									scanned: preview.scanned,
								})}
							</Text>
						)}

						{/**
						 * A term every post of a feed carries leaves the subscription synchronizing into
						 * an empty timeline, and no freshness check ever calls it stale, so it is said
						 * here while the reader is still looking at what it would do.
						 */}
						{preview.scanned > 0 && preview.matched === preview.scanned && (
							<Alert color="warning">
								<Alert.Content>
									<Alert.Description>{intl.t("rules.preview.everything")}</Alert.Description>
								</Alert.Content>
							</Alert>
						)}

						{preview.matched > 0 && candidate !== null && changesFilters && changesPosts && (
							<form
								method="post"
								action={routes.rule.apply.href()}
								mix={[flex(), gap(2), items("center"), grow()]}
							>
								<input type="hidden" name={RULE_PART_FIELD} value={candidate.field} />
								<input type="hidden" name={RULE_VALUE_FIELD} value={candidate.value} />
								<input type="hidden" name={RULE_ACTION_FIELD} value={candidate.action} />
								<input type="hidden" name={RULE_FEED_FIELD} value={candidate.feedId ?? ""} />

								<Button type="submit" color="neutral" variant="outline">
									{intl.t("rules.preview.apply", { count: preview.matched })}
								</Button>
							</form>
						)}

						{entries.length > 0 && (
							<Timeline
								entries={entries}
								copy={timelineCopy(intl)}
								saving={saving}
								returnTo={returnTo}
								cursors={{ next: null, prev: null }}
							/>
						)}
					</section>
				)}
			</>
		);
	};
}
