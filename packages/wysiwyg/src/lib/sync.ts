/**
 * Several people editing one document through an authority that orders their patches. The
 * authority is a pure function over a version and a log, so it runs in any server, queue or
 * test; the client follows an editor, sends its edits and rebases them over everyone else's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Decoration } from "./decorations.js";
import type { Editor, EditorChangeEvent } from "./editor.js";
import type { Patch } from "./patch.js";
import type { Selection } from "./state.js";

import { TypedEventTarget } from "./events.js";
import { applyPatch, diff, mapSelection, transform } from "./patch.js";
import { isCollapsed } from "./state.js";
import { emptyParagraph, textblocks } from "./tree.js";

/** One accepted patch: the version it made, and the client that sent it. */
export interface Commit {
	version: number;
	client: string;
	patch: Patch;
}

/** What an authority stores: its current version and the most recent commits, oldest first. */
export interface Authority {
	version: number;
	commits: Commit[];
}

/** A client's unconfirmed edits, written against the version it last saw. */
export interface Push {
	client: string;
	version: number;
	patch: Patch;
}

/**
 * What an authority answers a push with: the commit it made, the commits the client is
 * missing, or that its log no longer reaches back to the client's version.
 */
export type PushOutcome =
	| { status: "accepted"; authority: Authority; commit: Commit }
	| { status: "behind"; commits: Commit[] }
	| { status: "reload"; version: number };

/** @returns An authority over a document stored at `version` */
export function createAuthority(version = 0): Authority {
	return { version, commits: [] };
}

/**
 * Orders one push: it is accepted when written against the current version, and otherwise
 * answered with what the client is missing, so it rebases and sends again. The caller stores
 * the new authority, applies the commit to its stored document and sends it to every client.
 *
 * @param options.keep - How many commits the log keeps for clients that fall behind
 * @example let outcome = acceptPush(authority, push); if (outcome.status === "accepted") broadcast(outcome.commit);
 */
export function acceptPush(
	authority: Authority,
	push: Push,
	options: { keep?: number } = {},
): PushOutcome {
	if (push.version !== authority.version) {
		let commits = commitsSince(authority, push.version);
		if (!commits) return { status: "reload", version: authority.version };
		return { status: "behind", commits };
	}
	let commit: Commit = { version: authority.version + 1, client: push.client, patch: push.patch };
	let commits = [...authority.commits, commit].slice(-(options.keep ?? 1000));
	return { status: "accepted", authority: { version: commit.version, commits }, commit };
}

/** @returns The commits after `version`, or `undefined` when the log no longer reaches back to it */
export function commitsSince(authority: Authority, version: number): Commit[] | undefined {
	if (version > authority.version) return undefined;
	let oldest = authority.commits[0]?.version ?? authority.version + 1;
	if (version < oldest - 1) return undefined;
	return authority.commits.filter((commit) => commit.version > version);
}

/** Where someone else is in the document, as the client they edit from last sent it. */
export interface Peer {
	client: string;
	/** The version the selection was written against. */
	version: number;
	selection: Selection;
	/** A name to show beside the caret. */
	name?: string;
	/** The highlight their selection is drawn with, styled by `::highlight(name)`. */
	highlight?: string;
}

/** A commit the client applied, with the documents around it, to carry older selections forward. */
interface Applied {
	version: number;
	before: Markdown.Document;
	patch: Patch;
	after: Markdown.Document;
}

/** How many applied commits are kept to bring a lagging peer's selection up to date. */
const RECENT_COMMITS = 50;

/** The events a {@link Collaboration} dispatches. */
interface CollaborationEvents {
	/** There are local edits to send; call `push()` and send what it returns. */
	pending: Event;
	/** Someone else's selection moved, came or went. */
	peers: Event;
}

/**
 * @returns The edit that gives `document` an empty paragraph when it has nowhere to type, as
 * when people delete the blocks each other kept at once; sent as this client's own edit, it
 * reaches everyone, so every copy converges on a document a caret can stand in
 */
function textblockRefill(document: Markdown.Document): Patch {
	if (textblocks(document).length > 0) return [];
	let path = `/children/${document.children.length}`;
	return [{ op: "add", path, value: emptyParagraph() }];
}

/**
 * Follows one editor in a shared document: it collects the local edits, hands them out as a
 * push, and applies commits in the authority's order, rebasing the edits not yet confirmed
 * over them. Transport is the app's: send what `push()` returns and pass back what arrives.
 *
 * @example sync.addEventListener("pending", () => socket.send(JSON.stringify(sync.push())))
 */
export class Collaboration extends TypedEventTarget<CollaborationEvents> {
	readonly editor: Editor;
	readonly client: string;
	#version: number;
	#base: Markdown.Document;
	#unconfirmed: Patch = [];
	#sending = false;
	#recent: Applied[] = [];
	#peers = new Map<string, Peer>();
	#controller = new AbortController();

	/**
	 * @param editor - The editor whose document is the one stored at `version`
	 * @param options.client - This client's id, unique among everyone editing
	 * @param options.version - The version the editor's document is at
	 */
	constructor(editor: Editor, options: { client: string; version: number }) {
		super();
		this.editor = editor;
		this.client = options.client;
		this.#version = options.version;
		this.#base = editor.state.document;
		let signal = this.#controller.signal;
		editor.addEventListener("change", (event) => this.#local(event), { signal });
		editor.decorate(() => this.#decorations(), { signal });
	}

	/** The last version the authority confirmed to this client. */
	get version(): number {
		return this.#version;
	}

	/** Whether local edits are waiting for the authority to confirm them. */
	get hasPending(): boolean {
		return this.#unconfirmed.length > 0;
	}

	/**
	 * @returns The local edits to send, or `undefined` while nothing is waiting or a push is
	 * already out; after a rejection, `receive` the missing commits and push again
	 */
	push(): Push | undefined {
		if (this.#sending || this.#unconfirmed.length === 0) return undefined;
		this.#sending = true;
		return { client: this.client, version: this.#version, patch: this.#unconfirmed };
	}

	/**
	 * Applies commits in version order: this client's own confirm its edits, and anyone else's
	 * are applied with the unconfirmed edits rebased over them, which makes any push still out
	 * stale, so `pending` fires again. Commits already applied are skipped.
	 */
	receive(commits: readonly Commit[]): void {
		let applied = false;
		for (let commit of [...commits].sort((a, b) => a.version - b.version)) {
			if (commit.version <= this.#version) continue;
			if (commit.version !== this.#version + 1) break;
			let before = this.#base;
			this.#base = applyPatch(before, commit.patch);
			this.#remember({ version: commit.version, before, patch: commit.patch, after: this.#base });
			this.#version = commit.version;
			this.#sending = false;
			applied = true;
			if (commit.client === this.client)
				this.#unconfirmed = this.#unconfirmed.slice(commit.patch.length);
			else this.#rebase(commit.patch);
		}
		if (applied && this.#unconfirmed.length > 0) this.dispatchEvent(new Event("pending"));
	}

	/**
	 * Starts over from the authority's document at `version`, for when its log no longer
	 * reaches back to this client; edits not yet confirmed are dropped.
	 */
	reset(document: Markdown.Document, version: number): void {
		this.#unconfirmed = textblockRefill(document);
		this.#sending = false;
		this.#recent = [];
		this.#base = document;
		this.#version = version;
		this.#show(applyPatch(document, this.#unconfirmed));
		if (this.#unconfirmed.length > 0) this.dispatchEvent(new Event("pending"));
	}

	/** @returns This client's caret and selection, to send beside its edits */
	presence(details: Pick<Peer, "name" | "highlight"> = {}): Peer {
		return {
			...details,
			client: this.client,
			version: this.#version,
			selection: this.editor.state.selection,
		};
	}

	/** Stores where someone else is, or forgets them with `undefined`, and redraws. */
	setPeer(client: string, peer: Peer | undefined): void {
		if (client === this.client) return;
		if (peer) this.#peers.set(client, peer);
		else this.#peers.delete(client);
		this.editor.redecorate();
		this.dispatchEvent(new Event("peers"));
	}

	/** @returns Everyone else, their selections carried into the document as the editor shows it */
	peers(): Peer[] {
		let current = this.editor.state.document;
		return [...this.#peers.values()].flatMap((peer) => {
			let selection = this.#carry(peer, current);
			return selection ? [{ ...peer, selection }] : [];
		});
	}

	/** Stops following the editor and removes everyone else's selections. */
	disconnect(): void {
		this.#controller.abort();
		this.#peers.clear();
	}

	/** Collects an edit made in this editor; patches applied from elsewhere carry an origin. */
	#local(event: EditorChangeEvent): void {
		if (event.origin !== undefined || event.patch.length === 0) return;
		this.#unconfirmed = [...this.#unconfirmed, ...event.patch];
		if (!this.#sending) this.dispatchEvent(new Event("pending"));
	}

	/**
	 * Replays the unconfirmed edits over `patch`, as the authority will order them, and shows
	 * the result. Edits that no longer apply are dropped so the client keeps the authority's
	 * document.
	 */
	#rebase(patch: Patch): void {
		let rebased = transform(this.#unconfirmed, patch);
		let target = this.#base;
		try {
			target = applyPatch(this.#base, rebased);
			this.#unconfirmed = rebased;
		} catch {
			this.#unconfirmed = [];
		}
		let refill = textblockRefill(target);
		if (refill.length > 0) {
			target = applyPatch(target, refill);
			this.#unconfirmed = [...this.#unconfirmed, ...refill];
		}
		this.#show(target);
	}

	/** Moves the editor to `document` as a patch made elsewhere, keeping its caret and undo. */
	#show(document: Markdown.Document): void {
		let patch = diff(this.editor.state.document, document);
		if (patch.length > 0) this.editor.apply(patch, { origin: "remote" });
	}

	/** Keeps the latest commits, enough to bring a peer that lags behind up to date. */
	#remember(applied: Applied): void {
		this.#recent = [...this.#recent, applied].slice(-RECENT_COMMITS);
	}

	/**
	 * @returns A peer's selection carried from the version it was written at through the
	 * commits since and this client's unconfirmed edits, or `undefined` when that is too old
	 */
	#carry(peer: Peer, current: Markdown.Document): Selection | undefined {
		if (peer.version > this.#version) return undefined;
		let missing = this.#recent.filter((applied) => applied.version > peer.version);
		if (missing.length !== this.#version - peer.version) return undefined;
		try {
			let selection = peer.selection;
			for (let applied of missing) {
				selection = mapSelection(selection, applied.before, applied.patch, applied.after);
			}
			return mapSelection(selection, this.#base, this.#unconfirmed, current);
		} catch {
			return undefined;
		}
	}

	/** @returns Everyone else's selected text, each in their highlight */
	#decorations(): Decoration[] {
		return this.peers().flatMap((peer) => {
			if (isCollapsed(peer.selection)) return [];
			let { anchor, focus } = peer.selection;
			return [{ from: anchor, to: focus, highlight: peer.highlight ?? "wysiwyg-peer" }];
		});
	}
}
