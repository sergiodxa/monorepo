/**
 * The animals a character can ride, in the order they are found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every animal to ride. */
export const MOUNTS = [
	"capybara",
	"hare",
	"armadillo",
	"lizard",
	"otter",
	"llama",
	"skunk",
	"fox",
	"beetle",
	"boar",
	"porcupine",
] as const;

/** One of the animals to ride. */
export type MountId = (typeof MOUNTS)[number];
