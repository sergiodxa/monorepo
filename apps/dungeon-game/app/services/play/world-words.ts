/**
 * What the page says about the dungeon and its story while the game goes on: what the button does next
 * to each thing in it, the short news of the way down, and the stories the town tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { Fixture, GameEvent, Speech } from "~/app/services/game/types";
import type { Stratum, WorldFixture } from "~/app/services/game/world/types";

import { wornBy } from "~/app/services/game/styles/index";
import { sealsLeft } from "~/app/services/game/tiamat/seals";
import { stratumOf } from "~/app/services/game/world/strata";

import type { Use } from "./touch-view";

/** What each thing of the dungeon looks like on the button that uses it. */
export const WORLD_USES: Readonly<Record<WorldFixture["kind"], Use>> = {
	merchant: "talk",
	repairer: "talk",
	banker: "talk",
	clerk: "talk",
	carrier: "talk",
	shelter: "sleep",
	inn: "sleep",
	shrine: "pray",
	fallen: "use",
	grave: "use",
	carving: "use",
	note: "use",
	teller: "talk",
	barricade: "use",
	"abyss-door": "use",
	guardian: "talk",
	lost: "talk",
	remains: "use",
	awaited: "use",
	trace: "use",
	hurt: "talk",
	keepsake: "use",
	animal: "use",
	grazer: "use",
	feast: "use",
	circle: "use",
	"lair-door": "use",
};

/** Whether something to use is of the dungeon's own, instead of what every place has. */
export function isOfWorld(fixture: Fixture | WorldFixture): fixture is WorldFixture {
	return fixture.kind in WORLD_USES;
}

/** The prompt next to something of the dungeon. */
export function worldPrompt(t: I18n["t"], { holds, kind, mount }: WorldFixture): string {
	if (kind === "animal") return t(`mounts.${mount ?? "capybara"}.calm`);
	if (kind === "grazer") {
		return t("mounts.grazer", { name: t(`mounts.${mount ?? "capybara"}.name`) });
	}
	if (kind === "keepsake" || (kind === "awaited" && holds === "thing"))
		return t("story.prompts.pick");
	return t(`story.prompts.${kind}`);
}

/** What is new for the character on a floor: its stratum and its style, the first time they come to each. */
function newsOn({ floor, progress, seed }: Game): { stratum: boolean; style: boolean } {
	if (progress.deepest > floor) return { stratum: false, style: false };
	let here = stratumOf(seed, floor, progress.world);
	if (here.from === floor) return { stratum: true, style: true };
	let above = stratumOf(seed, floor - 1, progress.world);
	return { stratum: above.id !== here.id, style: above.style !== here.style };
}

/** The name of a floor's place: its style when it wears one, after that of the Abyss when it is there. */
export function placeText(t: I18n["t"], { id, style }: Pick<Stratum, "id" | "style">): string {
	let stratum = t(`story.strata.${id}.name`);
	let worn = wornBy({ style });
	if (worn === null) return stratum;
	let name = t(`styles.${worn}.name`);
	return id === "abyss" ? `${stratum}. ${name}` : name;
}

/**
 * What reaching a floor says: people, a city, or the place it is, with the rule of its stratum and what is
 * said of its style the first time each is seen. Null for a camp, whose fire has words of its own.
 */
function arrivalText(engine: Game): ((t: I18n["t"]) => string) | null {
	let { floor, room } = engine;
	if (room.world === undefined) return null;
	let { kind, stratum, style } = room.world;
	if (kind === "city") return (t) => t("story.notices.city", { floor });
	if (kind === "safe") return (t) => t("story.notices.safe", { floor });
	if (kind === "camp") return null;
	let isNew = newsOn(engine);
	let worn = wornBy({ style });
	return (t) => {
		let name = placeText(t, { id: stratum, style });
		let said = [t("story.notices.stratum", { floor, name })];
		if (isNew.stratum) said.push(t(`story.strata.${stratum}.rule`));
		if (isNew.style && worn !== null) said.push(t(`styles.${worn}.note`));
		return said.join(" ");
	};
}

/** The words for an event of the dungeon, or null for the ones told elsewhere or by themselves. */
export function worldNotice(
	engine: Game,
	{ kind, mount = "capybara" }: Pick<GameEvent, "kind" | "mount">,
): ((t: I18n["t"]) => string) | null {
	switch (kind) {
		case "arrived":
			return arrivalText(engine);
		case "shut":
		case "unshut":
		case "sheltered":
		case "unblessed":
			return (t) => t(`story.notices.${kind}`);
		case "boss":
			if (engine.room.world?.kind === "threshold") return null;
			return (t) => t("story.notices.boss");
		case "guarded":
		case "risen":
			return (t) => t(`world.notices.${kind}`);
		case "boss-gone":
			return (t) => t("story.notices.bossGone");
		case "lair-key":
		case "seal-lit":
		case "lair-open":
		case "tiamat-came":
		case "tiamat-rose":
		case "tiamat-gone":
			return (t) => t(`story.lair.${kind}`);
		case "lair-shut": {
			let left = sealsLeft(engine.seed, engine.progress.world);
			return (t) => t("story.lair.lair-shut", { left });
		}
		case "mount-found":
			return (t) => t(`mounts.${mount}.found`);
		case "mount-fled":
		case "mount-back":
		case "mount-chosen":
		case "mount-same":
			return (t) => t(`mounts.notices.${kind}`, { name: t(`mounts.${mount}.name`) });
		case "mount-away":
		case "ranch-opened":
			return (t) => t(`mounts.notices.${kind}`);
		case "golden":
			return (t) => t("story.notices.golden");
		case "spores":
			return (t) => t("story.notices.poisoned");
		case "blessed": {
			let { god: own, world } = engine.progress;
			let god = world.blessing?.god;
			if (god === undefined) return null;
			let key = god === own ? ("blessedOwn" as const) : ("blessed" as const);
			return (t) => t(`story.notices.${key}`, { god: t(`gods.${god}.name`) });
		}
		default:
			return null;
	}
}

/** The story somebody of the town tells instead of their own line, or null when it is their own. */
export function legendOf(t: I18n["t"], { fragment }: Speech): string | null {
	return fragment === undefined ? null : t(`story.fragments.${fragment}.text`);
}
