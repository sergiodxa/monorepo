/**
 * Every sound of the game, written as a tiny score and rendered to samples in the browser. Each one
 * has three variants, so a chain of hits does not repeat itself. Their recipes live by kind under
 * `sounds/`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderScore } from "@sdxc/synth";

import type { Recipe } from "./sounds/recipe";

import { air } from "./sounds/air";
import { company } from "./sounds/company";
import { everyday } from "./sounds/everyday";
import { bosses, foes } from "./sounds/foes";
import { kings } from "./sounds/kings";
import { lords } from "./sounds/lords";
import { spells } from "./sounds/spells";
import { styles } from "./sounds/styles/index";
import { tiamat } from "./sounds/tiamat";
import { weapons } from "./sounds/weapons";
import { world } from "./sounds/world";

/** Samples per second of every rendered sound. */
export const SAMPLE_RATE = 44_100;

/** How many versions each sound has. */
export const VARIANTS = 3;

/** Seconds a sound with an echo goes on after its last note, and the fade every sound ends with. */
const ENDING = { echo: 0.35, fade: 0.02 } as const;

/** Seconds a beat lasts in a recipe. */
const BEAT = 0.5;

/**
 * How an ear weighs a sound: how long a loud moment is, in seconds, the hertz under which it hears
 * little, and those over which it hears more, with how much more.
 */
const EAR = { moment: 0.1, low: 80, high: 1500, more: 0.6 } as const;

/** Every recipe, by name. */
const RECIPES = {
	...everyday,
	...weapons,
	...spells,
	...foes,
	...bosses,
	...kings,
	...lords,
	...world,
	...styles,
	...company,
	...tiamat,
	...air,
};

/** The name of a sound. */
export type SoundName = keyof typeof RECIPES;

/** The sound with a name that comes from outside, or null when the game has none called that. */
export function soundNamed(name: unknown): SoundName | null {
	return namesOf(RECIPES).find((known) => known === name) ?? null;
}

/** The names of some recipes, in the order they are written. */
function namesOf<Name extends SoundName>(group: Record<Name, unknown>): Name[] {
	return Object.keys(group) as Name[];
}

/**
 * The sounds heard on every trip, in the order they are prepared as soon as there is audio. The rest
 * are in {@link SOUND_SETS}, so a page holds only what its place needs.
 */
export const SOUND_NAMES: SoundName[] = namesOf(everyday);

/** The other sounds, by when they are needed. */
export const SOUND_SETS = {
	weapons: namesOf(weapons),
	spells: namesOf(spells),
	foes: namesOf(foes),
	bosses: namesOf(bosses),
	kings: namesOf(kings),
	lords: namesOf(lords),
	world: namesOf(world),
	styles: namesOf(styles),
	company: namesOf(company),
	tiamat: namesOf(tiamat),
	air: namesOf(air),
};

/** How much of the way to its input a one-pole filter goes in each sample. */
function easeOf(hertz: number): number {
	return 1 - Math.exp((-2 * Math.PI * hertz) / SAMPLE_RATE);
}

/** How loud the loudest moment of a sound is to the ear, from 0 up. */
export function loudnessOf(samples: Float32Array): number {
	let moment = Math.min(samples.length, Math.round(EAR.moment * SAMPLE_RATE));
	let [lowEase, highEase] = [easeOf(EAR.low), easeOf(EAR.high)];
	let heard = new Float64Array(samples.length);
	let [low, middle, sum, most] = [0, 0, 0, 0];
	for (let at = 0; at < samples.length; at++) {
		let sample = samples[at]!;
		low += (sample - low) * lowEase;
		middle += (sample - middle) * highEase;
		heard[at] = (sample - low + (sample - middle) * EAR.more) ** 2;
		sum += heard[at]! - (at >= moment ? heard[at - moment]! : 0);
		most = Math.max(most, sum);
	}
	return Math.sqrt(most / moment);
}

/** Renders a recipe with every note and echo to its end, before its level is settled. */
function perform({ blips, effects = [] }: Recipe, variant: number): Float32Array {
	return renderScore(
		{
			tempo: 60 / BEAT,
			seed: 40 + variant,
			tracks: blips.map(({ at = 0, gain = 1, instrument, length, pitch }) => {
				let { attack, decay } = instrument.envelope;
				let held = length ?? Math.max(0.9, (attack + decay) / BEAT);
				return { instrument, gain, notes: [{ at, length: held, pitch }] };
			}),
			effects,
		},
		{ limit: false, sampleRate: SAMPLE_RATE, tail: effects.length === 0 ? 0.03 : ENDING.echo },
	);
}

/** Renders one variant of a sound, at its level, with its peaks rounded off and its end in silence. */
export function renderSound(name: SoundName, variant: number): Float32Array {
	let recipe: Recipe = RECIPES[name](variant);
	let samples = perform(recipe, variant);
	let gain = recipe.loudness === undefined ? 1 : 10 ** (recipe.loudness / 20) / loudnessOf(samples);
	let fade = ENDING.fade * SAMPLE_RATE;
	return samples.map(
		(sample, at) => Math.tanh(sample * gain) * Math.min(1, (samples.length - 1 - at) / fade),
	);
}
