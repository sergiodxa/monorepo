---
title: Write your own commands
description: Add edits the editor does not ship as pure functions from one state to the next, bind them to keys and typed markdown, and test them without a browser.
section:
    title: Rich-text editor
    order: 1
order: 14
lastUpdated: 2026-12-09
outcomes:
    - "How a command reads and rewrites the block at the caret"
    - "How to bind a command to a key or to markdown typed at the start of a line"
    - "How to test a command as markdown in and markdown out"
---

Every edit in [`@sdxc/wysiwyg`](/pkg/wysiwyg) is a function from one `EditorState` to the next.
A command of your own has the same shape, so a button, a shortcut, a typing rule and the slash
menu all run it the same way. This guide writes one that clears formatting and wires it up.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Write the command

A state holds the `document`, the `selection` (an `anchor` and a `focus`, each a node `path` and
a character `offset`) and the `marks` the next typed text takes. Inside a paragraph, heading or
code block, text reads as runs: stretches with the same marks, and atoms such as images that
count as one character.

```ts {% title="resources/components/commands.ts" %}
import type { EditorState } from "@sdxc/wysiwyg";

import { replaceAt, runsOf, settle, textblockAt, withRuns } from "@sdxc/wysiwyg";

export function clearFormatting(state: EditorState): EditorState {
	let path = state.selection.focus.path;
	let block = textblockAt(state.document, path);
	if (!block) return state;
	let runs = runsOf(block).map((run) => ({ ...run, marks: [] }));
	return settle(
		replaceAt(state.document, path, [withRuns(block, runs)]),
		state.selection,
	);
}
```

- `textblockAt` and `nodeAt` read the node at a path; `runsOf` reads a block's runs, and
  `withRuns` writes them back.
- `replaceAt` swaps the node at a path for any number of nodes, copying only its ancestors, so
  history stays cheap.
- `settle` ends every command: it puts the document in the one form every edit ends in and
  carries the selection across.

`ordered(selection)` returns a selection's start and end, and `comparePoints` orders two points,
for commands over a range. `insertBlock(state, block)` and `wrapBlocks(state, wrap)` build
commands that add a block or wrap the ones at the caret, as the blocks in
`@sdxc/wysiwyg/blocks` do.

## Bind it to a key and to typed markdown

An extension maps key combinations to commands, where `Mod` is Cmd or Ctrl, and adds rules that
run after each typed character. A `blockRule` fires on a prefix typed at the start of a line,
removes it, and runs the command:

```ts {% title="resources/components/commands.ts" %}
import type { Extension } from "@sdxc/wysiwyg";

import { blockRule } from "@sdxc/wysiwyg";

export function formattingKeys(): Extension {
	return {
		keys: {
			"Mod-\\": (editor) => editor.run(clearFormatting, "format"),
			"Mod-u": null,
		},
		rules: [blockRule(/^!! $/, clearFormatting)],
	};
}
```

Add it after `defaultExtensions()`: a later extension's key runs first, and `null` removes every
earlier command for that key, which is how to free one the defaults take. A command that returns
`false` passes the key on. `markRule(pattern, type)` adds a delimiter that formats the text
between, the way `**` does.

## Run it from a button or the menu

```tsx {% title="resources/components/post-body.tsx" %}
import { slashCommands, defaultSlashCommands } from "@sdxc/wysiwyg";

import { clearFormatting } from "./commands.ts";

let slash = slashCommands([
	...defaultSlashCommands(),
	{ label: "Clear formatting", keywords: ["plain"], run: clearFormatting },
]);

<button type="button" mix={on("click", () => editor.run(clearFormatting, "format"))}>
	Clear formatting
</button>;
```

## Test it without a browser

Commands are pure, so they test as markdown in and markdown out:

```ts {% title="resources/components/commands.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { createState } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

import { clearFormatting } from "./commands.ts";

test("clears every mark in the block", () => {
	let parsed = Markdown.parse("**bold** and _italic_");
	if (parsed.status !== "success") throw parsed.error;
	let state = clearFormatting(createState(parsed.data.document));
	expect(Markdown.stringify(state.document)).toEqual({
		status: "success",
		data: "bold and italic\n",
	});
});
```

## Where to go next

- [Draw your own blocks](/pkg/wysiwyg/guides/custom-blocks) — a component for a tag, and a
  filter that keeps a document's shape.
- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — buttons whose pressed state follows
  the caret.
