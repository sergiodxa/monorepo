/**
 * The cabinet's catalogue: every object from every drawer as one accession record, numbered
 * in the order it entered its drawer. Search, the accession register and every cross-drawer
 * link read from it, so an object is named the same way wherever it appears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CollectionId, ObjectRef } from "./collections";

import { catalogueNumber, labelDate } from "./collections";
import { FILMS, MOODS } from "./films";
import { GAME_STATUSES, GAMES } from "./games";
import { JOURNEYS } from "./journeys";
import { KEYS, MATERIALS } from "./keys";
import { SUBJECTS } from "./learning";
import { ALBUMS } from "./photographs";
import { RECORDS } from "./records";
import { PROJECT_STATUSES, PROJECTS } from "./workbench";
import { FORMS, PIECES } from "./writing";

/** One object as the catalogue lists it. */
export interface Accession {
	collection: CollectionId;
	slug: string;
	number: string;
	title: string;
	/** Who made it, where it is from or what kind it is, under the title. */
	byline: string;
	summary: string;
	added: string;
	/** The page path under the site, a fragment of the learning page for a subject. */
	path: string;
	/** Every word a search matches against, lower-cased. */
	haystack: string;
}

/** The fields an object contributes before it is numbered. */
interface Draft {
	slug: string;
	title: string;
	byline: string;
	summary: string;
	added: string;
	words: readonly string[];
}

/** The fields every drawer's objects give the catalogue, keyed by drawer. */
const DRAFTS: Record<CollectionId, readonly Draft[]> = {
	photographs: ALBUMS.map((album) => ({
		slug: album.slug,
		title: album.title,
		byline: `${album.place}, ${album.year}`,
		summary: album.intro,
		added: album.added,
		words: [album.film, album.camera, ...album.frames.map((frame) => frame.caption)],
	})),
	records: RECORDS.map((record) => ({
		slug: record.slug,
		title: record.title,
		byline: `${record.artist}, ${record.year}`,
		summary: record.liner[0] ?? "",
		added: record.added,
		words: [
			record.genre,
			record.format,
			record.label,
			record.provenance,
			...record.sides.flatMap((side) =>
				side.tracks.map((track) => `${track.title} ${track.note ?? ""}`),
			),
		],
	})),
	games: GAMES.map((game) => ({
		slug: game.slug,
		title: game.title,
		byline: `${game.platform}, ${GAME_STATUSES[game.status].label}`,
		summary: game.verdict,
		added: game.added,
		words: [game.genre, ...game.notes],
	})),
	journeys: JOURNEYS.map((journey) => ({
		slug: journey.slug,
		title: journey.title,
		byline: `${journey.region}, ${journey.country}`,
		summary: journey.intro,
		added: journey.added,
		words: journey.days.flatMap((day) => [day.place, day.title, ...day.entry]),
	})),
	films: FILMS.map((film) => ({
		slug: film.slug,
		title: film.title,
		byline: `${film.director}, ${film.year}`,
		summary: film.watchWhen,
		added: film.added,
		words: [
			MOODS[film.mood],
			film.country,
			...film.why,
			...film.moments.map((moment) => moment.note),
		],
	})),
	keys: KEYS.map((key) => ({
		slug: key.slug,
		title: key.name,
		byline: `${MATERIALS[key.material].label}, ${key.era}`,
		summary: key.opened,
		added: key.added,
		words: [key.found, ...key.story],
	})),
	writing: PIECES.map((piece) => ({
		slug: piece.slug,
		title: piece.title,
		byline: `${FORMS[piece.form].slice(0, -1)}, ${labelDate(piece.written)}`,
		summary: piece.dek,
		added: piece.added,
		words: piece.body,
	})),
	workbench: PROJECTS.map((project) => ({
		slug: project.slug,
		title: project.name,
		byline: PROJECT_STATUSES[project.status],
		summary: project.itch,
		added: project.added,
		words: [...project.parts, ...project.description, project.lesson],
	})),
	learning: SUBJECTS.map((subject) => ({
		slug: subject.slug,
		title: subject.name,
		byline: subject.stage,
		summary: subject.goal,
		added: subject.since,
		words: [subject.thisWeek, subject.next, subject.hard, ...subject.sources],
	})),
};

/**
 * Numbers one drawer's drafts by the date each entered it, so the oldest object is 001 and a
 * new one takes the next number rather than renumbering the rest.
 */
function accession(collection: CollectionId, drafts: readonly Draft[]): Accession[] {
	let byDate = [...drafts].sort((a, b) => a.added.localeCompare(b.added));
	return drafts.map((draft) => ({
		collection,
		slug: draft.slug,
		number: catalogueNumber(collection, byDate.indexOf(draft) + 1),
		title: draft.title,
		byline: draft.byline,
		summary: draft.summary,
		added: draft.added,
		path: collection === "learning" ? `learning#${draft.slug}` : `${collection}/${draft.slug}`,
		haystack: [draft.title, draft.byline, draft.summary, ...draft.words].join(" ").toLowerCase(),
	}));
}

/** Every object in the cabinet, drawer by drawer, each drawer in its own display order. */
export const CATALOGUE: readonly Accession[] = (Object.keys(DRAFTS) as CollectionId[]).flatMap(
	(collection) => accession(collection, DRAFTS[collection]),
);

/**
 * The catalogue record for one object.
 *
 * @returns The record, or `null` for a slug its drawer does not hold.
 */
export function findAccession(collection: CollectionId, slug: string): Accession | null {
	return CATALOGUE.find((entry) => entry.collection === collection && entry.slug === slug) ?? null;
}

/**
 * The catalogue records a list of cross-drawer pointers names, with the reason each was
 * kept, skipping any pointer to an object no drawer holds.
 */
export function resolveRefs(refs: readonly ObjectRef[] | undefined) {
	return (refs ?? []).flatMap((ref) => {
		let entry = findAccession(ref.collection, ref.slug);
		return entry === null ? [] : [{ entry, because: ref.because }];
	});
}

/**
 * Searches every drawer for objects whose words contain every term of the query.
 *
 * @param query What the visitor typed; blank finds nothing.
 * @returns The matching records, in catalogue order.
 */
export function searchCatalogue(query: string): Accession[] {
	let terms = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (terms.length === 0) return [];
	return CATALOGUE.filter((entry) => terms.every((term) => entry.haystack.includes(term)));
}

/** Every object newest-first, the order the accession register prints them in. */
export function register(): Accession[] {
	return [...CATALOGUE].sort((a, b) => b.added.localeCompare(a.added));
}
