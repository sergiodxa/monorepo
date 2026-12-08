/**
 * A sticky row of chips linking to the sections of one long page, such as a menu's
 * categories or a product's specs. The links work as plain anchors; once its island loads,
 * the chip of the section being read is marked and slides into view inside the row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** Prop types for {@link SectionBar} and its parts. */
export namespace SectionBar {
	/** Every native `<a>` attribute but `href` and `role`, plus the section it links to, which sets `href`. */
	export type LinkProps = Omit<TagProps<"a">, "href" | "role"> & {
		/** The section element's `id`, which the chip links to as `#id`. */
		section: string;
		/** Marks the chip current before the island reads the scroll; set it on the first chip. */
		current?: boolean;
	};

	/** Every native `<span>` attribute. */
	export interface CountProps extends TagProps<"span"> {}

	/**
	 * Every native `<nav>` attribute; name the landmark with `aria-label`, such as "Menu
	 * categories". The {@link SectionBar.Link}s go inside.
	 */
	export interface Props extends TagProps<"nav"> {
		/** The bar's `id`, unique on the page; its island finds the bar by it. */
		id: string;
		/**
		 * Where the bar sticks, as a CSS length from the top of the viewport, such as the
		 * height of a sticky top bar above it. Each section gives itself a `scroll-margin-top`
		 * of at least this plus the bar's own height, so a jump lands below the bar.
		 *
		 * @default "0px"
		 */
		top?: string;
	}

	/** Props {@link SectionBarSpy} serializes for hydration. */
	export type SpyProps = {
		/** The bar's `id`. */
		bar: string;
	};
}

/** The bar's own height, which a section's `scroll-margin-top` adds to the sticky offset. */
export const SECTION_BAR_BLOCK_SIZE = "3.25rem";

/**
 * Renders the bar: a `<nav>` holding a sideways-scrolling row of {@link SectionBar.Link} chips,
 * the one written `current` marked until the island reads the scroll.
 *
 * @example
 * <SectionBar id="menu-bar" aria-label="Menu categories" top="4rem">
 * 	<SectionBar.Link section="tacos" current>Tacos <SectionBar.Count>3</SectionBar.Count></SectionBar.Link>
 * </SectionBar>
 */
export function SectionBar(handle: Handle<SectionBar.Props>) {
	return () => {
		let { id, children, top = "0px", mix, ...rest } = handle.props;
		return (
			<nav
				{...rest}
				id={id}
				data-slot="section-bar"
				mix={mergeMix(
					[
						raw({
							position: "sticky",
							insetBlockStart: top,
							zIndex: "10",
							blockSize: SECTION_BAR_BLOCK_SIZE,
							display: "flex",
							alignItems: "center",
							backgroundColor: "color-mix(in oklch, var(--ui-bg, Canvas) 92%, transparent)",
							backdropFilter: "blur(12px) saturate(1.3)",
							WebkitBackdropFilter: "blur(12px) saturate(1.3)",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			>
				<ul
					data-slot="section-bar-row"
					mix={[
						raw({
							display: "flex",
							gap: "0.375rem",
							inlineSize: "100%",
							margin: "0",
							paddingBlock: "0.5rem",
							paddingInline: "var(--ui-section-bar-inset, 1rem)",
							listStyle: "none",
							overflowX: "auto",
							overscrollBehaviorInline: "contain",
							scrollbarWidth: "none",
							scrollPaddingInline: "var(--ui-section-bar-inset, 1rem)",
							"&::-webkit-scrollbar": { display: "none" },
						}),
					]}
				>
					{children}
				</ul>
				<SectionBarSpy bar={id} />
			</nav>
		);
	};
}

/**
 * One chip linking to a section as a plain anchor; the island marks it current while its
 * section is being read.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its chip.
 * @example <SectionBar.Link section="tacos">Tacos</SectionBar.Link>
 */
SectionBar.Link = function SectionBarLink(handle: Handle<SectionBar.LinkProps>) {
	return () => {
		let { section, current, mix, ...rest } = handle.props;
		return (
			<li mix={[raw({ flexShrink: "0" })]}>
				<a
					data-slot="section-bar-link"
					{...rest}
					aria-current={current ? "true" : undefined}
					href={`#${section}`}
					data-section={section}
					mix={mergeMix(
						[
							raw({
								display: "inline-flex",
								alignItems: "center",
								gap: "0.375rem",
								blockSize: "2.25rem",
								paddingInline: "0.875rem",
								borderRadius: "999px",
								fontSize: "0.875rem",
								fontWeight: "550",
								whiteSpace: "nowrap",
								color: "var(--ui-neutral-fg)",
								textDecoration: "none",
								transition: "background-color 160ms ease, color 160ms ease",
							}),
							when(
								"&:hover",
								raw({
									color: "var(--ui-neutral-fg-emphasis)",
									backgroundColor: "var(--ui-neutral-bg-tint)",
								}),
							),
							when(
								"&[aria-current='true']",
								raw({
									color: "var(--ui-neutral-fg-on-solid)",
									backgroundColor: "var(--ui-neutral-bg-solid)",
								}),
							),
							when(
								"&:focus-visible",
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
							),
							motionReduce(raw({ transition: "none" })),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};

/**
 * A count after a chip's label, such as how many dishes the category holds.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the count.
 */
SectionBar.Count = function SectionBarCount(handle: Handle<SectionBar.CountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="section-bar-count"
				{...rest}
				mix={mergeMix(
					[raw({ fontVariantNumeric: "tabular-nums", fontWeight: "500", opacity: "0.65" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The island that follows the scroll: on each frame the page scrolls, the current section is
 * the last one whose top has passed under the bar, and its chip is marked and scrolled into
 * the row's view. A page scrolled to its end marks the last section, however short it is.
 */
export const SectionBarSpy: EntryComponent<SectionBar.SpyProps> = clientEntry(
	"@sdxc/ui/section-bar#SectionBarSpy",
	function SectionBarSpy(handle: Handle<SectionBar.SpyProps>) {
		let pending = false;
		let current = "";

		/** Marks one chip current and brings it into the row's view. */
		function mark(bar: HTMLElement, links: HTMLAnchorElement[], id: string) {
			if (id === current) return;
			current = id;
			let row = bar.querySelector<HTMLElement>('[data-slot="section-bar-row"]');
			for (let link of links) {
				let on = link.dataset.section === id;
				if (on) link.setAttribute("aria-current", "true");
				else link.removeAttribute("aria-current");
				if (on && row !== null) {
					let left = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
					let smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
					row.scrollTo({ left: Math.max(left, 0), behavior: smooth ? "smooth" : "instant" });
				}
			}
		}

		/** Reads which section is under the bar now. */
		function update(bar: HTMLElement) {
			pending = false;
			let links = [...bar.querySelectorAll<HTMLAnchorElement>("a[data-section]")];
			let line = bar.getBoundingClientRect().bottom + 8;
			let found = links[0]?.dataset.section ?? "";
			for (let link of links) {
				let section = document.getElementById(link.dataset.section ?? "");
				if (section !== null && section.getBoundingClientRect().top <= line) {
					found = link.dataset.section ?? found;
				}
			}
			let atEnd =
				Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2;
			if (atEnd) found = links.at(-1)?.dataset.section ?? found;
			mark(bar, links, found);
		}

		handle.queueTask(() => {
			let bar = document.getElementById(handle.props.bar);
			if (bar === null || handle.signal.aborted) return;
			let target = bar;
			let schedule = () => {
				if (pending) return;
				pending = true;
				requestAnimationFrame(() => update(target));
			};
			window.addEventListener("scroll", schedule, { passive: true, signal: handle.signal });
			window.addEventListener("resize", schedule, { passive: true, signal: handle.signal });
			update(target);
		});

		return () => <span hidden data-slot="section-bar-spy" />;
	},
);
