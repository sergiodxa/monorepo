/**
 * What a grimoire shows: the spell it teaches with everything it gains, and learning it. With the three
 * places taken it offers to forget one first, and nothing is lost without a second answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { MagicProgress } from "~/app/services/game/magic/progress";
import type { SpellId } from "~/app/services/game/magic/spells";

import { knownSpell } from "~/app/services/game/magic/progress";
import { needsChant } from "~/app/services/game/magic/spells";
import { spellName } from "~/app/services/play/magic-texts";
import { atMost, SIDEWAYS } from "~/app/services/play/page";

import { GameDialog, Question } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { SpellCard, SpellEffects, SpellFacts } from "./spell-details";

/** What each answer about forgetting says to the page, in the order of the places. */
export const FORGET_INTENTS = ["forget-1", "forget-2", "forget-3"] as const;

/** What stands between the character and a spell. */
type Standing = "free" | "known" | "full";

/** Whether a spell can be learned now, and what keeps it from being so. */
function standingOf(magic: MagicProgress, spell: SpellId): Standing {
	if (knownSpell(magic, spell) !== null) return "known";
	return magic.slots.includes(null) ? "free" : "full";
}

namespace GrimoireMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The spell it teaches. */
		spell: SpellId;
		magic: MagicProgress;
		/** Whether the book is in the library, which can give it back to the bag. */
		isShelved?: boolean;
	}
}

/**
 * Shows the spell. The page answers the `learn` intent, one for each place that is forgotten and
 * `take-book` for one of the library; any other choice closes the book, which stays where it was.
 */
export function GrimoireMenu(handle: Handle<GrimoireMenu.Props>) {
	return () => {
		let { id, isShelved = false, magic, spell, t } = handle.props;
		let name = spellName(t, spell);
		let standing = standingOf(magic, spell);
		let known = magic.slots.flatMap((slot, index) => (slot === null ? [] : [{ ...slot, index }]));
		let forgetting = standing === "full" ? known : [];
		return (
			<>
				<GameDialog
					id={id}
					labelledby={`${id}-title`}
					describedby={standing === "free" ? `${id}-about` : `${id}-about ${id}-standing`}
				>
					<Panel>
						<div
							mix={css({
								inlineSize: atMost(250),
								[SIDEWAYS]: {
									display: "grid",
									gridTemplateColumns: "minmax(0, 1fr) max-content",
									columnGap: px(14),
									inlineSize: atMost(420),
								},
							})}
						>
							<div>
								<Heading id={`${id}-title`}>{t("magic.grimoire")}</Heading>
								<div
									id={`${id}-about`}
									mix={css({ display: "grid", gap: px(5), marginBlockStart: px(5) })}
								>
									<SpellCard t={t} spell={spell}>
										<SpellFacts t={t} spell={spell} level={1} />
									</SpellCard>
									<p mix={css({ margin: "0" })}>
										{t(`magic.spells.${spell}.about`)}
										{needsChant(spell) ? ` ${t("magic.chant")}` : null}
									</p>
									<SpellEffects t={t} spell={spell} />
								</div>
							</div>
							<div
								mix={css({
									marginBlockStart: px(6),
									[SIDEWAYS]: { alignSelf: "center", margin: "0" },
								})}
							>
								{standing === "free" ? null : (
									<p
										id={`${id}-standing`}
										mix={css({
											margin: `${px(-1)} 0 ${px(6)}`,
											contain: "inline-size",
											color: INK.gold,
										})}
									>
										{t(`magic.${standing}`, { spell: name })}
									</p>
								)}
								<div mix={css({ marginInline: px(-4) })}>
									<Menu>
										<Choice intent="close-book" autofocus>
											{t("magic.back")}
										</Choice>
										{standing === "free" ? (
											<Choice intent="learn">{t("magic.learn", { spell: name })}</Choice>
										) : null}
										{forgetting.map(({ index, level, spell: old }) => (
											<Choice key={old} opens={`${id}-${FORGET_INTENTS[index]!}`}>
												{t("magic.forget", { spell: spellName(t, old), level })}
											</Choice>
										))}
										{isShelved ? (
											<Choice intent="take-book">{t("belongings.library.take")}</Choice>
										) : null}
									</Menu>
								</div>
							</div>
						</div>
					</Panel>
				</GameDialog>
				{forgetting.map(({ index, spell: old }) => (
					<Question
						key={old}
						id={`${id}-${FORGET_INTENTS[index]!}`}
						title={t("magic.forgetTitle", { spell: spellName(t, old) })}
						note={t("magic.forgetNote")}
						cancel={t("magic.back")}
						confirm={t("magic.forgetConfirm", { spell: name })}
						intent={FORGET_INTENTS[index]!}
					/>
				))}
			</>
		);
	};
}
