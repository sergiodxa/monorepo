---
title: Edit code blocks with file names and line marks
description: Draw code blocks the way a published post shows them, with a file name, a language picker, highlighted, added and removed lines, and syntax colors while you type.
section:
    title: Rich-text editor
    order: 1
order: 14
lastUpdated: 2026-12-09
outcomes:
    - "How `codeBlocks` edits a fence's language, file name and line marks"
    - "How to color code while it is edited with a lexer loaded on first use"
    - "How to draw the editor's code blocks with the same card a post uses"
---

A technical post's code blocks carry more than code: the file they belong to, and the lines a
reader should look at or a diff adds and removes. [`@sdxc/wysiwyg`](/pkg/wysiwyg) keeps all of
it as the fence's annotation, such as `{% path="vite.config.ts" add={[3]} remove={[2]} %}`
after the language, so the editor and the published page read the same Markdown.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/highlight @sdxc/ui @sdxc/u
```

## Add code blocks

`codeBlocks()` from `@sdxc/wysiwyg/blocks` draws every code block with a header: a file name
field, a language picker and a button per line mark, which marks the lines the selection covers
or clears them on a second press. Each change is one undo step and lands in the fence's
attributes.

```ts {% title="resources/components/post-editor.ts" %}
import { defaultExtensions, Editor } from "@sdxc/wysiwyg";
import { codeBlocks } from "@sdxc/wysiwyg/blocks";

let editor = new Editor(document, {
	extensions: [
		...defaultExtensions(),
		codeBlocks({
			languages: [
				{ value: "ts", label: "TypeScript" },
				{ value: "sh", label: "Shell" },
			],
			title: ["path", "title"],
		}),
	],
});
```

`title` lists the attributes the file name field edits: the first one a block carries, or
`path` on a block with none. `marks` defaults to `highlight`, `add` and `remove`, each an
attribute listing line numbers from 1. Typing a line above a marked one moves its mark down
with it, and deleting a marked line drops its mark.

## Color code while it is edited

Pass `tokenizer` to load a lexer the first time a code block is drawn, so a document without
code never downloads it. Each run is drawn through the CSS Custom Highlight API as
`code-<type>`, which leaves the editable text untouched:

```ts {% title="resources/components/post-editor.ts" %}
codeBlocks({
	tokenizer: async () => (await import("@sdxc/highlight")).tokenize,
});
```

`@sdxc/highlight/styles.css` colors `::highlight(code-keyword)` and every other token type
from the same `--highlight-*` properties it paints published code with.

## Draw the card a post uses

The block is a `figure[data-view=code]`; its parts carry a `data-slot`: `code-header`,
`code-title`, `code-language`, `code-marks`, `code-mark` (with `data-mark` and
`aria-pressed`) and `code-content`. Every line is a `[data-line]` that takes `data-mark`.
`codeBlockText()` from `@sdxc/ui/styles` sets those lines exactly as `@sdxc/ui`'s `CodeBlock`
does, tints and `+`/`-` markers included:

```tsx {% title="resources/components/post-editor.tsx" %}
import { codeBlockText } from "@sdxc/ui/styles";
import { border } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { when } from "@sdxc/u/state";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

<WysiwygEditor
	editor={editor}
	name="body"
	mix={when("& [data-view=code]", [
		rounded("lg"),
		border({ color: "neutral.border", width: 1 }),
		codeBlockText(),
	])}
/>;
```

On the published page, pass the fence's `path`, `add`, `remove` and `highlight` attributes to
`CodeBlock` from the component `toRemix` draws code with.

## Test a line mark

`setLineMark` is the same edit as a button, run on a state, so a test needs no browser:

```ts {% title="resources/components/post-editor.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { createState, setLineMark } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

test("marks the caret's line as added", () => {
	let parsed = Markdown.parse("    let a = 1;\n");
	if (parsed.status !== "success") throw parsed.error;
	let state = createState(parsed.data.document);
	let marked = setLineMark(state, "add", ["highlight", "add", "remove"]);
	let saved = Markdown.stringify(marked.document);
	expect(saved.status === "success" && saved.data).toContain("add={[1]}");
});
```

## Where to go next

- [Draw your own blocks](/pkg/wysiwyg/guides/custom-blocks) — views, filters and decorations
  for blocks of your own.
- [Validate a posted editor document](/pkg/wysiwyg/guides/validate-posted-documents) — check
  the tree a form posts before writing it back as Markdown.
