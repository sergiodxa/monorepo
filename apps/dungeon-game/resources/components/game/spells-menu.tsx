/**
 * The spells the character knows, each beside the button that casts it, with its level, and what the
 * one under the pointer costs and gains next. Picking two of them changes their buttons. The pause opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { KnownSpell, MagicProgress } from "~/app/services/game/magic/progress";
import type { Device } from "~/app/services/play/input";

import { needsChant } from "~/app/services/game/magic/spells";
import { nextText, spellName } from "~/app/services/play/magic-texts";
import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Button, SPELL_ACTIONS } from "./hint";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { SpellFacts, SpellIcon } from "./spell-details";

/** The `intent` of each place, which picks its spell or changes it with the picked one. */
export const MOVE_INTENTS = ["move-spell-1", "move-spell-2", "move-spell-3"] as const;

namespace SpellRow {
	export interface Props {
		t: I18n["t"];
		device: Device;
		slot: number;
		known: KnownSpell | null;
		/** The id of what is told about its spell. */
		describedby: string;
		isPicked: boolean;
	}
}

/** One place: its button, and the spell it casts. A finger has the drawing of the spell on its button. */
function SpellRow(handle: Handle<SpellRow.Props>) {
	return () => {
		let { describedby, device, isPicked, known, slot, t } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={MOVE_INTENTS[slot]}
				autofocus={slot === 0}
				aria-pressed={isPicked ? "true" : "false"}
				aria-describedby={describedby}
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: px(6),
					minBlockSize: `max(${px(22)}, var(--finger, 0px))`,
					margin: "0",
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					background: "none",
					color: "#ffffff",
					textTransform: "inherit",
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", background: INK.row },
					"&[aria-pressed=true]": {
						outline: `${px(1)} solid ${INK.gold}`,
						outlineOffset: px(-1),
					},
				})}
			>
				{device === "touch" ? null : (
					<span mix={css({ flex: "none", inlineSize: px(16) })}>
						<Button action={SPELL_ACTIONS[slot]!} device={device} stick="" />
					</span>
				)}
				{known === null ? (
					<span mix={css({ color: INK.faint })}>{t("magic.empty")}</span>
				) : (
					<>
						<SpellIcon spell={known.spell} />
						<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(8) })}>
							{spellName(t, known.spell)}
							<span mix={css({ color: INK.gold })}>{t("magic.level", { level: known.level })}</span>
						</span>
					</>
				)}
			</button>
		);
	};
}

namespace SpellsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		device: Device;
		magic: MagicProgress;
		/** The place told about, and the one picked to change its button. */
		places?: { shown: number; picked: number | null };
		/** Whether this floor still lets a spell treat a wound; null where there are no floors. */
		mends?: boolean | null;
	}
}

/**
 * Shows the three places, and under them what there is to know of the spell the pointer is on. All of it
 * takes the room of the longest one, so the window keeps its size as the pointer moves.
 */
export function SpellsMenu(handle: Handle<SpellsMenu.Props>) {
	return () => {
		let {
			device,
			id,
			magic,
			mends = null,
			places: { picked, shown } = { picked: null, shown: 0 },
			t,
		} = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(270) })}>
						<Heading id={`${id}-title`}>{t("magic.title")}</Heading>
						<p id={`${id}-note`} mix={css({ margin: `${px(3)} 0 ${px(4)}`, color: INK.quiet })}>
							{t(picked === null ? "magic.move" : "magic.moveTo")}
						</p>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								{magic.slots.map((known, slot) => (
									<SpellRow
										key={slot}
										t={t}
										device={device}
										slot={slot}
										known={known}
										describedby={`${id}-about-${slot}`}
										isPicked={picked === slot}
									/>
								))}
							</Menu>
						</div>
						<div mix={css({ display: "grid", margin: `${px(4)} 0 ${px(5)}` })}>
							{magic.slots.map((known, slot) => (
								<div
									key={slot}
									id={`${id}-about-${slot}`}
									style={{ visibility: slot === shown ? "visible" : "hidden" }}
									mix={css({ display: "grid", gridArea: "1 / 1", alignContent: "start" })}
								>
									{known === null ? null : (
										<>
											<SpellFacts t={t} spell={known.spell} level={known.level} />
											<span mix={css({ color: INK.quiet })}>{nextText(t, known)}</span>
											{known.spell === "healing" && mends !== null ? (
												<span mix={css({ color: mends ? "#ffffff" : INK.faint })}>
													{t(mends ? "magic.mends.ready" : "magic.mends.used")}
												</span>
											) : null}
											{needsChant(known.spell) ? (
												<span mix={css({ color: INK.gold })}>{t("magic.chant")}</span>
											) : null}
										</>
									)}
								</div>
							))}
						</div>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								<Choice closes={id}>{t("magic.back")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
