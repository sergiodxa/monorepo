/**
 * What a hit does, on the character and on a foe: what stops it, what it wears, what it teaches and what
 * goes with it. Every attack of the game, from a blade to a trap, lands through here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard, Hit, Outcome } from "./combat";
import type { CompanionId } from "./companions/cast";
import type { DamageType } from "./damage";
import type { Game } from "./engine";
import type { Edge } from "./gods";
import type { Happening, Harm, StrikeMark } from "./growth/types";
import type { SpellId } from "./magic/spells";
import type { Blow } from "./trophies";
import type { Foe, Hero, HeroAction, Protection, Room, Slot, Vector, WeaponItem } from "./types";
import type { Verdict } from "./weaknesses";
import type { HitEffects } from "./weapons/effects";

import { ail, sicken } from "./ailing";
import { canRise } from "./allies/forms";
import { coverHero } from "./allies/hits";
import { calledBy } from "./allies/kinds/index";
import {
	BLAST,
	BRACED,
	COMBO,
	CRYSTAL_VALUES,
	DRAGGED,
	FIXED_STEP,
	FOE_ARMOR_LOSS,
	HURT,
	KAGUTSUCHI,
	LOKI,
	LARGER_CRYSTALS_FROM,
	NEITH,
	MORRIGAN,
	NOTICE_TIME,
	OGUN,
	PARRY,
	PUSH,
	SCORCH,
	SHIELD_BEARER,
	STAMINA,
	TRAITS,
	WEAPONS,
	WEAR,
	WOUNDS,
	ATHENA,
	CERNUNNOS,
	HADES,
	POLLUX,
	THOR,
} from "./balance";
import { giveUp, noteFall } from "./below";
import { insightOn } from "./bestiary/lore";
import { noteBeaten } from "./bestiary/notes";
import { checkHit } from "./bestiary/rumors";
import { enchant } from "./casting";
import { directionTo, facingOf, resolveHit } from "./combat";
import { learnFrom, leftToHero, noteTeamBlow, teamPower } from "./companions/blows";
import { WEAPON_DAMAGE } from "./damage";
import { elementOf, isSpell } from "./elements";
import { dawn, ebb, harvest, isAnimal, plightOf, readMark, takeRoot, temper } from "./favors";
import {
	biteOf,
	endFoe,
	isAwake,
	isBeaten,
	isDodging,
	isGuarding,
	isHiding,
	toughnessOf,
} from "./foes";
import { hasBar, isBoss } from "./foes/bosses";
import { outlive } from "./foes/falls";
import { unguarded } from "./foes/fear";
import { isLone } from "./foes/guardian";
import { mindOf } from "./foes/mind";
import { standsFirm } from "./foes/poise";
import { isLost, isRenowned, statsOf } from "./foes/state";
import { isSteady, isWarded, leaveBurst, steadyAfter } from "./foes/traits";
import {
	amountOf,
	armorShares,
	bladeOf,
	heldFocus,
	pieceOf,
	isWorn,
	joinEffects,
	propertiesOnAll,
	propertiesOnAnswer,
	twoHanderOf,
} from "./gear";
import {
	ambushOf,
	breathOf,
	burnOf,
	edgeOf,
	flameOf,
	forgeOf,
	parryOf,
	PLAIN_HIT,
	primeOf,
	reapingOf,
	thunderOf,
	wardOf,
} from "./gods";
import { nearHero, skilledBlow, tell } from "./growing";
import { lastFlame } from "./growth/effects";
import { worthOf } from "./growth/layers";
import { hasCrystal, isComing } from "./hordes/horde";
import { armorOf, focusOf, isBroken, staysBroken, wearsDown } from "./items";
import { isKing } from "./kings/kinds";
import { noteHunted } from "./life/wild";
import { spoilsOf } from "./loot";
import { chanceIn } from "./luck";
import { isEnchanted } from "./magic/boons";
import {
	frenziedHit,
	hardened,
	isUnmoved,
	noteFrenzied,
	noteHardened,
} from "./magic/branches/body/fight";
import { ECLIPSE } from "./magic/branches/darkness/balance";
import { forgedHit, isDeflected, noteForged } from "./magic/branches/forge/fight";
import { chiselOn, isShielded, shatter } from "./magic/branches/protection/fight";
import { hearBlow } from "./magic/branches/sound/ringing";
import { shareFate } from "./magic/branches/threads/fight";
import { noteRally, noteRoused, rallyAt, rousedHit, steadied } from "./magic/branches/war/fight";
import { reek } from "./mounts/aid";
import { PRICK, TRAITS as MOUNT_TRAITS } from "./mounts/balance";
import { riddenBy, scareMount } from "./mounts/riding";
import { featsOf, isCounter } from "./named/feats";
import { takeColor } from "./named/heads";
import { holdElement, isCopied } from "./named/mythic-shields";
import {
	alternates,
	eased,
	followHit,
	happen,
	isFirmFooted,
	isGuarded,
	namedHit,
	noteHit,
	noteWound,
	payGold,
	isCarved,
	powerOfPiece,
	resisted,
	stareAt,
} from "./named/named";
import { resistanceTo } from "./named/resists";
import { answerGuard } from "./named/retorts";
import { powerWith as powerInUse } from "./named/using";
import { fall, leaveItem } from "./pack";
import { ATTRIBUTES } from "./progress";
import { noteGathered } from "./requests/talking";
import { layDown } from "./risen";
import { meetRival } from "./rivals/rivals";
import { UNNOTICED } from "./sets/balance";
import { earnSetPiece } from "./sets/drops";
import { craftOf, guardedHit, landedHit } from "./styles/crafts";
import { holdHead } from "./tiamat/fight";
import { isHead } from "./tiamat/kinds";
import { earnTrophy } from "./trophies";
import { strikeUnseen } from "./veil";
import { againstArmor, factorOf, findOut, verdictOf } from "./weaknesses";
import { isFinisher } from "./weapons/chain";
import {
	burn,
	effectsOfHit,
	leave,
	push as shove,
	stepAilments,
	isSoaked,
	stun,
	throughWater,
} from "./weapons/effects";
import { backGuard, defenseOf, heldIn, strongestOf } from "./weapons/hands";
import { isShooting } from "./weapons/moves";
import { isFirstDefeat } from "./world/memory";
import { hitDummy } from "./yard";

/** What became of an attack on the character: `missed` while they are still safe from the last one. */
export type Landed = Outcome["result"] | "missed";

/** The rooms whose foes have already noticed the character; a new trip finds new rooms. */
const WOKEN = new WeakSet<Room>();

/**
 * Wakes every foe in the room, since one that notices the character warns the rest. Each turns to
 * look at the character, except one caught by surprise, which keeps its back to them.
 */
export function alert(game: Game, surprised: Foe | null = null): void {
	let woken = game.room.foes.filter((foe) => {
		if (isAwake(foe) || isBeaten(foe)) return false;
		return !isHiding(foe) || foe === surprised;
	});
	if (woken.length > 0 || game.trip.fight === null) {
		tell(game, { kind: "fight", isMission: woken.some(({ isMission }) => isMission === true) });
	}
	for (let foe of woken) {
		foe.action = { kind: "hunt", time: 0 };
		if (foe === surprised) {
			foe.surprised = true;
			continue;
		}
		foe.facing = facingOf(directionTo(foe, game.hero));
		notice(game, foe);
	}
}

/** What an eclipse leaves of the power of a foe's hit; a trap hits as hard in the dark. */
function dimOf({ magic }: Game, { by }: Hit): number {
	if (by?.by !== "foe" || !magic.field.isDark) return 1;
	return isBoss(by.species) ? ECLIPSE.dims.boss : ECLIPSE.dims.common;
}

/** Sets the character moving with a hit that pulls them to whoever landed it, or pushes them away. */
function drag(hero: Hero, { direction, effects }: Hit): void {
	let far = effects?.drag ?? 0;
	if (far === 0) return;
	let speed = -far / DRAGGED.time;
	hero.dragged = {
		way: { x: direction.x * speed, y: direction.y * speed },
		left: DRAGGED.time,
	};
}

/** Cuts whatever the character is doing, with their combo, for as long as a hit holds them. */
function cutShort(game: Game, isBroken: boolean): void {
	let { effects, hero } = game;
	hero.combo = { hits: 0, time: 0 };
	hero.guard = null;
	if (hero.action.kind === "recall") game.emit("interrupted", hero);
	let length = (isBroken ? HURT.broken : HURT.stagger) * effects.stagger;
	hero.action = { kind: "stagger", time: 0, length };
}

/**
 * Lands an attack on the character and answers what became of it, or `missed` while they are
 * still safe from the last one.
 */
export function strikeHero(game: Game, sent: Hit): Landed {
	let landed = landedHit(game, sent);
	return landed === null ? "missed" : takeHit(game, landed);
}

/** Tells the pieces in use that the guard stopped a hit, of whom, and whether it was a spell. */
function noteStopped(game: Game, hit: Hit, how: "block" | "parry"): void {
	let { by } = hit;
	let foe = by?.by === "foe" ? game.room.foes.find(({ id }) => id === by.id) : undefined;
	let about = { at: game.hero, ...(foe === undefined ? {} : { foe }) };
	featsOf(game.hero).stopped++;
	happen(game, how, about);
	if (isSpell(hit)) happen(game, "spell-stopped", about);
}

/** Lands on the character what is left of an attack. */
function takeHit(game: Game, landed: Hit): Landed {
	let { hero } = game;
	let borne = dimOf(game, landed) * hardened(game) * steadied(game);
	let hit = { ...landed, power: landed.power * borne };
	if (hero.safe > 0 || hero.action.kind === "fallen") return "missed";
	let dodging = hero.action.kind === "dodge";
	let { effects } = game;
	let raised = defenseOf(game) ?? backGuard(game, hit);
	let window = (raised?.window ?? PARRY.window) * effects.parry;
	let guard = raised === null ? null : { ...raised, window };
	let { armor, stamina } = hero;
	let ward = wardOf(game.progress, hero);
	let toughness = powerInUse(game.progress.gear, "toughens") ?? 1;
	let element = elementOf(hit);
	let resistance = resistanceTo(game, element);
	let cost = effects.cost * effects.guardCost * (hit.strong === true ? effects.strongGuardCost : 1);
	let outcome = resolveHit(
		{
			dodging,
			guard,
			stamina,
			cost: resistance === null ? cost * (ward?.guard ?? 1) : 0,
			armor: { ...armor, protection: armor.protection * (ward?.armor ?? 1) * toughness },
		},
		hit,
	);
	if (guard !== null && resistance === null) {
		wearDown(game, guard.kept, (guard.condition - outcome.shield) * effects.armorWear);
	}
	hero.stamina = outcome.stamina;
	let isReached = outcome.result === "stopped" || outcome.result === "wounded";
	if (isReached && isCopied(game)) {
		hero.safe = HURT.safe;
		return "blocked";
	}
	if (isReached && (isShielded(game, hit) || isDeflected(game, hit) || coverHero(game, landed))) {
		hero.safe = HURT.safe;
		return "blocked";
	}
	wearArmor(game, armor, armor.condition - outcome.armor);

	if (outcome.result !== "dodged") {
		tell(game, { kind: "attacked", result: outcome.result, isFirm: ward !== null });
	}
	if (ward !== null && (outcome.result === "blocked" || outcome.result === "stopped")) {
		game.train("endurance", ATHENA.earns);
		game.emit("warded", hero);
	}
	if (outcome.result === "blocked" || outcome.result === "parried") {
		takeRoot(game);
		holdElement(game, element);
	}
	let isSaved = outcome.result === "dodged" || outcome.result === "parried";
	if (isSaved && hero.combo.hits > 0) hero.combo.time = COMBO.window;
	switch (outcome.result) {
		case "dodged":
			creditDodge(game);
			return outcome.result;
		case "parried":
			game.train("endurance", 9);
			game.train("dexterity", 4);
			hero.stamina = Math.min(effects.stamina, hero.stamina + effects.parryStamina);
			noteStopped(game, hit, "parry");
			answerGuard(game, hit, true);
			game.emit("parried", hero);
			return outcome.result;
		case "blocked":
			hero.breath = STAMINA.delay;
			game.train("endurance", 6);
			noteStopped(game, hit, "block");
			answerGuard(game, hit, false);
			game.emit("blocked", hero);
			if (resistance !== null) resisted(game, resistance);
			return outcome.result;
	}

	let felt = eased(game, hit.effects ?? {}, element);
	sicken(hero, felt);
	drag(hero, { ...hit, effects: felt });
	reek(game);
	scareMount(game);
	hero.safe = HURT.safe;
	let isKept = isUnmoved(game) && !outcome.broken;
	noteHardened(game, hit);
	if (outcome.result === "stopped" && !outcome.broken && (isKept || isFirmFooted(game))) {
		game.train("endurance", 4);
		game.emit("stopped", hero);
		return outcome.result;
	}
	if (!isKept) cutShort(game, outcome.broken);
	if (outcome.broken) game.emit("broken", hero);
	if (outcome.result === "stopped" || isGuarded(game)) {
		game.train("endurance", 4);
		game.emit("stopped", hero);
		return "stopped";
	}
	game.train("endurance", 8);
	game.lastBlow = hit.by ?? null;
	let saved = hero.wounds + 1 >= WOUNDS ? lastFlame(game.progress.growth, game.trip) : null;
	if (saved === null) hero.wounds++;
	else {
		game.trip = saved;
		game.emit("saved", hero);
	}
	noteWound(game, hit.by?.by === "foe" ? hit.by.id : undefined);
	game.emit("wounded", hero);
	if (hero.wounds >= WOUNDS) fall(game);
	else happen(game, "wound");
	return outcome.result;
}

/**
 * Lands a hit of the character's on a foe, which extends the combo, teaches what its weapon trains and
 * wears it. The ring or the amulet adds its properties to those the hit already carries.
 */
export function strikeFoe(game: Game, foe: Foe, hit: Hit): void {
	if (foe.isDummy === true) {
		hitDummy(game, foe, hit.direction);
		return;
	}
	if (isBeaten(foe)) return;
	let { hero, progress } = game;
	let { gear } = progress;
	let { action } = hero;
	let held = heldIn(gear, hit.hand ?? "right") ?? heldIn(gear, "left");
	let weapon = held?.item ?? null;
	let shares = WEAPONS[weapon?.weapon ?? "cestus"].attributes;
	let harm = harmOf(weapon);
	let isFinal = isLastHit(action, hit, harm);
	let { isCritical, power: skill } = skilledBlow(game, foe, {
		with: harm,
		isFinisher: harm === "melee" && isFinal,
		held: hit.held ?? 0,
	});
	let isHeavy = harm === "melee" && isHeavyBlow(action);
	let isFist = harm === "melee" && (weapon === null || weapon.weapon === "cestus");
	let edge = edgeOf(progress, hero, foe, plightOf(game, foe));
	hero.combo.hits++;
	hero.combo.time = COMBO.window;
	happen(game, "combo");
	for (let name of ATTRIBUTES) game.train(name, (shares[name] ?? 0) * (foe.strong ? 6 : 4), foe);

	let blade = bladeOf(weapon);
	let worn = propertiesOnAll(gear);
	let isAmbush = !isAwake(foe);
	let ambush = isAmbush ? ambushOf(progress) : PLAIN_HIT;
	let { reached = 1 } = hit;
	let reaping = reapingOf(progress, reached);
	let forged = forgedHit(game);
	let roused = rousedHit(game, hit.swing);
	let frenzied = frenziedHit(game, harm === "melee", isFinal);
	let bite =
		blade.bite +
		ambush.bite +
		edge.bite +
		forged.bite +
		roused.bite +
		frenzied.bite +
		(reaping?.bite ?? 0);
	let isCharged = hit.isFull === true || (harm === "melee" && action.kind === "spin");
	let damage = WEAPON_DAMAGE[weapon?.weapon ?? "fists"];
	let named = namedHit(game, foe, {
		harm,
		weapon,
		damage: hit.damage ?? damage,
		direction: hit.direction,
		isCharged,
		isHeavy,
		isFinisher: isFinal,
		isOther: alternates(game, hit.hand ?? "right", hit.swing),
		isCarved: isCarved(game, hit.swing),
		isCounter: isCounter(game, hit.swing),
		reached,
	});
	let gifts =
		ambush.power *
		edge.power *
		forged.power *
		roused.power *
		frenzied.power *
		named.power *
		(reaping?.power ?? 1);
	let thunder = isHeavy ? thunderOf(progress) : 0;
	let unseen = strikeUnseen(game, foe);
	let open = Math.max(ambush.stun, thunder, unseen?.stun ?? 0);
	let marks = marksOf({
		heavy: isHeavy,
		charged: isCharged,
		fist: isFist,
		swift: edge.isSwift,
		combo: hero.combo.hits === COMBO.limit,
		reaped: reached > 1,
	});
	let carried = joinEffects(hit.effects, effectsOfHit({}, worn));
	let added = joinEffects(forged.effects, frenzied.effects);
	let effects = joinEffects(joinEffects(carried, named.effects), added);
	let power = hit.power * skill * gifts + (unseen?.power ?? 0);
	let landed = hurt(game, foe, { damage, ...hit, power, effects }, open, {
		bite: bite + named.bite + (unseen?.bite ?? 0),
		marks,
		ignoresShield: named.ignoresShield,
		harm,
		weapon,
		isCritical,
		...(hit.swing === undefined ? {} : { swing: hit.swing }),
	});
	if (held !== null) {
		let kept = forgeOf(progress, isEnchanted(hero)).wear;
		wearDown(game, held.kept, WEAR.sword * blade.wear * game.effects.weaponWear * kept);
	}
	if (!landed) return;
	noteForged(game, foe);
	noteRoused(game, foe, hit.swing);
	let quake = noteFrenzied(game, foe, { isFinal, isMelee: harm === "melee", swing: hit.swing });
	if (quake > 0) explode(game, foe, { damage, power: power * quake }, hit);
	showEdge(game, foe, edge);
	honor(game, foe, { isReaped: reaping !== null, thunder });
	let breath = breathOf(progress, hero.combo.hits);
	if (breath > 0) {
		game.train("endurance", POLLUX.earns, foe);
		game.emit("flowed", hero);
	}
	if (ambush !== PLAIN_HIT) game.train("dexterity", NEITH.earns, foe);
	if (harm === "melee" && hero.action.kind === "spin") burn(foe, flameOf(progress));
	let properties = [...worn, ...(weapon?.properties ?? [])];
	let returns = amountOf(properties, "stamina");
	breathe(game, returns + breath);
	enchant(game, foe, { power, properties });
	game.magic.restore((focusOf(weapon)?.mana ?? 0) + (focusOf(heldFocus(gear))?.mana ?? 0));
	let blast = amountOf(properties, "explode");
	if (blast > 0) explode(game, foe, { damage, power: power * Math.min(1, blast) }, hit);
	if (unseen?.bursts === true) explode(game, foe, { power: unseen.power }, hit);
	followHit(game, foe, named, { damage, direction: hit.direction, power, about: hit });
}

/** What a weapon hurts with: a shot from afar, or a blow. */
function harmOf(weapon: WeaponItem | null): "bow" | "melee" {
	return weapon !== null && isShooting(weapon.weapon) ? "bow" : "melee";
}

/** Whether a hit is the one that ends its chain: a shot knows it since it left the hand. */
function isLastHit(action: HeroAction, { isLast = false }: Hit, harm: "bow" | "melee"): boolean {
	if (harm === "bow") return isLast;
	return action.kind === "swing" && isFinisher(action.weapon, action.step);
}

/** The marks of a hit out of the ones it may have. */
function marksOf(has: Partial<Record<StrikeMark, boolean>>): StrikeMark[] {
	return (Object.keys(has) as StrikeMark[]).filter((mark) => has[mark] === true);
}

/** Shows and teaches what Thor and Ogún added to a hit that got through. */
function honor(
	game: Game,
	foe: Foe,
	{ isReaped, thunder }: { isReaped: boolean; thunder: number },
) {
	if (thunder > 0) {
		game.train("strength", THOR.earns, foe);
		game.emit("thundered", foe);
	}
	if (!isReaped) return;
	game.train("strength", OGUN.earns, foe);
	game.emit("reaped", foe);
}

/** Whether a blow is one of the heavy ones: a charged attack, the last of a chain, or the slow one of a large weapon. */
function isHeavyBlow(action: HeroAction): boolean {
	if (action.kind === "spin") return true;
	if (action.kind !== "swing") return false;
	return action.isHeavy || isFinisher(action.weapon, action.step);
}

/** Shows what the gods added to a hit that got through, teaches it, and spends the strength of the last roll. */
export function showEdge(
	game: Game,
	foe: Foe,
	{ isChilled, isDoomed, isDrenched, isHunted, isRuned, isSwift, isTricked }: Edge,
): void {
	if (isSwift) {
		game.hero.primed = 0;
		game.emit("swift", foe);
	}
	if (isChilled) game.emit("chilled", foe);
	if (isDoomed) {
		game.train("dexterity", MORRIGAN.earns, foe);
		game.emit("doomed", foe);
	}
	if (isRuned) readMark(game, foe);
	if (isDrenched) ebb(game, foe);
	if (isTricked) {
		game.train("agility", LOKI.earns, foe);
		game.emit("tricked", foe);
	}
	if (!isHunted) return;
	game.train("endurance", CERNUNNOS.earns, foe);
	game.emit("hunted", foe);
}

/** Gives stamina back to the character, up to all they can have. */
export function breathe({ effects, hero }: Game, stamina: number): void {
	hero.stamina = Math.min(effects.stamina, hero.stamina + stamina);
}

/**
 * Hits every other foe around one with a share of what it took, away from it. What it does counts as part of
 * the swing or the cast that set it off.
 */
export function explode(
	game: Game,
	from: Foe,
	hit: Pick<Hit, "damage" | "power">,
	{ cast, swing }: Pick<Strike, "cast" | "swing"> = {},
): void {
	let origin = {
		...(cast === undefined ? {} : { cast }),
		...(swing === undefined ? {} : { swing }),
	};
	for (let foe of game.room.foes) {
		if (foe === from || Math.hypot(foe.x - from.x, foe.y - from.y) > BLAST) continue;
		hurt(game, foe, { ...hit, direction: directionTo(from, foe) }, 0, origin);
	}
}

/**
 * Gives a foe its own attack back, as strong as the best weapon held and never weaker than the
 * starting one, and leaves it open to the next hits.
 */
export function returnHit(game: Game, foe: Foe, direction: Vector): void {
	if (isBeaten(foe)) return;
	let back = { x: -direction.x, y: -direction.y };
	let { bite, power } = parryOf(game.progress);
	let { attributes, gear, growth } = game.progress;
	let weapon = strongestOf(gear, worthOf(growth, attributes));
	let strength = game.effects.power * Math.max(1, bladeOf(weapon).power);
	let damage = WEAPON_DAMAGE[weapon?.weapon ?? "fists"];
	hurt(game, foe, { damage, power: power * strength, direction: back }, PARRY.stun, {
		bite,
		marks: ["returned"],
	});
	foe.turning = 0;
}

/** Pricks a foe that hit the rider of a porcupine from up close, for a small share of a blow. It never holds the foe. */
export function prick(game: Game, foe: Foe, direction: Vector): void {
	let mount = riddenBy(game.hero);
	if (mount === null || MOUNT_TRAITS[mount.kind].aid !== "prick" || isBeaten(foe)) return;
	let { attributes, gear, growth } = game.progress;
	let weapon = strongestOf(gear, worthOf(growth, attributes));
	let power = PRICK.power * game.effects.power * Math.max(1, bladeOf(weapon).power);
	let back = { x: -direction.x, y: -direction.y };
	game.emit("mount-pricked", foe);
	hurt(game, foe, { damage: "pierce", power, direction: back }, 0, { bite: PRICK.bite });
}

/** What an answer leaves out: the shield's effects, or the stun of all of them. */
export interface Answer {
	/** Whether a shield was in the way of the blow, or could have been. */
	hasShield?: boolean;
	stuns?: boolean;
}

/**
 * Answers a foe that has just struck from up close with what the armor and the shield have among their
 * effects. It takes no life by itself, and only common foes lose their footing to it.
 * @param direction - The way the blow came.
 * @returns the seconds it stunned the foe for, or null when nothing worn answers.
 */
export function answerBlow(
	game: Game,
	foe: Foe,
	direction: Vector,
	{ hasShield = true, stuns = true }: Answer = {},
): number | null {
	let properties = propertiesOnAnswer(game.progress.gear, { hasShield });
	if (properties.length === 0 || isBeaten(foe)) return null;
	let effects = effectsOfHit({}, properties);
	leave(foe, effects);
	breathe(game, amountOf(properties, "stamina"));
	game.magic.restore(amountOf(properties, "mana"));
	let { push = 0 } = effects;
	let seconds = stuns ? (effects.stun ?? 0) : 0;
	let isGreat = isLone(foe.species) || isBoss(foe.species) || isRenowned(foe);
	if (isGreat || isSteady(foe) || push + seconds === 0) return 0;
	if (push > 0) shove(foe, { x: -direction.x, y: -direction.y }, push * PUSH);
	if (seconds > 0) stun(foe, seconds);
	if (foe.action.kind === "stagger") steadyAfter(foe, foe.action.length);
	return seconds;
}

/** Runs what a foe's hit left on the character: fire wears the armor, and poison takes stamina. */
export function ailHero(game: Game): void {
	let { hero } = game;
	let { burnt, poisoned } = ail(hero, FIXED_STEP);
	wearArmor(game, hero.armor, burnt * SCORCH);
	hero.stamina = Math.max(0, hero.stamina - poisoned * hero.venom);
}

/** Wears the armor by what a hit took from all of it, each piece at the pace of its own material. */
export function wearArmor(game: Game, { wear = 1 }: Protection, lost: number): void {
	if (lost <= 0) return;
	let { armorWear } = game.effects;
	for (let { piece } of armorShares(game.progress.gear)) {
		wearDown(game, piece.slot, (lost * armorWear * armorOf(piece.material).wear) / wear);
	}
}

/**
 * Takes condition from the piece in a slot: it warns once when it is about to break, and at zero it is
 * lost, or stays broken when it is epic or legendary. The ranks above those are always whole.
 */
export function wearDown(game: Game, slot: Slot, lost: number): void {
	let { gear } = game.progress;
	let item = gear[slot];
	if (
		item === null ||
		!wearsDown(item) ||
		isBroken(item) ||
		lost <= 0 ||
		powerOfPiece(item).isUnworn
	)
		return;
	let piece = pieceOf(item);
	let about = piece === null ? { item } : { item, piece };
	let condition = Math.max(0, item.condition - lost);
	if (condition === 0) {
		if (staysBroken(item)) item.condition = 0;
		else gear[slot] = null;
		game.emit("lost", game.hero, about);
		return;
	}
	if (isWorn(condition) && !isWorn(item.condition)) game.emit("worn", game.hero, about);
	item.condition = condition;
}

/** Whether a foe lies open to a blow: unaware, stunned, or resting after an attack or out of breath. */
function isOpen(foe: Foe): boolean {
	return ["idle", "rest", "stagger"].includes(foe.action.kind);
}

/** What a hit on a foe has besides its own numbers. */
export interface Strike {
	/** The life it takes once past the armor. */
	bite?: number;
	ignoresShield?: boolean;
	/** What it was made with, which the character's god looks at. */
	harm?: Harm;
	/** The companion who landed it, for one of theirs. */
	by?: CompanionId;
	/** What else it was, for the growth to learn from. */
	marks?: ReadonlyArray<StrikeMark>;
	/** The weapon it landed with, when one did. */
	weapon?: WeaponItem | null;
	/** The spell it was, when it was one. */
	spell?: SpellId;
	/** The cast it came from, which is the same number for everything one spell does. */
	cast?: number;
	/** The swing it came from, which is the same number for every foe one swing reaches. */
	swing?: number;
	/** Whether a skill made it a critical one. */
	isCritical?: boolean;
	/** The speed it pushes the foe at, when its power does not decide it. */
	push?: Vector;
}

/** How far a hit sends a foe: along its own direction by its power, or along the way it was given. */
function pushOf({ direction, effects, power }: Hit, way: Vector | undefined): Vector {
	let further = 1 + (effects?.push ?? 0);
	if (way !== undefined) return { x: way.x * further, y: way.y * further };
	let pushed = power * PUSH * further;
	return { x: direction.x * pushed, y: direction.y * pushed };
}

/** What is left of a hit once a foe has answered it in its own way, or null when it stopped it whole. */
function meet(game: Game, foe: Foe, hit: Hit, harm: Harm): Hit | null {
	let craft = craftOf(foe.species);
	let through = guardedHit(game, foe, hit);
	let taken =
		through === null || craft?.take === undefined ? through : craft.take(game, foe, through);
	if (taken !== null && (harm !== "melee" || !standsFirm(game, foe, hit))) return taken;
	game.emit("blocked", foe);
	alert(game, foe);
	return null;
}

/** Counts a hit that a companion or a banner had a part in, by how much each of them raised it. */
function noteTogether(
	game: Game,
	foe: Foe,
	{ rally, team }: Readonly<Record<"rally" | "team", number>>,
): void {
	if (team > 1) noteTeamBlow(game, foe);
	if (rally > 1) noteRally(game, game.hero, foe);
}

/** What lands the hits of the character's own, and what lands those that keep their companions in a fight. */
const OWN: ReadonlySet<Harm> = new Set(["melee", "bow", "spell"] as const);
const JOINING: ReadonlySet<Harm> = new Set([...OWN, "ally"] as const);

/** What lands the hits of whoever fights with a mind of their own: hired, or met below. */
const MATES: ReadonlySet<Harm> = new Set(["companion", "other"] as const);

/**
 * Notes a hit that keeps the companions in the fight, of the character or of an ally of their spells, and
 * answers what an opening multiplies it by. Only the character's own keep those allies whole and use openings.
 */
function joinFight(game: Game, foe: Foe, harm: Harm, bite: number): number {
	if (!JOINING.has(harm)) return 1;
	game.quiet = 0;
	game.unready = 0;
	game.struckIn = game.room;
	if (!OWN.has(harm)) return 1;
	game.leftAlone = 0;
	game.lastStruck = foe;
	return teamPower(foe, bite);
}

/** Tells the growth about a hit that reached a foe; it learns nothing from what a companion does. */
function tellStruck(
	game: Game,
	foe: Foe,
	harm: Harm,
	how: Pick<
		Extract<Happening, { kind: "struck" }>,
		"isLit" | "isUnseen" | "marks" | "near" | "spell"
	>,
): void {
	if (MATES.has(harm)) return;
	tell(game, {
		kind: "struck",
		with: harm,
		isMission: foe.isMission === true,
		isSlowed: foe.slowed > 0,
		isPoisoned: foe.poisoned > 0,
		isSoaked: isSoaked(foe),
		...plightOf(game, foe),
		isEnchanted: isEnchanted(game.hero),
		...how,
	});
}

/** What water multiplies the wounds of a hit by: a life bar loses its power, where the water counts already. */
function wetBite({ species }: Foe, wet: number): number {
	return hasBar(species) ? 1 : wet;
}

/** Leaves on a foe what stays with it after a hit, which from then on is the character's unless a companion landed it. */
function leaveOn(foe: Foe, harm: Harm, effects: HitEffects = {}): void {
	leave(foe, effects);
	let { burn = 0, poison = 0 } = effects;
	if (!MATES.has(harm) && burn + poison > 0) mindOf(foe).isAiledByMate = false;
}

/**
 * Resolves a hit on a foe, and removes it when it runs out of wounds. One its armor stops leaves an
 * attack on its way untouched, one that breaks a shield is spent on it, and one during an opening never
 * shortens it. A wanderer braces itself until it rests. Only the character's own hits count as unseen ones.
 * @returns whether it got past the shield.
 */
export function hurt(
	game: Game,
	foe: Foe,
	coming: Hit,
	open: number,
	{
		bite = 1,
		by,
		cast,
		harm = "returned",
		ignoresShield = false,
		isCritical = false,
		marks = [],
		push: way,
		spell,
		swing,
		weapon = null,
	}: Strike = {},
): boolean {
	let team = joinFight(game, foe, harm, bite);
	let rally = OWN.has(harm) ? rallyAt(game, game.hero) : 1;
	let insight = insightOn(game.progress, foe.species, game.floor);
	let help = rally * chiselOn(foe, marks);
	let wet = throughWater(foe, coming.damage);
	let raised = coming.power * team * insight * help * wet;
	let landed = meet(game, foe, { ...unguarded(foe, coming), power: raised }, harm);
	if (landed === null) return false;
	let verdict = verdictOf(foe, landed.damage, game.floor);
	let factor = factorOf(verdict, game.floor);
	let power = landed.power / toughnessOf(foe);
	let hit = { ...landed, power: power * againstArmor(verdict) };
	let stagger = open + (hit.effects?.stun ?? 0);
	let isBraced = isLone(foe.species) && !isOpen(foe);
	let kept = (isBraced ? BRACED : 1) * (isWarded(game, foe) ? TRAITS.ward.share : 1);
	let surprise = !isAwake(foe);
	let isStealthy = surprise && harm !== "ally" && !MATES.has(harm);
	let isUp = !ignoresShield && isGuarding(foe);
	let guard = raisedBy(foe, isUp);
	let push = pushOf(hit, way);
	let outcome = resolveHit(
		{ dodging: isDodging(foe), guard, stamina: foe.stamina, cost: 1, armor: foe.armor },
		{ ...hit, surprise },
	);
	if (outcome.result === "dodged") {
		game.emit("dodge", foe);
		return false;
	}
	if (landed.damage !== undefined) {
		if (verdict !== null) say(game, foe, verdict, landed.damage);
		checkHit(game, foe, landed.damage, verdict);
		if (verdict === "immune") {
			alert(game, foe);
			return false;
		}
	}
	if (outcome.result === "blocked" || outcome.broken) {
		foe.shield = Math.max(0, (foe.shield ?? 0) - hit.power * foe.shieldWear);
		foe.stamina = outcome.stamina;
		if (foe.shield === 0) {
			game.emit("shattered", foe);
			alert(game, foe);
			foe.action = { kind: "stagger", time: 0, length: SHIELD_BEARER.broken, push };
			return false;
		}
	}
	if (outcome.result === "blocked") {
		game.emit("blocked", foe);
		alert(game, foe);
		return false;
	}
	noteTogether(game, foe, { rally, team });
	shatter(game, foe, marks);
	tellStruck(game, foe, harm, {
		near: nearHero(game) + (surprise ? 1 : 0),
		isUnseen: isStealthy,
		isLit: hit.damage === "light",
		marks,
		...(spell === undefined ? {} : { spell }),
	});
	noteHit(foe, harm);
	if (JOINING.has(harm)) takeColor(game, foe, coming.power * bite);
	hearBlow(game.magic.field, foe, bite);
	leaveOn(foe, harm, hit.effects);
	if (outcome.broken) game.emit("broken", foe);
	if (outcome.result === "stopped")
		foe.armor.condition = Math.max(0, outcome.armor - FOE_ARMOR_LOSS * insight);
	else
		foe.life = Math.max(
			MATES.has(harm) ? leftToHero(foe) : 0,
			foe.life -
				biteOf(foe, bite * kept * team * insight * help * wetBite(foe, wet), {
					factor,
					power: power * factor,
				}),
		);
	if (outcome.result !== "stopped") shareFate(game, foe, coming, { bite, harm, spell });
	let ally = harm === "ally" && spell !== undefined ? calledBy(spell) : null;
	game.emit(outcome.result === "stopped" || kept < 1 ? "stopped" : "hit", foe, {
		...(isCritical ? { isCritical } : {}),
		...(ally === null ? {} : { ally }),
		...(by === undefined ? {} : { who: by }),
	});
	alert(game, foe);
	if (foe.life > 0) {
		let attacking = foe.action.kind === "windup" || foe.action.kind === "charge";
		let isFirm = isRooted(foe) && !outcome.broken;
		let isSet = outcome.result === "stopped" || statsOf(foe.species).commits === true;
		let steady = stagger < 1 && (isFirm || (attacking && isSet));
		let open = foe.action.kind === "stagger" ? foe.action.length - foe.action.time : 0;
		let length = Math.max(open, stagger, outcome.broken ? SHIELD_BEARER.broken : 0);
		if (!steady && (stagger >= 1 || !isSteady(foe))) {
			foe.action = { kind: "stagger", time: 0, length, push };
			steadyAfter(foe, length);
		}
		return true;
	}
	fell(game, foe, harm, {
		cast,
		swing,
		isLit: landed.damage === "light",
		damage: landed.damage ?? null,
		isUnseen: isStealthy,
		power: landed.power,
		weapon,
		blow: { direction: hit.direction, harm, marks },
		...(spell === undefined ? {} : { spell }),
	});
	return true;
}

/** Whether only a broken shield or a long stun makes a foe lose its footing. */
function isRooted(foe: Foe): boolean {
	return statsOf(foe.species).stands === true || isLone(foe.species) || isRenowned(foe);
}

/** The shield of a foe as a hit meets it, or null for one that is down. */
function raisedBy({ facing }: Foe, isUp: boolean): Guard | null {
	return isUp ? { facing, time: Infinity, condition: 1 } : null;
}

/** What each verdict tells the page, which gives it a color and a sound of its own. */
const VERDICT_EVENTS = { weak: "weak", resists: "resisted", immune: "immune" } as const;

/** Tells how a hit did against what the foe is, and keeps it for the journal. */
function say(game: Game, foe: Foe, verdict: Verdict, damage: DamageType): void {
	let isSaid = findOut(game.progress.findings, foe.species, damage);
	game.emit(VERDICT_EVENTS[verdict], foe, { isSaid, species: foe.species });
}

/** Shows that a foe has noticed the character, which is heard once for each room that wakes. */
function notice(game: Game, foe: Foe): void {
	foe.surprised = false;
	foe.noticed = foe.traits === undefined ? NOTICE_TIME : TRAITS.named;
	stareAt(game, foe);
	meetRival(game, foe);
	if (WOKEN.has(game.room)) return;
	WOKEN.add(game.room);
	game.emit("noticed", foe, { species: foe.species });
}

/** Runs a foe's sign out, or shows that of one caught by surprise once it looks at the character. */
export function stepSign(game: Game, foe: Foe): void {
	foe.noticed = Math.max(0, foe.noticed - FIXED_STEP);
	if (!foe.surprised || foe.action.kind === "stagger") return;
	if (foe.facing === facingOf(directionTo(foe, game.hero))) notice(game, foe);
}

/**
 * Runs what ails a foe a little more. Fire wears its armor, takes its life and earns magic each
 * second; poison and slowness run out. An immune foe sheds its own, and one left without life falls.
 */
export function suffer(game: Game, foe: Foe): void {
	let { isAiledByMate, isAiledByOther = false } = mindOf(foe);
	let insight = insightOn(game.progress, foe.species, game.floor);
	let fire = factorOf(verdictOf(foe, "fire", game.floor), game.floor) * insight;
	let venom = factorOf(verdictOf(foe, "darkness", game.floor), game.floor) * insight;
	if (fire === 0) foe.burning = 0;
	if (venom === 0) foe.poisoned = 0;
	if (verdictOf(foe, "ice", game.floor) === "immune") foe.slowed = 0;
	if (foe.burning > 0) {
		let { armor, life } = burnOf(game.progress);
		let before = foe.burning;
		foe.burning = Math.max(0, before - FIXED_STEP);
		foe.armor.condition = Math.max(0, foe.armor.condition - armor * fire * FIXED_STEP);
		foe.life = Math.max(0, foe.life - biteOf(foe, life * FIXED_STEP, { factor: fire }));
		if (Math.ceil(foe.burning) < Math.ceil(before) && !isAiledByMate) {
			game.train("magic", KAGUTSUCHI.earns, foe);
			let isMission = foe.isMission === true;
			tell(game, { kind: "struck", with: "fire", near: nearHero(game), isMission });
		}
	}
	let { life } = foe;
	let isPoisoned = foe.poisoned > 0;
	let isBurning = foe.burning > 0;
	stepAilments(foe, FIXED_STEP);
	foe.life = Math.max(0, life - biteOf(foe, life - foe.life, { factor: venom }));
	if (foe.life > 0) return;
	let harm: Harm = life <= 0 ? "fire" : "returned";
	let mate: Harm = isAiledByOther ? "other" : "companion";
	fell(game, foe, isAiledByMate ? mate : harm, { isBurning, isPoisoned });
}

/** How a foe fell: before it noticed, by which cast or which swing, and to which hit, when one did it. */
interface Fall {
	blow?: Blow;
	isUnseen?: boolean;
	cast?: number | undefined;
	swing?: number | undefined;
	/** The type of damage that did it, when it has one. */
	damage?: DamageType | null;
	/** Whether light did it, and whether it was poisoned or on fire by then. */
	isLit?: boolean;
	isPoisoned?: boolean;
	isBurning?: boolean;
	/** The spell that did it, when one did. */
	spell?: SpellId;
	/** The weapon that did it, when one did, and the power of the hit. */
	weapon?: WeaponItem | null;
	power?: number;
}

/** Whether nobody is left to fight in the room, nor about to come out in it. */
function isCleared({ room }: Game): boolean {
	return room.foes.every(isBeaten) && !isComing(room);
}

/** Whether a foe falls without knowing where the character is, or too far to tell. */
function isUnnoticed({ hero }: Game, foe: Foe): boolean {
	return isLost(foe) || Math.hypot(foe.x - hero.x, foe.y - hero.y) >= UNNOTICED;
}

/** Tells the growth about a foe that has just fallen, and about the last one of the room. */
function tellFall(game: Game, foe: Foe, harm: Harm, how: Fall): void {
	if (harm === "companion") {
		learnFrom(game, foe);
		if (isCleared(game)) tell(game, { kind: "cleared" });
		return;
	}
	let { cast, isLit = false, isUnseen = false, swing } = how;
	let { isBurning = foe.burning > 0, isPoisoned = foe.poisoned > 0, spell } = how;
	let { allies, hero } = game;
	tell(game, {
		kind: "felled",
		with: harm,
		isStrong: foe.strong,
		isBoss: isBoss(foe.species),
		isUnseen,
		isMission: foe.isMission === true,
		isSlowed: foe.slowed > 0,
		isPoisoned,
		isSoaked: isSoaked(foe),
		isLit,
		isBurning,
		marks: how.blow?.marks ?? [],
		combo: hero.combo.hits,
		...plightOf(game, foe),
		isEscorted: allies.some(isAnimal),
		isEnchanted: isEnchanted(hero),
		isPlanted: (hero.firm ?? 0) >= ATHENA.after,
		isAccompanied: allies.some(
			({ mate, x, y }) => mate === null && Math.hypot(x - foe.x, y - foe.y) <= HADES.reach,
		),
		wounds: hero.wounds,
		...(spell === undefined ? {} : { spell }),
		...(cast === undefined ? {} : { cast }),
		...(swing === undefined ? {} : { swing }),
	});
	payGold(game, foe);
	happen(game, "kill", {
		foe,
		harm: how.blow === undefined ? "fire" : harm,
		weapon: how.weapon ?? null,
		power: how.power ?? 0,
		fallen: {
			unseen: isUnseen,
			unnoticed: isUnseen || isUnnoticed(game, foe),
			burning: isBurning,
			poisoned: isPoisoned,
			lit: isLit,
		},
	});
	if (isLit) dawn(game, foe);
	harvest(game, foe);
	temper(game);
	if (isCleared(game)) tell(game, { kind: "cleared" });
}

/** Leaves the crystal of a foe where it stood, with whatever else its species gives. */
function leaveSpoils(game: Game, foe: Foe): void {
	let deep = game.floor >= LARGER_CRYSTALS_FROM ? 1 : 0;
	let worth =
		isLone(foe.species) || isKing(foe.species) || isHead(foe.species)
			? Infinity
			: (foe.rare ? 2 : 0) +
				(foe.strong ? 1 : 0) +
				(isRenowned(foe) ? 1 : 0) +
				(statsOf(foe.species).stands === true ? 1 : 0) +
				deep;
	let isPart = isHead(foe.species) && game.room.foes.some(({ species }) => isHead(species));
	if (foe.isSmall === true || foe.serves === true || isPart) {
		game.room.crystals.push({ x: foe.x, y: foe.y, size: 0, time: 0 });
		return;
	}
	let size = Math.min(CRYSTAL_VALUES.length - 1, worth);
	game.room.crystals.push({ x: foe.x, y: foe.y, size, time: 0 });
	if (foe.isSpawned === true) return;
	let making = { level: game.floor, ...chanceIn(game) };
	for (let item of spoilsOf(game.seed, game.progress, foe, making)) leaveItem(game, item, foe);
}

/**
 * Takes a foe out of the room, with its crystal, and whatever else it leaves, where it stood. One that somebody met
 * below brings down is theirs: the room and the floor notice, and the character gets nothing for it.
 */
function fell(game: Game, foe: Foe, harm: Harm, how: Fall = {}): void {
	if (holdHead(game, foe)) return;
	let wasBeaten = isBeaten(foe);
	if (endFoe(game, foe)) {
		if (!wasBeaten) {
			noteBeaten(game, foe);
			tellFall(game, foe, harm, how);
		}
		giveUp(game);
		return;
	}
	if (outlive(game, foe, harm === "fire" ? "fire" : (how.damage ?? null))) return;
	game.room.foes = game.room.foes.filter((other) => other !== foe);
	leaveBurst(game, foe);
	craftOf(foe.species)?.fall?.(game, foe);
	let isTheirs = harm === "other";
	if (!layDown(game, foe) && !isTheirs && hasCrystal(foe)) leaveSpoils(game, foe);
	game.emit("fell", foe, { species: foe.species });
	if (isTheirs) {
		noteFall(game, foe);
		return;
	}
	if (foe.isDummy !== true && canRise(foe.species)) game.lastBeaten = foe.species;
	game.note({ kind: "hunt", species: foe.species });
	noteHunted(game, foe);
	noteGathered(game, foe);
	noteBeaten(game, foe);
	tellFall(game, foe, harm, how);
	let isFirst = isFirstDefeat(game.progress.world, game.floor);
	noteFall(game, foe);
	if (how.blow !== undefined) earnTrophy(game, foe, how.blow);
	earnSetPiece(game, foe, isFirst);
}

/** Agility grows once per roll that something passed through. */
function creditDodge(game: Game): void {
	let { action } = game.hero;
	if (action.kind !== "dodge" || action.evaded) return;
	action.evaded = true;
	game.hero.evaded = 0;
	happen(game, "evade");
	let primed = primeOf(game.progress);
	if (primed > 0) {
		game.hero.primed = primed;
		game.emit("primed", game.hero);
	}
	let isTwoHanded = twoHanderOf(game.progress.gear) !== null;
	tell(game, { kind: "attacked", result: "dodged", isTwoHanded });
	game.train("agility", 10);
}
