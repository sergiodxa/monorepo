/**
 * Every look of its own a worn piece has, by the id of the piece, so whoever draws the character finds it by what
 * the slot holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BodyAttire, FeetAttire, HeadAttire, Tones } from "./attire";

import { HERO_BODIES, HERO_FEET, HERO_HANDS, HERO_HEADS } from "./heroes";

/** A piece with a look of its own on the head. */
export type HeadLook = keyof typeof HERO_HEADS;

/** A piece with a look of its own on the body. */
export type BodyLook = keyof typeof HERO_BODIES;

/** A piece with a look of its own on the feet. */
export type FeetLook = keyof typeof HERO_FEET;

/** A pair of cestuses with colors of its own. */
export type HandsLook = keyof typeof HERO_HANDS;

/** What each piece looks like on the head. */
export const HEADS: Readonly<Record<HeadLook, HeadAttire>> = { ...HERO_HEADS };

/** What each piece looks like on the body. */
export const BODIES: Readonly<Record<BodyLook, BodyAttire>> = { ...HERO_BODIES };

/** What each piece looks like on the feet. */
export const FEET: Readonly<Record<FeetLook, FeetAttire>> = { ...HERO_FEET };

/** The colors of each pair of cestuses. */
export const HANDS: Readonly<Record<HandsLook, Tones>> = { ...HERO_HANDS };
