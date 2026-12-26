/**
 * The spells the character knows, each beside the button that casts it, with its level, what it costs
 * and what it gains next. The pause opens it once any spell is known.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { MagicProgress } from "~/app/services/game/magic/progress";
import type { Device } from "~/app/services/play/input";

import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { nextText } from "~/app/services/play/magic-texts";
import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Button, SPELL_ACTIONS } from "./hint";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { SpellCard, SpellFacts } from "./spell-details";

namespace SpellsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		device: Device;
		magic: MagicProgress;
		/** The points of the character's full bar of mana. */
		bar: number;
		/** Whether this floor still lets a spell treat a wound; null where there are no floors. */
		mends?: boolean | null;
	}
}

/** Shows the three places. The buttons on a screen have the drawing of their spell, so they need no name. */
export function SpellsMenu(handle: Handle<SpellsMenu.Props>) {
	return () => {
		let { bar, device, id, magic, mends = null, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(270) })}>
						<Heading id={`${id}-title`}>{t("magic.title")}</Heading>
						<p mix={css({ margin: `${px(4)} 0 0`, color: INK.quiet })}>{t("magic.training")}</p>
						<ol
							mix={css({
								display: "grid",
								gap: px(8),
								margin: `${px(6)} 0 ${px(7)}`,
								padding: "0",
								listStyle: "none",
							})}
						>
							{magic.slots.map((known, slot) => (
								<li key={slot} mix={css({ display: "flex", gap: px(6) })}>
									{device === "touch" ? null : (
										<span mix={css({ flex: "none", inlineSize: px(16) })}>
											<Button action={SPELL_ACTIONS[slot]!} device={device} stick="" />
										</span>
									)}
									{known === null ? (
										<span mix={css({ color: INK.faint })}>{t("magic.empty")}</span>
									) : (
										<SpellCard t={t} spell={known.spell} level={known.level}>
											<SpellFacts t={t} spell={known.spell} level={known.level} bar={bar} />
											<span mix={css({ color: INK.quiet })}>{nextText(t, known)}</span>
											{known.spell === "healing" && mends !== null ? (
												<span mix={css({ color: mends ? "#ffffff" : INK.faint })}>
													{t(mends ? "magic.mends.ready" : "magic.mends.used")}
												</span>
											) : null}
											{SPELLBOOK[known.spell].rank === "superior" ? (
												<span mix={css({ color: INK.gold })}>{t("magic.chant")}</span>
											) : null}
										</SpellCard>
									)}
								</li>
							))}
						</ol>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								<Choice closes={id} autofocus>
									{t("magic.back")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
