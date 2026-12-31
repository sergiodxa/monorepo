/**
 * Drawer H, the workbench: small programs as parts tags on a pegboard, filtered by whether they
 * are in use, on the bench or retired; and per program a blueprint sheet with its parts list,
 * the itch it scratches, a dated bench log and the lesson it left behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";
import { Pinned } from "@sdxc/ui/personal";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Project, ProjectStatus } from "../data/workbench";

import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { PROJECT_STATUSES, PROJECTS } from "../data/workbench";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	Prose,
	quietLink,
	RoomHead,
	SERIF,
} from "../parts";

/** A blueprint ground: deep blue with a fine white grid, light in either scheme. */
function blueprint() {
	return raw({
		backgroundColor: "oklch(0.36 0.1 255)",
		color: "oklch(0.97 0.01 255)",
		backgroundImage:
			"linear-gradient(rgb(255 255 255 / 0.09) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.09) 1px, transparent 1px)",
		backgroundSize: "1.25rem 1.25rem",
	});
}

namespace WorkbenchRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The status filter and the programs as tags hung on a pegboard. */
export function WorkbenchRoom(handle: Handle<WorkbenchRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let param = query.get("status");
		let status =
			param !== null && Object.hasOwn(PROJECT_STATUSES, param) ? (param as ProjectStatus) : null;
		let shown = PROJECTS.filter((project) => status === null || project.status === status);
		return (
			<div mix={[column()]}>
				<RoomHead collection="workbench" count={PROJECTS.length}>
					<Filters
						collection="workbench"
						label="Status"
						links={[
							{
								label: "Everything",
								href: href("workbench"),
								current: status === null,
								count: PROJECTS.length,
							},
							...(Object.keys(PROJECT_STATUSES) as ProjectStatus[]).map((key) => ({
								label: PROJECT_STATUSES[key],
								href: `${href("workbench")}?status=${key}`,
								current: status === key,
								count: PROJECTS.filter((project) => project.status === key).length,
							})),
						]}
					/>
				</RoomHead>
				<ul
					data-slot="curio-pegboard"
					mix={[
						raw({
							listStyle: "none",
							margin: "2.5rem 0 0",
							padding: "clamp(1.5rem, 4vw, 3rem) clamp(1rem, 3vw, 2.5rem)",
							display: "grid",
							gap: "3rem 2rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 18rem), 1fr))",
							alignItems: "start",
							backgroundColor: "oklch(0.72 0.06 70)",
							backgroundImage:
								"radial-gradient(circle, oklch(0.42 0.05 60) 0 3px, transparent 3.5px)",
							backgroundSize: "1.6rem 1.6rem",
							borderRadius: "3px",
						}),
					]}
				>
					{shown.map((project, index) => (
						<li>
							<Pinned
								tilt={[3, -2.5, 1.5, -3.5][index % 4]!}
								mix={[raw({ transformOrigin: "50% 0" })]}
							>
								<Tag project={project} href={href(`workbench/${project.slug}`)} />
							</Pinned>
						</li>
					))}
				</ul>
			</div>
		);
	};
}

namespace Tag {
	export interface Props {
		project: Project;
		href: string;
	}
}

/** One program as a hanging parts tag on its string: number, status, name, the itch. */
function Tag(handle: Handle<Tag.Props>) {
	return () => {
		let { href, project } = handle.props;
		let retired = project.status === "retired";
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 2, align: "start" }),
					raw({
						position: "relative",
						marginBlockStart: "2.2rem",
						padding: "2.4rem 1.3rem 1.4rem",
						backgroundColor: retired ? "oklch(0.88 0.01 85)" : "var(--curio-workbench)",
						color: "oklch(0.16 0.01 255)",
						textDecoration: "none",
						clipPath:
							"polygon(1.4rem 0, calc(100% - 1.4rem) 0, 100% 1.4rem, 100% 100%, 0 100%, 0 1.4rem)",
					}),
					hover(raw({ filter: "brightness(1.05)" })),
					focusVisible(raw({ outline: "3px solid var(--curio-ink)", outlineOffset: "4px" })),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							position: "absolute",
							insetBlockStart: "0.8rem",
							insetInlineStart: "50%",
							translate: "-50% 0",
							inlineSize: "1rem",
							blockSize: "1rem",
							borderRadius: "50%",
							backgroundColor: "oklch(0.72 0.06 70)",
							boxShadow: "0 0 0 3px rgb(255 255 255 / 0.7)",
						}),
					]}
				/>
				<span mix={[mono("0.62rem")]}>
					{findAccession("workbench", project.slug)?.number} · {PROJECT_STATUSES[project.status]}
				</span>
				<span
					mix={[
						display("2rem"),
						raw({
							textDecoration: retired ? "line-through" : "none",
							textDecorationThickness: "3px",
						}),
					]}
				>
					{project.name}
				</span>
				<span mix={[raw({ fontSize: "1rem", lineHeight: 1.4 })]}>{project.itch}</span>
				<span mix={[mono("0.6rem"), raw({ opacity: 0.75 })]}>
					Since {labelDate(project.started)}
				</span>
			</a>
		);
	};
}

namespace ProjectPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/** One program: a blueprint head with its parts list, the description, the log and the lesson. */
export function ProjectPage(handle: Handle<ProjectPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = PROJECTS.findIndex((entry) => entry.slug === slug);
		let project = PROJECTS[index]!;
		let next = PROJECTS[(index + 1) % PROJECTS.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("workbench")} label="the pegboard" />
				<header
					data-slot="curio-blueprint"
					mix={[
						blueprint(),
						raw({
							display: "grid",
							gap: "2rem",
							marginBlockStart: "1rem",
							padding: "clamp(1.5rem, 5vw, 3.5rem)",
							border: "2px solid oklch(0.97 0.01 255 / 0.6)",
							outline: "1px solid oklch(0.36 0.1 255)",
							outlineOffset: "4px",
						}),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "minmax(0, 1fr) 18rem", alignItems: "end" }),
						),
					]}
				>
					<div mix={[vstack({ gap: 3, align: "start" })]}>
						<span mix={[mono()]}>
							{findAccession("workbench", project.slug)?.number} ·{" "}
							{PROJECT_STATUSES[project.status]} · since {labelDate(project.started)}
						</span>
						<h1 mix={[display("clamp(2.8rem, 8vw, 6rem)")]}>{project.name}</h1>
						<p
							mix={[
								raw({
									margin: 0,
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "1.3rem",
									lineHeight: 1.4,
									maxInlineSize: "34rem",
								}),
							]}
						>
							{project.itch}
						</p>
					</div>
					<div mix={[raw({ border: "1px solid rgb(255 255 255 / 0.6)", padding: "1rem" })]}>
						<h2 mix={[mono("0.7rem"), raw({ margin: "0 0 0.6rem", fontWeight: 700 })]}>
							Parts list
						</h2>
						<ol
							mix={[
								raw({
									margin: 0,
									paddingInlineStart: "1.2rem",
									listStyle: "decimal",
									display: "grid",
									gap: "0.35rem",
									fontSize: "0.95rem",
								}),
							]}
						>
							{project.parts.map((part) => (
								<li>{part}</li>
							))}
						</ol>
					</div>
				</header>
				<div
					mix={[
						raw({ display: "grid", gap: "3rem", paddingBlockStart: "3rem" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "minmax(0, 1fr) 20rem", gap: "4rem" }),
						),
					]}
				>
					<div mix={[vstack({ gap: 6, align: "stretch" })]}>
						<Prose paragraphs={project.description} />
						<blockquote
							mix={[
								raw({
									margin: 0,
									padding: "1.25rem 1.5rem",
									borderInlineStart: "6px solid var(--curio-workbench)",
									backgroundColor: "var(--curio-paper)",
									maxInlineSize: "38rem",
								}),
							]}
						>
							<span
								mix={[
									mono("0.64rem"),
									raw({ display: "block", marginBlockEnd: "0.4rem", fontWeight: 700 }),
								]}
							>
								What it taught me
							</span>
							<span
								mix={[
									raw({
										fontFamily: SERIF,
										fontStyle: "italic",
										fontSize: "1.2rem",
										lineHeight: 1.45,
									}),
								]}
							>
								{project.lesson}
							</span>
						</blockquote>
					</div>
					<section aria-labelledby="curio-bench-log" data-slot="curio-bench-log">
						<h2
							id="curio-bench-log"
							mix={[mono("0.8rem"), raw({ margin: "0 0 1rem", fontWeight: 700 })]}
						>
							Bench log
						</h2>
						<ol
							mix={[
								raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1rem" }),
							]}
						>
							{project.log.map((entry) => (
								<li
									mix={[
										raw({
											paddingBlockStart: "0.6rem",
											borderBlockStart: "1px dashed var(--curio-ink)",
										}),
									]}
								>
									<span
										mix={[mono("0.64rem"), raw({ display: "block", color: "var(--curio-muted)" })]}
									>
										{labelDate(entry.date)}
									</span>
									<span>{entry.note}</span>
								</li>
							))}
						</ol>
					</section>
				</div>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "3.5rem" })]}>
					<KeptNear refs={project.related} href={href} />
					<a
						href={href(`workbench/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next on the pegboard</span>
						<span mix={[display("clamp(1.6rem, 4vw, 2.6rem)")]}>{next.name} →</span>
					</a>
				</div>
			</div>
		);
	};
}
