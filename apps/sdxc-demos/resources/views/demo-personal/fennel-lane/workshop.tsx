/**
 * The Workshop: projects hung on the pegboard by how finished they are, each a manila tag
 * tied on with string, and a project page laid out as a bench card with its materials, a
 * build log and the lesson it taught.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { HammerIcon, PackageIcon, WrenchIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Timeline } from "@sdxc/ui";

import type { Project, Status } from "~/resources/views/demo-personal/fennel-lane/things";

import { longDate } from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import {
	Band,
	inlineLink,
	prose,
	RoomFilters,
} from "~/resources/views/demo-personal/fennel-lane/parts";
import { PROJECTS, STATUSES } from "~/resources/views/demo-personal/fennel-lane/things";

/** The statuses in the order the pegboard hangs them. */
const STATUS_KEYS = Object.keys(STATUSES) as Status[];

/** What each status says about a project, under its heading on the pegboard. */
const STATUS_NOTES: Record<Status, string> = {
	bench: "Being worked on, most weekends, sometimes on weekday evenings when I should be asleep.",
	use: "Finished enough that I, or someone else, uses them every week.",
	shelved: "Paused with a reason written down. Not abandoned, yet.",
};

/**
 * Reads the status a query narrows the pegboard to.
 *
 * @returns The status, or `null` for all of them.
 */
function readStatus(query: URLSearchParams): Status | null {
	let value = query.get("status");
	return STATUS_KEYS.find((status) => status === value) ?? null;
}

namespace WorkshopPage {
	export interface Props {
		href: (page?: string) => string;
		query: URLSearchParams;
	}
}

/** The Workshop's index: one row of tags per status, or just the status asked for. */
export function WorkshopPage(handle: Handle<WorkshopPage.Props>) {
	return () => {
		let { href, query } = handle.props;
		let status = readStatus(query);
		let rows = STATUS_KEYS.filter((key) => status === null || key === status);
		return (
			<>
				<RoomPlate slug="workshop">
					<RoomFilters
						label="Projects by how finished they are"
						filters={[
							{
								label: "Everything",
								href: href("workshop"),
								count: PROJECTS.length,
								current: status === null,
							},
							...STATUS_KEYS.map((key) => ({
								label: STATUSES[key],
								href: `${href("workshop")}?status=${key}`,
								count: PROJECTS.filter((project) => project.status === key).length,
								current: status === key,
							})),
						]}
					/>
				</RoomPlate>
				<Band label="The pegboard">
					<div mix={[raw({ display: "grid", gap: "3.5rem" })]}>
						{rows.map((key) => (
							<section aria-labelledby={`status-${key}`} data-slot={`fennel-lane-pegboard-${key}`}>
								<div
									mix={[
										raw({
											display: "flex",
											flexWrap: "wrap",
											alignItems: "baseline",
											gap: "0.5rem 1.25rem",
										}),
									]}
								>
									<h2 id={`status-${key}`} mix={[raw({ margin: 0, fontSize: "1.6rem" })]}>
										{STATUSES[key]}
									</h2>
									<p
										mix={[
											raw({
												margin: 0,
												color: "var(--ui-neutral-fg-muted)",
												fontStyle: "italic",
												fontFamily: "var(--fl-serif)",
											}),
										]}
									>
										{STATUS_NOTES[key]}
									</p>
								</div>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: "1.5rem 0 0",
											padding: "2rem clamp(0.75rem, 3vw, 1.5rem) 1.5rem",
											display: "grid",
											gap: "2.25rem 1.5rem",
											gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 16rem), 1fr))",
											backgroundColor: "light-dark(oklch(0.8 0.05 70), oklch(0.32 0.03 70))",
											backgroundImage:
												"radial-gradient(circle, light-dark(oklch(0.55 0.05 60), oklch(0.18 0.02 60)) 1.8px, transparent 2.2px)",
											backgroundSize: "18px 18px",
											borderRadius: "0.25rem",
											boxShadow:
												"inset 0 0 0 6px light-dark(oklch(0.62 0.06 62), oklch(0.26 0.03 62))",
										}),
									]}
								>
									{PROJECTS.filter((project) => project.status === key).map((project, index) => (
										<li>
											<ProjectTag
												project={project}
												href={href(`workshop/${project.slug}`)}
												tilt={index % 2 === 0 ? -1.2 : 1}
											/>
										</li>
									))}
								</ul>
							</section>
						))}
					</div>
				</Band>
			</>
		);
	};
}

namespace ProjectTag {
	export interface Props {
		project: Project;
		href: string;
		/** The tag's lean on its hook, in degrees, so a row hangs like real tags. */
		tilt: number;
	}
}

/** A project as a manila shipping tag on a hook: punched hole, string, name and what it is. */
function ProjectTag(handle: Handle<ProjectTag.Props>) {
	return () => {
		let { href, project, tilt } = handle.props;
		return (
			<article
				data-slot="fennel-lane-tag"
				mix={[
					raw({
						position: "relative",
						display: "grid",
						gap: "0.5rem",
						padding: "2.6rem 1.25rem 1.25rem",
						blockSize: "100%",
						boxSizing: "border-box",
						backgroundColor: "light-dark(oklch(0.9 0.06 85), oklch(0.78 0.06 85))",
						color: "oklch(0.25 0.03 60)",
						clipPath:
							"polygon(1.4rem 0, calc(100% - 1.4rem) 0, 100% 1.4rem, 100% 100%, 0 100%, 0 1.4rem)",
						rotate: `${tilt}deg`,
						transformOrigin: "50% 0.9rem",
						filter: "drop-shadow(0 6px 6px oklch(0.2 0.03 60 / 0.25))",
						"&::before": {
							content: '""',
							position: "absolute",
							insetBlockStart: "0.6rem",
							insetInlineStart: "50%",
							translate: "-50% 0",
							inlineSize: "0.85rem",
							blockSize: "0.85rem",
							borderRadius: "50%",
							backgroundColor: "light-dark(oklch(0.8 0.05 70), oklch(0.32 0.03 70))",
							boxShadow: "0 0 0 3px oklch(0.75 0.03 80)",
						},
						"&:has(a:focus-visible)": {
							outline: "3px solid var(--ui-brand-ring)",
							outlineOffset: "4px",
						},
						"@media (prefers-reduced-motion: no-preference)": {
							transition: "rotate 400ms cubic-bezier(0.3, 0.7, 0.2, 1)",
							"&:hover": { rotate: `${tilt * -1.5}deg` },
						},
					}),
				]}
			>
				<p
					mix={[
						annotation(),
						raw({ margin: 0, fontSize: "0.65rem", color: "oklch(0.42 0.05 60)" }),
					]}
				>
					Started {longDate(project.started)}
				</p>
				<h3 mix={[raw({ margin: 0, fontSize: "1.45rem", lineHeight: 1.1 })]}>
					<a
						href={href}
						mix={[
							raw({
								color: "inherit",
								textDecoration: "none",
								outline: "none",
								"&::after": { content: '""', position: "absolute", inset: 0 },
								"&:hover": { textDecoration: "underline" },
							}),
						]}
					>
						{project.name}
					</a>
				</h3>
				<p
					mix={[
						raw({ margin: 0, fontFamily: "var(--fl-hand)", fontSize: "1.05rem", lineHeight: 1.35 }),
					]}
				>
					{project.tag}
				</p>
				<p mix={[raw({ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "oklch(0.4 0.04 60)" })]}>
					{project.materials.slice(0, 2).join(" · ")}
				</p>
			</article>
		);
	};
}

namespace ProjectPage {
	export interface Props {
		project: Project;
		href: (page?: string) => string;
	}
}

/** One project as a bench card: what it is for, what it is made of, its build log and its lesson. */
export function ProjectPage(handle: Handle<ProjectPage.Props>) {
	return () => {
		let { href, project } = handle.props;
		return (
			<>
				<RoomPlate
					slug="workshop"
					title={project.name}
					lede={<p mix={[raw({ margin: 0 })]}>{project.tag}.</p>}
					trail={<Trail href={href} slug="workshop" />}
				>
					<p mix={[raw({ margin: "0.5rem 0 0" })]}>
						<a
							href={`${href("workshop")}?status=${project.status}`}
							data-slot="fennel-lane-stamp"
							mix={[
								annotation(),
								raw({
									display: "inline-block",
									padding: "0.35rem 0.7rem",
									border: "2px solid var(--room-accent)",
									color: "var(--room-ink)",
									rotate: "-2deg",
									textDecoration: "none",
									"&:hover": { backgroundColor: "var(--room-wash)" },
									"&:focus-visible": {
										outline: "2px solid var(--ui-brand-ring)",
										outlineOffset: "3px",
									},
								}),
							]}
						>
							{STATUSES[project.status]}
						</a>
					</p>
				</RoomPlate>
				<Band>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "3rem",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 1fr) minmax(0, 24rem)",
								},
							}),
						]}
					>
						<div mix={[raw({ display: "grid", gap: "2rem", alignContent: "start" })]}>
							<section aria-labelledby="project-purpose" mix={[prose()]}>
								<h2
									id="project-purpose"
									mix={[annotation(), raw({ margin: "0 0 0.75rem", color: "var(--room-ink)" })]}
								>
									What it's for
								</h2>
								<p>{project.purpose}</p>
							</section>
							<section aria-labelledby="project-materials">
								<h2
									id="project-materials"
									mix={[annotation(), raw({ margin: "0 0 0.75rem", color: "var(--room-ink)" })]}
								>
									Made of
								</h2>
								<ul
									data-slot="fennel-lane-materials"
									mix={[
										raw({
											listStyle: "none",
											margin: 0,
											padding: 0,
											display: "flex",
											flexWrap: "wrap",
											gap: "0.5rem",
											"& li": {
												padding: "0.35rem 0.75rem",
												border: "1px dashed var(--room-accent)",
												fontFamily: "var(--fl-serif)",
												color: "var(--ui-neutral-fg-emphasis)",
											},
										}),
									]}
								>
									{project.materials.map((material) => (
										<li>{material}</li>
									))}
								</ul>
							</section>
							<figure
								mix={[
									raw({
										margin: 0,
										padding: "1.25rem 1.5rem",
										maxInlineSize: "36rem",
										backgroundColor: "light-dark(oklch(0.9 0.06 85), oklch(0.3 0.04 85))",
										borderInlineStart: "4px solid var(--room-accent)",
									}),
								]}
							>
								<figcaption mix={[annotation(), raw({ color: "var(--room-ink)" })]}>
									What it taught me
								</figcaption>
								<blockquote
									mix={[
										raw({
											margin: "0.5rem 0 0",
											fontFamily: "var(--fl-hand)",
											fontSize: "1.35rem",
											lineHeight: 1.35,
										}),
									]}
								>
									{project.lesson}
								</blockquote>
							</figure>
						</div>
						<section aria-labelledby="project-log" data-slot="fennel-lane-build-log">
							<h2
								id="project-log"
								mix={[annotation(), raw({ margin: "0 0 1rem", color: "var(--room-ink)" })]}
							>
								Build log
							</h2>
							<Timeline
								mix={[raw({ "--ui-timeline-surface": "var(--ui-bg)", fontSize: "0.95rem" })]}
							>
								{project.log.map((line, index) => (
									<Timeline.Event tone={index === 0 ? "brand" : "neutral"}>
										<Timeline.Icon>
											<LogIcon first={index === project.log.length - 1} latest={index === 0} />
										</Timeline.Icon>
										<Timeline.Line>
											<Timeline.Description>{line.text}</Timeline.Description>
											<Timeline.Time>
												<time datetime={line.date}>{longDate(line.date)}</time>
											</Timeline.Time>
										</Timeline.Line>
									</Timeline.Event>
								))}
							</Timeline>
							<p
								mix={[
									raw({
										margin: "1.5rem 0 0",
										color: "var(--ui-neutral-fg-muted)",
										fontSize: "0.9rem",
									}),
								]}
							>
								Elsewhere in the workshop:{" "}
								{PROJECTS.filter((other) => other.slug !== project.slug).map((other, index) => (
									<>
										{index > 0 ? ", " : ""}
										<a href={href(`workshop/${other.slug}`)} mix={[inlineLink()]}>
											{other.name}
										</a>
									</>
								))}
							</p>
						</section>
					</div>
				</Band>
			</>
		);
	};
}

/** The glyph beside a log line: a parcel for the start, a hammer for the latest, a wrench between. */
function LogIcon(handle: Handle<{ first: boolean; latest: boolean }>) {
	return () => {
		if (handle.props.first) return <PackageIcon size={14} />;
		if (handle.props.latest) return <HammerIcon size={14} />;
		return <WrenchIcon size={14} />;
	};
}
