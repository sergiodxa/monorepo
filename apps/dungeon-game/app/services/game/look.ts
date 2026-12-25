/**
 * The choices that make a character's look: hair, face, skin, eyes, what they wear on the face, clothes
 * and the paint on their armor. Only names live here, so a saved character keeps its look when the art
 * changes a color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Hairstyles. */
export const HAIRSTYLES = [
	"tousled",
	"cropped",
	"curly",
	"long",
	"ponytail",
	"bald",
	"buzz",
	"mohawk",
	"undercut",
	"parted",
	"swept",
	"afro",
	"puffs",
	"bun",
	"bob",
	"cornrows",
	"locs",
	"braids",
	"ringlets",
] as const;

/** Hair colors: the natural ones from the darkest to the lightest, and then the dyed ones. */
export const HAIR_COLORS = [
	"black",
	"dark-brown",
	"chestnut",
	"brown",
	"light-brown",
	"red",
	"copper",
	"blond",
	"ash",
	"platinum",
	"salt",
	"gray",
	"white",
	"crimson",
	"pink",
	"violet",
	"blue",
	"teal",
	"green",
] as const;

/** Skin tones, from the lightest to the darkest. */
export const SKINS = [
	"pale",
	"rosy",
	"ivory",
	"light",
	"peach",
	"golden",
	"tan",
	"olive",
	"copper",
	"bronze",
	"brown",
	"umber",
	"mahogany",
	"dark",
	"cocoa",
	"ebony",
] as const;

/** Eye colors: the natural ones first. */
export const EYES = [
	"brown",
	"hazel",
	"green",
	"blue",
	"gray",
	"black",
	"amber",
	"violet",
	"crimson",
] as const;

/** Faces: the eyes, the brows, the mouth or the jaw that tell one apart. */
export const FACES = [
	"classic",
	"big",
	"calm",
	"almond",
	"dots",
	"fierce",
	"brows",
	"closed",
	"smile",
	"serious",
	"square",
] as const;

/** Facial hair, in the color of the hair. */
export const BEARDS = ["none", "stubble", "moustache", "goatee", "beard", "long-beard"] as const;

/** What a face carries, one at a time. */
export const MARKS = ["none", "blush", "lips", "scar-eye", "glasses", "patch"] as const;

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

/** One of the faces. */
export type Face = (typeof FACES)[number];

/** One of the kinds of facial hair. */
export type Beard = (typeof BEARDS)[number];

/** One of the things a face carries. */
export type Mark = (typeof MARKS)[number];

/** One of the cloth and paint colors. */
export type Dye = (typeof DYES)[number];

/** What tells apart two characters with the same hair and colors. Any of them goes with any other. */
export interface Features {
	face: Face;
	beard: Beard;
	mark: Mark;
	earrings: boolean;
	pointedEars: boolean;
	/** A white streak in the hair. */
	streak: boolean;
}

/** Everything the player chose about how their character looks. */
export interface Look extends Features {
	hair: Hairstyle;
	hairColor: HairColor;
	skin: Skin;
	eyes: EyeColor;
	cloth: Dye;
	/** The color painted on the armor, or null to leave the bare material. */
	paint: Dye | null;
}

/** A look of which only the hair and the colors may be known, as the people of the town have. */
export type Likeness = Omit<Look, keyof Features> & Partial<Features>;

/** The face of whoever chose nothing about it, which is the one every character had at first. */
export const PLAIN: Features = {
	face: "classic",
	beard: "none",
	mark: "none",
	earrings: false,
	pointedEars: false,
	streak: false,
};

/** Hair colors a white streak would be lost in. */
const PALE_HAIR: ReadonlySet<HairColor> = new Set<HairColor>(["platinum", "white"]);

/** Whether a white streak would show: it needs hair, and hair of another color. */
export function showsStreak({ hair, hairColor }: Likeness): boolean {
	return hair !== "bald" && !PALE_HAIR.has(hairColor);
}

/** The look a new character starts with, painted to match so the clothes show over leather. */
export const DEFAULT_LOOK: Look = {
	...PLAIN,
	hair: "tousled",
	hairColor: "brown",
	skin: "light",
	eyes: "brown",
	cloth: "blue-bronze",
	paint: "blue-bronze",
};
