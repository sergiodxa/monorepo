/**
 * Twelve pages of results to move through, with gaps where pages are left out, and a short set at its
 * first page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { ChevronLeftIcon, ChevronRightIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Pagination } from "./pagination.js";

/** How many pages the results fill. */
const TOTAL = 12;

/** The page numbers to list around `current`: the first, its neighbors and the last. */
function pagesAround(current: number): number[] {
	let pages = new Set([1, current - 1, current, current + 1, TOTAL]);
	return [...pages].filter((page) => page >= 1 && page <= TOTAL);
}

/** Moves through the pages in place, so the gaps shift with the page on screen. */
export const SearchPages = clientEntry(import.meta.url, function SearchPages(handle: Handle) {
	let current = 4;

	/** Shows `page`. */
	function goTo(page: number) {
		current = page;
		void handle.update();
	}

	return () => (
		<div mix={vstack({ gap: 3, align: "center" })}>
			<Pagination aria-label="Search results pages">
				<Pagination.List>
					<Pagination.Item>
						<Pagination.Button
							aria-label="Previous page"
							disabled={current === 1}
							mix={on("click", () => goTo(current - 1))}
						>
							<ChevronLeftIcon />
						</Pagination.Button>
					</Pagination.Item>
					{pagesAround(current).flatMap((page, index, pages) => {
						let link = (
							<Pagination.Item key={page}>
								<Pagination.Link
									href={`?page=${page}`}
									aria-current={page === current ? "page" : undefined}
									mix={on("click", (event) => {
										event.preventDefault();
										goTo(page);
									})}
								>
									{page}
								</Pagination.Link>
							</Pagination.Item>
						);
						if (page - (pages[index - 1] ?? 0) === 1) return [link];
						return [
							<Pagination.Item key={`gap-${page}`}>
								<Pagination.Link aria-disabled="true">…</Pagination.Link>
							</Pagination.Item>,
							link,
						];
					})}
					<Pagination.Item>
						<Pagination.Button
							aria-label="Next page"
							disabled={current === TOTAL}
							mix={on("click", () => goTo(current + 1))}
						>
							<ChevronRightIcon />
						</Pagination.Button>
					</Pagination.Item>
				</Pagination.List>
			</Pagination>
			<p mix={[m(0), text("xs"), fg("neutral.muted")]}>
				{`Page ${current} of ${TOTAL} · 284 results`}
			</p>
		</div>
	);
});

export default {
	searchResults: () => <SearchPages />,
	firstOfThree: () => (
		<Pagination aria-label="Invoices pages">
			<Pagination.List>
				<Pagination.Item>
					<Pagination.Link aria-label="Previous page" aria-disabled="true">
						<ChevronLeftIcon />
					</Pagination.Link>
				</Pagination.Item>
				<Pagination.Item>
					<Pagination.Link href="?page=1" aria-current="page">
						1
					</Pagination.Link>
				</Pagination.Item>
				<Pagination.Item>
					<Pagination.Link href="?page=2">2</Pagination.Link>
				</Pagination.Item>
				<Pagination.Item>
					<Pagination.Link href="?page=3">3</Pagination.Link>
				</Pagination.Item>
				<Pagination.Item>
					<Pagination.Link href="?page=2" aria-label="Next page">
						<ChevronRightIcon />
					</Pagination.Link>
				</Pagination.Item>
			</Pagination.List>
		</Pagination>
	),
} satisfies Stories;
