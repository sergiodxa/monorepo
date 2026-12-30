#!/usr/bin/env bun
/**
 * Walks every floor of many playthroughs and prints whatever a character could not reach, with how often each outline
 * and size comes out. Run it with `bun app/test/floors.ts --seeds 40`, narrow it with `--from 1 --to 120`, or see the
 * rooms of one floor with `--draw 7 --seed 3`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import type { MaybeWorld } from "../services/game/world/geometry";

import { isHall, spanOf } from "../services/game/world/geometry";
import { isPlain } from "../services/game/world/outlines";

import { problemsOn, roomsOn } from "./walks";

let { values } = parseArgs({
	options: {
		seeds: { type: "string", default: "20" },
		seed: { type: "string", default: "1" },
		from: { type: "string", default: "1" },
		to: { type: "string", default: "120" },
		draw: { type: "string" },
	},
});

/** Writes a line for whoever ran the script. */
function print(line: string): void {
	process.stdout.write(`${line}\n`);
}

/** The size of a room in screens, and whether anything is cut out of it. */
function nameOf(room: MaybeWorld): string {
	let { across, down } = spanOf(room);
	let size = `${across}x${down}`;
	if (isHall(room)) return `${size} hall`;
	if (across * down > 1) return `${size} large`;
	return `${size} ${isPlain(room) ? "plain" : "cut"}`;
}

/** Prints the rooms of a floor, with their foes. */
function draw(seed: number, floor: number): void {
	for (let { at, doors, fixtures, foes, id, tiles, world } of roomsOn(seed, floor)) {
		print(`\n${id} ${world?.kind} ${world?.style} at ${at.x} ${at.y} ${JSON.stringify(doors)}`);
		let signs = tiles.map((line, row) =>
			Array.from(line, (sign, column) => (sign === "." ? world!.ground[row]![column]! : sign)),
		);
		for (let { x, y } of fixtures) signs[Math.floor(y / 16)]![Math.floor(x / 16)] = "F";
		for (let { x, y } of foes) signs[Math.floor(y / 16)]![Math.floor(x / 16)] = "E";
		for (let line of signs) print(line.join(""));
	}
}

if (values.draw !== undefined) draw(Number(values.seed), Number(values.draw));
else {
	let problems: string[] = [];
	let counts: Record<string, number> = {};
	let floors = 0;
	for (let seed = 1; seed <= Number(values.seeds); seed++) {
		for (let floor = Number(values.from); floor <= Number(values.to); floor++) {
			problems.push(...problemsOn(seed, floor));
			floors++;
			for (let room of roomsOn(seed, floor)) {
				let name = nameOf(room);
				counts[name] = (counts[name] ?? 0) + 1;
			}
		}
	}
	for (let problem of problems.slice(0, 40)) print(problem);
	print(`${floors} floors walked, ${problems.length} problems`);
	for (let [name, count] of Object.entries(counts))
		print(`${name}: ${(count / floors).toFixed(2)} on each floor`);
}
