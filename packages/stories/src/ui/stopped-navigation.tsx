/**
 * The bar that says where a link or form in the open story would have gone, and what the form
 * would have sent, since the story itself stays where it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, css, on } from "@remix-run/component";

import type { StoppedNavigation } from "../browser/message.js";

import { readNavigation } from "../browser/message.js";

/** What the page gives the island. */
export type StoppedNavigationBarProps = {
	/** The open story, whose change clears the bar. */
	story: string;
};

/** One line saying what was stopped and where it was going. */
function Destination(handle: Handle<{ navigation: StoppedNavigation }>) {
	return () => {
		let { method, url, fields } = handle.props.navigation;
		let isForm = method === "POST" || fields.length > 0;
		return (
			<span mix={css({ overflowWrap: "anywhere" })}>
				<span mix={css({ color: "var(--muted)" })}>
					{isForm ? "Form not sent" : "Link not followed"}
				</span>{" "}
				<code mix={css({ font: "12px/1.5 ui-monospace, monospace" })}>
					{method} {url || "this page"}
				</code>
				{fields.length > 0 && (
					<span mix={css({ color: "var(--muted)" })}>
						{fields.length === 1 ? " · 1 field" : ` · ${fields.length} fields`}
					</span>
				)}
			</span>
		);
	};
}

/** What the form would have sent, one row a field, where an empty value says so. */
function SentFields(handle: Handle<{ fields: StoppedNavigation["fields"] }>) {
	return () => (
		<table
			mix={css({
				display: "block",
				maxBlockSize: "30vh",
				overflow: "auto",
				marginBlockStart: "8px",
				borderCollapse: "collapse",
				"& th, & td": { padding: "4px 24px 4px 0", textAlign: "start", verticalAlign: "top" },
				"& th": { fontWeight: 400, color: "var(--muted)", whiteSpace: "nowrap" },
				"& td": { overflowWrap: "anywhere" },
			})}
		>
			<tbody>
				{handle.props.fields.map(([name, value], index) => (
					<tr key={index}>
						<th scope="row">{name}</th>
						<td>
							{value === "" ? (
								<span mix={css({ color: "var(--muted)", fontStyle: "italic" })}>empty</span>
							) : (
								value
							)}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

/** Shows the last navigation the open story tried, announced to screen readers when it arrives. */
export const StoppedNavigationBar: EntryComponent<StoppedNavigationBarProps> = clientEntry(
	import.meta.url,
	function StoppedNavigationBar(handle: Handle<StoppedNavigationBarProps>) {
		let last: { story: string; navigation: StoppedNavigation } | null = null;
		let navigations = 0;

		handle.queueTask(() => {
			window.addEventListener(
				"message",
				(event) => {
					let navigation = readNavigation(event);
					if (navigation === undefined) return;
					navigations += 1;
					last = { story: handle.props.story, navigation };
					void handle.update();
				},
				{ signal: handle.signal },
			);
		});

		return () => {
			let stopped = last?.story === handle.props.story ? last.navigation : null;
			return (
				<div role="status">
					{stopped && (
						<div
							mix={css({
								display: "flex",
								alignItems: "start",
								gap: "12px",
								padding: "8px 12px",
								borderBlockStart: "1px solid var(--line)",
								background: "var(--surface)",
							})}
						>
							<div mix={css({ flex: 1, minInlineSize: 0 })}>
								{stopped.fields.length > 0 ? (
									<details key={navigations}>
										<summary mix={css({ cursor: "pointer" })}>
											<Destination navigation={stopped} />
										</summary>
										<SentFields fields={stopped.fields} />
									</details>
								) : (
									<Destination navigation={stopped} />
								)}
							</div>
							<button
								type="button"
								aria-label="Dismiss"
								mix={[
									css({
										inlineSize: "24px",
										blockSize: "24px",
										marginBlock: "-2px",
										font: "inherit",
										fontSize: "16px",
										lineHeight: 1,
										color: "var(--muted)",
										background: "none",
										border: 0,
										borderRadius: "5px",
										cursor: "pointer",
										"&:hover": { background: "var(--hover)", color: "var(--text)" },
									}),
									on("click", () => {
										last = null;
										void handle.update();
									}),
								]}
							>
								×
							</button>
						</div>
					)}
				</div>
			);
		};
	},
);
