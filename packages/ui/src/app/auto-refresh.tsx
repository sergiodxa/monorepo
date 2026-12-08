/**
 * "Auto-refresh: 30s ▾" for a live list, as pieces: a menu of intervals whose choice lives in
 * the URL (or wherever `hrefFor` points, such as a cookie endpoint), and the time the list was
 * last fetched, which an island advances while it reloads a frame or the page on that interval.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ChevronDownIcon, RefreshCwIcon } from "@sdxc/icons";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, inlineFlex, items, shrink } from "@sdxc/u/layout";
import { bs, minIs, pi } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { nowrap, tabularNums, text, textDecoration, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Menu } from "../components/menu.js";
import { interactiveTransition } from "../styles/interactive-transition.js";

import { autoRefresh } from "./mixins/auto-refresh.js";
import { paramValues, setParamHref } from "./utils/search-params.js";

/** The search parameter holding the interval, in seconds, when `name` is unset. */
const DEFAULT_PARAM = "refresh";

/** The interval in seconds while the URL names none: off. */
const DEFAULT_VALUE = 0;

/** The URL read when `url` is unset: a page with nothing chosen. */
const DEFAULT_URL = "/";

/** The placeholder in a status label that the refreshed-at time replaces. */
const TIME_SLOT = "{time}";

/** The marker attribute the choices row selects its parts by. */
const PART = "data-auto-refresh-part";

/** Every native `<a>` attribute. */
type AnchorProps = TagProps<"a">;

/** Prop types for {@link AutoRefresh}, its parts and {@link AutoRefreshStatus}. */
export namespace AutoRefresh {
	/** Every native `<div>` attribute, plus where the interval lives and what reloads. */
	export interface Props extends Omit<TagProps<"div">, "id"> {
		/** Prefix for the menu id; unique on the page. */
		id: string;
		/** The page's current URL, which holds the choice. @default "/" */
		url?: URL | string;
		/** The search parameter holding the interval. @default "refresh" */
		name?: string;
		/**
		 * The interval in force, in seconds, overriding the URL, for a choice stored in a cookie
		 * or checked against the intervals the page offers.
		 */
		value?: number;
		/** The interval while neither `value` nor the URL names one. @default 0 */
		defaultValue?: number;
		/** Where choosing an interval leads; defaults to the URL with the parameter set (removed for the default). */
		hrefFor?: (value: number) => string;
		/** The named frame to reload; unset reloads the page through its top frame. A name not on the page reloads nothing. */
		frame?: string;
		/** When the list on screen was fetched. Defaults to the time of rendering. */
		refreshedAt?: Date;
		/** Locale for the time. Defaults to the runtime's. */
		locale?: string;
		/** Time zone the server writes the first time in. Defaults to the runtime's. */
		timeZone?: string;
	}

	/** What the control resolves once and shares with its parts. */
	export interface Context {
		/** The interval in force, in seconds. */
		current: number;
		menuId: string;
		/** Where choosing `value` leads. */
		hrefFor: (value: number) => string;
		frame?: string;
		refreshedAt: Date;
		locale?: string;
		timeZone?: string;
	}

	/** What a choices row shares with its parts. */
	export interface ChoicesContext {
		/** The visible label's id, which names the row. */
		labelId: string;
	}

	/** Every native `<a>` attribute, plus the interval it picks, which sets the link's `href`. */
	export type OptionProps = Omit<AnchorProps, "href" | "role"> & {
		/** Seconds between reloads; 0 is off. */
		value: number;
	};

	/** Every native `<span>` attribute, plus the status line's template. */
	export interface StatusProps extends Omit<TagProps<"span">, "children"> {
		/**
		 * The status line, with `{time}` where the last-fetched time goes, such as
		 * "Updated {time}" or "{time} — last fetch"; text without `{time}` leads the time.
		 */
		label?: string;
	}

	/** Props {@link AutoRefreshStatus} serializes for hydration, which is why they are a `type`. */
	export type IslandProps = {
		/** Milliseconds between reloads; 0 never reloads. */
		every: number;
		frame?: string;
		/** The status template; `{time}` marks where the time sits, else the text leads it. */
		label?: string;
		/** ISO timestamp of the content on screen. */
		refreshedAt: string;
		/** That time as the server wrote it. */
		text: string;
		locale?: string;
		/** The zone the time is written in; the reader's own once hydrated when unset. */
		timeZone?: string;
	};
}

/**
 * Renders the control as a wrapping row of the parts it holds: an {@link AutoRefresh.Trigger}
 * and {@link AutoRefresh.Menu} of intervals, an {@link AutoRefresh.Choices} row for a menu that
 * already has a trigger, and the {@link AutoRefresh.Status} time, which does the reloading. Each
 * interval is a link, so a choice works without script and lands in the URL.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the control.
 * @example
 * <AutoRefresh id="monitors-refresh" url={request.url} value={30} frame="monitor-list">
 * 	<AutoRefresh.Trigger>Auto-refresh <AutoRefresh.Value>30s</AutoRefresh.Value></AutoRefresh.Trigger>
 * 	<AutoRefresh.Menu aria-label="Auto-refresh">
 * 		<AutoRefresh.Option value={0}>Off</AutoRefresh.Option>
 * 		<AutoRefresh.Option value={30}>30s</AutoRefresh.Option>
 * 	</AutoRefresh.Menu>
 * 	<AutoRefresh.Status label="Updated {time}" />
 * </AutoRefresh>
 */
export function AutoRefresh(handle: Handle<AutoRefresh.Props, AutoRefresh.Context>) {
	return () => {
		let {
			id,
			url = DEFAULT_URL,
			name = DEFAULT_PARAM,
			value,
			defaultValue = DEFAULT_VALUE,
			hrefFor,
			frame,
			refreshedAt,
			locale,
			timeZone,
			children,
			mix,
			...rest
		} = handle.props;
		let fromUrl = Number(paramValues(url, name)[0] ?? Number.NaN);
		let current = value ?? (Number.isInteger(fromUrl) && fromUrl >= 0 ? fromUrl : defaultValue);
		handle.context.set({
			current,
			menuId: `${id}-menu`,
			hrefFor:
				hrefFor ??
				((seconds: number) =>
					setParamHref(url, name, seconds === defaultValue ? null : String(seconds), [])),
			frame,
			refreshedAt: refreshedAt ?? new Date(),
			locale,
			timeZone,
		});

		return (
			<div
				{...rest}
				data-slot="auto-refresh"
				data-interval={current}
				mix={mergeMix([flex(), flexWrap(), items("center"), gap(2), text("sm"), minIs(0)], mix)}
			>
				{children}
			</div>
		);
	};
}

/** The context parts fall back to when rendered outside an {@link AutoRefresh}: off, at `/`. */
function fallbackContext(): AutoRefresh.Context {
	return {
		current: DEFAULT_VALUE,
		menuId: "auto-refresh-menu",
		hrefFor: (seconds) => setParamHref(DEFAULT_URL, DEFAULT_PARAM, String(seconds), []),
		refreshedAt: new Date(),
	};
}

/**
 * The button opening the {@link AutoRefresh.Menu}: a refresh glyph, its text, then a chevron.
 * Write the interval in force as an {@link AutoRefresh.Value} inside it.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <AutoRefresh.Trigger>Auto-refresh <AutoRefresh.Value>30s</AutoRefresh.Value></AutoRefresh.Trigger>
 */
AutoRefresh.Trigger = function AutoRefreshTrigger(handle: Handle<TagProps<"button">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context =
			(handle.context.get(AutoRefresh) as AutoRefresh.Context | undefined) ?? fallbackContext();
		return (
			<Button
				variant="ghost"
				size="sm"
				commandfor={context.menuId}
				command="toggle-popover"
				data-slot="auto-refresh-trigger"
				{...rest}
				mix={mergeMix(
					[fg("neutral"), weight(400), shrink(0), when("& > svg", fg("neutral.muted"))],
					mix,
				)}
			>
				<RefreshCwIcon size={16} aria-hidden="true" />
				{children}
				<ChevronDownIcon size={14} aria-hidden="true" />
			</Button>
		);
	};
};

/**
 * The interval in force inside the {@link AutoRefresh.Trigger}, drawn in the emphasis ink.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the value.
 * @example <AutoRefresh.Value>30s</AutoRefresh.Value>
 */
AutoRefresh.Value = function AutoRefreshValue(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="value"
				{...rest}
				mix={mergeMix([fg("neutral.emphasis"), weight(500), tabularNums()], mix)}
			>
				{children}
			</span>
		);
	};
};

/**
 * The menu of intervals the {@link AutoRefresh.Trigger} opens, holding
 * {@link AutoRefresh.Option}s; name it with `aria-label`.
 *
 * @param handle Runtime handle carrying the menu's props.
 * @returns The render function producing the menu.
 * @example <AutoRefresh.Menu aria-label="Auto-refresh">{options}</AutoRefresh.Menu>
 */
AutoRefresh.Menu = function AutoRefreshMenu(handle: Handle<Omit<Menu.Props, "id">>) {
	return () => {
		let context =
			(handle.context.get(AutoRefresh) as AutoRefresh.Context | undefined) ?? fallbackContext();
		return <Menu placement="bottom-end" {...handle.props} id={context.menuId} />;
	};
};

/**
 * One interval as a link to the address that picks it: a checked menu radio inside an
 * {@link AutoRefresh.Menu}, a segment inside an {@link AutoRefresh.Choices} row, where native
 * attributes and `mix` land on its link.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the interval.
 * @example <AutoRefresh.Option value={30}>30s</AutoRefresh.Option>
 */
AutoRefresh.Option = function AutoRefreshOption(handle: Handle<AutoRefresh.OptionProps>) {
	return () => {
		let { value, children, mix, ...rest } = handle.props;
		let context =
			(handle.context.get(AutoRefresh) as AutoRefresh.Context | undefined) ?? fallbackContext();
		let choices = handle.context.get(AutoRefresh.Choices) as AutoRefresh.ChoicesContext | undefined;
		let checked = value === context.current;

		if (!choices) {
			return (
				<Menu.Item
					href={context.hrefFor(value)}
					role="menuitemradio"
					aria-checked={checked ? "true" : "false"}
				>
					{children}
				</Menu.Item>
			);
		}

		return (
			<span
				data-auto-refresh-part="option"
				mix={[
					inlineFlex(),
					bg("neutral.bg-tint-hover"),
					raw({ paddingBlock: "0.125rem", paddingInline: "0.0625rem" }),
					when(
						`&:not([${PART}=option] + &)`,
						raw({
							marginInlineStart: "auto",
							paddingInlineStart: "0.125rem",
							borderStartStartRadius: "var(--ui-radius-md, 0.375rem)",
							borderEndStartRadius: "var(--ui-radius-md, 0.375rem)",
						}),
					),
					when(
						`&:not(:has(+ [${PART}=option]))`,
						raw({
							paddingInlineEnd: "0.125rem",
							borderStartEndRadius: "var(--ui-radius-md, 0.375rem)",
							borderEndEndRadius: "var(--ui-radius-md, 0.375rem)",
						}),
					),
				]}
			>
				<a
					href={context.hrefFor(value)}
					aria-current={checked ? "true" : undefined}
					data-slot="auto-refresh-option"
					{...rest}
					mix={mergeMix(
						[
							interactiveTransition(),
							inlineFlex(),
							items("center"),
							bs(7),
							pi(2),
							rounded("sm"),
							fg("neutral"),
							textDecoration("none"),
							tabularNums(),
							nowrap(),
							hover(fg("neutral.emphasis")),
							focusVisible(outline({ color: "brand.ring", offset: 1 })),
							when('&[aria-current="true"]', [
								bg("neutral.tint"),
								fg("neutral.emphasis"),
								shadow("sm"),
							]),
						],
						mix,
					)}
				>
					{children}
				</a>
			</span>
		);
	};
};

/**
 * The intervals as one row of links, for a menu that already has a trigger: its
 * {@link AutoRefresh.Label} at the start names the row, and the {@link AutoRefresh.Option}s
 * after it join into one segmented track at the end.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example
 * <AutoRefresh.Choices>
 * 	<AutoRefresh.Label>Auto-refresh</AutoRefresh.Label>
 * 	<AutoRefresh.Option value={0}>Off</AutoRefresh.Option>
 * </AutoRefresh.Choices>
 */
AutoRefresh.Choices = function AutoRefreshChoices(
	handle: Handle<TagProps<"div">, AutoRefresh.ChoicesContext>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let labelId = `${handle.id}-label`;
		handle.context.set({ labelId });
		return (
			<div
				role="group"
				aria-labelledby={rest["aria-label"] === undefined ? labelId : undefined}
				data-slot="auto-refresh-choices"
				{...rest}
				mix={mergeMix(
					[flex(), items("center"), raw({ flex: "1 1 100%" }), minIs(0), text("sm")],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
};

/**
 * The visible name of an {@link AutoRefresh.Choices} row, such as "Auto-refresh".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label.
 * @example <AutoRefresh.Label>Auto-refresh</AutoRefresh.Label>
 */
AutoRefresh.Label = function AutoRefreshLabel(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let choices = handle.context.get(AutoRefresh.Choices) as AutoRefresh.ChoicesContext | undefined;
		return (
			<span
				id={choices?.labelId}
				data-slot="auto-refresh-label"
				data-auto-refresh-part="label"
				{...rest}
				mix={mergeMix([fg("neutral"), nowrap(), raw({ marginInlineEnd: "0.75rem" })], mix)}
			>
				{children}
			</span>
		);
	};
};

/**
 * The time the list was fetched, as the {@link AutoRefreshStatus} island, which reloads the
 * control's frame on its interval; a page that offers the intervals elsewhere draws it too.
 *
 * @param handle Runtime handle carrying the status's props.
 * @returns The render function producing the island.
 * @example <AutoRefresh.Status label="Updated {time}" />
 */
AutoRefresh.Status = function AutoRefreshStatusPart(handle: Handle<AutoRefresh.StatusProps>) {
	return () => {
		let { label } = handle.props;
		let context =
			(handle.context.get(AutoRefresh) as AutoRefresh.Context | undefined) ?? fallbackContext();
		let time = context.refreshedAt;
		return (
			<AutoRefreshStatus
				every={context.current * 1000}
				frame={context.frame}
				label={label}
				refreshedAt={time.toISOString()}
				text={new Intl.DateTimeFormat(context.locale, {
					timeStyle: "medium",
					timeZone: context.timeZone,
				}).format(time)}
				locale={context.locale}
				timeZone={context.timeZone}
			/>
		);
	};
};

/**
 * The island naming when the list was fetched. Once hydrated it reloads the `frame` it names,
 * or the page, every `every` milliseconds while the tab is visible, and rewrites the time after
 * each reload. Load `@sdxc/ui/app/auto-refresh` in the browser entry.
 *
 * @example <AutoRefreshStatus every={30_000} label="Updated {time}" refreshedAt={iso} text="10:42:07" />
 */
export const AutoRefreshStatus: EntryComponent<AutoRefresh.IslandProps> = clientEntry(
	"@sdxc/ui/app/auto-refresh#AutoRefreshStatus",
	function AutoRefreshStatus(handle: Handle<AutoRefresh.IslandProps>) {
		/** Reloads the named frame, or the page when none is named; a named frame not on the page is left alone. */
		let reload = async () => {
			let name = handle.props.frame;
			if (name === undefined) await handle.frames.top.reload();
			else await handle.frames.get(name)?.reload();
		};

		return () => {
			let { every, label, refreshedAt, text: written, locale, timeZone } = handle.props;
			let [before, after] = aroundTime(label);
			return (
				<span data-slot="auto-refresh-status" mix={[fg("neutral.muted"), nowrap(), tabularNums()]}>
					{before}
					<time dateTime={refreshedAt} mix={[autoRefresh({ every, reload, locale, timeZone })]}>
						{written}
					</time>
					{after}
				</span>
			);
		};
	},
);

/**
 * Splits the status template at its first `{time}` into the text before and after the time, so
 * a translation can put the time anywhere; a template without `{time}` reads "<text> <time>",
 * and an unset one shows the time alone.
 *
 * @param label The status template.
 * @returns The text before the time and the text after it.
 */
function aroundTime(label: string | undefined): [before: string, after: string] {
	if (label === undefined) return ["", ""];
	let at = label.indexOf(TIME_SLOT);
	if (at === -1) return [`${label} `, ""];
	return [label.slice(0, at), label.slice(at + TIME_SLOT.length)];
}
