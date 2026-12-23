/**
 * Draws the world from above with Canvas 2D: ground tinted by height with contours, trees,
 * zoning tints, roads, buildings with their catalog labels, service overlays, the selection and
 * the planned command's ghost. Only tiles the camera sees are drawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { BuildingCategory } from "~/app/services/simulation/catalog";
import type { ShapeSummary } from "~/app/services/simulation/commands";
import type { FloodRisk } from "~/app/services/simulation/flood-risk";
import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { ParcelOffer } from "~/app/services/simulation/land-sales";
import type { LandValueMap } from "~/app/services/simulation/land-value";
import type { Sewerage } from "~/app/services/simulation/sewerage";
import type { Building } from "~/app/services/simulation/types";

import {
	BUILDING_TYPES,
	RESERVOIR_TYPE,
	ROAD,
	TERRAIN,
	VEGETATION,
	ZONE,
} from "~/app/services/simulation/catalog";
import { rectContains } from "~/app/services/simulation/geometry";
import { groundwaterYieldAt } from "~/app/services/simulation/groundwater";
import { yardRects } from "~/app/services/simulation/lots";
import { segmentTiles } from "~/app/services/simulation/road-graph";

import type { ArtContext } from "./building-art";
import type { BusLineDraft } from "./bus-route";
import type { Camera, Viewport } from "./camera";
import type { LandValueRange } from "./land-value-view";
import type { ElevationRange } from "./relief";
import type { StreetLabel } from "./street-labels";
import type { WorldView } from "./view";

import { attentionMarkers, drawAttention } from "./attention";
import {
	ART_MIN_ZOOM,
	SHADOW_REACH,
	drawBuildingArt,
	drawBuildingShadow,
	drawInfill,
	infillFor,
	tileKey,
	tree,
} from "./building-art";
import { drawBusLines } from "./bus-route";
import { visibleTiles, worldToScreen } from "./camera";
import { drawCategoryIcon } from "./category-icons";
import { countrysidePixels } from "./countryside";
import { depthToWater, waterTable } from "./groundwater";
import { drawCityOutline, drawOffers } from "./land";
import { LAND_VEIL, UNVALUED_INK, landValueColor } from "./land-value-view";
import { drawLimits } from "./limits";
import { litterColor } from "./litter-view";
import { drawLotEdges, yardGround, yardOwners } from "./lots-view";
import { contourInterval, contourSegments, landRange, terrainPixels } from "./relief";
import { loadColor, roadLoad } from "./road";
import {
	SEWAGE_COLORS,
	drawDredgeSpan,
	drawDredgesUnderWay,
	drawRiverQuality,
	drawSewers,
	sewageFate,
} from "./sewerage-view";
import { drawStreetLabels } from "./street-labels";

/** The layers drawn over the map, each toggled on its own. */
export interface Overlays {
	/** Tints every building by the share of its electricity demand being met. */
	electricity: boolean;
	/** Tints every building by the share of its water demand being met. */
	water: boolean;
	/** Tints zoned tiles by their zone. */
	zoning: boolean;
	/** Colors every road segment by how much of its capacity the morning peak uses. */
	traffic?: boolean;
	/** Tints land by how far below it the water table stands, shallow water darkest. */
	groundwater?: boolean;
	/** Tints land by how deep a storm would flood it. */
	flood?: boolean;
	/** Shows the 100-year storm's flooding instead of the 10-year one's. */
	hundredYear?: boolean;
	/** Tints land by what it is worth for the use the views menu picked. */
	landValue?: boolean;
	/** Colours every building by where its sewage goes, and draws the sewer mains. */
	sewerage?: boolean;
	/** Colours every littered road segment by how much litter the engine last reported on it. */
	litter?: boolean;
}

/** The planned command's footprint, green where the engine accepts it and red where it refuses. */
export interface Ghost {
	tiles: ReadonlyArray<Point>;
	ok: boolean;
}

/** Everything one frame draws. */
export interface Scene {
	view: WorldView;
	camera: Camera;
	viewport: Viewport;
	overlays: Overlays;
	/** The selected tile or building's footprint, outlined. */
	selection: Rect | null;
	/** Each street's name or number and where it is drawn, from close zoom in. */
	streetLabels?: ReadonlyArray<StreetLabel>;
	/** The segment ids of the street the selection is on, lit so its whole stretch shows. */
	stretch?: ReadonlyArray<string>;
	ghost: Ghost | null;
	/** The main a planned reservoir away from the river needs, from the river tile to the basin. */
	feeder?: { from: Point; to: Point } | null;
	/** The engine's flood depths in metres per tile, once asked for; drawn while `flood` is on. */
	floodRisk?: FloodRisk | null;
	/** The engine's land value per 40 m cell and its highest value, drawn while `landValue` is on. */
	landValue?: { map: LandValueMap; range: LandValueRange } | null;
	/** The engine's sewerage on the last day asked for, drawn while `sewerage` is on. */
	sewerage?: Sewerage | null;
	/** The ground the shaping tool would move, as the engine last previewed it. */
	shaping?: ShapeSummary | null;
	/** The bus line being drawn, as the engine last previewed it, over the city's own lines. */
	busDraft?: BusLineDraft | null;
	/** The river columns a dredge being marked out would cover. */
	dredge?: { from: number; to: number } | null;
	/** The parcels on offer, outlined while the player buys land, and the one under the pointer. */
	offers?: { parcels: ReadonlyArray<ParcelOffer>; hovered: string | null } | null;
}

/** Translucent zone tints, by zone code. */
const ZONE_TINTS: Readonly<Record<number, string>> = {
	[ZONE.residential]: "rgba(40, 170, 70, 0.38)",
	[ZONE.commercial]: "rgba(50, 110, 230, 0.38)",
	[ZONE.industrial]: "rgba(235, 195, 40, 0.45)",
	[ZONE.mixed]: "rgba(30, 170, 160, 0.42)",
};

/**
 * The categories the renderer colours: every catalog category, ports included, so a national
 * port reads as harbour works wherever one stands.
 */
type ColoredCategory = BuildingCategory | "port";

/** Building fills, by category. */
const BUILDING_COLORS: Readonly<Record<ColoredCategory, string>> = {
	residential: "#2f9e44",
	commercial: "#3b6fd8",
	industrial: "#d9a514",
	mixed: "#159e95",
	education: "#9c5fd4",
	health: "#e8f0f4",
	power: "#e8590c",
	water: "#1c7ed6",
	park: "#5cb85c",
	port: "#5f6b78",
	waste: "#8a6a45",
	transport: "#d9480f",
};

/** A category's building fill, so the page's other readouts of a category match the map. */
export function categoryColor(category: ColoredCategory): string {
	return BUILDING_COLORS[category];
}

/** Label ink for each category, dark on light fills. */
const LABEL_COLORS: Readonly<Record<ColoredCategory, string>> = {
	residential: "#ffffff",
	commercial: "#ffffff",
	industrial: "#2b2100",
	mixed: "#ffffff",
	education: "#ffffff",
	health: "#c92a2a",
	power: "#ffffff",
	water: "#ffffff",
	park: "#123d12",
	port: "#ffffff",
	waste: "#ffffff",
	transport: "#ffffff",
};

/** A building's outline under the land value view: enough to find a street by, light on the tint. */
const LAND_OUTLINE = "rgba(255, 255, 255, 0.42)";

/** Draws one frame onto a context whose transform already maps CSS pixels. */
export function drawScene(context: CanvasRenderingContext2D, scene: Scene) {
	let { camera, view, viewport } = scene;
	context.fillStyle = "#1d2a33";
	context.fillRect(0, 0, viewport.width, viewport.height);
	let area = visibleTiles(camera, viewport, view.width, view.height);
	if (area.width === 0 || area.height === 0) return;

	drawTerrain(context, scene, area);
	if (scene.overlays.zoning) drawZoning(context, scene, area);
	if (scene.overlays.groundwater === true) drawGroundwater(context, scene, area);
	if (scene.overlays.flood === true) drawFlood(context, scene, area);
	if (scene.overlays.landValue === true) drawLandValue(context, scene, area);
	drawRoads(context, scene, area);
	if (scene.overlays.traffic === true) drawTraffic(context, scene, area);
	if (scene.overlays.litter === true) drawLitter(context, scene, area);
	if (scene.overlays.sewerage === true) {
		drawRiverQuality(context, camera, view, area);
		drawSewers(context, camera, view.utilities.sewer);
	}
	drawDredgesUnderWay(context, camera, view, area);
	if (scene.dredge != null) drawDredgeSpan(context, camera, view, area, scene.dredge);
	drawBuildings(context, scene, area);
	drawLimits(context, view, camera, area);
	drawCityOutline(context, camera, view, scene.offers != null);
	if (scene.offers != null) {
		drawOffers(context, camera, scene.offers.parcels, scene.offers.hovered, view.width);
	}
	drawBusLines(context, camera, view, scene.busDraft ?? null);
	if (scene.streetLabels !== undefined) drawStreetLabels(context, camera, scene.streetLabels, area);
	drawNeighbourhoods(context, scene, area);
	if (scene.ghost !== null) drawGhost(context, scene, scene.ghost);
	if (scene.shaping != null) drawShaping(context, scene.camera, scene.shaping);
	if (scene.feeder != null) drawFeeder(context, camera, scene.feeder);
	if (scene.stretch !== undefined) drawStretch(context, scene, scene.stretch);
	if (scene.selection !== null) outline(context, camera, scene.selection, "#ffffff", 2);
}

/** Lights every tile of the `ids` segments, so a selected street shows how far its name runs. */
function drawStretch(context: CanvasRenderingContext2D, scene: Scene, ids: ReadonlyArray<string>) {
	let { camera, view } = scene;
	context.fillStyle = "rgba(255, 255, 255, 0.4)";
	for (let id of ids) {
		let segment = view.roads.segments[id];
		if (segment === undefined) continue;
		for (let tile of segmentTiles(view.roads, segment)) {
			let at = worldToScreen(camera, tile);
			context.fillRect(at.x, at.y, camera.zoom, camera.zoom);
		}
	}
}

/** A neighbourhood's name and the tile it is drawn over. */
export interface MapLabel {
	id: string;
	name: string;
	at: Point;
}

/** Zoom, in pixels per tile, from which the map is close enough that street names take over. */
const NEIGHBOURHOOD_MAX_ZOOM = 24;

/**
 * The neighbourhood names the map draws inside `area`, each where the engine placed it, or over
 * its anchor from an engine that places none. A merged or emptied neighbourhood draws nothing.
 */
export function neighbourhoodLabels(view: WorldView, area: Rect): MapLabel[] {
	let labels: MapLabel[] = [];
	for (let entry of Object.values(view.neighbourhoods)) {
		if (entry.mergedInto !== undefined) continue;
		let at = view.neighbourhoodLabels === null ? entry.anchor : view.neighbourhoodLabels[entry.id];
		if (at === undefined || !rectContains(area, at)) continue;
		labels.push({ id: entry.id, name: entry.name, at });
	}
	return labels;
}

/**
 * Writes each neighbourhood's name over its anchor in white on a dark halo, so it reads over
 * ground, water and buildings alike. Up close the names give way to the buildings' own labels.
 */
function drawNeighbourhoods(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera } = scene;
	if (camera.zoom >= NEIGHBOURHOOD_MAX_ZOOM) return;
	let margin = Math.ceil(160 / camera.zoom);
	let around = {
		x: area.x - margin,
		y: area.y - margin,
		width: area.width + margin * 2,
		height: area.height + margin * 2,
	};
	let fontSize = camera.zoom < 6 ? 12 : 14;
	context.save();
	context.font = `800 ${fontSize}px system-ui, sans-serif`;
	context.letterSpacing = "0.08em";
	context.textAlign = "center";
	context.textBaseline = "middle";
	context.lineJoin = "round";
	context.lineWidth = 4;
	context.strokeStyle = "rgba(20, 26, 38, 0.8)";
	context.fillStyle = "#ffffff";
	for (let label of neighbourhoodLabels(scene.view, around)) {
		let at = worldToScreen(camera, { x: label.at.x + 0.5, y: label.at.y + 0.5 });
		let text = label.name.toLocaleUpperCase();
		context.strokeText(text, at.x, at.y);
		context.fillText(text, at.x, at.y);
	}
	context.restore();
}

/** The screen rectangle a tile rectangle covers. */
function screenRect(camera: Camera, rect: Rect) {
	let corner = worldToScreen(camera, rect);
	return {
		x: corner.x,
		y: corner.y,
		width: rect.width * camera.zoom,
		height: rect.height * camera.zoom,
	};
}

/** The ground's tint, contours and the relief they were drawn for, painted once per change. */
export interface Ground {
	revision: number;
	range: ElevationRange;
	/** Metres between contour lines, or null on flat ground. */
	interval: number | null;
	/** One pixel per tile, scaled up by the camera when drawn. */
	image: OffscreenCanvas;
	/** The contour lines in tile coordinates. */
	contours: Path2D;
}

/** Each view's painted ground, dropped along with the view. */
const GROUNDS = new WeakMap<WorldView, Ground>();

/** Each view's painted countryside for the far view, dropped along with the view. */
const COUNTRYSIDES = new WeakMap<WorldView, { revision: number; image: OffscreenCanvas }>();

/**
 * The view's countryside, painted on the first far draw after its terrain changed; drawn below
 * the zoom where building art starts, where tile-sized detail would be lost.
 */
export function countrysideOf(view: WorldView): OffscreenCanvas {
	let cached = COUNTRYSIDES.get(view);
	if (cached !== undefined && cached.revision === view.terrainRevision) return cached.image;
	let image = new OffscreenCanvas(view.width, view.height);
	let pixels = new ImageData(
		countrysidePixels(view, groundOf(view).range),
		view.width,
		view.height,
	);
	image.getContext("2d")?.putImageData(pixels, 0, 0);
	COUNTRYSIDES.set(view, { revision: view.terrainRevision, image });
	return image;
}

/** The zoom, in pixels per tile, at and below which the map shows only the countryside. */
const COUNTRYSIDE_FULL_ZOOM = 6;

/** The zoom at and above which the countryside has faded out under the close ground and art. */
const COUNTRYSIDE_GONE_ZOOM = 10;

/**
 * How opaque the countryside lies over the close ground at `zoom`: 1 when far out, 0 close in,
 * and a linear fade between, so zooming never jumps from one look to the other.
 */
export function countrysideBlend(zoom: number): number {
	let span = COUNTRYSIDE_GONE_ZOOM - COUNTRYSIDE_FULL_ZOOM;
	return Math.min(1, Math.max(0, (COUNTRYSIDE_GONE_ZOOM - zoom) / span));
}

/** The smallest zoom, in pixels per tile, at which contour lines stay apart enough to read. */
const CONTOUR_MIN_ZOOM = 4;

/** The view's ground, repainted when its terrain, elevation or vegetation changed. */
export function groundOf(view: WorldView): Ground {
	let cached = GROUNDS.get(view);
	if (cached !== undefined && cached.revision === view.terrainRevision) return cached;
	let range = landRange(view);
	let interval = contourInterval(range);
	let image = new OffscreenCanvas(view.width, view.height);
	let pixels = new ImageData(terrainPixels(view, range), view.width, view.height);
	image.getContext("2d")?.putImageData(pixels, 0, 0);
	let contours = new Path2D();
	if (interval !== null) {
		for (let [x1 = 0, y1 = 0, x2 = 0, y2 = 0] of contourSegments(view, interval)) {
			contours.moveTo(x1, y1);
			contours.lineTo(x2, y2);
		}
	}
	let ground = { revision: view.terrainRevision, range, interval, image, contours };
	GROUNDS.set(view, ground);
	return ground;
}

/**
 * Draws the ground's tint for `area`, its contour lines once the zoom leaves room for them,
 * then the trees, translucent so the relief under a forest still reads.
 */
function drawTerrain(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let size = camera.zoom;
	let ground = groundOf(view);
	let box = screenRect(camera, area);
	let far = countrysideBlend(size);
	context.imageSmoothingEnabled = false;
	let images = [
		...(far < 1 ? [{ image: ground.image, alpha: 1 }] : []),
		...(far > 0 ? [{ image: countrysideOf(view), alpha: far }] : []),
	];
	for (let { image, alpha } of images) {
		context.globalAlpha = alpha;
		context.drawImage(
			image,
			area.x,
			area.y,
			area.width,
			area.height,
			box.x,
			box.y,
			box.width,
			box.height,
		);
	}
	context.globalAlpha = 1;

	if (size >= ART_MIN_ZOOM) groundTexture(context, camera, box);

	if (ground.interval !== null && size >= CONTOUR_MIN_ZOOM) {
		context.save();
		context.setTransform(context.getTransform().scale(size).translate(-camera.x, -camera.y));
		context.strokeStyle = "rgba(70, 45, 20, 0.35)";
		context.lineWidth = 1 / size;
		context.stroke(ground.contours);
		context.restore();
	}

	if (far === 1) return;
	context.fillStyle = "rgba(28, 72, 36, 0.6)";
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (view.layers.vegetation.get({ x, y }) !== VEGETATION.trees) continue;
			let at = worldToScreen(camera, { x, y });
			if (size < 6) context.fillRect(at.x, at.y, size + 0.5, size + 0.5);
			else if (size >= ART_MIN_ZOOM) {
				let jitter = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 5;
				tree(
					context,
					at.x + size * (0.38 + jitter * 0.06),
					at.y + size * (0.62 - jitter * 0.05),
					size * (0.4 + jitter * 0.03),
				);
				context.fillStyle = "rgba(28, 72, 36, 0.6)";
			} else {
				context.beginPath();
				context.arc(at.x + size / 2, at.y + size / 2, size * 0.36, 0, Math.PI * 2);
				context.fill();
			}
		}
	}
}

/** Tints every zoned tile not yet built on with its zone's color; a lot shows what stands on it. */
function drawZoning(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let yards = yardOwners(
		[...view.buildings.values()].filter((building) => building.yard !== undefined),
		view.width,
	);
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (yards.has(tileKey(x, y, view.width))) continue;
			let tint = ZONE_TINTS[view.layers.zoning.get({ x, y })];
			if (tint === undefined) continue;
			let at = worldToScreen(camera, { x, y });
			context.fillStyle = tint;
			context.fillRect(at.x, at.y, camera.zoom + 0.5, camera.zoom + 0.5);
		}
	}
}

/** How one road kind is painted: its fill, and markings at fractions of the tile's height. */
interface RoadStyle {
	fill: string;
	marking: string;
	lines: number[];
}

/** Plain streets, and any road kind this page does not know yet. */
const ROAD_STYLE_STREET: RoadStyle = { fill: "#5a6068", marking: "#ffffff", lines: [] };

/** Every road kind's look, by its code in the transport layer. */
const ROAD_STYLES: Readonly<Record<number, RoadStyle>> = {
	[ROAD.street]: ROAD_STYLE_STREET,
	[ROAD.avenue]: { fill: "#4b5159", marking: "#e8e8e8", lines: [0.5] },
	[ROAD.arterial]: { fill: "#40464d", marking: "#e8e8e8", lines: [0.35, 0.65] },
	[ROAD.highway]: { fill: "#2b2f33", marking: "#f2c94c", lines: [0.5] },
	[ROAD.freeway]: { fill: "#24282c", marking: "#f2c94c", lines: [0.35, 0.65] },
};

/**
 * Each road kind in its own fill and markings: streets plain, avenues with a white center line,
 * arterials with two, and the highway and freeways darkest with a yellow line.
 */
function drawRoads(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let size = camera.zoom;
	let trees: Point[] = [];
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			let road = view.layers.transport.get({ x, y });
			if (road === ROAD.none) continue;
			let at = worldToScreen(camera, { x, y });
			let style = ROAD_STYLES[road] ?? ROAD_STYLE_STREET;
			context.fillStyle = style.fill;
			context.fillRect(at.x, at.y, size + 0.5, size + 0.5);
			if (size >= ART_MIN_ZOOM) {
				let planted = kerbs(context, view, x, y, at, size);
				if (planted !== null) trees.push(planted);
			}
			if (style.lines.length === 0 || size < 12) continue;
			context.fillStyle = style.marking;
			for (let offset of style.lines) context.fillRect(at.x, at.y + size * offset - 1, size, 2);
		}
	}
	for (let at of trees) tree(context, at.x, at.y, Math.max(2, size * 0.2));
}

/** The pavement where a road meets land, so streets read as paved edges between the lots. */
const PAVEMENT = "#d8d0bf";

/** The kerb line between pavement and carriageway. */
const KERB = "#a9a08e";

/** Road kinds lined with pavements and trees; highways and freeways run bare. */
const LINED_ROADS: ReadonlySet<number> = new Set([ROAD.street, ROAD.avenue, ROAD.arterial]);

/**
 * Draws a pavement along each side of the road tile at `x`,`y` that borders land, and returns
 * where a street tree stands on it, on tiles chosen by position so the same trees stand on every
 * draw; null where none does.
 */
function kerbs(
	context: CanvasRenderingContext2D,
	view: WorldView,
	x: number,
	y: number,
	at: Point,
	size: number,
): Point | null {
	let transport = view.layers.transport;
	let road = transport.get({ x, y });
	if (!LINED_ROADS.has(road)) return null;
	let width = Math.max(1.5, size * 0.17);
	let open = (point: Point) => transport.inBounds(point) && transport.get(point) === ROAD.none;
	let sides = [
		{
			open: open({ x, y: y - 1 }),
			rect: [at.x, at.y, size, width],
			kerb: [at.x, at.y + width - 1, size, 1],
		},
		{
			open: open({ x, y: y + 1 }),
			rect: [at.x, at.y + size - width, size, width],
			kerb: [at.x, at.y + size - width, size, 1],
		},
		{
			open: open({ x: x - 1, y }),
			rect: [at.x, at.y, width, size],
			kerb: [at.x + width - 1, at.y, 1, size],
		},
		{
			open: open({ x: x + 1, y }),
			rect: [at.x + size - width, at.y, width, size],
			kerb: [at.x + size - width, at.y, 1, size],
		},
	] as const;
	let hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
	for (let side of sides) {
		if (!side.open) continue;
		context.fillStyle = PAVEMENT;
		context.fillRect(side.rect[0], side.rect[1], side.rect[2], side.rect[3]);
		context.fillStyle = KERB;
		context.fillRect(side.kerb[0], side.kerb[1], side.kerb[2], side.kerb[3]);
	}
	if (hash % 4 !== 0) return null;
	let side = sides.find((candidate) => candidate.open);
	if (side === undefined) return null;
	let [left, top, w, h] = side.rect;
	return { x: left + w / 2, y: top + h / 2 };
}

/** Pixels along a side of the ground's texture tile. */
const TEXTURE_SIDE = 128;

/** The texture tile, made once: specks and short blades lighter and darker than the ground. */
const GROUND_TILE: { canvas: OffscreenCanvas | null } = { canvas: null };

/**
 * Makes the ground's texture tile from a fixed sequence, so the ground looks the same on every
 * load: faint light and dark specks with a few grass blades, which keep the ground's own colour.
 */
function textureTile(): OffscreenCanvas {
	if (GROUND_TILE.canvas !== null) return GROUND_TILE.canvas;
	let tile = new OffscreenCanvas(TEXTURE_SIDE, TEXTURE_SIDE);
	let paint = tile.getContext("2d")!;
	let seed = 0x2545f491;
	let next = () => {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		return (seed >>> 0) / 4294967296;
	};
	for (let index = 0; index < 900; index++) {
		let light = next() < 0.5;
		paint.fillStyle = light ? "rgba(255, 252, 230, 0.09)" : "rgba(30, 45, 15, 0.08)";
		let x = next() * TEXTURE_SIDE;
		let y = next() * TEXTURE_SIDE;
		if (next() < 0.3) paint.fillRect(x, y, 1, 2 + next() * 2);
		else paint.fillRect(x, y, 1 + next() * 2, 1 + next() * 2);
	}
	GROUND_TILE.canvas = tile;
	return tile;
}

/** Lays the texture over `box`, anchored to the world's origin so it stays put while panning. */
function groundTexture(context: CanvasRenderingContext2D, camera: Camera, box: Rect) {
	let pattern = context.createPattern(textureTile(), "repeat");
	if (pattern === null) return;
	let origin = worldToScreen(camera, { x: 0, y: 0 });
	pattern.setTransform(new DOMMatrix([1, 0, 0, 1, origin.x, origin.y]));
	context.fillStyle = pattern;
	context.fillRect(box.x, box.y, box.width, box.height);
}

/** Blues for groundwater yield, poorest first: the richer the ground, the deeper the blue. */
const GROUNDWATER_SHADES: ReadonlyArray<string> = [
	"rgba(20, 70, 150, 0.1)",
	"rgba(20, 70, 150, 0.2)",
	"rgba(20, 70, 150, 0.3)",
	"rgba(20, 70, 150, 0.42)",
	"rgba(20, 70, 150, 0.55)",
];

/** Every land tile over the aquifer wells pump, bluer where a well there would yield more. */
function drawGroundwater(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let table = waterTable(view);
	if (table === null) return;
	let size = camera.zoom;
	let last = GROUNDWATER_SHADES.length - 1;
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (view.layers.terrain.get({ x, y }) === TERRAIN.water) continue;
			if (depthToWater(view, table, x, y) === null) continue;
			let share = groundwaterYieldAt(table.aquifer, { x, y });
			let shade = GROUNDWATER_SHADES[Math.min(last, Math.floor(share * GROUNDWATER_SHADES.length))];
			if (shade === undefined) continue;
			let at = worldToScreen(camera, { x, y });
			context.fillStyle = shade;
			context.fillRect(at.x, at.y, size + 0.5, size + 0.5);
		}
	}
}

/** Flood depth bands, shallowest first: the deepest band a depth reaches picks its blue. */
const FLOOD_BANDS: ReadonlyArray<{ depth: number; color: string }> = [
	{ depth: 0, color: "rgba(150, 205, 255, 0.5)" },
	{ depth: 1, color: "rgba(80, 160, 240, 0.6)" },
	{ depth: 3, color: "rgba(30, 100, 210, 0.7)" },
	{ depth: 5, color: "rgba(15, 55, 150, 0.8)" },
];

/** The blue for water `depth` metres deep. */
function floodColor(depth: number): string {
	let color = FLOOD_BANDS[0]?.color ?? "";
	for (let band of FLOOD_BANDS) if (depth > band.depth) color = band.color;
	return color;
}

/** Every tile a storm would reach, in deeper blues where the water would stand deeper. */
function drawFlood(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, overlays, floodRisk } = scene;
	if (floodRisk === undefined || floodRisk === null) return;
	let depths = overlays.hundredYear === true ? floodRisk.hundredYear : floodRisk.tenYear;
	let size = camera.zoom;
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			let depth = depths[y * floodRisk.width + x] ?? 0;
			if (depth <= 0) continue;
			let at = worldToScreen(camera, { x, y });
			context.fillStyle = floodColor(depth);
			context.fillRect(at.x, at.y, size + 0.5, size + 0.5);
		}
	}
}

/**
 * The land value map over `area`: the terrain dimmed under a veil, each valued cell tinted from
 * least to most valuable, and land the engine gives no value hatched, so it reads as unpriced
 * rather than as cheap. Hatching drops out once a cell is too small on screen to carry it.
 */
function drawLandValue(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, landValue } = scene;
	if (landValue === undefined || landValue === null) return;
	let corner = worldToScreen(camera, { x: area.x, y: area.y });
	context.fillStyle = LAND_VEIL;
	context.fillRect(corner.x, corner.y, area.width * camera.zoom, area.height * camera.zoom);
	let { map, range } = landValue;
	let side = map.cell * camera.zoom;
	let hatched = side >= HATCH_MIN_SIDE;
	let first = { column: Math.floor(area.x / map.cell), row: Math.floor(area.y / map.cell) };
	let last = {
		column: Math.min(map.columns - 1, Math.floor((area.x + area.width - 1) / map.cell)),
		row: Math.min(map.rows - 1, Math.floor((area.y + area.height - 1) / map.cell)),
	};
	context.strokeStyle = UNVALUED_INK;
	context.lineWidth = 1;
	context.beginPath();
	for (let row = first.row; row <= last.row; row++) {
		for (let column = first.column; column <= last.column; column++) {
			let at = worldToScreen(camera, { x: column * map.cell, y: row * map.cell });
			let color = landValueColor(map.values[row * map.columns + column] ?? 0, range);
			if (color !== null) {
				context.fillStyle = color;
				context.fillRect(at.x, at.y, side + 0.5, side + 0.5);
			} else if (hatched) {
				hatchCell(context, at.x, at.y, side);
			}
		}
	}
	context.stroke();
}

/** Screen pixels a land value cell needs before its hatching reads as lines, not as noise. */
const HATCH_MIN_SIDE = 6;

/** Pixels between hatch lines. */
const HATCH_GAP = 9;

/** Adds one cell's diagonal hatch lines to the current path, each clipped to the square. */
function hatchCell(context: CanvasRenderingContext2D, x: number, y: number, side: number) {
	for (let offset = HATCH_GAP / 2; offset < side * 2; offset += HATCH_GAP) {
		let fromX = x + Math.max(0, offset - side);
		let fromY = y + Math.min(offset, side);
		let toX = x + Math.min(offset, side);
		let toY = y + Math.max(0, offset - side);
		context.moveTo(fromX, fromY);
		context.lineTo(toX, toY);
	}
}

/** Each segment's tiles in its load color, inset so the road's own fill frames it. */
function drawTraffic(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let size = camera.zoom;
	let inset = size * 0.2;
	for (let segment of Object.values(view.roads.segments)) {
		context.fillStyle = loadColor(roadLoad(segment));
		for (let tile of segmentTiles(view.roads, segment)) {
			if (!rectContains(area, tile)) continue;
			let at = worldToScreen(camera, tile);
			context.fillRect(at.x + inset, at.y + inset, size - inset * 2, size - inset * 2);
		}
	}
}

/** Every littered road segment in `area`, coloured by its band; clean streets stay as drawn. */
function drawLitter(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, view } = scene;
	let litter = view.diagnostics.litter;
	if (litter == null) return;
	let size = camera.zoom;
	let inset = size * 0.2;
	for (let [id, dirt] of Object.entries(litter.segments)) {
		let segment = view.roads.segments[id];
		if (segment === undefined) continue;
		context.fillStyle = litterColor(dirt);
		for (let tile of segmentTiles(view.roads, segment)) {
			if (!rectContains(area, tile)) continue;
			let at = worldToScreen(camera, tile);
			context.fillRect(at.x + inset, at.y + inset, size - inset * 2, size - inset * 2);
		}
	}
}

/**
 * Every building overlapping `area`, under its overlay tint, with its label and markers; under
 * the land value view each is a bare outline, so the value of the ground it stands on shows.
 */
function drawBuildings(context: CanvasRenderingContext2D, scene: Scene, area: Rect) {
	let { camera, overlays, view } = scene;
	let service = activeService(overlays);
	let sewerage = overlays.sewerage === true ? (scene.sewerage ?? null) : null;
	let drawn =
		service === null &&
		overlays.sewerage !== true &&
		camera.zoom >= ART_MIN_ZOOM &&
		overlays.landValue !== true;
	let art: ArtContext = { view, zoom: camera.zoom, parks: new Set<number>() };
	if (drawn) {
		let reach = Math.ceil(SHADOW_REACH);
		let around = {
			x: area.x - reach,
			y: area.y - reach,
			width: area.width + reach,
			height: area.height + reach,
		};
		let parks = new Set<number>();
		let nearby = [...view.buildings.values()].filter((building) => overlaps(building, around));
		drawBlockGround(context, scene, area, nearby);
		for (let building of nearby) {
			drawBuildingShadow(context, view, building, screenRect(camera, building), camera.zoom);
			if (BUILDING_TYPES[building.type]?.category !== "park") continue;
			for (let y = building.y; y < building.y + building.height; y++) {
				for (let x = building.x; x < building.x + building.width; x++)
					parks.add(tileKey(x, y, view.width));
			}
		}
		art = { view, zoom: camera.zoom, parks };
	}
	let visible: Building[] = [];
	for (let building of view.buildings.values()) {
		if (!overlaps(building, area)) continue;
		let type = BUILDING_TYPES[building.type];
		let category = type?.category ?? "residential";
		let box = screenRect(camera, building);
		let inset = Math.min(2, camera.zoom * 0.1);
		let x = box.x + inset;
		let y = box.y + inset;
		let width = box.width - inset * 2;
		let height = box.height - inset * 2;
		let fill = iife(() => {
			if (overlays.sewerage === true) {
				return SEWAGE_COLORS[sewageFate(sewerage?.buildings[building.id])];
			}
			return service === null ? BUILDING_COLORS[category] : serviceColor(building, service);
		});

		if (overlays.landValue === true) {
			context.strokeStyle = LAND_OUTLINE;
			context.lineWidth = 1;
			context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
			continue;
		}
		if (building.type === RESERVOIR_TYPE && building.status !== "construction") {
			drawBasin(context, { x, y, width, height }, building, camera.zoom);
			visible.push(building);
			continue;
		}
		if (building.status === "construction") hatch(context, x, y, width, height, fill);
		else if (drawn) drawBuildingArt(context, art, building, box);
		else {
			context.fillStyle = fill;
			context.globalAlpha = 0.55;
			for (let yard of yardRects(building)) {
				let ground = screenRect(camera, yard);
				context.fillRect(ground.x, ground.y, ground.width, ground.height);
			}
			context.globalAlpha = 1;
			context.fillRect(x, y, width, height);
			context.strokeStyle = "rgba(0, 0, 0, 0.35)";
			context.lineWidth = 1;
			context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
		}

		let lettered = !drawn || overlays.zoning || building.status === "construction";
		if (type !== undefined && camera.zoom >= 8 && lettered) {
			let size = Math.min(22, Math.max(10, camera.zoom * 0.75));
			let centre = { x: x + width / 2, y: y + height / 2 };
			let color = iife(() => {
				if (building.status === "construction") return "#1d2a33";
				if (drawn) return "#ffffff";
				return LABEL_COLORS[category] ?? "#fff";
			});
			let badged = drawn && building.status !== "construction";
			drawMarker(context, category, centre, Math.min(size, width * 0.8), badged, color);
		}

		visible.push(building);
	}
	drawAttention(context, attentionMarkers(camera, visible));
}

/**
 * What a building is, as its category's icon `size` pixels across at `centre`: on a dark rounded
 * badge over drawn buildings, so it reads on any roof, and bare in `color` over flat blocks.
 */
function drawMarker(
	context: CanvasRenderingContext2D,
	category: BuildingCategory,
	centre: Point,
	size: number,
	badged: boolean,
	color: string,
) {
	if (badged) {
		let side = size * 1.5;
		context.fillStyle = "rgba(20, 28, 34, 0.78)";
		context.beginPath();
		context.roundRect(centre.x - side / 2, centre.y - side / 2, side, side, side * 0.25);
		context.fill();
	}
	drawCategoryIcon(context, category, centre.x, centre.y, size, color);
}

/**
 * A river reservoir as water inside its earth embankment, the water's edge drawn further in the
 * emptier it is, so a drought shows on the map as a widening dry shore.
 */
function drawBasin(context: CanvasRenderingContext2D, box: Rect, building: Building, zoom: number) {
	let bank = Math.max(1, Math.min(box.width, box.height) * 0.04, zoom * 0.6);
	context.fillStyle = EMBANKMENT;
	context.fillRect(box.x, box.y, box.width, box.height);
	let inner = {
		x: box.x + bank,
		y: box.y + bank,
		width: box.width - bank * 2,
		height: box.height - bank * 2,
	};
	context.fillStyle = DRY_SHORE;
	context.fillRect(inner.x, inner.y, inner.width, inner.height);
	let fill = building.reservoir === undefined ? 1 : fullness(building.reservoir);
	let shore = (Math.min(inner.width, inner.height) / 2) * (1 - Math.sqrt(fill)) * 0.9;
	if (fill <= 0) return;
	context.fillStyle = RESERVOIR_WATER;
	context.fillRect(
		inner.x + shore,
		inner.y + shore,
		inner.width - shore * 2,
		inner.height - shore * 2,
	);
}

/** The share of its capacity a reservoir holds, from 0 to 1; an empty-capacity one reads as full. */
export function fullness(reservoir: { capacity: number; stored: number }): number {
	if (reservoir.capacity <= 0) return 1;
	return Math.min(1, Math.max(0, reservoir.stored / reservoir.capacity));
}

/** The earth bank ringing a reservoir. */
const EMBANKMENT = "#8d8160";

/** The mud a falling reservoir bares inside its bank. */
const DRY_SHORE = "#b8a57c";

/** A reservoir's water, a shade apart from the river's so the work reads as built. */
const RESERVOIR_WATER = "#3f7fae";

/** Each block-green list's tiles as a set, kept for as long as the view holds that list. */
const GREEN_SETS = new WeakMap<ReadonlyArray<number>, ReadonlySet<number>>();

/** The block green's tile indexes as a set; empty until the engine first reports them. */
function greenTiles(tiles: ReadonlyArray<number> | null): ReadonlySet<number> {
	if (tiles === null) return new Set();
	let set = GREEN_SETS.get(tiles);
	if (set === undefined) {
		set = new Set(tiles);
		GREEN_SETS.set(tiles, set);
	}
	return set;
}

/** The category an empty zoned tile is filled for, when no building stands beside it. */
const ZONED_AS: Readonly<Record<number, BuildingCategory>> = {
	[ZONE.residential]: "residential",
	[ZONE.commercial]: "commercial",
	[ZONE.industrial]: "industrial",
	[ZONE.mixed]: "mixed",
};

/**
 * The ground of a block: each lot's yard by its use, zoned land still to build in its zone's
 * colour, and unzoned gaps among buildings filled by what stands around them; then each lot's
 * edge. Open, unzoned country keeps its terrain.
 */
function drawBlockGround(
	context: CanvasRenderingContext2D,
	scene: Scene,
	area: Rect,
	nearby: ReadonlyArray<Building>,
) {
	let { camera, view } = scene;
	let occupied = new Map<number, BuildingCategory | "port">();
	for (let building of nearby) {
		let category =
			building.type === "port"
				? "port"
				: (BUILDING_TYPES[building.type]?.category ?? "residential");
		for (let y = building.y; y < building.y + building.height; y++) {
			for (let x = building.x; x < building.x + building.width; x++)
				occupied.set(tileKey(x, y, view.width), category);
		}
	}
	let yards = yardOwners(nearby, view.width);
	let green = greenTiles(view.blockGreen);
	let neighbours: Array<BuildingCategory | "port"> = [];
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (occupied.has(tileKey(x, y, view.width))) continue;
			let point = { x, y };
			let owner = yards.get(tileKey(x, y, view.width));
			if (owner !== undefined) {
				drawInfill(
					context,
					screenRect(camera, { x, y, width: 1, height: 1 }),
					yardGround(owner),
					x,
					y,
				);
				continue;
			}
			if (view.layers.transport.get(point) !== ROAD.none) continue;
			if (view.layers.terrain.get(point) === TERRAIN.water) continue;
			if (view.layers.vegetation.get(point) === VEGETATION.trees) continue;
			if (green.has(tileKey(x, y, view.width)) && scene.overlays.zoning !== true) {
				drawInfill(context, screenRect(camera, { x, y, width: 1, height: 1 }), "green", x, y);
				continue;
			}
			let zone = view.layers.zoning.get(point);
			if (ZONED_AS[zone] !== undefined) {
				if (scene.overlays.zoning === true) continue;
				let at = worldToScreen(camera, point);
				context.fillStyle = ZONE_TINTS[zone] ?? "transparent";
				context.globalAlpha = 0.6;
				context.fillRect(at.x, at.y, camera.zoom + 0.5, camera.zoom + 0.5);
				context.globalAlpha = 1;
				continue;
			}
			neighbours.length = 0;
			for (let dy = -1; dy <= 1; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					if (dx === 0 && dy === 0) continue;
					if (x + dx < 0 || y + dy < 0 || x + dx >= view.width || y + dy >= view.height) continue;
					let category = occupied.get(tileKey(x + dx, y + dy, view.width));
					if (category !== undefined) neighbours.push(category);
				}
			}
			let infill = infillFor(neighbours, x, y);
			if (infill !== null)
				drawInfill(context, screenRect(camera, { x, y, width: 1, height: 1 }), infill, x, y);
		}
	}
	drawLotEdges(context, camera, nearby);
}

/** The service a building overlay shows, electricity winning when both are on. */
function activeService(overlays: Overlays): "electricity" | "water" | null {
	if (overlays.electricity) return "electricity";
	if (overlays.water) return "water";
	return null;
}

/** Whether a building's tiles reach into `area`. */
function overlaps(rect: Rect, area: Rect): boolean {
	return (
		rect.x < area.x + area.width &&
		area.x < rect.x + rect.width &&
		rect.y < area.y + area.height &&
		area.y < rect.y + rect.height
	);
}

/** A building's color under a service overlay: green when served, red when not, gray if unneeded. */
function serviceColor(building: Building, service: "electricity" | "water"): string {
	let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
	let demand =
		service === "electricity" ? capabilities.electricityDemand : capabilities.waterDemand;
	if (demand === undefined || demand === 0) return "#8a9399";
	let share = Math.max(0, Math.min(1, building.service[service]));
	let hue = Math.round(share * 120);
	return `hsl(${hue}, 70%, 45%)`;
}

/** An outlined rectangle filled with diagonal stripes, for a building still being built. */
function hatch(
	context: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	color: string,
) {
	context.save();
	context.fillStyle = "rgba(255, 255, 255, 0.55)";
	context.fillRect(x, y, width, height);
	context.beginPath();
	context.rect(x, y, width, height);
	context.clip();
	context.strokeStyle = color;
	context.lineWidth = Math.max(1, Math.min(3, width / 12));
	let step = Math.max(4, Math.min(10, width / 4));
	context.beginPath();
	for (let offset = -height; offset < width; offset += step) {
		context.moveTo(x + offset, y + height);
		context.lineTo(x + offset + height, y);
	}
	context.stroke();
	context.restore();
	context.strokeStyle = color;
	context.lineWidth = 2;
	context.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

/** Screen pixels a ghost tile keeps when zoomed out, so a long run stays visible on the map. */
const GHOST_MIN_PX = 2;

/** A planned feeder main as a dashed water-blue line from the river tile's centre to the basin. */
function drawFeeder(
	context: CanvasRenderingContext2D,
	camera: Camera,
	feeder: { from: Point; to: Point },
) {
	let from = worldToScreen(camera, { x: feeder.from.x + 0.5, y: feeder.from.y + 0.5 });
	let to = worldToScreen(camera, feeder.to);
	context.save();
	context.strokeStyle = RESERVOIR_WATER;
	context.lineWidth = Math.max(2, camera.zoom * 0.3);
	context.setLineDash([8, 5]);
	context.beginPath();
	context.moveTo(from.x, from.y);
	context.lineTo(to.x, to.y);
	context.stroke();
	context.restore();
}

/**
 * Fills the planned command's tiles in translucent green or red, outlining each one up close;
 * zoomed out, each tile keeps `GHOST_MIN_PX` so a long run still shows.
 */
function drawGhost(context: CanvasRenderingContext2D, scene: Scene, ghost: Ghost) {
	let { camera } = scene;
	let size = Math.max(camera.zoom, GHOST_MIN_PX);
	let inset = (camera.zoom - size) / 2;
	context.fillStyle = ghost.ok ? "rgba(64, 192, 87, 0.45)" : "rgba(240, 62, 62, 0.45)";
	context.strokeStyle = ghost.ok ? "rgba(43, 138, 62, 0.9)" : "rgba(201, 42, 42, 0.9)";
	context.lineWidth = 1;
	for (let tile of ghost.tiles) {
		let at = worldToScreen(camera, tile);
		context.fillRect(at.x + inset, at.y + inset, size, size);
		if (camera.zoom >= 6)
			context.strokeRect(at.x + 0.5, at.y + 0.5, camera.zoom - 1, camera.zoom - 1);
	}
}

/**
 * The shaping preview: ground left higher in amber, lower in blue, the slope graded round the
 * area hatched over its tint, and each tile that holds its height crossed out in red.
 */
export function drawShaping(
	context: CanvasRenderingContext2D,
	camera: Camera,
	shape: ShapeSummary,
) {
	let size = camera.zoom;
	context.fillStyle = "rgba(245, 159, 0, 0.5)";
	for (let tile of shape.raised) {
		let at = worldToScreen(camera, tile);
		context.fillRect(at.x, at.y, size, size);
	}
	context.fillStyle = "rgba(28, 126, 214, 0.5)";
	for (let tile of shape.lowered) {
		let at = worldToScreen(camera, tile);
		context.fillRect(at.x, at.y, size, size);
	}
	context.strokeStyle = "rgba(0, 0, 0, 0.45)";
	context.lineWidth = 1;
	context.beginPath();
	for (let tile of shape.slope) {
		let at = worldToScreen(camera, tile);
		context.moveTo(at.x, at.y + size);
		context.lineTo(at.x + size, at.y);
		if (size >= 8) {
			context.moveTo(at.x, at.y + size / 2);
			context.lineTo(at.x + size / 2, at.y);
			context.moveTo(at.x + size / 2, at.y + size);
			context.lineTo(at.x + size, at.y + size / 2);
		}
	}
	context.stroke();
	context.strokeStyle = "rgba(201, 42, 42, 0.95)";
	context.lineWidth = Math.max(1, size / 8);
	context.beginPath();
	for (let tile of shape.blocked) {
		let at = worldToScreen(camera, tile);
		let pad = size / 5;
		context.moveTo(at.x + pad, at.y + pad);
		context.lineTo(at.x + size - pad, at.y + size - pad);
		context.moveTo(at.x + size - pad, at.y + pad);
		context.lineTo(at.x + pad, at.y + size - pad);
	}
	context.stroke();
}

/** Strokes a tile rectangle's border. */
function outline(
	context: CanvasRenderingContext2D,
	camera: Camera,
	rect: Rect,
	color: string,
	lineWidth: number,
) {
	let box = screenRect(camera, rect);
	context.strokeStyle = "rgba(0, 0, 0, 0.6)";
	context.lineWidth = lineWidth + 2;
	context.strokeRect(box.x, box.y, box.width, box.height);
	context.strokeStyle = color;
	context.lineWidth = lineWidth;
	context.strokeRect(box.x, box.y, box.width, box.height);
}
