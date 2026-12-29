/**
 * Every spell of the game in a bookcase that is always full, and the window of the book taken from it,
 * where the spell is learned at any level and in any place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { MagicProgress } from "~/app/services/game/magic/progress";
import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type { Device } from "~/app/services/play/input";

import { knownSpell } from "~/app/services/game/magic/progress";
import { SPELL_RANKS, SPELLS } from "~/app/services/game/magic/spells";
import { CHEAT_BRANCH_INTENT, CHEAT_SHELVES_INTENT } from "~/app/services/play/cheat-shelf";
import { spellName } from "~/app/services/play/magic-texts";
import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";

import { Book, Bookshelves, spellsOf } from "./bookshelves";
import { Step, Steps } from "./cheat-buttons";
import { signed, STEPS, Value } from "./cheat-windows";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { SpellCard, SpellEffects, SpellFacts } from "./spell-details";

namespace SpellShelves {
	export interface Props {
		id: string;
		t: I18n["t"];
		magic: MagicProgress;
		branch: SpellElement;
		/** The book the pointer is on, or null while it is on the shelves. */
		spell: SpellId | null;
		device: Device;
	}
}

/** Shows the bookcase, with the level of the spells the character knows. */
export function SpellShelves(handle: Handle<SpellShelves.Props>) {
	return () => {
		let { branch, device, id, magic, spell, t } = handle.props;
		let known = spell === null ? null : knownSpell(magic, spell);
		return (
			<Bookshelves
				id={id}
				t={t}
				title={t("cheats.spells.title")}
				count={t("cheats.spells.count", { count: SPELLS.length })}
				says={t("cheats.spells.says")}
				branch={branch}
				spell={spell}
				device={device}
				intents={{ branch: CHEAT_BRANCH_INTENT, shelves: CHEAT_SHELVES_INTENT }}
				shelfOf={(element) => ({
					isComplete: false,
					label: t("cheats.spells.branch", {
						branch: t(`magic.elements.${element}`),
						count: SPELL_RANKS.length,
					}),
					books: spellsOf(element).map(() => "whole" as const),
				})}
				tally={`${SPELL_RANKS.length}`}
				about={
					spell === null ? null : (
						<>
							<p mix={css({ margin: "0" })}>{t(`magic.spells.${spell}.about`)}</p>
							{known === null ? null : (
								<p mix={css({ margin: "0", color: INK.gold })}>
									{t("cheats.spells.known", { level: known.level })}
								</p>
							)}
						</>
					)
				}
				leave={<Choice intent="back">{t("cheats.spells.leave")}</Choice>}
			>
				{spellsOf(branch).map((one) => {
					let level = knownSpell(magic, one)?.level;
					let name = spellName(t, one);
					let about = level === undefined ? "" : t("cheats.spells.known", { level });
					return (
						<Book
							key={one}
							spell={one}
							look="whole"
							name={name}
							label={`${name}. ${about}`.trim()}
							isKnown={level !== undefined}
						>
							{level === undefined ? null : <span mix={css({ color: INK.gold })}>{level}</span>}
						</Book>
					);
				})}
			</Bookshelves>
		);
	};
}

/** The place the pointer starts on: the one with the spell, or the first with none, or the first of all. */
function placeFor({ slots }: MagicProgress, spell: SpellId): number {
	let own = slots.findIndex((held) => held?.spell === spell);
	return Math.max(0, own === -1 ? slots.indexOf(null) : own);
}

namespace SpellWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		spell: SpellId;
		/** The level it would be learned at. */
		level: number;
		magic: MagicProgress;
	}
}

/** Shows a spell as its grimoire does, at the level picked, and learns it in one of the three places. */
export function SpellWindow(handle: Handle<SpellWindow.Props>) {
	return () => {
		let { id, level, magic, spell, t } = handle.props;
		let known = knownSpell(magic, spell);
		let first = placeFor(magic, spell);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div
						data-grid
						mix={css({
							display: "grid",
							gridTemplateColumns: `minmax(0, 1fr) ${px(140)}`,
							columnGap: px(12),
							inlineSize: atMost(390),
							[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)", inlineSize: atMost(206) },
							[SIDEWAYS]: { inlineSize: atMost(400) },
						})}
					>
						<div>
							<Heading id={`${id}-title`}>{t("cheats.spells.title")}</Heading>
							<div
								id={`${id}-about`}
								mix={css({ display: "grid", gap: px(4), marginBlockStart: px(5) })}
							>
								<SpellCard t={t} spell={spell} level={known?.level}>
									<SpellFacts t={t} spell={spell} level={level} />
								</SpellCard>
								<p mix={css({ margin: "0" })}>{t(`magic.spells.${spell}.about`)}</p>
								<SpellEffects t={t} spell={spell} />
							</div>
						</div>
						<div
							mix={css({
								alignSelf: "start",
								[NARROW]: { marginBlockStart: px(5) },
								[SIDEWAYS]: { position: "sticky", insetBlockStart: "0" },
							})}
						>
							<Value>{t("cheats.spells.level", { level })}</Value>
							<Steps>
								{STEPS.level.map((by) => (
									<Step
										key={by}
										intent={`cheat-spell-by-${by}`}
										label={t(by < 0 ? "cheats.spells.less" : "cheats.spells.more", {
											count: Math.abs(by),
										})}
									>
										{signed(by)}
									</Step>
								))}
							</Steps>
							<p mix={css({ margin: `${px(5)} ${px(4)} ${px(1)}`, color: INK.quiet })}>
								{t("cheats.spells.choose")}
							</p>
							<div mix={css({ "& button": { whiteSpace: "normal" } })}>
								<Menu>
									{magic.slots.map((held, slot) => (
										<Choice key={slot} intent={`cheat-slot-${slot}`} autofocus={slot === first}>
											{held?.spell === spell
												? t("cheats.spells.set", { level })
												: t("cheats.spells.into", {
														slot: slot + 1,
														spell:
															held === null
																? t("cheats.spells.empty")
																: t("cheats.spells.holds", {
																		spell: spellName(t, held.spell),
																		level: held.level,
																	}),
													})}
										</Choice>
									))}
								</Menu>
							</div>
							<div mix={css({ marginBlockStart: px(3) })}>
								<Menu>
									<Choice closes={id}>{t("cheats.spells.leave")}</Choice>
								</Menu>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
