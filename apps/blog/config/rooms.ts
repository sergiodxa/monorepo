/**
 * The rooms of the house: every way the site presents the author's posts, collections and
 * outside activity, declared in code because a room stores nothing of its own. A room's slug
 * is its path at the root and the `room` a post may be filed under.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every room a post can be filed in, in the order the hallway walks them. */
export const ROOM_SLUGS = [
	"study",
	"workshop",
	"schoolroom",
	"library",
	"screening-room",
	"music-room",
	"game-room",
	"living-room",
	"attic",
] as const;

/** A room's slug, which is also its path. */
export type RoomSlug = (typeof ROOM_SLUGS)[number];

/** The outside sources a room can show a shelf from. */
export type IntegrationName = "anilist" | "apple-music";

/** How a room presents itself and which content it gathers when nothing names a room. */
export interface RoomDefinition {
	slug: RoomSlug;
	/** The room's name as signs and headings show it. */
	name: string;
	/** One line on what the room holds, in the author's voice. */
	purpose: string;
	/** The material the room's hallway door and preview are drawn in. */
	material:
		| "paper"
		| "blueprint"
		| "chalkboard"
		| "shelf"
		| "velvet"
		| "stereo"
		| "felt"
		| "hearth"
		| "archive";
	/** Post kinds whose primary room this is when a post names none. */
	kinds: ReadonlyArray<string>;
	/** Topic types the room shelves. */
	topicTypes: ReadonlyArray<string>;
	/** Outside sources the room shows, each omitted while its snapshot is missing. */
	integrations: ReadonlyArray<IntegrationName>;
}

/**
 * The house's rooms. A note with an outside reference belongs to the room of its provider
 * rather than its kind's; `primaryRoomOf` in `app/services/rooms.ts` applies that rule.
 */
export const ROOMS: Readonly<Record<RoomSlug, RoomDefinition>> = {
	study: {
		slug: "study",
		name: "The Study",
		purpose: "Things I know and share: articles, tutorials and the words I define.",
		material: "paper",
		kinds: ["article", "tutorial", "glossary", "bookmark"],
		topicTypes: ["series"],
		integrations: [],
	},
	workshop: {
		slug: "workshop",
		name: "The Workshop",
		purpose: "Things I build: apps, libraries, experiments and every release.",
		material: "blueprint",
		kinds: ["release"],
		topicTypes: ["project"],
		integrations: [],
	},
	schoolroom: {
		slug: "schoolroom",
		name: "The Schoolroom",
		purpose: "Things I am learning, one folder per subject and loose sheets for the rest.",
		material: "chalkboard",
		kinds: ["til"],
		topicTypes: ["notebook"],
		integrations: [],
	},
	library: {
		slug: "library",
		name: "The Library",
		purpose: "Stories I write and stories I read.",
		material: "shelf",
		kinds: ["chapter"],
		topicTypes: ["story"],
		integrations: ["anilist"],
	},
	"screening-room": {
		slug: "screening-room",
		name: "The Screening Room",
		purpose: "Things I watch, and what I thought of them.",
		material: "velvet",
		kinds: [],
		topicTypes: [],
		integrations: ["anilist"],
	},
	"music-room": {
		slug: "music-room",
		name: "The Music Room",
		purpose: "Things I listen to, and the playlists I make.",
		material: "stereo",
		kinds: [],
		topicTypes: [],
		integrations: ["apple-music"],
	},
	"game-room": {
		slug: "game-room",
		name: "The Game Room",
		purpose: "Things I play, on a screen or on a table.",
		material: "felt",
		kinds: [],
		topicTypes: [],
		integrations: [],
	},
	"living-room": {
		slug: "living-room",
		name: "The Living Room",
		purpose: "Things I live and think about, written down as they come.",
		material: "hearth",
		kinds: ["note"],
		topicTypes: [],
		integrations: [],
	},
	attic: {
		slug: "attic",
		name: "The Attic",
		purpose: "Things I keep: retired projects and what came before.",
		material: "archive",
		kinds: [],
		topicTypes: [],
		integrations: [],
	},
};
