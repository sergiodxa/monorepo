/**
 * The workshop: the things Hesper makes that are not stories (software, bound books, a weather
 * probe, ringing cards), listed like a workbench's labels by status, each with a write-up and
 * the tools it took.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import type { Project } from "~/resources/views/demo-personal/hesper-vane/data";
import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { PROJECTS } from "~/resources/views/demo-personal/hesper-vane/data";
import {
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	quietLink,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Trail } from "~/resources/views/demo-personal/hesper-vane/pages/library";
import { Prose } from "~/resources/views/demo-personal/hesper-vane/prose";

namespace WorkshopPage {
	export interface Props {
		view: View;
	}
}

/** Every project as a tag on the bench: number, name, what it is, status and tools. */
export function WorkshopPage(handle: Handle<WorkshopPage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs} current="workshop">
				<div mix={[pageColumn("60rem")]}>
					<PageTitle
						eyebrow="The workshop"
						title="Things I make when I am not writing"
						dek="Some are software, some are paper and thread. Most of them exist because a story needed them first."
					/>
					<ol
						data-slot="hesper-vane-workshop"
						mix={[
							raw({
								listStyle: "none",
								margin: "0",
								padding: "0",
								display: "grid",
								gap: "1px",
								backgroundColor: "var(--hv-rule)",
								border: "1px solid var(--hv-rule)",
							}),
							media("(min-width: 46rem)", raw({ gridTemplateColumns: "1fr 1fr" })),
						]}
					>
						{PROJECTS.map((project, index) => (
							<li mix={[raw({ backgroundColor: "var(--hv-paper)" })]}>
								<a
									href={siteHref(`workshop/${project.slug}`)}
									mix={[
										quietLink(),
										vstack({ gap: 2, align: "start" }),
										raw({ blockSize: "100%", boxSizing: "border-box", padding: "1.75rem" }),
										when("&:hover", raw({ backgroundColor: "var(--hv-wash)", color: "inherit" })),
									]}
								>
									<span
										mix={[
											smallCaps(),
											raw({
												color: "var(--hv-soft)",
												display: "flex",
												justifyContent: "space-between",
												inlineSize: "100%",
											}),
										]}
									>
										<span>No. {String(index + 1).padStart(2, "0")}</span>
										<StatusTag status={project.status} />
									</span>
									<span mix={[raw({ fontSize: "1.75rem", lineHeight: "1.15" })]}>
										{project.name}
									</span>
									<span mix={[raw({ fontStyle: "italic", color: "var(--hv-soft)" })]}>
										{project.what}
									</span>
									<span mix={[raw({ fontSize: "1rem", lineHeight: "1.55" })]}>
										{project.summary}
									</span>
									<span
										mix={[
											raw({
												fontSize: "0.875rem",
												color: "var(--hv-soft)",
												marginBlockStart: "auto",
												paddingBlockStart: "0.5rem",
											}),
										]}
									>
										{project.tools.join(", ")} · since {project.since}
									</span>
								</a>
							</li>
						))}
					</ol>
				</div>
			</Frame>
		);
	};
}

namespace StatusTag {
	export interface Props {
		status: Project["status"];
	}
}

/** A project's status as a small-capitals tag, cinnabar while it is being used or made. */
function StatusTag(handle: Handle<StatusTag.Props>) {
	return () => {
		let { status } = handle.props;
		let live = status === "in use" || status === "in progress";
		return (
			<span
				mix={[
					raw({
						color: live ? "var(--hv-accent)" : "var(--hv-soft)",
						border: `1px solid ${live ? "var(--hv-accent)" : "var(--hv-rule)"}`,
						borderRadius: "999px",
						paddingInline: "0.5rem",
						lineHeight: "1.5",
					}),
				]}
			>
				{status}
			</span>
		);
	};
}

namespace ProjectPage {
	export interface Props {
		view: View;
		project: Project;
	}
}

/** One project's write-up beside its label: what, status, since and tools. */
export function ProjectPage(handle: Handle<ProjectPage.Props>) {
	return () => {
		let { project, view } = handle.props;
		return (
			<Frame prefs={view.prefs} current="workshop">
				<article mix={[pageColumn("60rem")]}>
					<Trail
						items={[{ label: "Workshop", href: siteHref("workshop") }, { label: project.name }]}
					/>
					<PageTitle eyebrow={project.what} title={project.name} dek={project.summary} />
					<div
						mix={[
							raw({ display: "grid", gap: "2.5rem" }),
							media(
								"(min-width: 54rem)",
								raw({ gridTemplateColumns: "12rem minmax(0, 1fr)", gap: "3.5rem" }),
							),
						]}
					>
						<dl
							mix={[
								raw({
									margin: "0",
									display: "grid",
									gap: "0.875rem",
									alignContent: "start",
									fontSize: "0.9375rem",
								}),
								when("& dt", [smallCaps(), raw({ color: "var(--hv-soft)" })]),
								when("& dd", raw({ margin: "0" })),
							]}
						>
							<div>
								<dt>Status</dt>
								<dd>
									<StatusTag status={project.status} />
								</dd>
							</div>
							<div>
								<dt>Since</dt>
								<dd>{project.since}</dd>
							</div>
							<div>
								<dt>Made with</dt>
								<dd>{project.tools.join(", ")}</dd>
							</div>
						</dl>
						<Prose body={project.body} prefs={view.prefs} setting="article" />
					</div>
					<p
						mix={[
							raw({
								textAlign: "center",
								fontStyle: "italic",
								color: "var(--hv-soft)",
								marginBlockStart: "3rem",
							}),
						]}
					>
						<a href={siteHref("workshop")} mix={[inkLink()]}>
							Back to the bench
						</a>
					</p>
				</article>
			</Frame>
		);
	};
}
