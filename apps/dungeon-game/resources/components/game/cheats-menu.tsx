/**
 * The menu of the cheats, over a paused game, in groups by what they change: the character, their magic,
 * their equipment, the dungeon, and what only changes how the game looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Refusal } from "~/app/services/game/cheats/cheats";
import type { CheatProgress, LastingCheat } from "~/app/services/game/cheats/state";
import type { Tricks } from "~/app/services/play/options";

import { LASTING } from "~/app/services/game/cheats/state";
import { atMost, NARROW } from "~/app/services/play/page";

import { Switch } from "./cheat-buttons";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The buttons that open the cheats with a screen of their own. */
export const CHEAT_OPENERS = { spells: "cheat-spells", forge: "cheat-forge" } as const;

/** The styles of a page with room for two columns of groups instead of three: a tablet held upright. */
const TALL = "@media (width >= 500px) and (height >= 480px) and (max-aspect-ratio: 1/1)";

namespace Group {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** Some of the cheats under what they have in common. */
function Group(handle: Handle<Group.Props>) {
	return () => (
		<section aria-label={handle.props.title} mix={css({ marginBlockStart: px(5) })}>
			<p aria-hidden="true" mix={css({ margin: `0 0 ${px(1)} ${px(4)}`, color: INK.gold })}>
				{handle.props.title}
			</p>
			<Menu>{handle.props.children}</Menu>
		</section>
	);
}

namespace CheatsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		cheats: CheatProgress;
		/** The cheats of the look, as they are on this device. */
		tricks: Tricks;
		/** Why the playthrough takes no cheat now, or only some of them, or null when it takes all. */
		refusal: Refusal | null;
		/** The ids of the windows that open over this one. */
		windows: Readonly<Record<"floor" | "growth" | "god" | "purse", string>>;
	}
}

/** Shows the menu. The page listens to its bubbling `click` events. */
export function CheatsMenu(handle: Handle<CheatsMenu.Props>) {
	return () => {
		let { cheats, id, refusal, t, tricks, windows } = handle.props;
		let isOpen = refusal === null || refusal === "errand";
		let lasting = (cheat: LastingCheat) => (
			<Switch
				key={cheat}
				intent={`cheat-${cheat}`}
				isOn={cheats[cheat]}
				autofocus={cheat === LASTING[0]}
			>
				{t(`cheats.lasting.${cheat}`)}
			</Switch>
		);
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div data-grid mix={css({ maxInlineSize: atMost(400), marginInline: px(-4) })}>
						<div mix={css({ paddingInline: px(4), contain: "inline-size" })}>
							<Heading id={`${id}-title`}>{t("cheats.title")}</Heading>
							{refusal === null ? null : (
								<p mix={css({ margin: `${px(4)} 0 0` })}>{t(`cheats.${refusal}`)}</p>
							)}
						</div>
						<div
							mix={css({
								columnGap: "0",
								display: "grid",
								gridTemplateColumns: isOpen ? "repeat(3, auto)" : "auto",
								justifyContent: "space-between",
								[TALL]: { gridTemplateColumns: isOpen ? "repeat(2, auto)" : "auto" },
								[NARROW]: { gridTemplateColumns: "auto", justifyContent: "stretch" },
							})}
						>
							{isOpen ? (
								<>
									<div>
										<Group title={t("cheats.groups.character")}>
											{lasting("life")}
											{lasting("stamina")}
											<Choice opens={windows.growth}>{t("cheats.growth.title")}</Choice>
											{refusal === null ? (
												<Choice opens={windows.god}>{t("cheats.god.title")}</Choice>
											) : null}
										</Group>
									</div>
									<div>
										<Group title={t("cheats.groups.gear")}>
											{refusal === null ? (
												<Choice intent={CHEAT_OPENERS.forge}>{t("cheats.forge.title")}</Choice>
											) : null}
											<Choice opens={windows.purse}>{t("cheats.purse.title")}</Choice>
										</Group>
										<Group title={t("cheats.groups.dungeon")}>
											{lasting("rare")}
											{lasting("passages")}
											{lasting("mount")}
											{refusal === null ? (
												<Choice opens={windows.floor}>{t("cheats.floor.title")}</Choice>
											) : null}
											<Choice intent="cheat-bestiary">{t("cheats.bestiary")}</Choice>
										</Group>
									</div>
								</>
							) : null}
							<div
								mix={css({
									display: "flex",
									flexDirection: "column",
									justifyContent: "space-between",
								})}
							>
								<div>
									{isOpen ? (
										<Group title={t("cheats.groups.magic")}>
											{lasting("mana")}
											<Choice intent={CHEAT_OPENERS.spells}>{t("cheats.spells.title")}</Choice>
										</Group>
									) : null}
									<Group title={t("cheats.groups.looks")}>
										<Switch intent="trick-heads" isOn={tricks.heads} autofocus={!isOpen}>
											{t("cheats.heads")}
										</Switch>
										<Switch intent="trick-greens" isOn={tricks.greens}>
											{t("cheats.greens")}
										</Switch>
									</Group>
								</div>
								<div mix={css({ marginBlockStart: px(5) })}>
									<Menu>
										<Choice closes={id}>{t("cheats.back")}</Choice>
									</Menu>
								</div>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
