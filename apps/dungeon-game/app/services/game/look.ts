/**
 * The choices that make a character's look: hair, skin, eyes, clothes and the paint on their armor.
 * Only names live here, so a saved character keeps its look when the art changes a color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Hairstyles. */
export const HAIRSTYLES = ["tousled", "cropped", "curly", "long", "ponytail"] as const;

/** Natural hair colors. */
export const HAIR_COLORS = ["black", "brown", "blond", "red", "gray"] as const;

/** Skin tones, from the lightest to the darkest. */
export const SKINS = ["pale", "light", "tan", "brown", "dark"] as const;

/** Natural eye colors. */
export const EYES = ["brown", "hazel", "green", "blue", "gray", "black"] as const;

/** Cloth and paint colors; the first four pair two colors, the second one in the details. */
export const DYES = [
	"scarlet-gold",
	"green-silver",
	"blue-bronze",
	"yellow-black",
	"blue",
	"green",
	"red",
	"purple",
	"cream",
	"black",
	"gray",
	"white",
	"brown",
	"orange",
	"yellow",
	"sky",
	"pink",
] as const;

/** One of the hairstyles. */
export type Hairstyle = (typeof HAIRSTYLES)[number];

/** One of the hair colors. */
export type HairColor = (typeof HAIR_COLORS)[number];

/** One of the skin tones. */
export type Skin = (typeof SKINS)[number];

/** One of the eye colors. */
export type EyeColor = (typeof EYES)[number];

/** One of the cloth and paint colors. */
export type Dye = (typeof DYES)[number];

/** Everything the player chose about how their character looks. */
export interface Look {
	hair: Hairstyle;
	hairColor: HairColor;
	skin: Skin;
	eyes: EyeColor;
	cloth: Dye;
	/** The color painted on the armor, or null to leave the bare material. */
	paint: Dye | null;
}

/** The look a new character starts with, painted to match so the clothes show over leather. */
export const DEFAULT_LOOK: Look = {
	hair: "tousled",
	hairColor: "brown",
	skin: "light",
	eyes: "brown",
	cloth: "blue-bronze",
	paint: "blue-bronze",
};
