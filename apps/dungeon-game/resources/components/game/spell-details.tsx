/**
 * What the menus say of a spell: its icon with its name, what it is and what it costs, and the
 * effects it gains as it is used.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";

import { SPELLBOOK, statsAt } from "~/app/services/game/magic/spells";
import { effectText, spellName } from "~/app/services/play/magic-texts";
import { BRANCH_EMBLEMS } from "~/resources/art/spells/emblems";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** A number as short as a menu shows it, with one decimal at most. */
function short(value: number): number {
	return Math.round(value * 10) / 10;
}

namespace SpellIcon {
	export interface Props {
		spell: SpellId;
	}
}

/** The icon of a spell in a sunken place, for beside its name. */
export function SpellIcon(handle: Handle<SpellIcon.Props>) {
	return () => {
		let { grid, palette } = SPELL_ICONS[handle.props.spell];
		return (
			<span
				mix={css({
					display: "block",
					flex: "none",
					alignSelf: "start",
					padding: px(2),
					background: INK.well,
					outline: `${px(1)} solid ${INK.seam}`,
				})}
			>
				<PixelIcon grid={grid} palette={palette} />
			</span>
		);
	};
}

namespace BranchEmblem {
	export interface Props {
		branch: SpellElement;
	}
}

/** The emblem of a branch, for beside its name: it makes its line a little taller, so it never covers the letters around it. */
export function BranchEmblem(handle: Handle<BranchEmblem.Props>) {
	return () => {
		let { grid, palette } = BRANCH_EMBLEMS[handle.props.branch];
		return (
			<span mix={css({ flex: "none", marginBlock: px(-1) })}>
				<PixelIcon grid={grid} palette={palette} />
			</span>
		);
	};
}

namespace SpellFacts {
	export interface Props {
		t: I18n["t"];
		spell: SpellId;
		level: number;
	}
}

/** The element and the rank of a spell, and the mana and the wait it takes at a level. */
export function SpellFacts(handle: Handle<SpellFacts.Props>) {
	return () => {
		let { level, spell, t } = handle.props;
		let { element, held, rank } = SPELLBOOK[spell];
		let { cooldown, mana } = statsAt(spell, level);
		return (
			<p
				mix={css({
					display: "flex",
					flexWrap: "wrap",
					columnGap: px(10),
					margin: "0",
					color: INK.quiet,
				})}
			>
				<span mix={css({ display: "flex", alignItems: "center", gap: px(4) })}>
					<BranchEmblem branch={element} />
					{`${t(`magic.elements.${element}`)}, ${t(`magic.ranks.${rank}`)}`}
				</span>
				<span>
					{t(held === undefined ? "magic.cost" : "magic.costEach", { mana: Math.round(mana) })}
				</span>
				<span>{t("magic.cooldown", { seconds: short(cooldown) })}</span>
			</p>
		);
	};
}

namespace SpellCard {
	export interface Props {
		t: I18n["t"];
		spell: SpellId;
		/** The level it has, for one the character knows. */
		level?: number;
		children?: RemixNode;
	}
}

/** The icon and the name of a spell, with whatever else is known of it beside the icon. */
export function SpellCard(handle: Handle<SpellCard.Props>) {
	return () => {
		let { children, level, spell, t } = handle.props;
		return (
			<div mix={css({ display: "flex", gap: px(7) })}>
				<SpellIcon spell={spell} />
				<div mix={css({ display: "grid", flex: "1", minInlineSize: "0" })}>
					<span mix={css({ display: "flex", columnGap: px(8), color: "#ffffff" })}>
						{spellName(t, spell)}
						{level === undefined ? null : (
							<span mix={css({ color: INK.gold })}>{t("magic.level", { level })}</span>
						)}
					</span>
					{children}
				</div>
			</div>
		);
	};
}

namespace SpellEffects {
	export interface Props {
		t: I18n["t"];
		spell: SpellId;
	}
}

/** Every effect a spell gains, each with its level, for somebody deciding whether to learn it. */
export function SpellEffects(handle: Handle<SpellEffects.Props>) {
	return () => {
		let { spell, t } = handle.props;
		return (
			<dl
				mix={css({
					display: "grid",
					gridTemplateColumns: "max-content 1fr",
					columnGap: px(8),
					margin: "0",
				})}
			>
				{SPELLBOOK[spell].improvements.map(({ effect, level }) => (
					<div key={level} mix={css({ display: "contents" })}>
						<dt mix={css({ color: INK.quiet })}>{t("magic.level", { level })}</dt>
						<dd mix={css({ margin: "0" })}>{effectText(t, spell, effect)}</dd>
					</div>
				))}
			</dl>
		);
	};
}
