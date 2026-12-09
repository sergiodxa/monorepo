/**
 * The status page theme editor: the layout and partials listed on the left, one file's code
 * in the middle, the variables and elements a theme reads on the right, and a preview of the
 * unsaved theme. Every file stays in the form, so switching files never loses an edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import {
	FilesIcon,
	MonitorIcon,
	MoonIcon,
	PanelRightIcon,
	PlusIcon,
	RefreshCwIcon,
	SettingsIcon,
	SunIcon,
	TrashIcon,
	XIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { container, hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, fontSize, weight } from "@sdxc/u/typography";
import { Button, Dialog, Input, Label, LinkButton, Switch } from "@sdxc/ui";
import { CODE_EDITOR_GUTTER_CH, CODE_EDITOR_PADDING_CH, CodeEditor } from "@sdxc/ui/app";
import { getContext } from "remix/middleware/async-context";

import type { ThemeProblem } from "~/app/services/status-page-theme";
import type { ThemeEditorSettings } from "~/app/services/theme-editor-settings";
import type { SelectStatusPage } from "~/database/schema";
import type { ThemeProblemItem } from "~/resources/components/theme-problems";

import { getViewer } from "~/app/http/middleware/auth";
import { themeEditorSettings } from "~/app/initializers/cookies";
import { LAYOUT_TEMPLATE } from "~/app/services/status-page-theme";
import { themeReference } from "~/app/services/status-page-theme-reference";
import {
	THEME_EDITOR_CHECK_DELAY_MAX,
	THEME_EDITOR_CHECK_DELAY_MIN,
	THEME_EDITOR_FONT_SIZE_MAX,
	THEME_EDITOR_FONT_SIZE_MIN,
	THEME_EDITOR_FONT_SIZES,
	THEME_EDITOR_INDENTS,
	THEME_PREVIEW_SCHEMES,
	THEME_PREVIEW_WIDTHS,
} from "~/app/services/theme-editor-settings";
import { ThemeEditorBehavior, WHOLE_THEME_KEY } from "~/resources/components/theme-editor-behavior";
import { ThemeProblemCount, ThemeProblemList } from "~/resources/components/theme-problems";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import routes from "~/routes/web";

/** The editor's form, which the save button, the switch and the script reach by id. */
const FORM_ID = "theme-editor";

/** The editor settings dialog, opened from the toolbar. */
const SETTINGS_ID = "theme-editor-settings";

/** The dialog that confirms discarding unsaved edits. */
const DISCARD_ID = "theme-editor-discard";

/**
 * The form every editor setting belongs to, the preview's width and colours included. It
 * submits nowhere, so a save posts none of them, and the editor's script stores them instead.
 */
const SETTINGS_FORM_ID = "theme-editor-settings-form";

/** A width's breakpoint name beside it in the preview bar, as CSS frameworks name them. */
const PREVIEW_WIDTH_NAMES: Partial<Record<number, string>> = {
	1536: "2xl",
	1280: "xl",
	1024: "lg",
	768: "md",
	640: "sm",
};

/** The frame the preview button posts into. */
const PREVIEW_FRAME = "theme-preview";

/** The container the editor's columns measure, so they follow the editor's own width. */
const CONTAINER = "theme-editor";

/** The file list's width, beside the editor from {@link filesFrom}. */
const FILES_WIDTH_PX = 224;

/** The reference's width, beside the editor from {@link referenceFrom}. */
const REFERENCE_WIDTH_PX = 288;

/** The narrowest preview the split view puts beside the editor. */
const PREVIEW_MIN_PX = 560;

/** Below this width the editor asks for a wider screen instead of drawing itself. */
const NARROWEST_PX = 896;

/** Characters of code the editor keeps visible at every width it draws. */
const MIN_COLUMNS = 80;

/** A monospace character's width as a share of its font size, rounded up to be safe. */
const MONOSPACE_ADVANCE = 0.62;

/** The key the new-partial file goes by: it has no name until the author writes one. */
const NEW_FILE_KEY = "new";

/** A refused save: what was posted and every problem it had. */
export interface ThemeDraft {
	enabled: boolean;
	layout: string;
	partials: Array<{ name: string; source: string }>;
	problems: ThemeProblem[];
}

export namespace ThemeEditorPage {
	export interface Props {
		page: SelectStatusPage;
		settings: ThemeEditorSettings;
		/** The browser asks to save data, so checking and the preview wait for the author. */
		saveData: boolean;
		/** The file to open, as `?file=` names it: `layout`, a partial's name or a file key. */
		file: string | null;
		/** The save the action refused; omitted on a visit, which starts from the stored theme. */
		draft?: ThemeDraft;
	}
}

/** One file of the theme as the editor lists it. */
interface ThemeFile {
	key: string;
	name: string;
	source: string;
	problems: ThemeProblemItem[];
}

/** The narrowest editor that shows {@link MIN_COLUMNS} characters at `size`, gutter included. */
function editorWidth(size: number): number {
	let columns = MIN_COLUMNS + CODE_EDITOR_GUTTER_CH + CODE_EDITOR_PADDING_CH * 2;
	return Math.ceil(columns * MONOSPACE_ADVANCE * size);
}

/** The container width from which the file list sits beside an 80-column editor. */
function filesFrom(size: number): number {
	return FILES_WIDTH_PX + editorWidth(size);
}

/** The container width from which the reference also sits beside it. */
function referenceFrom(size: number): number {
	return filesFrom(size) + REFERENCE_WIDTH_PX;
}

/**
 * The container width from which the split view fits the preview beside an 80-column editor;
 * the file list opens as a sheet while it shows, so the editor and preview get the whole row.
 */
function splitFrom(size: number): number {
	return editorWidth(size) + PREVIEW_MIN_PX;
}

/** A side column opened over the page as a sheet, from the edge it sits on. */
function sheet() {
	return {
		display: "flex",
		position: "fixed",
		insetBlock: 0,
		inlineSize: "min(20rem, 90vw)",
		blockSize: "100dvh",
		maxBlockSize: "none",
		margin: 0,
		border: 0,
		boxShadow: "var(--ui-shadow-lg)",
	};
}

/** A side column drawn in its place in the grid, rather than as a sheet. */
function inline(area: string) {
	return {
		display: "flex",
		gridArea: area,
		position: "static",
		inset: "auto",
		inlineSize: "auto",
		blockSize: "auto",
		maxBlockSize: "none",
		margin: 0,
		border: 0,
		boxShadow: "none",
	};
}

/** The viewport's width beside the editor's container: the collapsed rail and page margins. */
const SHELL_CHROME_PX = 62;

/**
 * Hides a header control on a screen too narrow for the editor, where the form it submits is
 * hidden too. The header sits outside the editor's container, so it measures the viewport.
 */
function wideOnly() {
	return raw({
		[`@media (max-width: ${NARROWEST_PX + SHELL_CHROME_PX - 0.02}px)`]: { display: "none" },
	});
}

/**
 * The editor's layout rules: the files, editor, preview and reference placed by the container's
 * width, measured against the chosen font size so the editor never shows fewer than 80 columns.
 */
function layoutRules() {
	let rules: Record<string, unknown> = {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr)",
		gridTemplateRows: "auto minmax(0, 1fr)",
		gridTemplateAreas: '"toolbar" "main"',
		blockSize: "100%",
		minBlockSize: 0,
		"& [data-part=files], & [data-part=reference]": {
			flexDirection: "column",
			minBlockSize: 0,
			overflowY: "auto",
		},
		"& [data-part=files]:popover-open, & [data-part=reference]:popover-open": sheet(),
		"& [data-part=files]:popover-open": { insetInlineStart: 0, insetInlineEnd: "auto" },
		"& [data-part=reference]:popover-open": { insetInlineEnd: 0, insetInlineStart: "auto" },
		"& [data-part=toolbar]": { gridArea: "toolbar" },
		"& [data-part=main], & [data-part=preview]": { gridArea: "main", minBlockSize: 0 },
		"& [data-part=main]": { display: "flex", flexDirection: "column" },
		"& [data-toggle]": { display: "inline-flex" },
		"& [data-view-option]": { display: "inline-flex", alignItems: "center" },
		"& [data-part=preview], & [data-view-option=split], & [data-file-panel]": { display: "none" },
		"&:has([name=editor_view][value=preview]:checked) [data-part=main]": { display: "none" },
		"&:has([name=editor_view][value=preview]:checked) [data-part=preview]": { display: "flex" },
		...Object.fromEntries(
			THEME_PREVIEW_WIDTHS.map((width) => [
				`&:has([name=preview_width][value="${width}"]:checked)`,
				{ "--theme-preview-width": `${width}px` },
			]),
		),
		...Object.fromEntries(
			(["light", "dark"] as const).map((scheme) => [
				`&:has([name=preview_scheme][value=${scheme}]:checked) iframe`,
				{ colorScheme: scheme },
			]),
		),
	};
	for (let size of THEME_EDITOR_FONT_SIZES) {
		rules[`&[data-font-size="${size}"]`] = {
			[`@container ${CONTAINER} (min-width: ${filesFrom(size)}px)`]: {
				gridTemplateColumns: `${FILES_WIDTH_PX}px minmax(0, 1fr)`,
				gridTemplateAreas: '"files toolbar" "files main"',
				"& [data-part=files]": inline("files"),
				"& [data-toggle=files]": { display: "none" },
			},
			[`@container ${CONTAINER} (min-width: ${referenceFrom(size)}px)`]: {
				gridTemplateColumns: `${FILES_WIDTH_PX}px minmax(0, 1fr) ${REFERENCE_WIDTH_PX}px`,
				gridTemplateAreas: '"files toolbar reference" "files main reference"',
				"& [data-part=reference]": inline("reference"),
				"& [data-toggle=reference]": { display: "none" },
			},
			[`@container ${CONTAINER} (min-width: ${splitFrom(size)}px)`]: {
				"& [data-view-option=split]": { display: "inline-flex" },
				"&:has([name=editor_view][value=split]:checked)": {
					gridTemplateColumns: `minmax(${editorWidth(size)}px, 1fr) minmax(${PREVIEW_MIN_PX}px, 1fr)`,
					gridTemplateAreas: '"toolbar toolbar" "main preview"',
					"& [data-part=preview]": {
						display: "flex",
						gridArea: "preview",
						borderInlineStart: "1px solid var(--ui-neutral-border)",
					},
					"& [data-part=files]:not(:popover-open), & [data-part=reference]:not(:popover-open)": {
						display: "none",
					},
					"& [data-part=files]:popover-open": {
						...sheet(),
						insetInlineStart: 0,
						insetInlineEnd: "auto",
					},
					"& [data-part=reference]:popover-open": {
						...sheet(),
						insetInlineEnd: 0,
						insetInlineStart: "auto",
					},
					"& [data-toggle]": { display: "inline-flex" },
				},
			},
		};
	}
	return raw(rules as Parameters<typeof raw>[0]);
}

/** The rule showing each file's panel while its entry in the file list is chosen. */
function panelRules(files: ThemeFile[]) {
	let rules: Record<string, unknown> = {};
	for (let { key } of files) {
		rules[`&:has([name=editor_file][value="${key}"]:checked) [data-file-panel="${key}"]`] = {
			display: "flex",
		};
	}
	return raw(rules as Parameters<typeof raw>[0]);
}

/** A positioned problem's text, translated with its placeholders kept for the list to fill. */
function positionLabel(t: ReturnType<typeof getContext>["intl"]["t"]): string {
	return t("page.themeEditor.problems.at", {
		line: "{line}",
		column: "{column}",
		message: "{message}",
	});
}

/** The editor's files: the layout, each partial and the blank new partial, with their problems. */
function themeFiles(
	layout: string,
	partials: Array<{ name: string; source: string }>,
	problems: ThemeProblem[],
): ThemeFile[] {
	let problemsOf = (template: string) =>
		problems
			.filter((problem) => problem.template === template)
			.map(({ message, line, column }) => ({ message, line, column }));
	return [
		{
			key: LAYOUT_TEMPLATE,
			name: LAYOUT_TEMPLATE,
			source: layout,
			problems: problemsOf(LAYOUT_TEMPLATE),
		},
		...partials.map((partial, index) => ({
			key: `partial-${index}`,
			name: partial.name,
			source: partial.source,
			problems: partial.name ? problemsOf(partial.name) : [],
		})),
		{ key: NEW_FILE_KEY, name: "", source: "", problems: [] },
	];
}

/**
 * The file to open: the one `?file=` names, by key or by partial name, else the first with a
 * problem, else the layout.
 */
function openedFile(files: ThemeFile[], requested: string | null): string {
	let named = files.find(
		(file) => file.key === requested || (file.name && file.name === requested),
	);
	if (named) return named.key;
	return files.find((file) => file.problems.length > 0)?.key ?? LAYOUT_TEMPLATE;
}

/** Renders the whole document for the theme of one status page. */
export default function ThemeEditorPage(handle: Handle<ThemeEditorPage.Props>) {
	return () => {
		let ctx = getContext();
		let { t } = ctx.intl;
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { page, draft, settings, saveData } = handle.props;
		let size = settings.fontSize;

		let saved = page.theme_source ?? DEFAULT_THEME_SOURCE;
		let partials =
			draft?.partials.filter((row) => row.name || row.source.trim()) ??
			Object.entries(saved.partials).map(([name, source]) => ({ name, source }));
		let problems = draft?.problems ?? [];
		let files = themeFiles(draft?.layout ?? saved.layout, partials, problems);
		let opened = openedFile(files, handle.props.file);
		let wholeTheme = problems
			.filter((problem) => problem.template === null)
			.map(({ message, line, column }) => ({ message, line, column }));
		let enabled = draft?.enabled ?? Boolean(page.theme_enabled);
		let editHref = routes.app.team.statusPages.edit.href({
			team: ctx.team.slug,
			statusPageId: page.id,
		});
		let heading = t("page.themeEditor.heading");

		return (
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${page.name} · ${heading}`}>
				<AppShell
					team={ctx.team}
					currentPath={editHref}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					collapsed
					compact
					heading={heading}
					breadcrumbs={[
						{
							label: t("app.layout.sidebar.navigation.items.statusPages"),
							href: routes.app.team.statusPages.index.href({ team: ctx.team.slug }),
						},
						{ label: page.name, href: editHref },
					]}
					actions={
						<span mix={[wideOnly(), hstack({ gap: 3, align: "center" })]}>
							<span data-discard hidden={!draft}>
								<Button
									type="button"
									variant="ghost"
									color="neutral"
									commandfor={DISCARD_ID}
									command="show-modal"
								>
									{t("page.themeEditor.discard.open")}
								</Button>
							</span>
							<Switch form={FORM_ID} name="theme_enabled" value="true" defaultChecked={enabled}>
								{t("page.themeEditor.enabled")}
							</Switch>
						</span>
					}
					primaryAction={
						<span mix={[wideOnly()]}>
							<Button type="submit" form={FORM_ID}>
								{t("page.editStatusPage.theme.save")}
							</Button>
						</span>
					}
				>
					<div
						mix={[
							container(CONTAINER),
							raw({
								blockSize: "calc(100dvh - var(--ui-app-sticky-top, 0px) - 5.125rem)",
								marginBlockEnd: "calc(-1 * var(--ui-app-gutter, 1.5rem))",
								marginInline: "calc(-1 * var(--ui-app-gutter, 1.5rem))",
								borderBlockStart: "1px solid var(--ui-neutral-border)",
								minBlockSize: "32rem",
							}),
						]}
					>
						<NarrowNotice href={editHref} />
						<form
							id={FORM_ID}
							method="post"
							autocomplete="off"
							action={routes.actions.statusPage.updateTheme.href({ team: ctx.team.slug })}
							data-font-size={String(size)}
							style={`--ui-code-editor-font-size: ${size}px`}
							mix={[
								layoutRules(),
								panelRules(files),
								raw({
									[`@container ${CONTAINER} (max-width: ${NARROWEST_PX - 0.02}px)`]: {
										display: "none",
									},
								}),
							]}
						>
							<input type="hidden" name="status_page_id" value={page.id} />
							<FileList files={files} opened={opened} />
							<Toolbar />
							<div data-part="main" mix={[raw({ minInlineSize: 0 })]}>
								<ThemeProblemList
									fileKey={WHOLE_THEME_KEY}
									editorId={null}
									problems={wholeTheme}
									positionLabel={positionLabel(t)}
								/>
								{files.map((file, index) => (
									<FilePanel key={file.key} file={file} index={index - 1} settings={settings} />
								))}
							</div>
							<PreviewPane settings={settings} />
							<ReferencePanel />
						</form>
					</div>
					<EditorSettings settings={settings} saveData={saveData} />
					<DiscardChanges
						href={routes.app.team.statusPages.theme.href({
							team: ctx.team.slug,
							statusPageId: page.id,
						})}
					/>
					<ThemeEditorBehavior
						formId={FORM_ID}
						checkUrl={routes.actions.statusPage.checkTheme.href({ team: ctx.team.slug })}
						previewUrl={routes.actions.statusPage.previewTheme.href({ team: ctx.team.slug })}
						frameName={PREVIEW_FRAME}
						settingsFormId={SETTINGS_FORM_ID}
						settings={settings}
						saveData={saveData}
						cookie={themeEditorSettings.name}
						cookiePath="/app"
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}

namespace NarrowNotice {
	export interface Props {
		href: string;
	}
}

/** What a screen too narrow for the editor shows in its place, with the way back. */
function NarrowNotice(handle: Handle<NarrowNotice.Props>) {
	return () => {
		let { t } = getContext().intl;
		return (
			<div
				mix={[
					p(8, 4),
					raw({
						display: "none",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						gap: "0.75rem",
						textAlign: "center",
						blockSize: "100%",
						[`@container ${CONTAINER} (max-width: ${NARROWEST_PX - 0.02}px)`]: { display: "flex" },
					}),
				]}
			>
				<MonitorIcon size={32} aria-hidden="true" />
				<h2 mix={[m(0), fontSize("lg"), weight("semibold")]}>
					{t("page.themeEditor.narrow.title")}
				</h2>
				<p mix={[m(0), fontSize("sm"), fg("neutral.muted"), raw({ maxInlineSize: "32rem" })]}>
					{t("page.themeEditor.narrow.description")}
				</p>
				<LinkButton href={handle.props.href} variant="outline">
					{t("page.themeEditor.narrow.back")}
				</LinkButton>
			</div>
		);
	};
}

namespace SidePanelHeader {
	export interface Props {
		/** The popover the close button hides while the panel is a sheet. */
		panelId: string;
		closeLabel: string;
		children: RemixNode;
	}
}

/** A side panel's title row, with a close button drawn only while the panel is a sheet. */
function SidePanelHeader(handle: Handle<SidePanelHeader.Props>) {
	return () => {
		let { panelId, closeLabel, children } = handle.props;
		return (
			<div mix={[hstack({ gap: 2, align: "center", justify: "between" }), p(2, 3)]}>
				<h2
					mix={[
						m(0),
						fontSize("xs"),
						weight("semibold"),
						fg("neutral.muted"),
						raw({ textTransform: "uppercase", letterSpacing: "0.04em" }),
					]}
				>
					{children}
				</h2>
				<Button
					type="button"
					variant="ghost"
					color="neutral"
					size="sm"
					popovertarget={panelId}
					popovertargetaction="hide"
					aria-label={closeLabel}
					mix={[raw({ [`:not(:popover-open) > div > &`]: { display: "none" } })]}
				>
					<XIcon size={16} aria-hidden="true" />
				</Button>
			</div>
		);
	};
}

namespace FileList {
	export interface Props {
		files: ThemeFile[];
		opened: string;
	}
}

/**
 * The theme's files: the layout, then the partials under a heading whose + opens a new one.
 * Each entry is a radio, so the open file posts with the form and survives a refused save.
 */
function FileList(handle: Handle<FileList.Props>) {
	return () => {
		let { t } = getContext().intl;
		let { files, opened } = handle.props;
		let [layout, ...rest] = files;
		let partials = rest.filter((file) => file.key !== NEW_FILE_KEY);
		let fresh = rest.find((file) => file.key === NEW_FILE_KEY);
		return (
			<aside
				id="theme-editor-files"
				popover="auto"
				data-part="files"
				aria-label={t("page.themeEditor.files.title")}
				mix={[bg(), borderEdge("inline-end", { color: "neutral", width: 1, style: "solid" })]}
			>
				<SidePanelHeader
					panelId="theme-editor-files"
					closeLabel={t("page.themeEditor.files.close")}
				>
					{t("page.themeEditor.files.title")}
				</SidePanelHeader>
				<div mix={[vstack({ gap: 0 }), p(0, 2, 2, 2)]}>
					{layout && (
						<FileEntry file={layout} label={t("page.themeEditor.files.layout")} opened={opened} />
					)}
					<div mix={[hstack({ gap: 2, align: "center", justify: "between" }), p(3, 2, 1, 2)]}>
						<h3 mix={[m(0), fontSize("xs"), weight("semibold"), fg("neutral.muted")]}>
							{t("page.themeEditor.files.partials")}
						</h3>
						<label
							title={t("page.themeEditor.files.add")}
							mix={[
								hstack({ align: "center", justify: "center" }),
								rounded("md"),
								fg("neutral"),
								raw({
									inlineSize: "1.5rem",
									blockSize: "1.5rem",
									cursor: "pointer",
									"&:hover": { background: "var(--ui-neutral-bg-tint)" },
									"&:has(:focus-visible)": { outline: "2px solid var(--ui-brand-ring)" },
								}),
							]}
						>
							<input
								type="radio"
								name="editor_file"
								value={NEW_FILE_KEY}
								defaultChecked={opened === NEW_FILE_KEY}
								aria-label={t("page.themeEditor.files.add")}
								mix={[visuallyHidden()]}
							/>
							<PlusIcon size={14} aria-hidden="true" />
						</label>
					</div>
					{partials.map((file) => (
						<FileEntry key={file.key} file={file} label={file.name} opened={opened} />
					))}
					{fresh && (
						<div
							mix={[
								raw({ display: "none", "aside:has([value=new]:checked) &": { display: "block" } }),
							]}
						>
							<FileEntry
								file={fresh}
								label={t("page.themeEditor.files.newEntry")}
								opened={opened}
								hideRadio
							/>
						</div>
					)}
				</div>
			</aside>
		);
	};
}

namespace FileEntry {
	export interface Props {
		file: ThemeFile;
		label: string;
		opened: string;
		/** Draws the entry without its radio, for the new partial the + already chooses. */
		hideRadio?: boolean;
	}
}

/** One file in the list: its name, its problem count, and highlighted while it is open. */
function FileEntry(handle: Handle<FileEntry.Props>) {
	return () => {
		let { file, label, opened, hideRadio } = handle.props;
		let row = [
			hstack({ gap: 2, align: "center", justify: "between" }),
			p(1, 2),
			rounded("md"),
			font("mono"),
			fontSize("sm"),
			fg("neutral"),
			raw({
				minBlockSize: "2rem",
				cursor: "pointer",
				"&:hover": { background: "var(--ui-neutral-bg-tint)" },
				"&:has(:checked)": {
					background: "var(--ui-brand-bg-tint, var(--ui-neutral-bg-tint))",
					color: "var(--ui-neutral-emphasis)",
					fontWeight: 600,
				},
				"&:has(:focus-visible)": {
					outline: "2px solid var(--ui-brand-ring)",
					outlineOffset: "-2px",
				},
			}),
		];
		if (hideRadio) {
			return (
				<div mix={[...row, raw({ background: "var(--ui-neutral-bg-tint)", fontStyle: "italic" })]}>
					<span>{label}</span>
				</div>
			);
		}
		return (
			<label mix={row}>
				<input
					type="radio"
					name="editor_file"
					value={file.key}
					defaultChecked={opened === file.key}
					mix={[visuallyHidden()]}
				/>
				<span mix={[raw({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })]}>
					{label}
				</span>
				<ThemeProblemCount
					fileKey={file.key}
					count={file.problems.length}
					label={getContext().intl.t("page.themeEditor.files.problems", { count: "{count}" })}
				/>
			</label>
		);
	};
}

/** The row above the code: the side panels' toggles, the view switch and the editor settings. */
function Toolbar(_handle: Handle) {
	return () => {
		let { t } = getContext().intl;
		let views = [
			{ value: "editor", label: t("page.themeEditor.view.editor") },
			{ value: "preview", label: t("page.themeEditor.view.preview") },
			{ value: "split", label: t("page.themeEditor.view.split") },
		];
		return (
			<div
				data-part="toolbar"
				mix={[
					hstack({ gap: 2, align: "center", justify: "between" }),
					p(2, 3),
					borderEdge("block-end", { color: "neutral", width: 1, style: "solid" }),
				]}
			>
				<span data-toggle="files">
					<Button
						type="button"
						variant="ghost"
						color="neutral"
						size="sm"
						popovertarget="theme-editor-files"
					>
						<FilesIcon size={16} aria-hidden="true" />
						{t("page.themeEditor.files.title")}
					</Button>
				</span>
				<div mix={[hstack({ gap: 3, align: "center" }), raw({ marginInlineStart: "auto" })]}>
					<fieldset
						mix={[
							hstack({ gap: 0 }),
							m(0),
							p("2px"),
							rounded("md"),
							raw({ border: "1px solid var(--ui-neutral-border)" }),
						]}
					>
						<legend mix={[visuallyHidden()]}>{t("page.themeEditor.view.label")}</legend>
						{views.map((view) => (
							<label
								key={view.value}
								data-view-option={view.value}
								mix={[
									p(1, 3),
									rounded("sm"),
									fontSize("sm"),
									fg("neutral"),
									raw({
										cursor: "pointer",
										"&:has(:checked)": {
											background: "var(--ui-neutral-bg-tint)",
											color: "var(--ui-neutral-emphasis)",
											fontWeight: 600,
										},
										"&:has(:focus-visible)": { outline: "2px solid var(--ui-brand-ring)" },
									}),
								]}
							>
								<input
									type="radio"
									name="editor_view"
									value={view.value}
									defaultChecked={view.value === "editor"}
									mix={[visuallyHidden()]}
								/>
								{view.label}
							</label>
						))}
					</fieldset>
					<Button
						type="button"
						variant="ghost"
						color="neutral"
						size="sm"
						commandfor={SETTINGS_ID}
						command="show-modal"
					>
						<SettingsIcon size={16} aria-hidden="true" />
						{t("page.themeEditor.settings.open")}
					</Button>
					<span data-toggle="reference">
						<Button
							type="button"
							variant="ghost"
							color="neutral"
							size="sm"
							popovertarget="theme-editor-reference"
						>
							<PanelRightIcon size={16} aria-hidden="true" />
							{t("page.themeEditor.reference.title")}
						</Button>
					</span>
				</div>
			</div>
		);
	};
}

namespace DiscardChanges {
	export interface Props {
		/** The editor with the stored theme, which the confirmed discard opens. */
		href: string;
	}
}

/**
 * Confirms throwing away every edit since the last save, then loads the editor afresh on the
 * stored theme as a whole document, so no typed value survives; the editor's script lets that
 * one page change through its unsaved guard.
 */
function DiscardChanges(handle: Handle<DiscardChanges.Props>) {
	return () => {
		let { t } = getContext().intl;
		return (
			<Dialog id={DISCARD_ID} aria-labelledby={`${DISCARD_ID}-title`}>
				<Dialog.Header>
					<Dialog.Title id={`${DISCARD_ID}-title`}>
						{t("page.themeEditor.discard.title")}
					</Dialog.Title>
					<Dialog.Description>{t("page.themeEditor.discard.description")}</Dialog.Description>
				</Dialog.Header>
				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						color="neutral"
						commandfor={DISCARD_ID}
						command="close"
					>
						{t("page.themeEditor.discard.cancel")}
					</Button>
					<LinkButton
						href={handle.props.href}
						color="danger"
						data-discard-confirm
						data-rmx-document
					>
						{t("page.themeEditor.discard.confirm")}
					</LinkButton>
				</Dialog.Footer>
			</Dialog>
		);
	};
}

namespace EditorSettings {
	export interface Props {
		settings: ThemeEditorSettings;
		saveData: boolean;
	}
}

/**
 * The editor's own preferences, kept apart from the theme in a form that submits nowhere:
 * a save never posts them, and the editor's script applies and stores each as it changes.
 */
function EditorSettings(handle: Handle<EditorSettings.Props>) {
	return () => {
		let { t } = getContext().intl;
		let { settings, saveData } = handle.props;
		let section = [vstack({ gap: 3, align: "stretch" }), m(0), p(0), raw({ border: 0 })];
		let legend = [p(0), fontSize("xs"), weight("semibold"), fg("neutral.muted"), m(0, 0, 1, 0)];
		let hint = [m(0), fontSize("sm"), fg("neutral.muted")];
		return (
			<Dialog id={SETTINGS_ID} aria-labelledby={`${SETTINGS_ID}-title`}>
				<form
					id={SETTINGS_FORM_ID}
					method="dialog"
					mix={[vstack({ gap: 5, align: "stretch" }), raw({ minInlineSize: "min(24rem, 80vw)" })]}
				>
					<Dialog.Header>
						<Dialog.Title id={`${SETTINGS_ID}-title`}>
							{t("page.themeEditor.settings.title")}
						</Dialog.Title>
					</Dialog.Header>
					<fieldset mix={section}>
						<legend mix={legend}>{t("page.themeEditor.settings.code")}</legend>
						<div mix={[vstack({ gap: 1, align: "stretch" })]}>
							<Label htmlFor="theme-editor-font-size">{t("page.themeEditor.font.label")}</Label>
							<Input
								id="theme-editor-font-size"
								name="fontSize"
								type="number"
								inputMode="numeric"
								min={THEME_EDITOR_FONT_SIZE_MIN}
								max={THEME_EDITOR_FONT_SIZE_MAX}
								step={1}
								required
								defaultValue={String(settings.fontSize)}
								aria-describedby="theme-editor-font-size-hint"
							/>
							<p id="theme-editor-font-size-hint" mix={hint}>
								{t("page.themeEditor.font.hint", {
									min: THEME_EDITOR_FONT_SIZE_MIN,
									max: THEME_EDITOR_FONT_SIZE_MAX,
								})}
							</p>
						</div>
						<ChoiceGroup
							name="indent"
							legend={t("page.themeEditor.settings.indent")}
							checked={String(settings.indent)}
							options={THEME_EDITOR_INDENTS.map((indent) => ({
								value: String(indent),
								label:
									indent === "tab"
										? t("page.themeEditor.settings.indentTabs")
										: t("page.themeEditor.settings.indentOption", { count: indent }),
							}))}
						/>
						<Switch name="wrap" value="true" defaultChecked={settings.wrap}>
							{t("page.themeEditor.settings.wrap")}
						</Switch>
						<Switch name="lineNumbers" value="true" defaultChecked={settings.lineNumbers}>
							{t("page.themeEditor.settings.lineNumbers")}
						</Switch>
					</fieldset>
					<fieldset mix={section}>
						<legend mix={legend}>{t("page.themeEditor.settings.checking")}</legend>
						<Switch name="liveCheck" value="true" defaultChecked={settings.liveCheck}>
							{t("page.themeEditor.settings.liveCheck")}
						</Switch>
						<Switch name="autoRefresh" value="true" defaultChecked={settings.autoRefresh}>
							{t("page.themeEditor.settings.autoRefresh")}
						</Switch>
						<div mix={[vstack({ gap: 1, align: "stretch" })]}>
							<Label htmlFor="theme-editor-check-delay">
								{t("page.themeEditor.settings.delay")}
							</Label>
							<Input
								id="theme-editor-check-delay"
								name="checkDelay"
								type="number"
								inputMode="numeric"
								min={THEME_EDITOR_CHECK_DELAY_MIN}
								max={THEME_EDITOR_CHECK_DELAY_MAX}
								step={100}
								required
								defaultValue={String(settings.checkDelay)}
								aria-describedby="theme-editor-check-delay-hint"
							/>
							<p id="theme-editor-check-delay-hint" mix={hint}>
								{t("page.themeEditor.settings.delayHint", {
									min: THEME_EDITOR_CHECK_DELAY_MIN,
									max: THEME_EDITOR_CHECK_DELAY_MAX,
								})}
							</p>
						</div>
						<p data-save-data-notice hidden={!saveData} mix={hint}>
							{t("page.themeEditor.settings.saveData")}
						</p>
					</fieldset>
					<Dialog.Footer>
						<Button type="submit">{t("page.themeEditor.settings.done")}</Button>
					</Dialog.Footer>
				</form>
				<Dialog.Close commandfor={SETTINGS_ID} aria-label={t("page.themeEditor.settings.close")} />
			</Dialog>
		);
	};
}

namespace ChoiceGroup {
	export interface Props {
		name: string;
		/** The group's name, shown above it or, with `hideLegend`, read only by assistive technology. */
		legend: string;
		hideLegend?: boolean;
		checked: string;
		options: Array<{ value: string; label: RemixNode; hint?: string; title?: string }>;
		/** The form the choices belong to; omitted, they belong to the form around them. */
		form?: string;
	}
}

/** A row of mutually exclusive choices drawn as one segmented control, with radios inside. */
function ChoiceGroup(handle: Handle<ChoiceGroup.Props>) {
	return () => {
		let { name, legend, hideLegend, checked, options, form } = handle.props;
		return (
			<fieldset mix={[vstack({ gap: 1, align: "start" }), m(0), p(0), raw({ border: 0 })]}>
				<legend
					mix={
						hideLegend
							? [visuallyHidden()]
							: [p(0), fontSize("sm"), weight("medium"), m(0, 0, 1, 0)]
					}
				>
					{legend}
				</legend>
				<div
					mix={[
						hstack({ gap: 0, align: "center" }),
						p("2px"),
						rounded("md"),
						raw({ border: "1px solid var(--ui-neutral-border)", flexWrap: "wrap" }),
					]}
				>
					{options.map((option) => (
						<label
							key={option.value}
							title={option.title}
							mix={[
								hstack({ gap: 1, align: "center" }),
								p(1, 2),
								rounded("sm"),
								fontSize("sm"),
								fg("neutral"),
								raw({
									cursor: "pointer",
									whiteSpace: "nowrap",
									"&:has(:checked)": {
										background: "var(--ui-neutral-bg-tint)",
										color: "var(--ui-neutral-emphasis)",
										fontWeight: 600,
									},
									"&:has(:focus-visible)": { outline: "2px solid var(--ui-brand-ring)" },
								}),
							]}
						>
							<input
								type="radio"
								name={name}
								value={option.value}
								form={form}
								defaultChecked={option.value === checked}
								mix={[visuallyHidden()]}
							/>
							{option.label}
							{option.hint && (
								<span mix={[fontSize("xs"), fg("neutral.muted"), weight("normal")]}>
									{option.hint}
								</span>
							)}
						</label>
					))}
				</div>
			</fieldset>
		);
	};
}

namespace FilePanel {
	export interface Props {
		file: ThemeFile;
		/** The partial's row in the posted fields; -1 for the layout. */
		index: number;
		settings: ThemeEditorSettings;
	}
}

/**
 * One file's editor: its name (a partial's is editable, with a Delete button), its problems
 * and its code. The new partial's panel posts blank fields, which a save skips.
 */
function FilePanel(handle: Handle<FilePanel.Props>) {
	return () => {
		let { t } = getContext().intl;
		let { file, index } = handle.props;
		let isLayout = file.key === LAYOUT_TEMPLATE;
		let isNew = file.key === NEW_FILE_KEY;
		let editorId = `theme-source-${file.key}`;
		let nameId = `theme-name-${file.key}`;
		let headingId = `theme-heading-${file.key}`;
		return (
			<section
				data-file-panel={file.key}
				aria-labelledby={headingId}
				mix={[raw({ flexDirection: "column", flex: "1 1 auto", minBlockSize: 0 })]}
			>
				<div mix={[hstack({ gap: 3, align: "center" }), p(2, 3), raw({ minBlockSize: "3rem" })]}>
					{isLayout ? (
						<div mix={[vstack({ gap: 0 })]}>
							<h2 id={headingId} mix={[m(0), fontSize("sm"), weight("semibold")]}>
								{t("page.themeEditor.files.layout")}
							</h2>
							<p mix={[m(0), fontSize("xs"), fg("neutral.muted")]}>
								{t("page.themeEditor.layout.description")}
							</p>
						</div>
					) : (
						<>
							<h2 id={headingId} mix={[visuallyHidden()]}>
								{isNew ? t("page.themeEditor.files.newEntry") : file.name}
							</h2>
							<Label htmlFor={nameId} mix={[fontSize("sm")]}>
								{t("page.themeEditor.partial.name")}
							</Label>
							<Input
								id={nameId}
								name="partial_name"
								defaultValue={file.name}
								data-file-key={file.key}
								autocomplete="off"
								spellcheck={false}
								placeholder={isNew ? t("page.themeEditor.partial.placeholder") : undefined}
								mix={[font("mono"), raw({ maxInlineSize: "18rem" })]}
							/>
							{!isNew && (
								<Button
									type="submit"
									name="delete_partial"
									value={String(index)}
									variant="ghost"
									color="danger"
									size="sm"
									mix={[raw({ marginInlineStart: "auto" })]}
								>
									<TrashIcon size={16} aria-hidden="true" />
									{t("page.themeEditor.partial.delete")}
								</Button>
							)}
						</>
					)}
				</div>
				<ThemeProblemList
					fileKey={file.key}
					editorId={editorId}
					problems={file.problems}
					positionLabel={positionLabel(t)}
				/>
				<div mix={[p(0, 2, 2, 2), raw({ flex: "1 1 auto", minBlockSize: 0, display: "flex" })]}>
					<CodeEditor
						id={editorId}
						name={isLayout ? "layout" : "partial_source"}
						defaultValue={file.source}
						language="liquid"
						rows={6}
						indent={handle.props.settings.indent}
						tabSize={2}
						wrap={handle.props.settings.wrap}
						lineNumbers={handle.props.settings.lineNumbers}
						aria-labelledby={headingId}
					/>
				</div>
			</section>
		);
	};
}

namespace PreviewPane {
	export interface Props {
		settings: ThemeEditorSettings;
	}
}

/**
 * The preview of the unsaved theme, in a frame the Refresh button posts into, drawn at the
 * chosen width (scaled down to fit the pane) and in the chosen colour scheme.
 */
function PreviewPane(handle: Handle<PreviewPane.Props>) {
	return () => {
		let { t } = getContext().intl;
		let { previewWidth, previewScheme } = handle.props.settings;
		let schemeIcons = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };
		return (
			<section
				data-part="preview"
				aria-label={t("page.themeEditor.preview.title")}
				mix={[raw({ flexDirection: "column", minInlineSize: 0 })]}
			>
				<div
					mix={[
						hstack({ gap: 2, align: "center", justify: "between" }),
						p(2, 3),
						raw({ flexWrap: "wrap" }),
					]}
				>
					<ChoiceGroup
						name="preview_width"
						form={SETTINGS_FORM_ID}
						legend={t("page.themeEditor.preview.width")}
						hideLegend
						checked={previewWidth === null ? "fit" : String(previewWidth)}
						options={[
							{ value: "fit", label: t("page.themeEditor.preview.fit") },
							...THEME_PREVIEW_WIDTHS.map((width) => ({
								value: String(width),
								label: String(width),
								hint: PREVIEW_WIDTH_NAMES[width],
							})),
						]}
					/>
					<div mix={[hstack({ gap: 2, align: "center" })]}>
						<ChoiceGroup
							name="preview_scheme"
							form={SETTINGS_FORM_ID}
							legend={t("page.themeEditor.preview.scheme")}
							hideLegend
							checked={previewScheme}
							options={THEME_PREVIEW_SCHEMES.map((scheme) => {
								let Icon = schemeIcons[scheme];
								let label = t(`page.themeEditor.preview.schemes.${scheme}`);
								return {
									value: scheme,
									title: label,
									label: (
										<>
											<Icon size={14} aria-hidden="true" />
											<span mix={[visuallyHidden()]}>{label}</span>
										</>
									),
								};
							})}
						/>
						<Button
							type="submit"
							form={FORM_ID}
							variant="ghost"
							color="neutral"
							size="sm"
							formaction={routes.actions.statusPage.previewTheme.href({
								team: getContext().team.slug,
							})}
							formtarget={PREVIEW_FRAME}
							formnovalidate
							aria-label={t("page.themeEditor.preview.refresh")}
							title={t("page.themeEditor.preview.refresh")}
						>
							<RefreshCwIcon size={16} aria-hidden="true" />
						</Button>
					</div>
				</div>
				<div
					data-preview-area
					mix={[
						bg("neutral.bg-tint"),
						raw({
							flex: "1 1 auto",
							minBlockSize: 0,
							display: "flex",
							overflow: "auto",
							borderBlockStart: "1px solid var(--ui-neutral-border)",
						}),
					]}
				>
					<div
						data-preview-stage
						mix={[
							raw({
								position: "relative",
								flex: "none",
								inlineSize: "var(--theme-preview-width, 100%)",
								blockSize: "100%",
								marginInline: "auto",
							}),
						]}
					>
						<iframe
							name={PREVIEW_FRAME}
							title={t("page.themeEditor.preview.frame")}
							sandbox=""
							mix={[
								raw({
									display: "block",
									inlineSize: "100%",
									blockSize: "100%",
									border: 0,
									transformOrigin: "0 0",
								}),
							]}
						/>
					</div>
				</div>
			</section>
		);
	};
}

/** The variables and elements a theme reads, each group a disclosure that starts open. */
function ReferencePanel(_handle: Handle) {
	return () => {
		let { t } = getContext().intl;
		let reference = themeReference(t);
		let summary = [
			fontSize("xs"),
			weight("semibold"),
			fg("neutral.muted"),
			p(3, 4, 2, 4),
			raw({ cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.04em" }),
		];
		let list = [m(0), p(0), raw({ listStyle: "none" })];
		return (
			<aside
				id="theme-editor-reference"
				popover="auto"
				data-part="reference"
				aria-label={t("page.themeEditor.reference.title")}
				mix={[bg(), borderEdge("inline-start", { color: "neutral", width: 1, style: "solid" })]}
			>
				<SidePanelHeader
					panelId="theme-editor-reference"
					closeLabel={t("page.themeEditor.reference.close")}
				>
					{t("page.themeEditor.reference.title")}
				</SidePanelHeader>
				<details open>
					<summary mix={summary}>{t("page.themeEditor.reference.variables")}</summary>
					<ul mix={list}>
						{reference.variables.map((variable) => (
							<ReferenceEntry
								key={variable.name}
								name={variable.name}
								type={variable.type}
								description={variable.description}
							>
								{variable.fields.length > 0 && (
									<ul mix={[...list, raw({ display: "flex", flexWrap: "wrap", gap: "0.25rem" })]}>
										{variable.fields.map((field) => (
											<li key={field.name}>
												<code
													title={field.type}
													mix={[
														font("mono"),
														fontSize("xs"),
														fg("neutral.emphasis"),
														bg("neutral.bg-tint"),
														rounded("sm"),
														p("1px", "6px"),
														raw({ display: "inline-block" }),
													]}
												>
													{field.name}
												</code>
											</li>
										))}
									</ul>
								)}
							</ReferenceEntry>
						))}
					</ul>
				</details>
				<details open>
					<summary mix={summary}>{t("page.themeEditor.reference.elements")}</summary>
					<ul mix={list}>
						{reference.components.map((component) => (
							<ReferenceEntry
								key={component.name}
								name={`<${component.name}>`}
								type={null}
								description={component.description}
							>
								{component.attributes.length > 0 && (
									<dl mix={[m(0), vstack({ gap: 2 })]}>
										{component.attributes.map((attribute) => (
											<div key={attribute.name} mix={[vstack({ gap: 0 })]}>
												<dt
													mix={[
														font("mono"),
														fontSize("xs"),
														weight("semibold"),
														fg("neutral.emphasis"),
													]}
												>
													{attribute.name}
												</dt>
												<dd
													mix={[
														m(0),
														fontSize("xs"),
														fg("neutral.muted"),
														raw({ lineHeight: 1.5 }),
													]}
												>
													{attribute.description}
												</dd>
											</div>
										))}
									</dl>
								)}
							</ReferenceEntry>
						))}
					</ul>
				</details>
			</aside>
		);
	};
}

namespace ReferenceEntry {
	export interface Props {
		name: string;
		/** The value's type, shown beside its name; `null` for an element. */
		type: string | null;
		description: string;
		/** The entry's fields or attributes, under its description. */
		children?: RemixNode;
	}
}

/** One variable or element: its name and type on one line, what it holds, then its parts. */
function ReferenceEntry(handle: Handle<ReferenceEntry.Props>) {
	return () => {
		let { name, type, description, children } = handle.props;
		return (
			<li
				mix={[
					vstack({ gap: 2 }),
					p(3, 4),
					borderEdge("block-start", { color: "neutral", width: 1, style: "solid" }),
				]}
			>
				<div mix={[hstack({ gap: 2, align: "baseline", justify: "between" })]}>
					<code mix={[font("mono"), fontSize("sm"), weight("semibold"), fg("neutral.emphasis")]}>
						{name}
					</code>
					{type && <span mix={[font("mono"), fontSize("xs"), fg("neutral.muted")]}>{type}</span>}
				</div>
				<p mix={[m(0), fontSize("sm"), fg("neutral"), raw({ lineHeight: 1.5 })]}>{description}</p>
				{children}
			</li>
		);
	};
}
