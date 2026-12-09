---
title: Edit one document together
description: Let several people edit one document through a server you run, with edits ordered by an authority, rebased on every client, and everyone's caret on screen.
section:
    title: Rich-text editor
    order: 1
order: 16
lastUpdated: 2026-12-09
outcomes:
    - "How the authority orders pushes from any server, storage and transport"
    - "How a `Collaboration` sends local edits and applies everyone else's"
    - "How to show other people's carets with `WysiwygPeers`"
---

Two people typing in one document need one order for their edits. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
leaves that order to an authority you host: a pure function over a version number and a log, so
it runs in any server, queue or database. Each client sends its edits as patches, applies
everyone's in the authority's order, and rebases its own unconfirmed edits over them. This guide
wires both ends over a WebSocket; any transport that carries JSON works the same way.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Order pushes on the server

The authority holds the current version and the most recent commits. `acceptPush` accepts a
push written against the current version, and otherwise answers with the commits the client is
missing, or that its log no longer reaches back that far. Store what it returns wherever the
document lives:

```ts {% title="app/services/documents/collaborate.ts" %}
import type { Markdown } from "@sdxc/markdown";
import type { Authority, Commit, Push } from "@sdxc/wysiwyg";

import { acceptPush, applyPatch } from "@sdxc/wysiwyg";

export interface SharedDocument {
	authority: Authority;
	document: Markdown.Document;
}

export type Answer =
	| { type: "commits"; commits: Commit[] }
	| { type: "reload"; document: Markdown.Document; version: number };

export interface Outcome {
	next: SharedDocument;
	everyone?: Answer;
	sender?: Answer;
}

export function collaborate(shared: SharedDocument, push: Push): Outcome {
	let outcome = acceptPush(shared.authority, push);
	if (outcome.status === "accepted") {
		let next: SharedDocument = {
			authority: outcome.authority,
			document: applyPatch(shared.document, outcome.commit.patch),
		};
		let everyone: Answer = { type: "commits", commits: [outcome.commit] };
		return { next, everyone };
	}
	let sender: Answer =
		outcome.status === "behind"
			? { type: "commits", commits: outcome.commits }
			: {
					type: "reload",
					document: shared.document,
					version: shared.authority.version,
				};
	return { next: shared, sender };
}
```

Save `next`, send `everyone` to every connected client, the sender included, and `sender` back
to the one that pushed. Handle one push at a time per document, so each starts from the version
the previous one stored.

> [!IMPORTANT]
> Start the shared document from `createState(document).document` and send clients that tree.
> Patches address nodes by their place in the tree, so the server applies them to the same
> tree every editor starts from. Save it as markdown with `Markdown.stringify` on the server,
> so clients load no markdown code. A `WysiwygEditor` with a `name` posts the same tree as JSON,
> which `documentSchema` from `@sdxc/markdown/schema` checks before it is stored.

## Follow the editor on the client

`Collaboration` watches an editor, collects its local edits and fires `pending` when there are
some to send. `push()` returns them once per round trip, and `receive` applies commits in
version order:

```ts {% title="resources/components/shared-body.ts" %}
import type { Markdown } from "@sdxc/markdown";

import { Collaboration, Editor } from "@sdxc/wysiwyg";

export function share(
	document: Markdown.Document,
	version: number,
	socket: WebSocket,
	client: string,
) {
	let editor = new Editor(document);
	let sync = new Collaboration(editor, { client, version });
	let send = () => {
		let push = sync.push();
		if (push) socket.send(JSON.stringify({ type: "push", push }));
	};
	sync.addEventListener("pending", send);
	socket.addEventListener("message", (event) => {
		let message = JSON.parse(event.data);
		if (message.type === "commits") sync.receive(message.commits);
		if (message.type === "reload") sync.reset(message.document, message.version);
		if (message.type === "presence")
			sync.setPeer(message.peer.client, message.peer);
		if (message.type === "left") sync.setPeer(message.client, undefined);
	});
	return { editor, sync };
}
```

Commits from someone else land through `editor.apply` with the `remote` origin, so they skip the
writer's undo history and the editor's filters. After a `behind` answer, `receive` makes the
next push stale and fires `pending` again, which sends the edits rebased.

> [!NOTE]
> `reset` drops the edits the authority never confirmed. It runs only when a client falls
> further behind than the log the server keeps, 1,000 commits by default.

## Show who else is here

Send `sync.presence({ name, highlight })` beside your edits whenever the selection moves, and
pass what arrives to `setPeer`. `WysiwygPeers` draws each person's caret with their name, and
the editor draws their selected text with the highlight they named:

```tsx {% title="resources/components/shared-body.tsx" %}
import { WysiwygEditor, WysiwygPeers } from "@sdxc/wysiwyg/ui";

editor.addEventListener("select", () => {
	let peer = sync.presence({ name: "Ada", highlight: "peer-ada" });
	socket.send(JSON.stringify({ type: "presence", peer }));
});

<>
	<WysiwygEditor editor={editor} aria-label="Shared notes" />
	<WysiwygPeers sync={sync} />
</>;
```

Color each caret with `--wysiwyg-peer-color` on `[data-peer]`, and each selection with
`::highlight(peer-ada)`. A selection sent against an older version is carried forward through
the edits since, so it stays on the text the person chose.

## Test two writers without a network

The authority and the clients are plain objects, so a test delivers messages by hand and checks
that both editors end on the server's document:

```ts {% title="app/services/documents/collaborate.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import {
	Collaboration,
	createAuthority,
	createState,
	Editor,
	insertText,
} from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

import type { SharedDocument } from "./collaborate.ts";

import { collaborate } from "./collaborate.ts";

test("two writers end on the same document", () => {
	let parsed = Markdown.parse("Hello");
	if (parsed.status !== "success") throw parsed.error;
	let shared: SharedDocument = {
		authority: createAuthority(),
		document: createState(parsed.data.document).document,
	};
	let clients = ["ada", "lin"].map((client) => {
		let editor = new Editor(shared.document);
		return { editor, sync: new Collaboration(editor, { client, version: 0 }) };
	});
	clients[0]?.editor.run((state) => insertText(state, "Ada: "));
	clients[1]?.editor.run((state) => insertText(state, "Lin: "));

	let pushes = clients.flatMap((client) => {
		let push = client.sync.push();
		return push ? [{ client, push }] : [];
	});
	for (let next = pushes.shift(); next; next = pushes.shift()) {
		let { client, push } = next;
		let outcome = collaborate(shared, push);
		shared = outcome.next;
		if (outcome.everyone?.type === "commits")
			for (let other of clients) other.sync.receive(outcome.everyone.commits);
		if (outcome.sender?.type === "commits")
			client.sync.receive(outcome.sender.commits);
		for (let other of clients) {
			let again = other.sync.push();
			if (again) pushes.push({ client: other, push: again });
		}
	}

	for (let client of clients)
		expect(client.editor.state.document).toEqual(shared.document);
});
```

## Where to go next

- [Draw your own blocks](/pkg/wysiwyg/guides/custom-blocks) — blocks people edit together the
  same way they edit text.
- [Use the editor without Remix](/pkg/wysiwyg/guides/other-frameworks) — attach the same
  instance from any framework.
