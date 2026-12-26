/**
 * What an altar of the church shows: who the god is, what they help with, and whether to choose them.
 * The choice lasts the whole playthrough, so the pointer opens on the answer that leaves it for later.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GodId } from "~/app/services/game/types";

import { isOfMagic } from "~/app/services/game/gifts";
import { GOD_ATTRIBUTES, hardStartOf } from "~/app/services/game/gods";
import { atMost, SIDEWAYS } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace Gift {
	export interface Props {
		name: string;
		children: string;
	}
}

/** One of the things a god gives. */
function Gift(handle: Handle<Gift.Props>) {
	return () => (
		<div>
			<dt mix={css({ color: INK.quiet })}>{handle.props.name}</dt>
			<dd mix={css({ margin: "0" })}>{handle.props.children}</dd>
		</div>
	);
}

namespace GodMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The god of the altar. */
		god: GodId;
		/** The god already chosen, which leaves nothing to choose; null before that. */
		chosen: GodId | null;
	}
}

/** Shows the god. The page answers the `choose` intent, and any other choice only leaves the altar. */
export function GodMenu(handle: Handle<GodMenu.Props>) {
	return () => {
		let { chosen, god, id, t } = handle.props;
		let hard = chosen === null ? hardStartOf(god) : null;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div
						mix={css({
							inlineSize: atMost(236),
							[SIDEWAYS]: { inlineSize: atMost(360), "--columns": "1fr 1fr" },
						})}
					>
						<Heading id={`${id}-title`}>{t(`gods.${god}.name`)}</Heading>
						<div id={`${id}-about`}>
							<p mix={css({ margin: `${px(2)} 0 ${px(6)}` })}>{t(`gods.${god}.who`)}</p>
							<dl mix={css({ display: "grid", gap: px(5), margin: "0" })}>
								<Gift name={t("gods.grows")}>{t(`attributes.${GOD_ATTRIBUTES[god]}`)}</Gift>
								<Gift name={t("gods.blessing")}>{t(`gods.${god}.blessing`)}</Gift>
								{isOfMagic(god) ? <Gift name={t("gods.magic")}>{t("gods.books")}</Gift> : null}
							</dl>
							{hard === null ? null : (
								<p mix={css({ margin: `${px(8)} 0 0` })}>{t(`gods.hard.${hard}`)}</p>
							)}
							<p mix={css({ margin: `${px(8)} 0 ${px(6)}`, color: INK.gold })}>
								{chosen === null
									? t("gods.forever")
									: t("gods.chosen", { god: t(`gods.${chosen}.name`) })}
							</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t(chosen === null ? "gods.later" : "gods.back")}
							</Choice>
							{chosen === null ? (
								<Choice intent="choose">{t("gods.choose", { god: t(`gods.${god}.name`) })}</Choice>
							) : null}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
