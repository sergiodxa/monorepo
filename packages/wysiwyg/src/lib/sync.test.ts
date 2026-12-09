/**
 * Clients editing one document through an authority, over a network whose deliveries the
 * tests hold and release, so every interleaving is explicit: whatever order edits cross in,
 * every client ends on the authority's document.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { describe, expect, test } from "vitest";

import type { Authority, Commit, Push } from "../index.js";

import {
	acceptPush,
	applyPatch,
	caret,
	Collaboration,
	commitsSince,
	createAuthority,
	deleteBackward,
	Editor,
	insertParagraph,
	insertText,
	runsAt,
} from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

/** An authority with its stored document, and the clients it has sent nothing to yet. */
class Server {
	authority: Authority = createAuthority(3);
	document: Markdown.Document;
	clients: Client[] = [];

	constructor(source: string) {
		let parsed = Markdown.parse(source);
		if (parsed.status !== "success") throw new Error("The fixture does not parse");
		this.document = parsed.data.document;
	}

	/** Orders a push and answers it, broadcasting an accepted commit to everyone else. */
	push(from: Client, push: Push): void {
		let outcome = acceptPush(this.authority, push);
		if (outcome.status === "accepted") {
			this.authority = outcome.authority;
			this.document = applyPatch(this.document, outcome.commit.patch);
			for (let client of this.clients) client.inbox.push([outcome.commit]);
		} else if (outcome.status === "behind") {
			from.inbox.push(outcome.commits);
		}
	}
}

/** One person's editor, with the commits sent to it waiting until the test delivers them. */
class Client {
	editor: Editor;
	sync: Collaboration;
	inbox: Commit[][] = [];
	outbox: Push[] = [];

	constructor(server: Server, name: string, source: string) {
		this.editor = new Editor(server.document);
		this.editor.run((state) => ({ ...state, selection: stateOf(source).selection }));
		this.sync = new Collaboration(this.editor, { client: name, version: server.authority.version });
		this.sync.addEventListener("pending", () => {
			let push = this.sync.push();
			if (push) this.outbox.push(push);
		});
		server.clients.push(this);
	}

	/** Types `text` at the caret. */
	type(text: string): void {
		this.editor.run((state) => insertText(state, text), "insertText");
	}
}

/** Delivers every held push and commit until nothing is left in flight. */
function settleAll(server: Server): void {
	for (let round = 0; round < 50; round++) {
		let moved = false;
		for (let client of server.clients) {
			for (let push of client.outbox.splice(0)) {
				server.push(client, push);
				moved = true;
			}
		}
		for (let client of server.clients) {
			for (let commits of client.inbox.splice(0)) {
				client.sync.receive(commits);
				moved = true;
			}
		}
		if (!moved) return;
	}
	throw new Error("The clients never settled");
}

/** @returns The Markdown `document` saves as */
function markdownOf(document: Markdown.Document): string {
	let saved = Markdown.stringify(document);
	if (saved.status !== "success") throw new Error("The document does not save");
	return saved.data;
}

describe("acceptPush", () => {
	test("accepts a push written against the current version and logs it", () => {
		let outcome = acceptPush(createAuthority(3), { client: "a", version: 3, patch: [] });
		expect(outcome.status).toBe("accepted");
		if (outcome.status !== "accepted") return;
		expect(outcome.commit).toEqual({ client: "a", version: 4, patch: [] });
		expect(outcome.authority.version).toBe(4);
	});

	test("answers a stale push with the commits it is missing", () => {
		let authority = createAuthority(3);
		let first = acceptPush(authority, { client: "a", version: 3, patch: [] });
		if (first.status !== "accepted") throw new Error("Not accepted");
		let outcome = acceptPush(first.authority, { client: "b", version: 3, patch: [] });
		expect(outcome).toEqual({ status: "behind", commits: [first.commit] });
	});

	test("asks a client to reload once the log no longer reaches back to its version", () => {
		let authority = createAuthority(0);
		for (let version = 0; version < 3; version++) {
			let outcome = acceptPush(authority, { client: "a", version, patch: [] }, { keep: 2 });
			if (outcome.status === "accepted") authority = outcome.authority;
		}
		expect(commitsSince(authority, 1)?.map((commit) => commit.version)).toEqual([2, 3]);
		expect(commitsSince(authority, 0)).toBeUndefined();
		expect(acceptPush(authority, { client: "b", version: 0, patch: [] })).toEqual({
			status: "reload",
			version: 3,
		});
	});
});

describe("Collaboration", () => {
	test("edits typed apart reach everyone", () => {
		let server = new Server("one\n\ntwo");
		let a = new Client(server, "a", "one|\n\ntwo");
		let b = new Client(server, "b", "one\n\ntwo|");
		a.type("!");
		settleAll(server);
		b.type("?");
		settleAll(server);
		for (let client of [a, b])
			expect(markdownOf(client.editor.state.document)).toBe("one!\n\ntwo?\n");
		expect(markdownOf(server.document)).toBe("one!\n\ntwo?\n");
	});

	test("edits that cross converge on the authority's order, each caret after its own text", () => {
		let server = new Server("ab");
		let a = new Client(server, "a", "a|b");
		let b = new Client(server, "b", "a|b");
		a.type("1");
		b.type("2");
		a.type("3");
		settleAll(server);
		let expected = markdownOf(server.document);
		expect(expected).toBe("a132b\n");
		expect(markdownOf(a.editor.state.document)).toBe(expected);
		expect(markdownOf(b.editor.state.document)).toBe(expected);
		expect(marked(a.editor.state)).toBe("a13|2b\n");
		expect(marked(b.editor.state)).toBe("a132|b\n");
	});

	test("three clients typing over and deleting each other's text converge", () => {
		let server = new Server("Hello world");
		let a = new Client(server, "a", "Hello| world");
		let b = new Client(server, "b", "Hello world|");
		let c = new Client(server, "c", "|Hello world");
		a.type(",");
		b.type("!");
		c.type("@");
		settleAll(server);
		a.editor.run((state) => deleteBackward(state));
		b.type("!");
		c.type(" ");
		a.type(";");
		settleAll(server);
		let expected = markdownOf(server.document);
		expect(expected).toBe("@ Hello; world!!\n");
		for (let client of [a, b, c]) expect(markdownOf(client.editor.state.document)).toBe(expected);
	});

	test("undo takes back only this client's edit, after someone else's landed", () => {
		let server = new Server("ab");
		let a = new Client(server, "a", "a|b");
		let b = new Client(server, "b", "ab|");
		a.type("1");
		b.type("2");
		settleAll(server);
		a.editor.undo();
		settleAll(server);
		for (let client of [a, b]) expect(markdownOf(client.editor.state.document)).toBe("ab2\n");
	});

	test("a commit that arrives twice is applied once", () => {
		let server = new Server("ab");
		let a = new Client(server, "a", "a|b");
		let b = new Client(server, "b", "ab|");
		a.type("1");
		settleAll(server);
		b.sync.receive(server.authority.commits);
		expect(markdownOf(b.editor.state.document)).toBe("a1b\n");
		expect(b.sync.version).toBe(4);
	});

	test("carries a peer's selection through the edits made since they sent it", () => {
		let server = new Server("Hello world");
		let a = new Client(server, "a", "Hello |world");
		let b = new Client(server, "b", "|Hello world");
		a.editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: 6 }, focus: { path: [0], offset: 11 } },
		}));
		let presence = a.sync.presence({ name: "Ana" });
		b.type(">> ");
		settleAll(server);
		b.sync.setPeer("a", presence);
		let [peer] = b.sync.peers();
		expect(peer?.name).toBe("Ana");
		expect(peer?.selection).toEqual({
			anchor: { path: [0], offset: 9 },
			focus: { path: [0], offset: 14 },
		});
		b.sync.setPeer("a", undefined);
		expect(b.sync.peers()).toEqual([]);
	});

	test.each([1, 2, 3, 4, 5, 6, 7, 8])(
		"random edits delivered in random order converge (seed %i)",
		(seed) => {
			let random = seeded(seed);
			let server = new Server("one two\n\nthree four");
			let clients = ["a", "b", "c"].map(
				(name) => new Client(server, name, "|one two\n\nthree four"),
			);
			for (let step = 0; step < 120; step++) {
				let client = clients[Math.floor(random() * clients.length)] as Client;
				edit(client, random);
				deliverSome(server, random);
			}
			settleAll(server);
			let expected = markdownOf(server.document);
			for (let client of clients) {
				expect(markdownOf(client.editor.state.document)).toBe(expected);
				expect(client.sync.hasPending).toBe(false);
			}
		},
	);
});

/** @returns A repeatable random number source in [0, 1), so a failing seed replays */
function seeded(seed: number): () => number {
	let value = seed;
	return () => {
		value = (value * 1103515245 + 12345) % 2147483648;
		return value / 2147483648;
	};
}

/** Moves the caret somewhere in the document and types, deletes or splits a paragraph there. */
function edit(client: Client, random: () => number): void {
	client.editor.run((state) => {
		let blocks = state.document.children.length;
		let path = [Math.floor(random() * blocks)];
		let text = runsAt(state.document, path).reduce(
			(length, run) => length + (run.kind === "text" ? run.text.length : 1),
			0,
		);
		let offset = Math.floor(random() * (text + 1));
		return { ...state, selection: caret({ path, offset }) };
	});
	let roll = random();
	if (roll < 0.6) client.type("xyz"[Math.floor(random() * 3)] as string);
	else if (roll < 0.9) client.editor.run((state) => deleteBackward(state), "deleteContentBackward");
	else client.editor.run((state) => insertParagraph(state), "insertParagraph");
}

/** Delivers a random share of the pushes and commits in flight, leaving the rest held. */
function deliverSome(server: Server, random: () => number): void {
	for (let client of server.clients) {
		if (random() < 0.5) for (let push of client.outbox.splice(0)) server.push(client, push);
	}
	for (let client of server.clients) {
		if (random() < 0.5) for (let commits of client.inbox.splice(0)) client.sync.receive(commits);
	}
}
