/**
 * The bronze of a shield made of light, which lets what is behind it through. Shared by the animations of the
 * magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The keys a round shield is drawn with: its rim, its face from light to shade, and its sign. */
export interface Bronze {
	rim: string;
	face: string;
	sign: string;
	pupil: string;
}

/** The bronze of a shield made of light, which lets what is behind it through. */
export const LIT: Bronze = { rim: "h", face: "d", sign: "h", pupil: "g" };
