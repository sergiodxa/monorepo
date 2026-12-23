/**
 * The translation bundle the i18n benchmarks read: the same messages under the same dotted keys
 * in MessageFormat 2, i18next's JSON format and ICU syntax, sized like a large app's file, so
 * every library resolves equal keys to equal text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What a message holds, which decides its text and the values it reads. */
export type Kind = "text" | "variables" | "plural";

/** One call a page makes: a key and the values its message reads. */
export interface Call {
	key: string;
	values: Record<string, string | number> | undefined;
}

/** Messages nested by dotted key segment, the shape this package and i18next read. */
export interface Bundle {
	[key: string]: string | Bundle;
}

/** One language's messages in the shape each library takes. */
export interface Bundles {
	mf2: Bundle;
	i18next: Bundle;
	icu: Record<string, string>;
}

/** How many pages the bundle has copy for. */
const PAGES = 50;

/** How many messages of each kind a page has, plain text being most of an interface's copy. */
const PER_PAGE: Record<Kind, number> = { text: 14, variables: 4, plural: 2 };

/** Every kind, in the order a page lists them. */
const KINDS: Kind[] = ["text", "variables", "plural"];

/** The bundle in every library's syntax: 1,000 messages at keys such as `pages.page7.text3`. */
export function bundles(): Bundles {
	let mf2: Bundle = {};
	let i18next: Bundle = {};
	let icu: Record<string, string> = {};
	for (let page = 0; page < PAGES; page++) {
		let ours: Bundle = {};
		let theirs: Bundle = {};
		for (let kind of KINDS) {
			for (let index = 0; index < PER_PAGE[kind]; index++) {
				let name = `${kind}${index}`;
				let id = `${page}-${index}`;
				if (kind === "text") {
					ours[name] = theirs[name] = `Guardar los cambios ${id}`;
					icu[`pages.page${page}.${name}`] = `Guardar los cambios ${id}`;
				} else if (kind === "variables") {
					ours[name] = `Hola {$name}, ${id} te espera en {$place}`;
					theirs[name] = `Hola {{name}}, ${id} te espera en {{place}}`;
					icu[`pages.page${page}.${name}`] = `Hola {name}, ${id} te espera en {place}`;
				} else {
					ours[name] =
						`.input {$count :number}\n.match $count\none {{{$count} mensaje ${id}}}\n* {{{$count} mensajes ${id}}}`;
					theirs[`${name}_one`] = `{{count, number}} mensaje ${id}`;
					theirs[`${name}_many`] = `{{count, number}} mensajes ${id}`;
					theirs[`${name}_other`] = `{{count, number}} mensajes ${id}`;
					icu[`pages.page${page}.${name}`] =
						`{count, plural, one {# mensaje ${id}} other {# mensajes ${id}}}`;
				}
			}
		}
		mf2[`page${page}`] = ours;
		i18next[`page${page}`] = theirs;
	}
	return { mf2: { pages: mf2 }, i18next: { pages: i18next }, icu };
}

/** The calls that translate every message of `kinds` once, page by page. */
export function calls(kinds: Kind[] = KINDS): Call[] {
	let list: Call[] = [];
	for (let page = 0; page < PAGES; page++) {
		for (let kind of kinds) {
			for (let index = 0; index < PER_PAGE[kind]; index++) {
				list.push({ key: `pages.page${page}.${kind}${index}`, values: values(kind, page + index) });
			}
		}
	}
	return list;
}

/** The values a message of `kind` reads, varied by `seed`; plain text reads none. */
function values(kind: Kind, seed: number): Call["values"] {
	if (kind === "text") return undefined;
	if (kind === "plural") return { count: seed };
	return { name: `Ana ${seed}`, place: `Lima ${seed}` };
}
