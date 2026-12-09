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
	PanelRightIcon,
	PlusIcon,
	RefreshCwIcon,
	SettingsIcon,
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
import type { SelectStatusPage } from "~/database/schema";
import type { ThemeProblemItem } from "~/resources/components/theme-problems";

import { getViewer } from "~/app/http/middleware/auth";
import {
	THEME_EDITOR_FONT_SIZE_MAX,
	THEME_EDITOR_FONT_SIZE_MIN,
	THEME_EDITOR_FONT_SIZES,
	themeEditorFontSize,
} from "~/app/initializers/cookies";
import { LAYOUT_TEMPLATE } from "~/app/services/status-page-theme";
import { themeReference } from "~/app/services/status-page-theme-reference";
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
		fontSize: number;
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

/** The container width from which the split view fits the preview beside an 80-column editor. */
function splitFrom(size: number): number {
	return filesFrom(size) + PREVIEW_MIN_PX;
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
		"& [data-part=files]:popover-open, & [data-part=reference]:popover-open": {
			display: "flex",
			position: "fixed",
			insetBlock: 0,
			inlineSize: "min(20rem, 90vw)",
			blockSize: "100dvh",
			maxBlockSize: "none",
			margin: 0,
			border: 0,
			boxShadow: "var(--ui-shadow-lg)",
		},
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
					gridTemplateColumns: `${FILES_WIDTH_PX}px minmax(${editorWidth(size)}px, 1fr) minmax(${PREVIEW_MIN_PX}px, 1fr)`,
					gridTemplateAreas: '"files toolbar toolbar" "files main preview"',
					"& [data-part=preview]": { display: "flex", gridArea: "preview" },
					"& [data-part=reference]:not(:popover-open)": { display: "none" },
					"& [data-toggle=reference]": { display: "inline-flex" },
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
		let { page, draft, fontSize: size } = handle.props;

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
						<span mix={[wideOnly()]}>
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
								blockSize: "calc(100dvh - var(--ui-app-sticky-top, 0px) - 5.875rem)",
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
									<FilePanel key={file.key} file={file} index={index - 1} />
								))}
							</div>
							<PreviewPane />
							<ReferencePanel />
						</form>
					</div>
					<EditorSettings size={size} />
					<ThemeEditorBehavior
						formId={FORM_ID}
						checkUrl={routes.actions.statusPage.checkTheme.href({ team: ctx.team.slug })}
						previewUrl={routes.actions.statusPage.previewTheme.href({ team: ctx.team.slug })}
						frameName={PREVIEW_FRAME}
						fontInputId="theme-editor-font-size"
						fontCookie={themeEditorFontSize.name}
						fontCookiePath="/app"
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

namespace EditorSettings {
	export interface Props {
		size: number;
	}
}

/**
 * The editor's own preferences, kept apart from the theme: they sit outside its form, so a save
 * never posts them, and the editor's script applies each change as it is made.
 */
function EditorSettings(handle: Handle<EditorSettings.Props>) {
	return () => {
		let { t } = getContext().intl;
		return (
			<Dialog id={SETTINGS_ID} aria-labelledby={`${SETTINGS_ID}-title`}>
				<div mix={[vstack({ gap: 5, align: "stretch" })]}>
					<Dialog.Header>
						<Dialog.Title id={`${SETTINGS_ID}-title`}>
							{t("page.themeEditor.settings.title")}
						</Dialog.Title>
					</Dialog.Header>
					<div mix={[vstack({ gap: 2, align: "stretch" })]}>
						<Label htmlFor="theme-editor-font-size">{t("page.themeEditor.font.label")}</Label>
						<Input
							id="theme-editor-font-size"
							type="number"
							inputMode="numeric"
							min={THEME_EDITOR_FONT_SIZE_MIN}
							max={THEME_EDITOR_FONT_SIZE_MAX}
							step={1}
							defaultValue={String(handle.props.size)}
							aria-describedby="theme-editor-font-size-hint"
						/>
						<p id="theme-editor-font-size-hint" mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
							{t("page.themeEditor.font.hint", {
								min: THEME_EDITOR_FONT_SIZE_MIN,
								max: THEME_EDITOR_FONT_SIZE_MAX,
							})}
						</p>
					</div>
					<Dialog.Footer>
						<Button type="button" commandfor={SETTINGS_ID} command="close">
							{t("page.themeEditor.settings.done")}
						</Button>
					</Dialog.Footer>
				</div>
				<Dialog.Close commandfor={SETTINGS_ID} aria-label={t("page.themeEditor.settings.close")} />
			</Dialog>
		);
	};
}

namespace FilePanel {
	export interface Props {
		file: ThemeFile;
		/** The partial's row in the posted fields; -1 for the layout. */
		index: number;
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
						aria-labelledby={headingId}
					/>
				</div>
			</section>
		);
	};
}

/** The preview of the unsaved theme, in a frame the preview button posts into. */
function PreviewPane(_handle: Handle) {
	return () => {
		let { t } = getContext().intl;
		return (
			<section
				data-part="preview"
				aria-label={t("page.themeEditor.preview.title")}
				mix={[
					raw({
						flexDirection: "column",
						minInlineSize: 0,
						borderInlineStart: "1px solid var(--ui-neutral-border)",
					}),
				]}
			>
				<div mix={[hstack({ gap: 2, align: "center", justify: "between" }), p(2, 3)]}>
					<h2 mix={[m(0), fontSize("sm"), weight("semibold")]}>
						{t("page.themeEditor.preview.title")}
					</h2>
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
					>
						<RefreshCwIcon size={16} aria-hidden="true" />
						{t("page.themeEditor.preview.refresh")}
					</Button>
				</div>
				<iframe
					name={PREVIEW_FRAME}
					title={t("page.themeEditor.preview.frame")}
					sandbox=""
					mix={[raw({ flex: "1 1 auto", inlineSize: "100%", border: 0, background: "white" })]}
				/>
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
