/**
 * The version lists the benchmarks read, built from a seeded generator so every runtime and
 * every library sees the same text: release histories shaped like a registry's, with patch
 * trains, alpha, beta and rc runs before a minor or major, canary builds and nightlies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A small linear congruential generator, so the corpus is the same on every runtime.
 *
 * @param seed - The starting state
 * @returns The next pseudo-random integer on each call
 */
function generator(seed: number): () => number {
	let state = seed;
	return () => {
		state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
		return state >>> 8;
	};
}

/**
 * Text a registry listing or a tag list holds beside its versions, which every library
 * compared refuses: dist-tag names, short and padded versions, an empty prerelease.
 */
const NOT_VERSIONS = [
	"latest",
	"next",
	"1.2",
	"1.0",
	"01.0.0",
	"1.0.0.0",
	"1.0.0-",
	"1.0.0-01",
	"2.x",
	"",
];

/** A date written the way nightly and canary builds stamp it. */
function stamp(next: () => number): string {
	let month = String(1 + (next() % 12)).padStart(2, "0");
	let day = String(1 + (next() % 28)).padStart(2, "0");
	return `${2019 + (next() % 8)}${month}${day}`;
}

/** The prerelease train published before `version`, in one of the shapes registries carry. */
function prereleases(version: string, next: () => number): string[] {
	let shape = next() % 6;
	let count = 1 + (next() % 12);
	let train: string[] = [];
	for (let index = 0; index < count; index++) {
		if (shape === 0) train.push(`${version}-alpha.${index}`);
		else if (shape === 1) train.push(`${version}-beta.${index}`);
		else if (shape === 2) train.push(`${version}-rc.${index + 1}`);
		else if (shape === 3) train.push(`${version}-next.${index}`);
		else if (shape === 4) {
			let hash = (next() & 0xfff_ffff).toString(16).padStart(7, "0");
			train.push(`${version}-canary-${hash}-${stamp(next)}`);
		} else train.push(`${version}-dev.${stamp(next)}`);
	}
	return train;
}

/**
 * One package's history in publish order: patches most of the time, a minor or a major now
 * and then, each new line preceded by a prerelease train.
 */
function history(next: () => number, count: number): string[] {
	let versions: string[] = [];
	let major = next() % 3;
	let minor = next() % 4;
	let patch = 0;
	while (versions.length < count) {
		let roll = next() % 20;
		if (roll === 0) {
			major++;
			minor = 0;
			patch = 0;
		} else if (roll < 5) {
			minor++;
			patch = 0;
		} else patch++;
		let version = `${major}.${minor}.${patch}`;
		if (patch === 0 && next() % 2 === 0) versions.push(...prereleases(version, next));
		versions.push(version);
	}
	return versions.slice(0, count);
}

/**
 * Published versions from several packages in a shuffled order, as a sort receives a
 * registry listing merged across packages, each a flat string as `JSON.parse` hands it over.
 *
 * @param count - How many versions to answer
 * @param options.invalid - Whether one entry in twenty is text that is no version
 */
export function publishedVersions(count: number, options: { invalid: boolean }): string[] {
	let next = generator(0x5e_3e_12);
	let versions: string[] = [];
	while (versions.length < count) versions.push(...history(next, 400 + (next() % 800)));
	versions.length = count;
	if (options.invalid) {
		for (let index = 0; index < count; index += 20) {
			versions[index + (next() % 20)] = NOT_VERSIONS[next() % NOT_VERSIONS.length] ?? "";
		}
		versions.length = count;
	}
	for (let index = count - 1; index > 0; index--) {
		let other = next() % (index + 1);
		let held = versions[index] ?? "";
		versions[index] = versions[other] ?? "";
		versions[other] = held;
	}
	return JSON.parse(JSON.stringify(versions)) as string[];
}
