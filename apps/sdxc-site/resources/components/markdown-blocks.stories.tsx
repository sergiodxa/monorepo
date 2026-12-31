/**
 * The blocks a guide is written with: code with its marks, tabs that remember a choice, install
 * commands, notes of every kind and file trees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	AlertTag,
	CodeTabsTag,
	CodeTabTag,
	Fence,
	FilesTag,
	FileTag,
	FolderTag,
	InstallCommandTag,
	RememberedTabsScope,
} from "~/resources/components/markdown-blocks";

/** A handler with one line wider than a phone. */
const CODE = `import { ok } from "@sdxc/response";

export default createAction(routes.board.create, async (ctx) => {
	let form = await validate(ctx.formData, PostingSchema);
	if (isFailure(form)) return renderBoard(ctx, form.error);
	return ok(form.data);
});`;

export default {
	code: () => (
		<Fence language="ts" content={CODE}>
			{null}
		</Fence>
	),
	codeWithMarks: () => (
		<Fence
			language="ts"
			title="app/controllers/board.ts"
			content={CODE}
			highlight={[4]}
			add={[5]}
			remove={[6]}
		>
			{null}
		</Fence>
	),
	shell: () => (
		<Fence language="sh" content={"sdxc deploy --dry-run\nsdxc deploy"}>
			{null}
		</Fence>
	),
	plainText: () => <Fence content="Anything a reader copies as it is.">{null}</Fence>,
	tabs: () => (
		<CodeTabsTag>
			<CodeTabTag label="Forms" selected>
				<Fence language="ts" title="app/controllers/board.ts" content={CODE}>
					{null}
				</Fence>
			</CodeTabTag>
			<CodeTabTag label="Cache">
				<Fence language="ts" content="await cache.delete(LISTING_KEY);">
					{null}
				</Fence>
			</CodeTabTag>
		</CodeTabsTag>
	),
	installCommand: () => (
		<InstallCommandTag command="npm add @sdxc/markdown @sdxc/response @sdxc/result">
			{null}
		</InstallCommandTag>
	),
	installWithRememberedManager: () => (
		<RememberedTabsScope cookie="ui-code-tabs.package-manager=bun">
			<InstallCommandTag command="npm add @sdxc/result">{null}</InstallCommandTag>
		</RememberedTabsScope>
	),
	alerts: () => (
		<>
			{["note", "tip", "important", "warning", "caution"].map((kind) => (
				<AlertTag key={kind} kind={kind}>
					<p>
						A migration runs before the new code, so a column has to exist before anything reads it.
					</p>
				</AlertTag>
			))}
		</>
	),
	files: () => (
		<FilesTag title="An app after its first command">
			<FolderTag name="app">
				<FolderTag name="http">
					<FileTag name="controllers/board.ts">{null}</FileTag>
				</FolderTag>
				<FileTag name="models/a-model-with-a-rather-long-file-name.ts">{null}</FileTag>
			</FolderTag>
			<FileTag name="package.json">{null}</FileTag>
		</FilesTag>
	),
} satisfies Stories;
