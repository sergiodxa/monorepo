/**
 * The playable game: a canvas map over the world a Web Worker simulates, a toolbar of tools and
 * speeds, the city's indicators and an inspector. The page only mirrors and draws; every rule
 * runs in the worker, which answers each command and streams the changes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { iife } from "@sdxc/iife";
import { failure } from "@sdxc/result";
import { Button, Callout, Disclosure, Label, NumberField, Select, ToggleButton } from "@sdxc/ui";
import { Sparkline } from "@sdxc/ui/app";
import { Input } from "@sdxc/ui/input";
import { clientEntry, css, on, ref } from "remix/component";

import type { EngineSession } from "~/app/services/engines/session";
import type { BusLinePreview } from "~/app/services/simulation/bus-riders";
import type { DensityTier, ZoneName } from "~/app/services/simulation/catalog";
import type {
	Command,
	ConnectionOffer,
	SewerOffers,
	ShapeSummary,
	TrunkMain,
} from "~/app/services/simulation/commands";
import type { FloodRisk } from "~/app/services/simulation/flood-risk";
import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { ShapeEdge, ShapeMode } from "~/app/services/simulation/ground-shaping";
import type { ParcelOffer } from "~/app/services/simulation/land-sales";
import type { LandUse, LandValue, LandValueMap } from "~/app/services/simulation/land-value";
import type { Message } from "~/app/services/simulation/messages";
import type { PowerTerms } from "~/app/services/simulation/power-offers";
import type {
	CityRunningCost,
	ClientMessage,
	EngineFailure,
	ResultMessage,
	Speed,
	WorkerMessage,
} from "~/app/services/simulation/protocol";
import type { ReservoirSummary } from "~/app/services/simulation/reservoirs";
import type { RoadSegment } from "~/app/services/simulation/road-graph";
import type { GameSettings } from "~/app/services/simulation/settings";
import type { Sewerage } from "~/app/services/simulation/sewerage";
import type { Building, MonthlyRecord } from "~/app/services/simulation/types";
import type { CareClaims, ServiceShortfall } from "~/app/services/simulation/types";
import type { WellOption } from "~/app/services/simulation/well-offers";

import { DEV_ENGINE } from "~/app/services/engines/catalog";
import { openEngine } from "~/app/services/engines/session";
import { landPlan } from "~/app/services/simulation/agreements";
import { lineLabel } from "~/app/services/simulation/bus-advice";
import { DAY, MONTH, YEAR } from "~/app/services/simulation/calendar";
import { BUILDING_TYPES, DENSITIES, ZONE } from "~/app/services/simulation/catalog";
import { rectFromCorners } from "~/app/services/simulation/geometry";
import { toUnits } from "~/app/services/simulation/money";
import { ROAD_DESIGNS } from "~/app/services/simulation/roads";
import { DEFAULT_SETTINGS } from "~/app/services/simulation/settings";
import {
	STREET_NAME_LENGTH,
	streetKindOf,
	streetStretch,
	suggestStreetName,
} from "~/app/services/simulation/streets";

import type { Heard, Matters } from "./advisors";
import type { Talk } from "./advisors-panel";
import type { ArtName } from "./art";
import type { AttentionMarker } from "./attention";
import type { ViewState } from "./autosave";
import type { Camera, Viewport } from "./camera";
import type { Dredging } from "./dredge-panel";
import type { Names } from "./engine-messages";
import type { SaveState } from "./hud";
import type { Facts as FactRows } from "./inspector";
import type { KeyAction } from "./keys";
import type { LandValueRange } from "./land-value-view";
import type { Language, Locale } from "./language";
import type { Ghost, Overlays } from "./renderer";
import type { Saved, SaveStore } from "./save-store";
import type { Snap } from "./snap";
import type { StreetLabel } from "./street-labels";
import type { Naming } from "./street-naming";
import type { Tool } from "./tools";
import type { WorldView } from "./view";

import {
	conversations,
	hear,
	quietLine,
	raisedByChanges,
	speak as speakMatter,
	standing,
	track,
	waiting,
} from "./advisors";
import { AdvisorsPanel } from "./advisors-panel";
import { buildingArt, isArt } from "./art";
import { attentionMarkers, markerAt } from "./attention";
import { AttentionTip } from "./attention-tip";
import {
	COMMAND_SAVE_DELAY_MS,
	monthTurned,
	readAutosave,
	saveErrorText,
	writeAutosave,
	writeViewState,
} from "./autosave";
import { BasinOffer, readBasinCommand } from "./basin-offer";
import { billNotices, pendingLines, readBillCommand, sentLine } from "./bills";
import { readBorrow, readRepay } from "./borrowing";
import { BusLinePanel, frequencyOf, headwayOf } from "./bus-line-panel";
import { BusLinesList } from "./bus-lines-list";
import { nearestNode } from "./bus-route";
import {
	centerOn,
	clampToWorld,
	frameRect,
	MIN_ZOOM,
	pan,
	screenToTile,
	visibleTiles,
	worldToScreen,
	zoomAt,
} from "./camera";
import { capacityOf } from "./capacity";
import { cardPlace } from "./card-place";
import { CityTaxes, readTaxCommand } from "./city-taxes";
import { connectionLine, ConnectionPanel } from "./connection-panel";
import { DebtPanel } from "./debt-panel";
import { decisionText } from "./decision";
import { DredgePanel } from "./dredge-panel";
import { accountName, say } from "./engine-messages";
import { engineFailureText, engineLabel, engineNote, failureReport } from "./engine-version";
import { Expansion } from "./expansion";
import { Facts, Total } from "./facts";
import { FailureCard } from "./failure-card";
import {
	economyFacts,
	moveFacts,
	rentFacts,
	treasuryFigures,
	workFacts,
	zoneFacts,
} from "./figures";
import { FirmRequestCard, FirmSiting, openFirmRequest, siteAnswer } from "./firm-request";
import { findStall, noticesStall } from "./growth";
import {
	BarArea,
	BarMenu,
	COLUMN_WIDTH,
	CardGrid,
	CityBadge,
	DISPLAY_FONT,
	DemandMeter,
	FlyoutGroup,
	FlyoutNote,
	HUD_INSET,
	HintCard,
	HudWindow,
	PaceButton,
	PaceControl,
	PaceMenu,
	RAIL_WIDTH,
	Rail,
	RailAction,
	RailFlyout,
	RailGroup,
	STATUS_HEIGHT,
	SavedMark,
	Stat,
	StatusBar,
	StatusLine,
	StatusStack,
	ToolCard,
	hudSurface,
	hudTheme,
} from "./hud";
import { areaLine, inspect } from "./inspector";
import {
	InterconnectionRequest,
	interconnectionAnswer,
	latestInterconnection,
} from "./interconnection-request";
import { ZOOM_LEVELS, actionForKey, keyFor, keyForTool } from "./keys";
import { offerAt, parcelIndex, sellerName, stillOffered } from "./land";
import { LAND_USES, LandValueCard, LandValueLegend, landValueRange } from "./land-value-view";
import { chooseLanguage, LANGUAGE_KEY, LANGUAGES, localeFor } from "./language";
import { LegislaturePanel } from "./legislature-panel";
import { LitterLegend, LitterPanel, dirtiestTile, readLitterLevelCommands } from "./litter-view";
import { buildingName, messageOr } from "./names";
import { NeighbourhoodNotice, announced, readRename } from "./neighbourhood-notice";
import { NetworkLoad } from "./network-load";
import { NewCityDialog } from "./new-city-dialog";
import { readSettings, readStart, rulesLabel, settingLabel } from "./new-game";
import { overlayMaps } from "./overlay-maps";
import { PAYMENT_MONTHS, ParcelCard } from "./parcel-card";
import { PoliciesPanel } from "./policies-panel";
import { mechanismName, policyName, readPolicyCommand } from "./policy";
import {
	overlaysForTool,
	RAIL_CATEGORIES,
	byScale,
	categoryOf,
	networkMenu,
	networkTools,
	runningLine,
	toolDetail,
	serviceGroups,
	toolPurpose,
} from "./rail";
import { cssColor, gradeHeight, legendStops, snapHeight } from "./relief";
import { categoryColor, drawScene, groundOf } from "./renderer";
import { Requests } from "./requests";
import { feederEnd, ReservoirPanel } from "./reservoir-panel";
import { readRoadCommand, roadLoad, streetTitle } from "./road";
import {
	localSaveStore,
	moveLegacySaves,
	openSaveStore,
	savedFromBytes,
	savedFromFile,
} from "./save-store";
import { SanitationStart, SewerOffersPanel } from "./sewer-offers";
import { SewerageLegend } from "./sewerage-legend";
import { dayTurned } from "./sewerage-view";
import { ShapePanel } from "./shape-panel";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { snapped } from "./snap";
import { streetLabels } from "./street-labels";
import { extendNaming, namedRoads, namingCommand, startNaming } from "./street-naming";
import {
	PLACEABLE_TYPES,
	ZONE_TOOLS,
	commandFor,
	isDragTool,
	plannedTiles,
	shapingOf,
	withDensity,
	densityFor,
} from "./tools";
import { trends } from "./trends";
import {
	applyChanges,
	buildingAt,
	cityCenter,
	createView,
	parcelAt,
	segmentAt,
	treasuryBalance,
} from "./view";
import { WastePanel, wasteAgreement, wasteCollected } from "./waste-panel";
import { heldWater, waterAgreement, WaterRequest } from "./water-request";
import { WellOffersPanel } from "./well-offers";

/** Where the last saved city is kept between visits. */

/** How often the indicators re-render while time runs, in milliseconds. */
const PANEL_REFRESH_MS = 200;

/**
 * Starts an engine's worker: an archived bundle at its served path, or the page's own build for
 * null, which the bundler finds through the literal URL.
 */
function startWorker(path: string | null): Worker {
	if (path === null) {
		return new Worker(new URL("../../../app/services/simulation/worker.ts", import.meta.url), {
			type: "module",
		});
	}
	return new Worker(path, { type: "module" });
}

/** The new-city dialog's id, which the toolbar's New city button opens. */
const NEW_CITY_DIALOG = "new-city";

/** The shortcuts window's id, which `?` and the Game menu open. */
const SHORTCUTS_DIALOG = "shortcuts";

/** How far an arrow key moves the map, in screen pixels, so a press reads the same at any zoom. */
const SCROLL_STEP = 96;

/** The factor one press of `+` or `-` zooms by. */
const ZOOM_STEP = 1.5;

/** The design new roads take until the player picks another: a two-lane street. */
const DEFAULT_ROAD_DESIGN = "street-2";

/** The speeds the toolbar offers, after pause. */
const SPEEDS: ReadonlyArray<Speed> = [1, 2, 3, 4];

/** A pointer gesture in progress: panning the map, or dragging a tool from `anchor`. */
type Drag =
	| { kind: "pan"; pointer: number; last: Point }
	| { kind: "tool"; pointer: number; anchor: Point; current: Point };

/** Screen pixels kept between a framed rect and the panels around it. */
const FRAME_MARGIN = 24;

/** Pixels per tile a framed town keeps at least, close enough to pick corners for a bus line. */
const TOWN_MIN_ZOOM = 8;

/** The smallest rect holding every point, one tile past the last; null for none. */
function boundsOf(points: ReadonlyArray<Point>): Rect | null {
	if (points.length === 0) return null;
	let xs = points.map((point) => point.x);
	let ys = points.map((point) => point.y);
	let x = Math.min(...xs);
	let y = Math.min(...ys);
	return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}

/** Tiles from a neighbourhood's name within which a building counts as the town's. */
const NEIGHBOURHOOD_REACH = 24;

/**
 * The town the bus panel should leave in view: the footprints of the buildings near a live
 * neighbourhood's name, or of every building before the town has one, so farms and works far
 * out in the countryside stay out of the frame.
 */
function builtBounds(view: WorldView): Rect | null {
	let anchors = Object.values(view.neighbourhoods).flatMap((neighbourhood) =>
		neighbourhood.mergedInto === undefined ? [neighbourhood.anchor] : [],
	);
	let near = (building: Building) =>
		anchors.length === 0 ||
		anchors.some(
			(anchor) =>
				Math.abs(anchor.x - building.x) <= NEIGHBOURHOOD_REACH &&
				Math.abs(anchor.y - building.y) <= NEIGHBOURHOOD_REACH,
		);
	let corners = [...view.buildings.values()].filter(near).flatMap((building) => [
		{ x: building.x, y: building.y },
		{ x: building.x + building.width - 1, y: building.y + building.height - 1 },
	]);
	return boundsOf(corners);
}

/**
 * Screen pixels of `rect` left of `free`, under the panel; zero or less when none is, so a town
 * too big to frame slides right by exactly this to clear the panel.
 */
function hiddenWidth(camera: Camera, rect: Rect, free: Rect): number {
	return free.x - worldToScreen(camera, rect).x;
}

/** A line under the map reporting the outcome of the player's last command. */
/** A building placement, the command the connection panel holds while the player decides. */
type PlaceBuilding = Extract<Command, { type: "place-building" }>;

interface Notice {
	ok: boolean;
	/** Writes the notice in the page's language when drawn, so switching language rewrites it. */
	text: () => string;
}

/** An area the grade tool picked, waiting for the player to confirm its target height. */
/**
 * A reservoir the player marked out and has yet to confirm: the engine's survey of it once the
 * preview answers, its price in currency units, and whether building it floods homes.
 */
interface Damming {
	area: Rect;
	summary: ReservoirSummary | null;
	cost: number | null;
	/** The part of `cost` paid as right of way over land the city does not govern. */
	rightOfWay: number;
	floodsHomes: boolean;
}

interface Grading {
	area: Rect;
	/** Metres above sea level the area is levelled to. */
	elevation: number;
}

/** The engine's last answer on shaping the picked area, as the shaping panel shows it. */
interface ShapeQuote {
	summary?: ShapeSummary;
	/** In currency units, also when the city cannot pay it. */
	price?: number;
	/** What the city has, in currency units, when that falls short of `price`. */
	balance?: number;
	refusal?: string;
	warnings: string[];
}

/**
 * The command shaping `grading`'s area in `mode` and meeting its surroundings at `edge`; only
 * levelling takes its height, and a slope, the engine's default, goes unnamed.
 */
function shapeCommand(
	actor: string,
	grading: Grading,
	mode: ShapeMode,
	edge: ShapeEdge = "slope",
): Command {
	let walled = edge === "wall" ? { edge } : {};
	if (mode === "level") return { type: "shape-ground", actor, mode, ...grading, ...walled };
	return { type: "shape-ground", actor, mode, area: grading.area, ...walled };
}

/** Props of the game island. */
export interface GameProps {
	/** The game's name, shown in the toolbar. */
	title: string;
}

/**
 * The island. On the server it renders the empty shell; in the browser it starts the worker,
 * resumes the last save from `localStorage` when there is one, and draws every frame the world
 * or the camera changed.
 */
export const Game = clientEntry(import.meta.url, function Game(handle: Handle<GameProps>) {
	let locale = localeFor("en");
	let session: EngineSession | null = null;
	let sessionScope: AbortController | null = null;
	let opening = 0;
	let refusal: string | null = null;
	let view: WorldView | null = null;
	let canvas: HTMLCanvasElement | null = null;
	let camera: Camera = { x: 0, y: 0, zoom: 10 };
	let viewport: Viewport = { width: 0, height: 0 };
	let framed = false;
	let tool: Tool = "inspect";
	let speed: Speed = 0;
	/** The windows the player has open, oldest first; opening a third closes the oldest. */
	let windows: WindowId[] = [];
	/** Why the engine stopped, shown until the player reloads or founds a new city. */
	let failure: EngineFailure | null = null;
	/**
	 * The error the last crash stopped on while the page loads a save after it, so a crash that
	 * repeats it says the save is a dead end; and whether the player's own save was tried too.
	 */
	let retriedCrash: string | null = null;
	let repeatedCrash = false;
	let triedSave = false;
	/** When the player's own save was made, offered when the last save stops on the same error. */
	let savedAt: number | null = null;
	let copiedDetails = false;
	/** Whether a new city is being founded, which a built start takes a moment to do. */
	let founding = false;
	/** Whether a loaded city is still building the caches its first tick reads; clicks wait. */
	let preparing = false;
	/** Whether the height key shows, for a player reading elevations off the map. */
	let showHeights = false;
	/** The stall hint the player waved away, kept hidden until the city stalls for another reason. */
	let dismissedHint: string | null = null;
	/** The time play began in this world, when the worker founded or loaded it. */
	let playedFrom = 0;
	/** The pace pausing returns to, the last one the player ran. */
	let resumeSpeed: Speed = 1;
	let overlays: Overlays = { electricity: false, water: false, zoning: true };
	let selection: Point | null = null;
	let hover: Point | null = null;
	let ghost: Ghost | null = null;
	let floodRisk: FloodRisk | null = null;
	/** The engine's last quote to sewer the streets without one, asked for as the networks open. */
	let sewerOffers: SewerOffers | null = null;
	let wellOffers: WellOption[] = [];
	/** The engine's sewerage on the last day asked for, drawn while the sanitation view is on. */
	let sewerage: Sewerage | null = null;
	/** The use the land value view shows, and the engine's map for it once asked for. */
	let landUse: LandUse = "homes";
	let landValue: { map: LandValueMap; range: LandValueRange } | null = null;
	/** What the place under the cursor is worth and why, for the tile it was asked for. */
	let landAt: { point: Point; value: LandValue } | null = null;
	/**
	 * The land on offer beside the city, as the worker last pushed it after a snapshot or a change
	 * of hands, ground or month; null in an open world, which gets no offer.
	 */
	let offers: ParcelOffer[] | null = null;
	let offerIndex = new Map<number, ParcelOffer>();
	/** The parcel the player clicked, whose card offers to buy it beside the tile clicked. */
	let pickedParcel: string | null = null;
	let pickedAt: Point = { x: 0, y: 0 };
	/** The map marker under the pointer or last tapped, whose plain line the tip shows. */
	let attentionTip: AttentionMarker | null = null;
	/** The request in flight for the place under the cursor; one at a time, the latest wins. */
	let landAsking: { id: number; point: Point } | null = null;
	let hint: Notice | null = null;
	let grading: Grading | null = null;
	/** How the ground tool shapes each area it picks, kept from one area to the next. */
	let shapeMode: ShapeMode = "level";
	let shapeEdge: ShapeEdge = "slope";
	let shaped: ShapeQuote | null = null;
	let naming: Naming | null = null;
	/** The firm request whose site the player is picking with the build tool, by agreement id. */
	let siting: string | null = null;
	/** The firm request the player set aside with "Later", hidden until the next one arrives. */
	let setAside: string | null = null;
	let streetLabelCache: {
		key: string;
		view: WorldView;
		labels: ReadonlyArray<StreetLabel>;
	} | null = null;
	/** Each power type's terms as the worker last quoted them, the month they were asked for, and the request. */
	let powerTermsById: Record<string, PowerTerms> = {};
	let powerTermsAt = -1;
	let powerTermsRequest: number | null = null;
	/** Each public building type's monthly cost, asked alongside the power terms. */
	let runningCosts: Record<string, CityRunningCost> = {};
	let runningCostsRequest: number | null = null;
	let damming: Damming | null = null;
	/** The dredge marked out and waiting for the player's answer, with the engine's outlook. */
	let dredging: Dredging | null = null;
	/** The junctions of the bus line being drawn, in order, and the headway it would run at. */
	let busWaypoints: string[] = [];
	let busHeadway = 10;
	/** The engine's preview of the line being drawn, while its last preview was accepted. */
	let busPreview: BusLinePreview | null = null;
	/** Whether the streets advisor proposed the line being drawn, and the ask awaiting her answer. */
	let busProposed = false;
	let busAsk: number | null = null;
	/** Why the advisor has no line to propose, from her answer, said in the bus panel. */
	let busNone: string | null = null;
	/** The line being redrawn, by id, and what the engine would charge for the draft, in centavos. */
	let busEditing: string | null = null;
	let busPrice: number | null = null;
	/** In centavos, what an edit gets back for spare buses, and what removing each line would. */
	let busRefund = 0;
	let removalRefunds: Record<string, number> = {};
	/**
	 * The last previewed placement no line of the city reaches, with the lines that would join it;
	 * a click on that same placement opens the connection panel instead of building at once.
	 */
	let apart: { key: string; offer: ConnectionOffer } | null = null;
	/**
	 * Where the worker moved the last previewed placement, onto the water's edge it needs; a click
	 * on that same pointer spot places the building where the ghost showed it.
	 */
	let snap: Snap | null = null;
	/** The placement waiting on the connection panel's answer, previewed with its lines. */
	/**
	 * Why the engine refused the last request for each kind of agreement, shown in that request's
	 * panel until the next one.
	 */
	let refusals: Partial<Record<string, Notice>> = {};
	let connecting: { command: PlaceBuilding; offer: ConnectionOffer; total?: number } | null = null;
	let notice: Notice | null = null;
	/** The bill the player's last command became, whose vote date the next changes carry. */
	let sentBill: string | null = null;
	/** What the advisors have to say, kept open while the city still raises it. */
	let matters: Matters = new Map();
	/** When the player last read each matter, so the advisors' tile counts only what is news. */
	let heard: Heard = new Map();
	/** The neighbourhoods the city named last, announced until dismissed, renamed or a month on. */
	let founded: string[] = [];
	let drag: Drag | null = null;
	let spaceHeld = false;
	let previewKey = "";
	let requests = new Requests();
	let dirty = true;
	let drawnRevision = -1;
	let panelTimer: ReturnType<typeof setTimeout> | undefined;
	let autosaves = new Set<number>();
	/** The game minute each save request was made at, which a binary save's header leaves out. */
	let saveTimes = new Map<number, number>();
	/** The saved cities; refuses writes until `resume` has opened the store. */
	let saves: SaveStore = UNOPENED_SAVES;
	let autosaveTimer: ReturnType<typeof setTimeout> | undefined;
	let autosavedAt: number | null = null;
	/** Where the last autosave stands, and why the browser refused it when it did. */
	let saveState: SaveState = "saved";
	let saveError = "";
	let restoreView: ViewState | null = null;
	let saveOnSnapshot = false;
	let playing = false;
	let roadDesign = DEFAULT_ROAD_DESIGN;
	/** The density tier the player picked; a zone that refuses it is painted at the highest it takes below. */
	let zoneDensity = DENSITIES[0]?.id ?? "low";

	handle.queueTask(() => {
		if (handle.signal.aborted) return;
		speak(chooseLanguage(localStorage.getItem(LANGUAGE_KEY), navigator.languages));
		void resume();
		window.addEventListener("pagehide", () => leave(), { signal: handle.signal });
		document.addEventListener(
			"visibilitychange",
			() => {
				if (document.visibilityState === "hidden") leave();
			},
			{ signal: handle.signal },
		);
		document.addEventListener(
			"toggle",
			(event) => {
				let target = event.target as HTMLElement;
				if (target.id === "rail-networks" && (event as ToggleEvent).newState === "open") {
					askSewerage();
					askWells();
				}
			},
			{ capture: true, signal: handle.signal },
		);
		window.addEventListener("keydown", onKey, { signal: handle.signal });
		window.addEventListener("keyup", onKey, { signal: handle.signal });
		let frame = requestAnimationFrame(draw);
		handle.signal.addEventListener("abort", () => {
			cancelAnimationFrame(frame);
			clearTimeout(panelTimer);
			clearTimeout(autosaveTimer);
			session?.terminate();
		});

		/** Redraws when the world, the camera or the overlays changed since the last frame. */
		function draw() {
			if (handle.signal.aborted) return;
			frame = requestAnimationFrame(draw);
			let context = canvas?.getContext("2d");
			if (view === null || context === undefined || context === null) return;
			askPowerTerms();
			if (!dirty && drawnRevision === view.revision) return;
			dirty = false;
			drawnRevision = view.revision;
			camera = clampToWorld(camera, viewport, view.width, view.height);
			let ratio = window.devicePixelRatio || 1;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			drawScene(context, {
				view,
				camera,
				viewport,
				overlays,
				ghost,
				floodRisk,
				sewerage,
				busDraft: busPreview === null ? null : { ...busPreview, replaces: busEditing },
				shaping: shapingOf(tool, shaped),
				dredge: dredgeSpan(),
				landValue,
				selection: selected(),
				streetLabels: labelsOfStreets(),
				stretch: iife(() => {
					if (naming !== null) return [...naming.segments];
					let segment =
						selection === null || view === null ? undefined : segmentAt(view, selection);
					return segment === undefined ? [] : streetStretch(view!.roads, segment.id);
				}),
				feeder:
					damming?.summary?.feeder === undefined
						? null
						: {
								from: damming.summary.feeder.from,
								to: feederEnd(damming.summary.feeder.from, damming.area),
							},
				offers:
					tool === "buy-land" && offers !== null
						? { parcels: offers, hovered: pickedParcel ?? hoveredParcel()?.id ?? null }
						: null,
			});
		}
	});

	/** Writes the page in `language`, remembering the choice for the next visit. */
	function speak(language: Language) {
		locale = localeFor(language);
		document.documentElement.lang = locale.tag;
		localStorage.setItem(LANGUAGE_KEY, language);
		dirty = true;
		void handle.update();
	}

	/**
	 * Asks the engine for the city's state to keep in the autosave slot, and writes how the player
	 * is looking at it now. Play goes on while the engine answers.
	 */
	function autosave() {
		clearTimeout(autosaveTimer);
		autosaveTimer = undefined;
		if (session === null || view === null) return;
		autosaves.add(askSave());
		saveState = "saving";
		writeViewState(localStorage, { camera, speed, overlays, dismissedHint });
	}

	/**
	 * Asks the engine for the city to save, as its compressed binary save where it writes one, so
	 * the page never holds a copy of the state; returns the request's id.
	 */
	function askSave(): number {
		let id = requests.reserve();
		if (view !== null) saveTimes.set(id, view.time);
		send(
			session?.features.has("save-bytes") === true
				? { type: "save-bytes", id }
				: { type: "save", id },
		);
		return id;
	}

	/** What the saved mark says: when the city last saved, that it is saving, or why it could not. */
	function saveLabel(): string {
		if (saveState === "failed") return locale.t("autosave.retry", { error: saveError });
		if (saveState === "saving") return locale.t("autosave.saving");
		return autosavedAt === null
			? ""
			: locale.t("autosave.saved", { date: locale.day(autosavedAt) });
	}

	/** Autosaves a little after the player's last command, so a burst of edits saves once. */
	function autosaveSoon() {
		clearTimeout(autosaveTimer);
		autosaveTimer = setTimeout(autosave, COMMAND_SAVE_DELAY_MS);
	}

	/**
	 * Saves as the page goes away or out of sight. The view is written at once; the city's state
	 * arrives from the engine only while the page lives, so the month and command saves keep the
	 * slot recent when it does not.
	 */
	function leave() {
		autosave();
	}

	/**
	 * Opens the save store, moves saves from before into it, then resumes the autosaved city, or
	 * asks for a new one when there is none. A browser that refuses IndexedDB saves in localStorage.
	 */
	async function resume() {
		let opened = await openSaveStore();
		saves = opened.status === "success" ? opened.data : localSaveStore(localStorage);
		if (opened.status === "success") await moveLegacySaves(saves, localStorage);
		if (handle.signal.aborted) return;
		let autosave = await readAutosave(saves, localStorage);
		if (autosave === null) {
			void begin(null, { type: "init" });
			document.querySelector<HTMLDialogElement>(`#${NEW_CITY_DIALOG}`)?.showModal();
		} else {
			restoreView = autosave.view;
			playing = true;
			autosavedAt = autosave.saved.time;
			void begin(autosave.saved, { type: "init", ...autosave.saved.restore });
		}
	}

	/** Writes the autosave and marks the bar saved, or failed with the storage's reason. */
	async function storeAutosave(saved: Saved) {
		let written = await writeAutosave(saves, saved);
		if (written.status === "success") {
			autosavedAt = saved.time;
			saveState = "saved";
		} else {
			saveState = "failed";
			saveError = saveErrorText(locale, written.error);
			notice = {
				ok: false,
				text: () => locale.t("autosave.failed", { error: saveErrorText(locale, written.error) }),
			};
		}
		void handle.update();
	}

	/** Writes the player's own save and says so, or why it could not be kept. */
	async function storeSave(saved: Saved) {
		let written = await saves.write("save", saved);
		notice =
			written.status === "success"
				? { ok: true, text: () => locale.t("notice.saved", { date: locale.date(saved.time) }) }
				: {
						ok: false,
						text: () =>
							locale.t("notice.saveFailed", { error: saveErrorText(locale, written.error) }),
					};
		void handle.update();
	}

	/** Keeps a city the engine sent: in the autosave slot when an autosave asked for it. */
	function keep(id: number, saved: Saved | null) {
		let autosaving = autosaves.delete(id);
		saveTimes.delete(id);
		if (saved === null) {
			if (autosaving) {
				saveState = "failed";
				saveError = locale.t("saves.unreadable");
			}
			notice = {
				ok: false,
				text: () => locale.t("notice.saveFailed", { error: locale.t("saves.unreadable") }),
			};
			return void handle.update();
		}
		void (autosaving ? storeAutosave(saved) : storeSave(saved));
	}

	/** Posts a message to the running engine once there is one. */
	function send(message: ClientMessage) {
		session?.send(message);
	}

	/**
	 * Opens the engine `save` names, or the one a new city takes, and sends it `init`. The running
	 * engine keeps going until the new one is ready, so a refused save leaves the current city
	 * playing; only the latest call wins when several overlap.
	 */
	async function begin(save: { engine: string } | null, init: ClientMessage): Promise<boolean> {
		let attempt = ++opening;
		founded = [];
		matters = new Map();
		heard = new Map();
		let opened = await openEngine({
			save,
			dev: import.meta.env.DEV,
			signal: handle.signal,
			start: startWorker,
		});
		if (attempt !== opening || handle.signal.aborted) {
			if (opened.status === "success") opened.data.terminate();
			return false;
		}
		if (opened.status !== "success") {
			let { error } = opened;
			refusal = engineFailureText(locale, error, save?.engine ?? DEV_ENGINE);
			notice = {
				ok: false,
				text: () => engineFailureText(locale, error, save?.engine ?? DEV_ENGINE),
			};
			void handle.update();
			return false;
		}
		sessionScope?.abort();
		session?.terminate();
		session = opened.data;
		sessionScope = new AbortController();
		refusal = null;
		failure = null;
		requests = new Requests();
		session.listen(receive, AbortSignal.any([handle.signal, sessionScope.signal]));
		session.send(init);
		return true;
	}

	/**
	 * The last saved city as a save file naming its engine, or null when there is none or it no
	 * longer parses. Its state may be an older save version; the engine migrates it on restore.
	 */
	function readSave(): Promise<Saved | null> {
		return saves.read("save");
	}

	/**
	 * Shows what a previewed command would do: its ghost and price line, or the reservoir panel,
	 * which then carries the price itself, so the status line stays quiet beside it.
	 */
	function previewed(message: ResultMessage, asked: Command, cost: number) {
		if (asked.type === "remove-bus-line") {
			if (message.ok) removalRefunds = { ...removalRefunds, [asked.line]: message.refund ?? 0 };
			return void handle.update();
		}
		if (asked.type === "create-bus-line" || asked.type === "edit-bus-line") {
			busRefund = message.ok ? (message.refund ?? 0) : 0;
			busPreview = message.ok ? (message.busLine ?? null) : null;
			busPrice = message.ok ? (message.cost ?? null) : null;
		}
		let command = asked;
		snap = null;
		if (message.snapped !== undefined && asked.type === "place-building") {
			snap = { from: JSON.stringify(asked), at: message.snapped };
			command = { ...asked, ...message.snapped };
		}
		if (command.type === "build-reservoir" && damming !== null) {
			let floodsHomes = message.error?.code === "floods-homes";
			damming = {
				...damming,
				summary: message.reservoir ?? null,
				cost: message.ok || floodsHomes ? cost : null,
				rightOfWay: toUnits(message.rightOfWay ?? 0),
				floodsHomes,
			};
		}
		if (command.type === "shape-ground") shaped = shapeQuote(message, cost);
		ghost =
			command.type === "create-bus-line" || message.shape !== undefined
				? null
				: { ok: message.ok, tiles: message.ok ? (message.tiles ?? []) : plannedTiles(command) };
		hint = previewHint(
			locale,
			command,
			cost,
			message.error,
			namesOf(view),
			toUnits(message.ok ? (message.rightOfWay ?? 0) : 0),
		);
		if (damming?.cost != null || (grading !== null && command.type === "shape-ground")) hint = null;
		if (command.type === "place-building" && command.connect !== true) {
			apart =
				message.ok && message.connection !== undefined
					? { key: JSON.stringify(command), offer: message.connection }
					: null;
			if (apart !== null) hint = apartHint(locale, hint, apart.offer);
		}
		if (message.ok && message.trunk !== undefined) hint = trunkHint(locale, hint, message.trunk);
		if (connecting !== null && command.type === "place-building" && command.connect === true) {
			connecting = { ...connecting, ...(message.ok ? { total: cost } : {}) };
			if (message.ok) hint = null;
		}
		dirty = true;
		void handle.update();
	}

	/**
	 * The shaping panel's figures from the engine's answer: the price stays on the button when the
	 * only refusal is the city's balance, and any other refusal is said in words.
	 */
	function shapeQuote(message: ResultMessage, cost: number): ShapeQuote {
		let warnings = (message.warnings ?? []).map((warning) => say(locale, namesOf(view), warning));
		if (message.ok) return { summary: message.shape, price: cost, warnings };
		let error = message.error;
		if (error?.code === "insufficient-funds" && error.detail !== undefined) {
			return {
				...(message.shape === undefined ? {} : { summary: message.shape }),
				price: toUnits(error.detail.allowed),
				balance: toUnits(error.detail.measured),
				warnings,
			};
		}
		return {
			...(error === undefined ? {} : { refusal: say(locale, namesOf(view), error.reason) }),
			warnings,
		};
	}

	/** Keeps the latest quote of power terms or running costs; an answer to an older ask is dropped. */
	function priced(message: Extract<WorkerMessage, { type: "power-terms" | "running-costs" }>) {
		if (message.type === "power-terms") {
			if (message.id !== powerTermsRequest) return;
			powerTermsById = message.terms;
		} else {
			if (message.id !== runningCostsRequest) return;
			runningCosts = message.costs;
		}
		void handle.update();
	}

	/** Applies one message from the worker to the mirror and the interface. */
	function receive(message: WorkerMessage) {
		if (message.type === "warming" || message.type === "warmed") {
			preparing = message.type === "warming";
			return void handle.update();
		}
		if (message.type === "snapshot") {
			founding = false;
			offers = null;
			offerIndex = new Map();
			powerTermsAt = -1;
			view = createView(message.state);
			if (message.labels !== undefined) view.neighbourhoodLabels = message.labels;
			view.blockGreen = message.blockGreen;
			view.riverDredging = message.riverDredging;
			playedFrom = message.state.time;
			if (restoreView !== null) {
				camera = restoreView.camera;
				overlays = restoreView.overlays;
				dismissedHint = restoreView.dismissedHint ?? null;
				framed = true;
				setSpeed(restoreView.speed);
				restoreView = null;
			}
			if (session?.features.has("diagnostics") === true) {
				send({ type: "diagnostics", id: requests.reserve() });
			}
			askOverlayMaps();
			frame();
			if (saveOnSnapshot) {
				saveOnSnapshot = false;
				autosave();
			}
			dirty = true;
			return void handle.update();
		}
		if (message.type === "changes") {
			if (view !== null) {
				let before = view.time;
				let statuses = Object.fromEntries(
					Object.values(view.bills).map((bill) => [bill.id, bill.status]),
				);
				applyChanges(view, message.changes);
				leaveAnsweredSiting();
				let bills = message.changes.flatMap((change) =>
					change.type === "bill" ? [change.bill] : [],
				);
				let current = view;
				for (let bill of bills) {
					if (billNotices(locale, current, statuses, [bill]).length === 0) continue;
					notice = {
						ok: true,
						text: () => billNotices(locale, current, statuses, [bill]).join(" "),
					};
				}
				let sent = bills.find((bill) => bill.id === sentBill);
				if (sent !== undefined) {
					sentBill = null;
					notice = { ok: true, text: () => sentLine(locale, current, sent) };
				}
				matters = track(matters, standing(view), raisedByChanges(view, message.changes), view.time);
				founded = announced(
					founded,
					message.changes,
					monthTurned(before, view.time),
					document.querySelector("[data-neighbourhood-notice] details[open]") !== null,
				);
				clockMoved(before, view.time);
				for (let change of message.changes) {
					if (change.type !== "decision") continue;
					notice = { ok: true, text: () => decisionText(locale, namesOf(view), change.decision) };
				}
			}
			return refreshPanel();
		}
		if (message.type === "diagnostics") {
			if (view !== null) {
				view.diagnostics = message.diagnostics;
				matters = track(matters, standing(view), [], view.time);
			}
			return refreshPanel();
		}
		if (message.type === "flood-risk") {
			floodRisk = message.risk;
			dirty = true;
			return;
		}
		if (message.type === "land-value") {
			if (message.map.use !== landUse) return;
			landValue = { map: message.map, range: landValueRange(message.map) };
			dirty = true;
			return;
		}
		if (message.type === "land-value-at") {
			if (landAsking?.id !== message.id) return;
			let { point } = landAsking;
			landAsking = null;
			landAt = { point, value: message.value };
			askLandValueAt();
			return void handle.update();
		}
		if (isOffers(message)) return receiveOffers(message);
		if (message.type === "households") return;
		if (message.type === "saved-bytes") {
			let time = saveTimes.get(message.id) ?? view?.time ?? 0;
			return keep(message.id, savedFromBytes(message.bytes, time));
		}
		if (message.type === "saved") {
			if (session === null) return;
			return keep(message.id, savedFromFile(session.saveFile(message.state)));
		}
		if (message.type === "parcels") {
			offers = message.offers;
			pickedParcel = stillOffered(offers, pickedParcel);
			offerIndex = parcelIndex(offers);
			previewKey = "";
			preview();
			dirty = true;
			return void handle.update();
		}
		if (message.type === "failed") {
			stop(message.failure);
			return;
		}
		if (message.type === "power-terms" || message.type === "running-costs") {
			return priced(message);
		}
		if (message.type === "bus-line-suggestion") return suggested(message);
		let settled = requests.settle(message.id);
		if (settled.kind === "stale") return;
		let { command } = settled;
		let cost = toUnits(message.cost ?? 0);
		if (settled.kind === "preview") return previewed(message, command, cost);
		refreshOffers(command, message.ok);
		let refund = toUnits(message.refund ?? 0);
		notice = message.ok
			? {
					ok: true,
					text: () => {
						let action = summarize(locale, command);
						if (refund > 0)
							return locale.t("notice.withRefund", { action, refund: locale.money(refund) });
						if (cost === 0) return action;
						return locale.t("notice.withCost", { action, cost: signedMoney(locale, cost) });
					},
				}
			: {
					ok: false,
					text: () =>
						message.error === undefined
							? locale.t("notice.refused")
							: say(locale, namesOf(view), message.error.reason),
				};
		if (message.ok) {
			playing = true;
			autosaveSoon();
		}
		sentBill = message.ok ? (message.bill ?? null) : null;
		if (BUS_LINE_COMMANDS.has(command.type) && message.ok) resetBusLine();
		if (command.type === "propose-agreement") {
			refusals = { ...refusals, [command.kind]: message.ok ? undefined : (notice ?? undefined) };
		}
		previewKey = "";
		ghost = null;
		dirty = true;
		void handle.update();
	}

	/** Schedules one indicator refresh, so a fast clock re-renders the panel a few times a second. */
	function refreshPanel() {
		if (panelTimer !== undefined) return;
		panelTimer = setTimeout(() => {
			panelTimer = undefined;
			void handle.update();
		}, PANEL_REFRESH_MS);
	}

	/**
	 * Frames the city the first time the world and the canvas size are both known: the middle of
	 * its buildings, or the end of the highway on an empty map.
	 */
	function frame() {
		if (framed || view === null || viewport.width === 0) return;
		framed = true;
		camera = centerOn(viewport, cityCenter(view), 12);
	}

	/**
	 * The street labels for the current roads and language, rebuilt only when a road or the
	 * language changes, since grouping every segment costs too much to do each frame.
	 */
	function labelsOfStreets(): ReadonlyArray<StreetLabel> {
		if (view === null) return [];
		if (naming !== null && naming.segments.length > 0) {
			return streetLabels(locale, namedRoads(view.roads, naming));
		}
		let key = `${view.roadsVersion}|${locale.tag}`;
		if (streetLabelCache?.key !== key || streetLabelCache.view !== view) {
			streetLabelCache = { key, view, labels: streetLabels(locale, view.roads) };
		}
		return streetLabelCache.labels;
	}

	/** The selected building's footprint, or the selected tile. */
	function selected(): Rect | null {
		if (selection === null || view === null) return null;
		let building = buildingAt(view, selection);
		return building ?? { ...selection, width: 1, height: 1 };
	}

	/** The parcel on offer under the pointer while buying land. */
	function hoveredParcel(): ParcelOffer | undefined {
		if (tool !== "buy-land" || hover === null || view === null) return undefined;
		return offerAt(offerIndex, view.width, hover);
	}

	/** Buys the parcel the card shows, once the player pressed its button. */
	function buyPicked(event: SubmitEvent) {
		event.preventDefault();
		if (view === null || pickedParcel === null) return;
		let months = Number(new FormData(event.target as HTMLFormElement).get("months") ?? 1);
		execute({
			type: "buy-land",
			actor: view.player,
			parcel: pickedParcel,
			...(months > 1 ? { months } : {}),
		});
		pickedParcel = null;
		dirty = true;
		void handle.update();
	}

	/**
	 * The command the tool in hand makes from `anchor` to `current`, with the picked road design or
	 * density; none for buying land, which the parcel card's button buys.
	 */
	function toolCommand(
		world: WorldView,
		anchor: Point,
		current: Point,
		elevation = 0,
	): Command | null {
		if (tool === "buy-land") return null;
		let command = designed(
			commandFor(tool, world.player, anchor, current, {
				mode: shapeMode,
				elevation,
				edge: shapeEdge,
			}),
		);
		let request = siting === null ? null : openFirmRequest(world);
		return request !== null && request.id === siting ? siteAnswer(request, command) : command;
	}

	/**
	 * Asks the worker for every power type's terms once a snapshot arrives and again as each month
	 * closes, since fuel and contract prices move monthly and the cards quote this month's.
	 */
	function askPowerTerms() {
		if (view === null || powerTermsAt === view.history.length) return;
		powerTermsAt = view.history.length;
		powerTermsRequest = requests.reserve();
		send({ type: "power-terms", id: powerTermsRequest });
		runningCostsRequest = requests.reserve();
		send({ type: "running-costs", id: runningCostsRequest });
	}

	/** Sends a command, remembering it so its result can be described. */
	function execute(command: Command) {
		send({ type: "command", id: requests.execute(command), command });
	}

	/**
	 * Drops the last preview's ghost and line once the pointer rests where the tool makes no
	 * command, such as land no longer on offer, so a price never lingers over what it was for.
	 */
	function clearPreview() {
		if (ghost === null && hint === null) return;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		void handle.update();
	}

	/** Asks the worker to validate the tool's command under the pointer, unless it already did. */
	function preview() {
		if (view === null || hover === null || tool === "inspect") return;
		let command = plannedCommand(view, hover);
		if (command === null) return clearPreview();
		let key = JSON.stringify(command);
		if (key === previewKey) return;
		previewKey = key;
		send({ type: "preview", id: requests.preview(command), command, snap: true });
	}

	/**
	 * The command the active tool would make with the pointer at `hover`. Grading levels to the
	 * picked area's height while the player edits it, and to the drag's start tile before that.
	 */
	function plannedCommand(world: WorldView, hover: Point): Command | null {
		if (tool === "grade" && grading !== null) {
			return shapeCommand(world.player, grading, shapeMode, shapeEdge);
		}
		if (tool === "dredge" && dredging !== null) {
			return { type: "dredge-river", actor: world.player, from: dredging.from, to: dredging.to };
		}
		if (tool === "reservoir" && damming !== null) {
			return { type: "build-reservoir", actor: world.player, area: damming.area };
		}
		if (tool === "bus-line") return busLineCommand(world);
		if (connecting !== null) return { ...connecting.command, connect: true };
		let anchor = drag?.kind === "tool" ? drag.anchor : hover;
		return toolCommand(world, anchor, hover, gradeHeight(world, anchor));
	}

	/** Re-checks the pending grade at the buildable height nearest the one the player typed. */
	function setGradeElevation(value: number) {
		if (grading === null || view === null || !Number.isFinite(value)) return;
		grading = { ...grading, elevation: snapHeight(view, value) };
		previewKey = "";
		hover ??= { x: grading.area.x, y: grading.area.y };
		preview();
	}

	/** Levels the picked area to the chosen height. */
	function applyGrade() {
		if (grading === null || view === null) return;
		let command = shapeCommand(view.player, grading, shapeMode, shapeEdge);
		grading = null;
		shaped = null;
		execute(command);
		void handle.update();
	}

	/** Switches the shaping mode, applies the change or drops the area, from the panel's buttons. */
	function shapeAction(event: Event) {
		let button = event.target instanceof Element ? event.target.closest("button") : null;
		if (button === null) return;
		let mode = button.getAttribute("data-shape-mode");
		if (mode === "level" || mode === "raise" || mode === "lower" || mode === "flatten") {
			shapeMode = mode;
			previewKey = "";
			preview();
			return void handle.update();
		}
		let edge = button.getAttribute("data-shape-edge");
		if (edge === "slope" || edge === "wall") {
			shapeEdge = edge;
			previewKey = "";
			preview();
			return void handle.update();
		}
		if (button.hasAttribute("data-shape-apply")) return applyGrade();
		if (button.hasAttribute("data-shape-cancel")) return cancelGrade();
	}

	/** Drops the picked area without grading it. */
	function cancelGrade() {
		grading = null;
		shaped = null;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		void handle.update();
	}

	/**
	 * Builds or drops the marked-out reservoir as the panel's pressed button chose; building one
	 * that floods homes carries the player's consent, given by the button that named them.
	 */
	function decideReservoir(event: SubmitEvent) {
		event.preventDefault();
		let choice = event.submitter instanceof HTMLButtonElement ? event.submitter.value : null;
		let marked = damming;
		damming = null;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		if (choice === "build" && marked !== null && view !== null) {
			execute({
				type: "build-reservoir",
				actor: view.player,
				area: marked.area,
				...(marked.floodsHomes ? { floodHomes: true } : {}),
			});
		}
		void handle.update();
	}

	/**
	 * Answers the connection panel: builds the placement with its lines, builds it alone, or
	 * drops it, and in every case returns the tool to following the pointer.
	 */
	/** Asks the government above for the bulk water the panel's choices name. */
	function askWater(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let form = new FormData(event.target as HTMLFormElement);
		refusals = { ...refusals, "bulk-water": undefined };
		execute({
			type: "propose-agreement",
			actor: view.player,
			kind: "bulk-water",
			capacity: Number(form.get("capacity")),
			years: Number(form.get("years")),
		});
	}

	/** Asks the province to co-fund the works that clean the river upstream, on the form's terms. */
	function askBasin(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let command = readBasinCommand(new FormData(event.target as HTMLFormElement), view);
		if (command === null) return;
		refusals = { ...refusals, "river-basin": undefined };
		execute(command);
	}

	/** Asks the government running the region's grid to open contract L's technology early. */
	function askInterconnection(event: SubmitEvent) {
		event.preventDefault();
		let gate = powerTermsById[LARGE_CONTRACT]?.gate;
		if (view === null || gate?.kind !== "technology" || gate.grantor === undefined) return;
		let years = Number(new FormData(event.target as HTMLFormElement).get("years"));
		refusals = { ...refusals, interconnection: undefined };
		execute({
			type: "propose-agreement",
			actor: view.player,
			kind: "interconnection",
			grantor: gate.grantor,
			technology: gate.technology,
			months: years * 12,
		});
	}

	/** Splits a connection panel's answer: connect and build, build alone, or drop the placement. */
	function decideConnection(event: SubmitEvent) {
		event.preventDefault();
		let choice = event.submitter instanceof HTMLButtonElement ? event.submitter.value : null;
		let pending = connecting;
		connecting = null;
		apart = null;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		if (pending !== null && choice === "connect") execute({ ...pending.command, connect: true });
		if (pending !== null && choice === "alone") execute(pending.command);
		void handle.update();
	}

	/**
	 * The line being drawn as a `create-bus-line` command, once it has the two junctions a route
	 * needs; the engine routes between them and places the stops.
	 */
	function busLineCommand(world: WorldView): Command | null {
		if (busWaypoints.length < 2) return null;
		if (busEditing !== null) {
			return {
				type: "edit-bus-line",
				actor: world.player,
				line: busEditing,
				waypoints: busWaypoints,
				frequency: frequencyOf(busHeadway),
			};
		}
		return {
			type: "create-bus-line",
			actor: world.player,
			waypoints: busWaypoints,
			frequency: frequencyOf(busHeadway),
		};
	}

	/** Adds the junction nearest a click to the line being drawn, and asks the engine about it. */
	function addBusWaypoint(world: WorldView, at: Point) {
		let node = nearestNode(world.roads, at, BUS_JUNCTION_REACH);
		if (node === null) {
			hint = { ok: false, text: () => locale.t("busLine.offStreet") };
			dirty = true;
			return void handle.update();
		}
		if (busWaypoints.at(-1) !== node) busWaypoints = [...busWaypoints, node];
		redrawBusLine();
	}

	/** Re-asks the engine about the line after its junctions or headway changed. */
	function redrawBusLine() {
		if (busWaypoints.length < 2) busPreview = null;
		previewKey = "";
		hover ??= view === null ? null : { x: 0, y: 0 };
		preview();
		dirty = true;
		void handle.update();
	}

	/** Forgets the line being drawn. */
	function resetBusLine() {
		busWaypoints = [];
		busPreview = null;
		busProposed = false;
		busNone = null;
		busEditing = null;
		busPrice = null;
		busRefund = 0;
		removalRefunds = {};
	}

	/** Opens one of the city's lines as the bus tool's draft, to redraw or retime it. */
	function openBusEdit(id: string) {
		let line = view?.busLines[id];
		if (line === undefined) return;
		resetBusLine();
		busEditing = id;
		busWaypoints = [...line.waypoints];
		busHeadway = headwayOf(line.frequency);
		redrawBusLine();
	}

	/** Opens a line the streets advisor proposed as the bus tool's draft, ready to accept or edit. */
	function openBusProposal(waypoints: ReadonlyArray<string>, frequency: number) {
		choose("bus-line");
		busWaypoints = [...waypoints];
		busHeadway = headwayOf(frequency);
		busProposed = true;
		redrawBusLine();
		let nodes = view === null ? [] : waypoints.flatMap((id) => view!.roads.nodes[id] ?? []);
		frameBesidePanel(boundsOf(nodes), MIN_ZOOM);
	}

	/**
	 * Moves the map, once the bus panel has drawn, so `rect` shows in the area the panel, the tool
	 * rail and the status bar leave free; a rect too big for it zooms out to fit, down to `floor`
	 * pixels per tile, and past that slides right just enough to clear the panel.
	 */
	function frameBesidePanel(rect: Rect | null, floor: number) {
		if (rect === null) return;
		requestAnimationFrame(() => {
			let free = freeArea();
			if (free === null) return;
			let hidden = hiddenWidth(camera, rect, free);
			let next = frameRect(camera, rect, free, true);
			if (next !== null && next.zoom < floor) next = hidden > 0 ? pan(camera, hidden, 0) : null;
			if (next === null || next === camera) return;
			moveCamera(next);
		});
	}

	/** The canvas area beside the bus panel and clear of the rail and status bar, or null unmeasured. */
	function freeArea(): Rect | null {
		if (canvas === null) return null;
		let host = canvas.getBoundingClientRect();
		let panel = document.querySelector("[data-bus-tool]")?.getBoundingClientRect();
		let rail = document.querySelector("nav")?.getBoundingClientRect();
		let bar = document.querySelector("footer")?.getBoundingClientRect();
		let left = (panel?.right ?? host.left) - host.left + FRAME_MARGIN;
		let right = (rail === undefined || rail.left <= host.left ? host.right : rail.left) - host.left;
		let bottom = (bar?.top ?? host.bottom) - host.top;
		let free = {
			x: left,
			y: FRAME_MARGIN,
			width: right - FRAME_MARGIN - left,
			height: bottom - 2 * FRAME_MARGIN,
		};
		return free.width < FRAME_MARGIN * 6 || free.height < FRAME_MARGIN * 6 ? null : free;
	}

	/** Opens the advisor's answer as a draft, or says why she has none. */
	function suggested(message: Extract<WorkerMessage, { type: "bus-line-suggestion" }>) {
		if (message.id !== busAsk || view === null) return;
		busAsk = null;
		if (message.suggestion !== null) {
			return openBusProposal(message.suggestion.waypoints, message.suggestion.frequency);
		}
		busNone = message.none === null ? null : say(locale, namesOf(view), message.none);
		void handle.update();
	}

	/** Shows or declines the line the streets advisor proposes, from her line in the advisors' window. */
	function busAdvice(event: Event) {
		let button = event.target instanceof Element ? event.target.closest("[data-bus-advice]") : null;
		let corridor = view?.busCorridor ?? null;
		if (button === null || view === null || corridor === null) return;
		if (button.getAttribute("data-bus-advice") === "decline") {
			return execute({ type: "dismiss-bus-suggestion", actor: view.player });
		}
		closeWindowOf(button);
		openBusProposal(corridor.waypoints, corridor.frequency);
	}

	/** Closes the dialog or popover holding `element`, so the map behind it shows. */
	function closeWindowOf(element: Element) {
		let host = element.closest("dialog, [popover]");
		if (host instanceof HTMLDialogElement) return host.close();
		if (host instanceof HTMLElement) host.hidePopover();
	}

	/** Undoes, discards or re-times the line being drawn, from its panel's buttons and picker. */
	function busPanelAction(event: Event) {
		if (!(event.target instanceof Element)) return;
		if (event.target.closest("[data-undo-point]") !== null) {
			busWaypoints = busWaypoints.slice(0, -1);
			return redrawBusLine();
		}
		if (event.target.closest("[data-discard-line]") !== null) {
			if (busProposed && view !== null) {
				execute({ type: "dismiss-bus-suggestion", actor: view.player });
			}
			resetBusLine();
			return redrawBusLine();
		}
		let editing = event.target.closest("[data-edit-line]")?.getAttribute("data-edit-line");
		if (editing != null) return openBusEdit(editing);
		let asking = event.target.closest("[data-remove-summary]")?.getAttribute("data-remove-summary");
		if (asking != null && view !== null) {
			let command: Command = { type: "remove-bus-line", actor: view.player, line: asking };
			return send({ type: "preview", id: requests.preview(command), command });
		}
		let removing = event.target.closest("[data-remove-line]")?.getAttribute("data-remove-line");
		if (removing != null && view !== null) {
			return execute({ type: "remove-bus-line", actor: view.player, line: removing });
		}
		if (event.target.closest("[data-ask-advisor]") !== null && busAsk === null) {
			busAsk = requests.reserve();
			busNone = null;
			send({ type: "suggest-bus-line", id: busAsk });
			return void handle.update();
		}
		if (event.type === "change" && event.target instanceof HTMLSelectElement) {
			busHeadway = Number(event.target.value);
			redrawBusLine();
		}
	}

	/** Buys the line's buses and starts it running, from the panel's create button. */
	function createBusLine(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let command = busLineCommand(view);
		if (command !== null) execute(command);
	}

	/** Picks a tool and drops the previous tool's ghost. */
	function choose(next: Tool) {
		if (next === "bus-line" && tool !== "bus-line" && view !== null) {
			frameBesidePanel(builtBounds(view), TOWN_MIN_ZOOM);
		}
		shaped = null;
		naming = null;
		siting = null;
		dredging = null;
		if (next !== tool) resetBusLine();
		overlays = overlaysForTool(overlays, next);
		tool = next;
		pickedParcel = null;
		grading = null;
		damming = null;
		connecting = null;
		apart = null;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		preview();
		void handle.update();
	}

	/** Sets how fast time runs. */
	function setSpeed(next: Speed) {
		speed = next;
		if (next > 0) resumeSpeed = next;
		send({ type: "set-speed", speed });
		void handle.update();
	}

	/**
	 * Drops the flood and land value maps of the city shown before and asks the engine again for
	 * those of the overlays on now, so a resumed or loaded city's views show its own maps.
	 */
	function askOverlayMaps() {
		floodRisk = null;
		landValue = null;
		landAt = null;
		landAsking = null;
		sewerage = null;
		if (overlays.sewerage === true) askSewerage();
		let maps = overlayMaps(overlays, session?.features ?? new Set());
		if (maps.includes("flood-risk")) askFloodRisk();
		if (maps.includes("land-value")) askLandValue();
	}

	/**
	 * Keeps what the engine works out by the day or the month current as the clock passes them:
	 * the monthly save and maps, and the sewerage while its view is on.
	 */
	function clockMoved(before: number, after: number) {
		if (monthTurned(before, after)) {
			autosave();
			if (overlays.flood === true) askFloodRisk();
			if (overlays.landValue === true) askLandValue();
		}
		if (overlays.sewerage === true && dayTurned(before, after)) askSewerage();
	}

	/** Asks the engine which streets lack a sewer and what laying them costs. */
	function askSewerage() {
		send({ type: "sewerage", id: requests.reserve() });
	}

	/**
	 * Starts the city's own waste collection, asks the region back, or ends its agreement, as the
	 * waste panel's pressed button chose.
	 */
	function wasteAction(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let form = new FormData(event.target as HTMLFormElement);
		let agreement = form.get("agreement");
		if (form.get("waste") === "end" && typeof agreement === "string") {
			return execute({ type: "terminate-agreement", actor: view.player, agreement });
		}
		execute({ type: "start-waste-collection", actor: view.player });
	}

	/** Puts the site tool down once the request it sites is answered, lapses or is withdrawn. */
	function leaveAnsweredSiting() {
		if (siting === null || view === null) return;
		if (openFirmRequest(view)?.id !== siting) choose("inspect");
	}

	/**
	 * Answers a firm's request from its card: picks the site with the build tool, sets the card
	 * aside until the next request, turns the firm down, or leaves the site tool.
	 */
	function answerFirm(event: SubmitEvent) {
		event.preventDefault();
		let request = view === null ? null : openFirmRequest(view);
		let intent = event.submitter instanceof HTMLButtonElement ? event.submitter.value : null;
		if (view === null || request === null) return;
		if (intent === "site") {
			choose(`build:${request.terms.building}`);
			siting = request.id;
		} else if (intent === "later") {
			setAside = request.id;
		} else if (intent === "decline") {
			execute({
				type: "respond-agreement",
				actor: view.player,
				agreement: request.id,
				accept: false,
			});
		} else if (intent === "cancel") {
			choose("inspect");
		}
		void handle.update();
	}

	/** Takes up sanitation in a game that started without it, from the sewer section's offer. */
	function startSanitation(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		execute({ type: "start-sanitation", actor: view.player });
	}

	/** Lays sewers under the unsewered streets of the neighbourhood the offer names, or the city's. */
	function sewerNeighbourhood(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let form = event.target as HTMLFormElement;
		let placement = placeCommand(view, form);
		if (placement !== null) return execute(placement);
		if (form.dataset.action === "place-outfall") {
			form.closest<HTMLElement>("[popover]")?.hidePopover();
			return choose("build:sewageOutfall");
		}
		let picked = new FormData(form).get("neighbourhood");
		let neighbourhood = typeof picked === "string" ? picked : "";
		execute({
			type: "sewer-neighbourhood",
			actor: view.player,
			...(neighbourhood === "" ? {} : { neighbourhood }),
		});
	}

	/**
	 * The building a lift or treatment offer's form places at its site, laying its connection
	 * when the form asks; null for any other form, or an offer with no site.
	 */
	function placeCommand(world: WorldView, form: HTMLFormElement | null): Command | null {
		if (form?.dataset.place === undefined) return null;
		let data = new FormData(form);
		let building = data.get("building");
		let x = Number(data.get("x"));
		let y = Number(data.get("y"));
		if (typeof building !== "string" || data.get("x") === null) return null;
		if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
		let connect = data.get("connect") === "true" ? { connect: true } : {};
		return { type: "place-building", actor: world.player, building, x, y, ...connect };
	}

	/**
	 * Previews the sewer run of the offer under the pointer or focus, so its streets, and the run
	 * joining them to the sewers, light up on the map as the ghost; leaving the list clears it.
	 */
	function showSewerRun(event: Event) {
		if (view === null || !(event.target instanceof Element)) return;
		let lift = placeCommand(view, event.target.closest<HTMLFormElement>("form[data-place]"));
		let row = event.target.closest<HTMLElement>("[data-sewer-offer]");
		let neighbourhood = row?.dataset.sewerOffer;
		if (lift === null && neighbourhood === undefined) return;
		let command: Command = lift ?? {
			type: "sewer-neighbourhood",
			actor: view.player,
			...(neighbourhood === "" || neighbourhood === undefined ? {} : { neighbourhood }),
		};
		let key = JSON.stringify(command);
		if (key === previewKey) return;
		previewKey = key;
		send({ type: "preview", id: requests.preview(command), command });
	}

	/** Marks out a dredge between two river columns and asks the engine what it would do. */
	function markDredge(from: number, to: number) {
		dredging = { from, to, answered: false, outlook: null };
		send({ type: "dredge-outlook", id: requests.reserve(), from, to });
		previewKey = "";
		preview();
		dirty = true;
		void handle.update();
	}

	/** Orders the dredge marked out, or drops it, as the dredge panel's pressed button chose. */
	function decideDredge(event: SubmitEvent) {
		event.preventDefault();
		let choice = event.submitter instanceof HTMLButtonElement ? event.submitter.value : null;
		let marked = dredging;
		dredging = null;
		ghost = null;
		hint = null;
		previewKey = "";
		dirty = true;
		if (choice === "build" && marked !== null && view !== null) {
			execute({ type: "dredge-river", actor: view.player, from: marked.from, to: marked.to });
		}
		void handle.update();
	}

	/**
	 * The river columns to mark while the dredge tool is in hand: the engine's span once it has
	 * answered, else the drag's columns from where it began to the pointer.
	 */
	function dredgeSpan(): { from: number; to: number } | null {
		if (tool !== "dredge") return null;
		if (dredging?.outlook != null) return dredging.outlook.columns;
		if (dredging !== null) return { from: dredging.from, to: dredging.to };
		if (drag?.kind !== "tool" || hover === null) return null;
		return { from: drag.anchor.x, to: hover.x };
	}

	/** Asks the wells the town could drill, which the networks menu lists. */
	function askWells() {
		send({ type: "wells", id: requests.reserve() });
	}

	/**
	 * Re-asks the offers a finished command changed: the sewer offers after sewering, and the well
	 * offers once a well stands, since its site and lines leave the list.
	 */
	function refreshOffers(command: Command, ok: boolean) {
		if (command.type === "sewer-neighbourhood") askSewerage();
		if (!ok || command.type !== "place-building") return;
		if (BUILDING_TYPES[command.building]?.waterSource === "well") askWells();
	}

	/**
	 * Keeps the sewer and well offers the worker answered, which the networks menu lists, and a
	 * dredge's outlook for the dredge still marked out.
	 */
	function receiveOffers(
		message: Extract<WorkerMessage, { type: "sewerage" | "wells" | "dredge-outlook" }>,
	) {
		if (message.type === "dredge-outlook") {
			if (dredging !== null) dredging = { ...dredging, answered: true, outlook: message.outlook };
			dirty = true;
		} else if (message.type === "wells") {
			wellOffers = message.offers;
		} else {
			sewerOffers = message.offers;
			sewerage = message.sewerage;
			dirty = true;
		}
		void handle.update();
	}

	/** Asks the engine for flood depths, when its version can answer. */
	function askFloodRisk() {
		if (session?.features.has("flood-risk") !== true) return;
		send({ type: "flood-risk", id: requests.reserve() });
	}

	/** Asks the engine for the land value map of the use on show, when its version can answer. */
	function askLandValue() {
		if (session?.features.has("land-value") !== true) return;
		send({ type: "land-value", id: requests.reserve(), use: landUse });
	}

	/**
	 * Asks what the hovered place is worth while the land value view is on. One request is in
	 * flight at a time; when it answers for a tile the cursor has left, the current tile is asked next.
	 */
	function askLandValueAt() {
		if (overlays.landValue !== true || hover === null || landAsking !== null) return;
		if (session?.features.has("land-value") !== true) return;
		if (landAt !== null && landAt.point.x === hover.x && landAt.point.y === hover.y) return;
		landAsking = { id: requests.reserve(), point: hover };
		send({ type: "land-value-at", id: landAsking.id, point: hover, use: landUse });
	}

	/** Shows the land value of `use`, asking the engine again for its map and the hovered place. */
	function chooseLandUse(use: LandUse) {
		landUse = use;
		landValue = null;
		landAt = null;
		landAsking = null;
		askLandValue();
		askLandValueAt();
		dirty = true;
		void handle.update();
	}

	/** Toggles one overlay; the two service overlays are exclusive. */
	function toggle(overlay: keyof Overlays) {
		let shown = overlays[overlay] !== true;
		overlays = { ...overlays, [overlay]: shown };
		if (shown && overlay === "flood") askFloodRisk();
		if (shown && overlay === "landValue") {
			askLandValue();
			askLandValueAt();
		}
		if (!shown && overlay === "landValue") landAt = null;
		if (shown && overlay === "sewerage") askSewerage();
		if (shown && (overlay === "electricity" || overlay === "water" || overlay === "sewerage")) {
			overlays = {
				...overlays,
				electricity: overlay === "electricity",
				water: overlay === "water",
				sewerage: overlay === "sewerage",
			};
		}
		dirty = true;
		void handle.update();
	}

	/** Sends the policy a policies form chose, enacting it or repealing what is in force. */
	function decide(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let submitter = event.submitter as HTMLButtonElement | null;
		let form = event.target as HTMLFormElement;
		let data = new FormData(form);
		let intent = submitter?.value ?? null;
		let levels = readLitterLevelCommands(data, intent, view.player);
		if (levels.length > 0) {
			for (let level of levels) execute(level);
			return;
		}
		let command =
			readBillCommand(data, intent, view) ??
			readTaxCommand(data, intent, view) ??
			readPolicyCommand(data, intent, view.player);
		if (command !== null) execute(command);
	}

	/** What the advisors speaking now say about `current`, which the player then has heard. */
	function advisorTalks(current: WorldView): Talk[] {
		let talks = conversations(matters, current.time);
		heard = hear(heard, talks, current.time);
		return talks.map((talk) => ({
			advisor: talk.advisor,
			speeches: talk.matters.map((entry) =>
				speakMatter(locale, namesOf(current), entry, current.time),
			),
		}));
	}

	/** How many advisors speaking now have something the player has not read yet. */
	function advisorsWaiting(current: WorldView): number {
		return waiting(conversations(matters, current.time), heard, current.time);
	}

	/** Sends the rename the neighbourhood notice's form asks for. */
	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let command = readRename(new FormData(event.target as HTMLFormElement), view.player);
		if (command !== null) execute(command);
	}

	/** Contracts the selected school or clinic out, or brings it back in house, as its form says. */
	function contract(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let data = new FormData(event.target as HTMLFormElement);
		let provider = data.get("provider");
		if (typeof provider !== "string") return;
		let operator: "public" | "private" = data.get("operator") === "private" ? "private" : "public";
		execute({ type: "contract-provider", actor: view.player, provider, operator });
	}

	/** Starts growing the inspected building into the type its expansion form names. */
	function expand(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let data = new FormData(event.target as HTMLFormElement);
		let building = data.get("building");
		let to = data.get("to");
		if (typeof building !== "string" || typeof to !== "string") return;
		execute({ type: "upgrade-building", actor: view.player, building, to });
	}

	/** Sends the upgrade, toll or transfer the road inspector's pressed button chose. */
	function changeRoad(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let intent = event.submitter instanceof HTMLButtonElement ? event.submitter.value : null;
		if (intent === "pick-blocks") return pickBlocks(new FormData(event.target as HTMLFormElement));
		let command = readRoadCommand(
			new FormData(event.target as HTMLFormElement),
			intent,
			view.player,
		);
		if (command !== null) execute(command);
	}

	/** Arms a drag along the selected street's blocks that names them as the form's name field. */
	function pickBlocks(data: FormData) {
		let id = data.get("segment");
		let name = data.get("name");
		let segment = typeof id === "string" ? view?.roads.segments[id] : undefined;
		if (segment === undefined) return;
		naming = startNaming(segment, typeof name === "string" ? name : "");
		dirty = true;
		void handle.update();
	}

	/** Sends the borrow or repay command a debt form chose. */
	function manageDebt(event: SubmitEvent) {
		event.preventDefault();
		if (view === null) return;
		let data = new FormData(event.target as HTMLFormElement);
		let command =
			data.get("action") === "borrow"
				? readBorrow(data, view.player)
				: readRepay(data, view.player);
		execute(command);
	}

	/**
	 * Starts a new city under `settings` on the engine new cities take. It replaces the autosave
	 * as soon as it is founded; the manual save stays for Load.
	 */
	async function startOver(settings: GameSettings, scenario?: string) {
		saveOnSnapshot = true;
		founding = true;
		void handle.update();
		let init: ClientMessage = { type: "init", config: { settings } };
		if (scenario !== undefined) init.scenario = scenario;
		let started = await begin(null, init);
		if (!started) {
			saveOnSnapshot = false;
			founding = false;
			return void handle.update();
		}
		playing = true;
		framed = false;
		selection = null;
		notice = {
			ok: true,
			text: () => locale.t("notice.founded", { rules: rulesLabel(locale, settings) }),
		};
	}

	/**
	 * Founds a city from the new-city form once it submits. The browser has checked every
	 * number's range by then; the engine's own check still has the last word.
	 */
	function foundCity(event: SubmitEvent) {
		let form = event.target as HTMLFormElement;
		let data = new FormData(form);
		let result = readSettings(data);
		if (result.status === "success") return void startOver(result.data, readStart(data));
		notice = {
			ok: false,
			text: () =>
				locale.t("newCity.invalid", {
					settings: new Intl.ListFormat(locale.tag).format(
						result.error.issues.map((issue) => settingLabel(locale, issue.key)),
					),
				}),
		};
		void handle.update();
	}

	/** Reloads the last save on the engine it names, discarding everything since. */
	async function load() {
		let save = await readSave();
		if (save === null) {
			notice = { ok: false, text: () => locale.t("notice.noSave") };
			return void handle.update();
		}
		saveOnSnapshot = true;
		let started = await begin(save, { type: "init", ...save.restore });
		if (!started) {
			saveOnSnapshot = false;
			return;
		}
		playing = true;
		selection = null;
		notice = {
			ok: true,
			text: () =>
				locale.t("notice.loaded", {
					date: locale.date(save.time),
					engine: engineLabel(locale, save.engine),
				}),
		};
	}

	/**
	 * Reloads the newest good city after the engine stopped: the autosave slot, which a stopped
	 * engine never overwrites, or the player's own save when there is no autosave.
	 */
	async function reloadLast() {
		retriedCrash = failure?.code === "crashed" ? failure.detail : null;
		let autosave = await readAutosave(saves, localStorage);
		if (autosave === null) return load();
		restoreView = autosave.view;
		autosavedAt = autosave.saved.time;
		let started = await begin(autosave.saved, { type: "init", ...autosave.saved.restore });
		if (!started) return;
		playing = true;
		selection = null;
		notice = {
			ok: true,
			text: () =>
				locale.t("notice.loaded", {
					date: locale.date(autosave.saved.time),
					engine: engineLabel(locale, autosave.saved.engine),
				}),
		};
		void handle.update();
	}

	/** Loads a save, or copies the details, from the stopped engine's window. */
	function failureAction(event: Event) {
		let crash = failure;
		let button = event.target instanceof Element ? event.target.closest("[data-failure]") : null;
		if (crash === null || button === null) return;
		let action = button.getAttribute("data-failure");
		if (action === "reload") void reloadLast();
		if (action === "copy") void copyDetails(crash);
		if (action === "load-save") {
			triedSave = true;
			retriedCrash = crash.detail;
			void load();
		}
	}

	/**
	 * Puts the stopped engine's details on the clipboard for a bug report; a browser that refuses
	 * the clipboard leaves the button as it was, and the details stay readable in the window.
	 */
	async function copyDetails(crash: EngineFailure) {
		let report = failureReport(crash, session?.engine ?? DEV_ENGINE);
		copiedDetails = await navigator.clipboard.writeText(report).then(
			() => true,
			() => false,
		);
		void handle.update();
	}

	/**
	 * Shows why the engine stopped. A stopped engine never answers a save again, so pending
	 * autosaves are dropped and the autosave slot keeps the last good city.
	 */
	function stop(stopped: EngineFailure) {
		failure = stopped;
		copiedDetails = false;
		repeatedCrash = stopped.code === "crashed" && retriedCrash === stopped.detail;
		savedAt = null;
		if (repeatedCrash && !triedSave) {
			void readSave().then((save) => {
				savedAt = save?.time ?? null;
				void handle.update();
			});
		}
		if (!repeatedCrash) triedSave = false;
		founding = false;
		preparing = false;
		saveOnSnapshot = false;
		speed = 0;
		clearTimeout(autosaveTimer);
		autosaveTimer = undefined;
		autosaves.clear();
		saveTimes.clear();
		void handle.update();
	}

	/** Tracks the space bar, which turns a left drag into a pan. */
	function onKey(event: KeyboardEvent) {
		if (event.code === "Space" && event.target === document.body) {
			event.preventDefault();
			spaceHeld = event.type === "keydown";
		}
		if (event.type === "keydown" && event.key !== "Escape") return pressKey(event);
		if (event.type !== "keydown") return;
		if (grading !== null) return cancelGrade();
		if (naming !== null) {
			naming = null;
			dirty = true;
			return void handle.update();
		}
		if (pickedParcel !== null) {
			pickedParcel = null;
			dirty = true;
			return void handle.update();
		}
		if (damming !== null || connecting !== null) {
			damming = null;
			connecting = null;
			ghost = null;
			hint = null;
			previewKey = "";
			dirty = true;
			return void handle.update();
		}
		if (drag !== null) {
			drag = null;
			previewKey = "";
			return preview();
		}
		if (selection !== null) return deselect();
		if (windows.length > 0) {
			windows = windows.slice(0, -1);
			return void handle.update();
		}
		if (tool !== "inspect") choose("inspect");
	}

	/**
	 * Runs a bound key's action while no modal dialog is open: HUD windows stay open around the
	 * map, so keys keep working beside them. `?` also closes the shortcuts window it opened.
	 */
	function pressKey(event: KeyboardEvent) {
		let shortcuts = document.querySelector<HTMLDialogElement>(`#${SHORTCUTS_DIALOG}`);
		if (event.key === "?" && shortcuts?.open === true) return shortcuts.close();
		if (view === null || document.querySelector("dialog:modal") !== null) return;
		let action = actionForKey(event);
		if (action === null) return;
		event.preventDefault();
		runKey(action);
	}

	/** Does what one key asks: picks or cycles a tool, moves the camera, or changes the pace. */
	function runKey(action: KeyAction) {
		switch (action.kind) {
			case "tool":
				return choose(action.tool);
			case "cycle": {
				let at = action.tools.indexOf(tool);
				let next = action.tools[(at + 1) % action.tools.length];
				return next === undefined ? undefined : choose(next);
			}
			case "pause":
				return setSpeed(speed === 0 ? resumeSpeed : 0);
			case "pace":
				return setSpeed(Math.max(0, Math.min(SPEEDS.length, speed + action.by)) as Speed);
			case "zoom":
				return moveCamera(zoomAt(camera, middle(), action.by > 0 ? ZOOM_STEP : 1 / ZOOM_STEP));
			case "zoom-level": {
				let zoom = ZOOM_LEVELS[action.level - 1] ?? camera.zoom;
				return moveCamera(zoomAt(camera, middle(), zoom / camera.zoom));
			}
			case "scroll":
				return moveCamera(pan(camera, -action.dx * SCROLL_STEP, -action.dy * SCROLL_STEP));
			case "shortcuts":
				return document.querySelector<HTMLDialogElement>(`#${SHORTCUTS_DIALOG}`)?.showModal();
		}
	}

	/** The viewport's center, where keyboard zoom holds the map still. */
	function middle(): Point {
		return { x: viewport.width / 2, y: viewport.height / 2 };
	}

	/** Moves the camera, kept over the world, and redraws. */
	function moveCamera(next: Camera) {
		camera = view === null ? next : clampToWorld(next, viewport, view.width, view.height);
		dirty = true;
	}

	/**
	 * Acts on a click anywhere in the HUD by the data attribute of what was clicked: a tool card
	 * or tile, a window tile or close button, a dismissed hint, or a pace segment.
	 */
	function onHudClick(event: MouseEvent) {
		if (!(event.target instanceof Element)) return;
		let target = event.target.closest<HTMLElement>(
			"[data-tool], [data-window], [data-close], [data-dismiss], [data-speed], [data-retry-save], [data-density]",
		);
		if (target === null) return;
		let data = target.dataset;
		if (data.retrySave !== undefined) return autosave();
		if (data.density !== undefined) {
			zoneDensity = data.density;
			previewKey = "";
			preview();
			return void handle.update();
		}
		if (data.window !== undefined) return toggleWindow(data.window as WindowId);
		if (data.close === "inspector") return deselect();
		if (data.close !== undefined) return toggleWindow(data.close as WindowId);
		if (data.dismiss !== undefined) {
			dismissedHint = data.dismiss;
			writeViewState(localStorage, { camera, speed, overlays, dismissedHint });
			return void handle.update();
		}
		if (data.speed !== undefined) return setSpeed(Number(data.speed) as Speed);
		if (data.tool === undefined) return;
		if (data.design !== undefined) roadDesign = data.design;
		choose(data.tool as Tool);
		target.closest<HTMLElement>("[popover]")?.hidePopover();
	}

	/**
	 * Shows the dirtiest street the litter block names: turns the street cleaning view on, closes
	 * the Laws window and selects the street, so its card and stretch show where it lies.
	 */
	function showDirtiestStreet(event: MouseEvent) {
		if (!(event.target instanceof Element) || event.target.closest("[data-litter-show]") === null) {
			return;
		}
		let dirtiest = view?.diagnostics.litter?.dirtiest;
		let tile = view == null || dirtiest == null ? null : dirtiestTile(view, dirtiest);
		if (tile === null) return;
		overlays = { ...overlays, litter: true };
		windows = windows.filter((open) => open !== "policies");
		selection = tile;
		frameBesidePanel({ ...tile, width: 1, height: 1 }, MIN_ZOOM);
		dirty = true;
		void handle.update();
	}

	/** Opens a window, or closes it when it is open; at most two stay open at once. */
	function toggleWindow(id: WindowId) {
		windows = windows.includes(id)
			? windows.filter((open) => open !== id)
			: [...windows, id].slice(-MAX_WINDOWS);
		void handle.update();
	}

	/**
	 * The open windows there is room for: all of them on a tall screen, and on a short one (a phone
	 * held sideways) only the newest, or none while the inspector shares their column.
	 */
	function shownWindows(): WindowId[] {
		if (viewport.height === 0 || viewport.height >= SHORT_SCREEN) return windows;
		if (selection !== null && inspectorSide() === "start") return [];
		return windows.slice(-1);
	}

	/**
	 * Which side of the map the inspector opens on: the one away from the selected tile, so the
	 * window never covers what it describes.
	 */
	function inspectorSide(): "start" | "end" {
		if (selection === null) return "start";
		let at = worldToScreen(camera, selection);
		return at.x < viewport.width / 2 ? "end" : "start";
	}

	/** Clears the selection, which brings the city's own panels back to the top. */
	function deselect() {
		if (selection === null) return;
		selection = null;
		dirty = true;
		void handle.update();
	}

	/** The point under a pointer event, relative to the canvas. */
	function local(event: MouseEvent): Point {
		let box = canvas?.getBoundingClientRect();
		return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
	}

	/**
	 * The marker drawn under `point`, found from the same markers the map draws for what is on
	 * screen; none under the land value view, which draws none.
	 */
	function markerUnder(point: Point): AttentionMarker | null {
		if (view === null || overlays.landValue === true) return null;
		let area = visibleTiles(camera, viewport, view.width, view.height);
		let onScreen = [...view.buildings.values()].filter(
			(building) =>
				building.x < area.x + area.width &&
				area.x < building.x + building.width &&
				building.y < area.y + area.height &&
				area.y < building.y + building.height,
		);
		return markerAt(attentionMarkers(camera, onScreen), point);
	}

	/** Shows the tip for `marker`, or hides it, redrawing only when it changes. */
	function showAttention(marker: AttentionMarker | null) {
		if (marker?.x === attentionTip?.x && marker?.y === attentionTip?.y) return;
		attentionTip = marker;
		void handle.update();
	}

	/** Begins a pan or a tool gesture; a tap on a marker shows what it says instead. */
	function onPointerDown(event: PointerEvent) {
		if (view === null || canvas === null) return;
		canvas.setPointerCapture(event.pointerId);
		let point = local(event);
		if (event.pointerType !== "mouse" && event.button === 0 && tool === "inspect") {
			let marker = markerUnder(point);
			if (marker !== null) {
				attentionTip = null;
				return showAttention(marker);
			}
		}
		if (event.button === 1 || event.button === 2 || (event.button === 0 && spaceHeld)) {
			event.preventDefault();
			drag = { kind: "pan", pointer: event.pointerId, last: point };
			return;
		}
		if (event.button !== 0) return;
		let tile = screenToTile(camera, point);
		if (naming !== null) {
			drag = { kind: "tool", pointer: event.pointerId, anchor: tile, current: tile };
			return pickBlock(tile);
		}
		if (tool === "inspect") {
			selection = tile;
			dirty = true;
			return void handle.update();
		}
		grading = null;
		damming = null;
		connecting = null;
		drag = { kind: "tool", pointer: event.pointerId, anchor: tile, current: tile };
		hover = tile;
		preview();
	}

	/** Pans, or follows the pointer with the tool's ghost. */
	function onPointerMove(event: PointerEvent) {
		let point = local(event);
		if (drag?.kind === "pan" && drag.pointer === event.pointerId) {
			camera = pan(camera, point.x - drag.last.x, point.y - drag.last.y);
			drag.last = point;
			dirty = true;
			showAttention(null);
			return;
		}
		if (event.pointerType === "mouse" && drag === null) showAttention(markerUnder(point));
		let tile = screenToTile(camera, point);
		if (hover !== null && hover.x === tile.x && hover.y === tile.y) return;
		hover = tile;
		if (drag?.kind === "tool") drag.current = tile;
		if (drag?.kind === "tool" && naming !== null) return pickBlock(tile);
		preview();
		askLandValueAt();
	}

	/** Finishes a gesture: a tool drag or click executes its command. */
	function onPointerUp(event: PointerEvent) {
		let finished = drag;
		if (finished === null || finished.pointer !== event.pointerId) return;
		drag = null;
		if (finished.kind !== "tool" || view === null) return;
		if (naming !== null) return finishNaming(view);
		let anchor = isDragTool(tool) ? finished.anchor : finished.current;
		if (tool === "bus-line") return addBusWaypoint(view, finished.current);
		if (tool === "buy-land") {
			pickedParcel = offerAt(offerIndex, view.width, finished.current)?.id ?? null;
			pickedAt = finished.current;
			dirty = true;
			return void handle.update();
		}
		if (tool === "grade") {
			let area = rectFromCorners(anchor, finished.current);
			grading = { area, elevation: gradeHeight(view, anchor) };
			previewKey = "";
			preview();
			return void handle.update();
		}
		if (tool === "dredge") return markDredge(anchor.x, finished.current.x);
		if (tool === "reservoir") {
			let area = rectFromCorners(anchor, finished.current);
			damming = { area, summary: null, cost: null, rightOfWay: 0, floodsHomes: false };
			previewKey = "";
			preview();
			return void handle.update();
		}
		let command = snapped(toolCommand(view, anchor, finished.current), snap);
		if (command?.type === "place-building" && apart?.key === JSON.stringify(command)) {
			connecting = { command, offer: apart.offer };
			previewKey = "";
			preview();
			return void handle.update();
		}
		if (command !== null) execute(command);
	}

	/** Adds the block under `tile` to the rename in progress, lighting it with its new name. */
	function pickBlock(tile: Point) {
		if (naming === null || view === null) return;
		let next = extendNaming(naming, segmentAt(view, tile));
		if (next === naming) return;
		naming = next;
		dirty = true;
		void handle.update();
	}

	/** Names the dragged blocks and ends the rename; a drag that picked none just ends it. */
	function finishNaming(current: WorldView) {
		let command = naming === null ? null : namingCommand(current.player, naming);
		naming = null;
		dirty = true;
		if (command !== null) return execute(command);
		void handle.update();
	}

	/** A road command built to the design the picker holds; any other command as it is. */
	function designed(command: Command | null): Command | null {
		if (command?.type === "build-road") return { ...command, design: roadDesign };
		return withDensity(command, zoneDensity, DENSITIES);
	}

	/** The tier the zone tool in hand paints for the player's pick, which the picker shows. */
	function paintedDensity(): string {
		if (!tool.startsWith("zone:")) return zoneDensity;
		return densityFor(tool.slice(5) as ZoneName, zoneDensity, DENSITIES) ?? zoneDensity;
	}

	/** Clears the ghost once the pointer leaves the map. */
	function onPointerLeave() {
		if (drag !== null || grading !== null || damming !== null) return;
		hover = null;
		ghost = null;
		hint = null;
		landAt = null;
		attentionTip = null;
		previewKey = "";
		dirty = true;
		void handle.update();
	}

	/** Zooms around the cursor. */
	function onWheel(event: WheelEvent) {
		event.preventDefault();
		camera = zoomAt(camera, local(event), Math.exp(-event.deltaY * 0.0015));
		dirty = true;
		showAttention(null);
	}

	/** Wires the canvas: its size follows its box, and its listeners stop with it. */
	function attachCanvas(node: HTMLCanvasElement, signal: AbortSignal) {
		canvas = node;
		let observer = new ResizeObserver(() => {
			let box = node.getBoundingClientRect();
			let ratio = window.devicePixelRatio || 1;
			viewport = { width: box.width, height: box.height };
			node.width = Math.round(box.width * ratio);
			node.height = Math.round(box.height * ratio);
			frame();
			dirty = true;
		});
		observer.observe(node);
		signal.addEventListener("abort", () => observer.disconnect());
		node.addEventListener("pointerdown", onPointerDown, { signal });
		node.addEventListener("pointermove", onPointerMove, { signal });
		node.addEventListener("pointerup", onPointerUp, { signal });
		node.addEventListener("pointercancel", onPointerUp, { signal });
		node.addEventListener("pointerleave", onPointerLeave, { signal });
		node.addEventListener("wheel", onWheel, { signal, passive: false });
		node.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
	}

	return () => {
		/** The bus line panel while the bus line tool is in hand, beside the map's top edge. */
		function busLineWindow() {
			if (tool !== "bus-line" || view === null) return null;
			return (
				<div
					data-bus-tool
					mix={[
						hudSurface(),
						css({ display: "grid", gap: "0.75rem", padding: "0.75rem", borderRadius: "16px" }),
						on("submit", (event) => createBusLine(event)),
						on("click", (event) => busPanelAction(event)),
						on("change", (event) => busPanelAction(event)),
					]}
				>
					<BusLinePanel
						locale={locale}
						headway={busHeadway}
						points={busWaypoints.length}
						proposed={busProposed}
						asking={busAsk !== null}
						{...(busPreview === null ? {} : { draft: busPreview })}
						{...(busNone === null ? {} : { reply: busNone })}
						{...(busPrice === null ? {} : { price: busPrice })}
						refund={busRefund}
						{...(busPreview?.unused === undefined
							? {}
							: { unused: say(locale, namesOf(view), busPreview.unused) })}
						{...iife(() => {
							let line = busEditing === null ? undefined : view?.busLines[busEditing];
							return line === undefined ? {} : { editing: lineLabel(line) };
						})}
					/>
					{busWaypoints.length > 0 ? null : (
						<BusLinesList locale={locale} lines={view.busLines} refunds={removalRefunds} />
					)}
				</div>
			);
		}

		/** The shaping panel while the ground tool has an area picked, its buttons handled as they bubble. */
		function shapeWindow() {
			if (grading === null || view === null) return null;
			return (
				<div
					data-shape-tool
					mix={[
						hudSurface(),
						css({ display: "grid", padding: "0.75rem", borderRadius: "16px" }),
						on("click", (event) => shapeAction(event)),
						on("input", (event) => {
							let field = event.target;
							if (field instanceof HTMLInputElement && field.matches("[data-grade-height]")) {
								setGradeElevation(Number(field.value));
							}
						}),
						on("change", (event) => {
							let field = event.target;
							if (field instanceof HTMLInputElement && grading !== null) {
								field.value = String(grading.elevation);
							}
						}),
					]}
				>
					<ShapePanel
						locale={locale}
						mode={shapeMode}
						edge={shapeEdge}
						area={grading.area}
						elevation={grading.elevation}
						step={view.elevationStep}
						{...shaped}
					/>
				</div>
			);
		}

		/** The inspector for the selected tile, as a window on the side of the map away from it. */
		function inspector() {
			if (view === null || selection === null) return null;
			let inspection = inspect(locale, view, selection);
			return (
				<HudWindow
					id="inspector"
					art="inspect"
					title={locale.t("inspector.heading")}
					closeLabel={locale.t("inspector.close")}
				>
					<Facts facts={inspection.facts} />
					<HeldBack view={view} tile={selection} locale={locale} />
					<div mix={[css({ display: "contents" }), on("submit", (event) => contract(event))]}>
						<Operator view={view} tile={selection} locale={locale} />
					</div>
					{iife(() => {
						let building = buildingAt(view!, selection!);
						if (building === undefined) return null;
						return (
							<div mix={[css({ display: "contents" }), on("submit", (event) => expand(event))]}>
								<Expansion
									building={building}
									owned={building.owner === view!.treasury}
									locale={locale}
								/>
							</div>
						);
					})}
					<div mix={[css({ display: "contents" }), on("submit", (event) => changeRoad(event))]}>
						<RoadSegmentPanel view={view} tile={selection} locale={locale} />
					</div>
					<Lot view={view} tile={selection} locale={locale} />
					{inspection.ground.length === 0 ? null : (
						<Disclosure>
							<Disclosure.Trigger>{locale.t("inspector.groundTitle")}</Disclosure.Trigger>
							<Disclosure.Panel>
								<Facts facts={inspection.ground} />
							</Disclosure.Panel>
						</Disclosure>
					)}
				</HudWindow>
			);
		}

		/** One open window's contents, under its painted title bar. */
		function hudWindow(id: WindowId) {
			if (view === null) return null;
			let { t } = locale;
			return (
				<HudWindow
					key={id}
					id={id}
					art={id}
					title={t(`windows.${id}`)}
					closeLabel={t("windows.close")}
				>
					{iife(() => {
						if (view === null) return null;
						let city = view;
						switch (id) {
							case "city":
								return <CityWindow view={view} locale={locale} />;
							case "why":
								return (
									<>
										<div
											mix={[css({ display: "contents" }), on("click", (event) => busAdvice(event))]}
										>
											<AdvisorsPanel
												talks={advisorTalks(view)}
												locale={locale}
												quiet={(advisor) => quietLine(locale, advisor, city.time)}
											/>
										</div>
									</>
								);
							case "policies":
								return (
									<div mix={[css({ display: "contents" }), on("submit", (event) => decide(event))]}>
										<CityTaxes view={view} locale={locale} />
										<div
											mix={[
												css({ display: "contents" }),
												on("click", (event) => showDirtiestStreet(event)),
											]}
										>
											<LitterPanel view={view} locale={locale} />
										</div>
										<LegislaturePanel view={view} locale={locale} />
										<Decisions view={view} locale={locale} />
										<PoliciesPanel
											policies={view.governments[view.player]?.policies ?? {}}
											pending={pendingLines(locale, view)}
											locale={locale}
										/>
									</div>
								);
							case "debt":
								return (
									<div
										mix={[css({ display: "contents" }), on("submit", (event) => manageDebt(event))]}
									>
										<DebtPanel view={view} locale={locale} />
									</div>
								);
							case "trends":
								return <Trends view={view} locale={locale} />;
						}
					})}
				</HudWindow>
			);
		}

		let { title } = handle.props;
		let { t } = locale;
		let side = inspectorSide();
		let stall =
			view === null || !noticesStall(view, playedFrom) ? null : findStall(view.diagnostics);
		let stallKey = stall === null ? null : [...stall.unzoned, ...stall.blocks].join(",") || "stall";
		let balance = view === null ? 0 : treasuryBalance(view);
		return (
			<div
				mix={[
					hudTheme(),
					css({
						position: "relative",
						blockSize: "100dvh",
						overflow: "hidden",
						fontSize: "0.8125rem",
						userSelect: "none",
						WebkitUserSelect: "none",
						WebkitTouchCallout: "none",
						"& :is(dialog, [popover])": { userSelect: "none", WebkitUserSelect: "none" },
						"& :is(input, textarea, [contenteditable]:not([contenteditable='false']))": {
							userSelect: "text",
							WebkitUserSelect: "text",
						},
						"& :is(img, svg, canvas)": { WebkitUserDrag: "none" },
					}),
					on("click", (event) => onHudClick(event)),
				]}
			>
				<div mix={css({ position: "absolute", inset: "0" })}>
					<canvas
						aria-label={t("toolbar.map")}
						mix={[
							css({
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								touchAction: "none",
								cursor: tool === "inspect" ? "default" : "crosshair",
							}),
							ref(attachCanvas),
						]}
					/>
					{landAt === null || view === null || overlays.landValue !== true ? null : (
						<LandValueCard
							value={landAt.value}
							use={landUse}
							view={view}
							locale={locale}
							at={cardPlace(
								worldToScreen(camera, landAt.point),
								camera.zoom,
								viewport,
								LAND_CARD_HEIGHT,
							)}
						/>
					)}
					{iife(() => {
						let parcel = offers?.find((offer) => offer.id === pickedParcel);
						if (parcel === undefined || view === null || tool !== "buy-land") return null;
						let buyer = view;
						return (
							<div mix={[css({ display: "contents" }), on("submit", (event) => buyPicked(event))]}>
								<ParcelCard
									parcel={parcel}
									seller={sellerName(view, parcel)}
									plans={PAYMENT_MONTHS.map((months) =>
										landPlan(buyer, buyer.player, parcel.price, months),
									)}
									balance={view.accounts[view.treasury]?.balance ?? 0}
									surplus={iife(() => {
										let books = view?.history.at(-1)?.accounts.treasury;
										return books === undefined ? null : books.income - books.expenses;
									})}
									locale={locale}
									at={cardPlace(
										worldToScreen(camera, pickedAt),
										camera.zoom,
										viewport,
										PARCEL_CARD_HEIGHT,
									)}
								/>
							</div>
						);
					})}
					{attentionTip === null ? null : (
						<AttentionTip marker={attentionTip} locale={locale} viewport={viewport} />
					)}
				</div>
				<StatusStack>
					{overlays.landValue !== true || landValue === null ? null : (
						<LandValueLegend locale={locale} />
					)}
					<LitterLegend locale={locale} view={view} shown={overlays.litter === true} />
					{overlays.sewerage !== true || view === null ? null : (
						<div
							mix={[
								css({ display: "contents" }),
								on("submit", (event) => sewerNeighbourhood(event)),
								on("pointerover", (event) => showSewerRun(event)),
								on("focusin", (event) => showSewerRun(event)),
								on("pointerleave", () => clearPreview()),
								on("focusout", () => clearPreview()),
							]}
						>
							<SewerageLegend
								locale={locale}
								sewerage={sewerage}
								offers={sewerOffers}
								names={view.neighbourhoods}
								river={view.diagnostics.riverQuality != null}
							/>
						</div>
					)}
					{naming === null ? null : (
						<StatusLine ok>
							{naming.name === ""
								? t("road.pickingNumber")
								: t("road.picking", { name: naming.name })}
						</StatusLine>
					)}
					{tool !== "buy-land" || pickedParcel !== null || notice !== null ? null : (
						<StatusLine ok>{t(offers?.length === 0 ? "land.none" : "land.hint")}</StatusLine>
					)}
					{iife(() => {
						if (hint !== null) return <StatusLine ok={hint.ok}>{hint.text()}</StatusLine>;
						let purpose = toolPurpose(locale, tool);
						if (purpose === undefined || notice !== null) return null;
						return <StatusLine ok>{purpose}</StatusLine>;
					})}
					{notice === null ? null : <StatusLine ok={notice.ok}>{notice.text()}</StatusLine>}
					{view === null || founded.length === 0 ? null : (
						<div
							mix={[
								css({ display: "contents" }),
								on("submit", (event) => rename(event)),
								on("click", (event) => {
									if (!(event.target as Element).closest("[data-neighbourhood-dismiss]")) return;
									founded = [];
									void handle.update();
								}),
							]}
						>
							<NeighbourhoodNotice
								founded={founded.flatMap((id) => {
									let entry = view?.neighbourhoods[id];
									return entry === undefined || entry.mergedInto !== undefined ? [] : [entry];
								})}
								locale={locale}
							/>
						</div>
					)}
				</StatusStack>
				{failure === null ? null : (
					<div mix={[css({ display: "contents" }), on("click", (event) => failureAction(event))]}>
						<FailureCard
							locale={locale}
							failure={failure}
							repeated={repeatedCrash}
							save={savedAt}
							copied={copiedDetails}
							newCity={NEW_CITY_DIALOG}
						/>
					</div>
				)}
				{founding || preparing ? (
					<p
						role="status"
						mix={[
							hudSurface(),
							css({
								position: "absolute",
								insetBlockStart: HUD_INSET,
								insetInlineStart: "50%",
								transform: "translateX(-50%)",
								margin: "0",
								padding: HUD_INSET,
								borderRadius: "14px",
								fontFamily: DISPLAY_FONT,
								fontWeight: "800",
								zIndex: "5",
							}),
						]}
					>
						{founding ? t("newCity.founding") : t("newCity.preparing")}
					</p>
				) : null}
				{dredging === null ? null : (
					<div mix={[...topPanel(), on("submit", (event) => decideDredge(event))]}>
						<DredgePanel locale={locale} dredging={dredging} />
					</div>
				)}
				{damming?.summary == null ? null : (
					<div
						mix={[
							hudSurface(),
							css({
								position: "absolute",
								insetBlockStart: HUD_INSET,
								insetInlineStart: "50%",
								transform: "translateX(-50%)",
								padding: HUD_INSET,
								borderRadius: "14px",
								zIndex: "4",
							}),
							on("submit", (event) => decideReservoir(event)),
						]}
					>
						<ReservoirPanel
							summary={damming.summary}
							cost={damming.cost}
							rightOfWay={damming.rightOfWay}
							floodsHomes={damming.floodsHomes}
							locale={locale}
						/>
					</div>
				)}
				{iife(() => {
					let request = view === null ? null : openFirmRequest(view);
					if (request === null || connecting !== null || damming !== null) return null;
					if (siting === request.id) {
						return (
							<div mix={[...topPanel(), on("submit", (event) => answerFirm(event))]}>
								<FirmSiting locale={locale} agreement={request} />
							</div>
						);
					}
					if (tool !== "inspect" || setAside === request.id) return null;
					return (
						<div mix={[...topPanel(), on("submit", (event) => answerFirm(event))]}>
							<FirmRequestCard locale={locale} agreement={request} />
						</div>
					);
				})}
				{iife(() => {
					if (view === null || connecting !== null || !RECEPTION_TOOLS.has(tool)) return null;
					let agreement = waterAgreement(view);
					let seller = view.governments[agreement?.counterparty ?? ""]?.name ?? "";
					let accepted = agreement?.status === "active" && agreement.response?.accepted === true;
					return (
						<div mix={[...topPanel(), on("submit", (event) => askWater(event))]}>
							<WaterRequest
								locale={locale}
								held={agreement === null ? undefined : heldWater(locale, agreement, seller)}
								answer={iife(() => {
									let refused = refusals["bulk-water"];
									if (refused !== undefined) return { ok: false, text: refused.text() };
									if (accepted) return { ok: true, text: locale.t("water.accepted", { seller }) };
									return undefined;
								})}
							/>
						</div>
					);
				})}
				{iife(() => {
					if (view === null || connecting !== null || tool !== `build:${LARGE_CONTRACT}`)
						return null;
					let gate = powerTermsById[LARGE_CONTRACT]?.gate;
					let latest = latestInterconnection(view);
					let open = gate?.kind === "technology" && gate.grantor !== undefined;
					let binding = latest?.status === "active" || latest?.status === "proposed";
					if (!open && !binding) return null;
					let grantorId =
						(gate?.kind === "technology" ? gate.grantor : undefined) ?? latest?.counterparty ?? "";
					let grantor = view.governments[grantorId]?.name ?? grantorId;
					let held = iife(() => {
						if (latest?.status === "active") {
							return locale.t("interconnection.held", { grantor, years: latest.terms.months / 12 });
						}
						if (latest?.status === "proposed")
							return locale.t("interconnection.awaiting", { grantor });
						return undefined;
					});
					return (
						<div mix={[...topPanel(), on("submit", (event) => askInterconnection(event))]}>
							<InterconnectionRequest
								locale={locale}
								grantor={grantor}
								threshold={gate?.kind === "technology" ? (gate.threshold ?? 0) : 0}
								demand={view.stats.electricity.demand}
								held={held}
								answer={iife(() => {
									let refused = refusals.interconnection;
									if (refused === undefined) return interconnectionAnswer(locale, latest, grantor);
									return { ok: false, text: refused.text() };
								})}
							/>
						</div>
					);
				})}
				{connecting === null ? null : (
					<div
						mix={[
							hudSurface(),
							css({
								position: "absolute",
								insetBlockStart: HUD_INSET,
								insetInlineStart: "50%",
								transform: "translateX(-50%)",
								padding: HUD_INSET,
								borderRadius: "14px",
								zIndex: "4",
							}),
							on("submit", (event) => decideConnection(event)),
						]}
					>
						<ConnectionPanel offer={connecting.offer} total={connecting.total} locale={locale} />
					</div>
				)}
				<div
					data-hud-column
					mix={css({
						position: "absolute",
						insetBlockStart: HUD_INSET,
						insetInlineStart: HUD_INSET,
						insetBlockEnd: STATUS_HEIGHT,
						inlineSize: COLUMN_WIDTH,
						display: "flex",
						flexDirection: "column",
						gap: HUD_INSET,
						pointerEvents: "none",
						zIndex: "2",
						"& > *": { flex: "0 1 auto", minBlockSize: "0", pointerEvents: "auto" },
					})}
				>
					{view === null ? (
						<div mix={[hudSurface(), css({ padding: "0.75rem", borderRadius: "16px" })]}>
							<StartingState refusal={refusal} locale={locale} />
						</div>
					) : null}
					{busLineWindow()}
					{shapeWindow()}
					{side === "start" ? inspector() : null}
					{shownWindows().map((id) => hudWindow(id))}
					{view === null || stall === null || stallKey === dismissedHint ? null : (
						<HintCard
							title={t("stall.title")}
							closeLabel={t("windows.dismiss")}
							dismiss={stallKey ?? ""}
						>
							<button
								type="button"
								data-window="why"
								mix={css({
									border: "0",
									borderRadius: "8px",
									padding: "0.125rem 0.5rem",
									font: "inherit",
									fontWeight: "800",
									color: "#fff",
									background: "var(--tile)",
									cursor: "pointer",
									"&:focus-visible": { outline: "3px solid var(--hud-accent)" },
								})}
							>
								{t("stall.why")}
							</button>
						</HintCard>
					)}
				</div>
				<div
					data-hud-column-end
					mix={css({
						position: "absolute",
						insetBlockStart: HUD_INSET,
						insetInlineEnd: RAIL_WIDTH,
						insetBlockEnd: STATUS_HEIGHT,
						inlineSize: COLUMN_WIDTH,
						display: "flex",
						flexDirection: "column",
						alignItems: "flex-end",
						gap: HUD_INSET,
						pointerEvents: "none",
						zIndex: "2",
						"& > *": { flex: "0 1 auto", minBlockSize: "0", pointerEvents: "auto" },
					})}
				>
					{view === null || !showHeights ? null : <Legend view={view} locale={locale} />}
					{side === "end" ? inspector() : null}
				</div>
				<Rail label={t("rail.label")}>
					<RailGroup id="rail-build" label={t("rail.build")}>
						<RailAction
							tool="inspect"
							art="inspect"
							label={t("toolbar.inspect")}
							caption={t("captions.inspect")}
							pressed={tool === "inspect"}
							shortcut={keyForTool("inspect")}
						/>
						{RAIL_CATEGORIES.map((category) => (
							<RailFlyout
								key={category.id}
								id={`rail-${category.id}`}
								art={category.id}
								label={t(`rail.${category.id}`)}
								caption={t(`captions.${category.id}`)}
								active={categoryOf(tool) === category.id}
							>
								{iife(() => {
									if (category.id === "transport") {
										return (
											<CardGrid>
												{Object.entries(ROAD_DESIGNS).map(([id, design]) => (
													<ToolCard
														key={id}
														tool="road"
														design={id}
														art="road"
														name={designName(locale, id)}
														price={t("rail.perMeter", { price: locale.price(design.costPerMeter) })}
														detail={t("rail.lanes", { count: design.lanesPerDirection * 2 })}
														lanes={{
															each: design.lanesPerDirection,
															divided: id.startsWith("motorway"),
														}}
														shortcut={id === roadDesign ? keyForTool("road") : undefined}
														active={tool === "road" && id === roadDesign}
													/>
												))}
											</CardGrid>
										);
									}
									if (category.id === "networks") {
										return networkMenu().map((network) => (
											<FlyoutGroup
												key={network.id}
												art={networkArt(network.id)}
												title={messageOr(locale, `networks.${network.id}`, network.name)}
											>
												{networkTools(network).length === 0 ? null : (
													<ToolCards
														tools={networkTools(network)}
														current={tool}
														locale={locale}
														terms={powerTermsById}
														running={runningCosts}
														governments={view?.governments}
														last={view?.history.at(-1)}
													/>
												)}
												{network.id !== "sewer" ||
												sewerOffers === null ||
												view?.settings.sanitation !== "modelled" ? null : (
													<div
														mix={[
															css({ display: "contents" }),
															on("submit", (event) => sewerNeighbourhood(event)),
															on("pointerover", (event) => showSewerRun(event)),
															on("focusin", (event) => showSewerRun(event)),
															on("pointerleave", () => clearPreview()),
															on("focusout", () => clearPreview()),
														]}
													>
														<SewerOffersPanel
															locale={locale}
															offers={sewerOffers}
															names={view.neighbourhoods}
														/>
													</div>
												)}
												{network.id !== "water" || wellOffers.length === 0 ? null : (
													<div
														mix={[
															css({ display: "contents" }),
															on("submit", (event) => sewerNeighbourhood(event)),
															on("pointerover", (event) => showSewerRun(event)),
															on("focusin", (event) => showSewerRun(event)),
															on("pointerleave", () => clearPreview()),
															on("focusout", () => clearPreview()),
														]}
													>
														<WellOffersPanel locale={locale} offers={wellOffers} />
													</div>
												)}
												{network.id !== "sewer" || view === null ? null : (
													<div
														mix={[
															css({ display: "contents" }),
															on("submit", (event) => askBasin(event)),
														]}
													>
														<BasinOffer
															locale={locale}
															view={view}
															refusal={refusals["river-basin"]?.text() ?? null}
														/>
													</div>
												)}
												{network.id !== "sewer" ||
												view === null ||
												view.settings.sanitation === "modelled" ? null : (
													<div
														mix={[
															css({ display: "contents" }),
															on("submit", (event) => startSanitation(event)),
														]}
													>
														<SanitationStart locale={locale} />
													</div>
												)}
												{network.designs.map((design) => (
													<FlyoutNote
														key={design.id}
														name={messageOr(locale, `networkDesigns.${design.id}`, design.name)}
														detail={t(
															network.alongStreets ? "rail.alongStreets" : "rail.perMeter",
															{
																price: locale.price(design.costPerMeter),
															},
														)}
													/>
												))}
												{iife(() => {
													let overlay = networkOverlay(network.id);
													if (overlay === null) return null;
													return (
														<ToggleButton
															type="button"
															size="sm"
															variant="outline"
															aria-pressed={overlays[overlay] === true}
															mix={on("click", () => toggle(overlay))}
														>
															{t("rail.showOnMap")}
														</ToggleButton>
													);
												})}
											</FlyoutGroup>
										));
									}
									if (category.id === "services") {
										return serviceGroups().map((group) => (
											<FlyoutGroup
												key={group.category}
												title={t(`rail.serviceGroups.${group.category}`)}
											>
												<ToolCards
													tools={group.tools}
													current={tool}
													locale={locale}
													funding={
														view?.settings.universityFunding ?? DEFAULT_SETTINGS.universityFunding
													}
													running={runningCosts}
													governments={view?.governments}
													last={view?.history.at(-1)}
													shortcuts
												/>
												{group.category !== "waste" || view === null ? null : (
													<div
														mix={[
															css({ display: "contents" }),
															on("submit", (event) => wasteAction(event)),
														]}
													>
														{iife(() => {
															if (view === null) return null;
															let agreement = wasteAgreement(view);
															return (
																<WastePanel
																	locale={locale}
																	collected={wasteCollected(view)}
																	report={view.diagnostics.waste ?? null}
																	agreement={agreement}
																	provider={
																		view.governments[agreement?.terms.provider ?? ""]?.name ?? ""
																	}
																/>
															);
														})}
													</div>
												)}
											</FlyoutGroup>
										));
									}
									return (
										<>
											<ToolCards
												tools={category.tools}
												current={tool}
												locale={locale}
												funding={
													view?.settings.universityFunding ?? DEFAULT_SETTINGS.universityFunding
												}
												running={runningCosts}
												governments={view?.governments}
												last={view?.history.at(-1)}
												shortcuts
											/>
											{category.id === "zones" ? (
												<FlyoutGroup title={t("density.title")}>
													<DensityPicker
														tiers={DENSITIES}
														picked={paintedDensity()}
														locale={locale}
													/>
												</FlyoutGroup>
											) : null}
										</>
									);
								})}
							</RailFlyout>
						))}
					</RailGroup>
					<RailGroup id="rail-city" label={t("rail.city")}>
						{WINDOWS.filter((id) => id !== "why" || view !== null).map((id) => (
							<RailAction
								key={id}
								window={id}
								art={id}
								label={t(`windows.${id}`)}
								caption={t(`captions.${id}`)}
								pressed={windows.includes(id)}
								badge={iife(() => {
									if (id !== "why" || view === null) return undefined;
									let count = advisorsWaiting(view);
									return { count, label: t("advisors.ui.badge", { count }) };
								})}
							/>
						))}
						<RailFlyout
							id="rail-views"
							art="views"
							label={t("rail.overlays")}
							caption={t("captions.views")}
						>
							<div mix={css({ display: "grid", gap: "0.375rem" })}>
								{OVERLAY_TOGGLES.filter(
									(overlay) =>
										(overlay !== "flood" || session?.features.has("flood-risk") === true) &&
										(overlay !== "landValue" || session?.features.has("land-value") === true) &&
										(overlay !== "hundredYear" || overlays.flood === true) &&
										(overlay !== "sewerage" || view?.settings.sanitation === "modelled") &&
										(overlay !== "litter" || view?.diagnostics.litter != null),
								).map((overlay) => (
									<ToggleButton
										key={overlay}
										type="button"
										size="sm"
										variant="outline"
										aria-pressed={overlays[overlay] === true}
										title={overlay === "hundredYear" ? t("toolbar.hundredYearTitle") : undefined}
										mix={[
											css({ justifyContent: "flex-start" }),
											on("click", () => toggle(overlay)),
										]}
									>
										{t(`toolbar.${overlay}`)}
									</ToggleButton>
								))}
								{overlays.landValue !== true ? null : (
									<div
										role="group"
										aria-label={t("landValue.useGroup")}
										mix={css({ display: "flex", gap: "0.25rem", paddingInlineStart: "0.75rem" })}
									>
										{LAND_USES.map((use) => (
											<ToggleButton
												key={use}
												type="button"
												size="sm"
												variant="outline"
												data-land-use={use}
												aria-pressed={landUse === use}
												mix={on("click", () => chooseLandUse(use))}
											>
												{t(`landValue.uses.${use}`)}
											</ToggleButton>
										))}
									</div>
								)}
								<ToggleButton
									type="button"
									size="sm"
									variant="outline"
									aria-pressed={showHeights}
									mix={[
										css({ justifyContent: "flex-start" }),
										on("click", () => {
											showHeights = !showHeights;
											void handle.update();
										}),
									]}
								>
									{t("legend.label")}
								</ToggleButton>
							</div>
						</RailFlyout>
					</RailGroup>
				</Rail>
				<StatusBar label={t("status.label")}>
					<BarArea label={t("status.cityArea")}>
						<CityBadge
							name={view === null ? title : view.cityName}
							label={t("windows.city")}
							pressed={windows.includes("city")}
						/>
					</BarArea>
					<BarArea label={t("status.actions")} actions>
						{autosavedAt === null && saveState === "saved" ? null : (
							<SavedMark state={saveState} label={saveLabel()} />
						)}
						<BarMenu id="game-menu" art="game" label={t("rail.options")}>
							<div mix={css({ display: "grid", gap: "0.375rem" })}>
								<Button
									type="button"
									size="sm"
									variant="outline"
									mix={[css({ justifyContent: "flex-start" }), on("click", () => void askSave())]}
								>
									{t("toolbar.save")}
								</Button>
								<Button
									type="button"
									size="sm"
									variant="outline"
									mix={[css({ justifyContent: "flex-start" }), on("click", () => void load())]}
								>
									{t("toolbar.load")}
								</Button>
								<Button
									type="button"
									size="sm"
									variant="outline"
									commandfor={NEW_CITY_DIALOG}
									command="show-modal"
									mix={css({ justifyContent: "flex-start" })}
								>
									{t("toolbar.newCity")}
								</Button>
								<Button
									type="button"
									size="sm"
									variant="outline"
									commandfor={SHORTCUTS_DIALOG}
									command="show-modal"
									mix={css({ justifyContent: "flex-start" })}
								>
									{t("keys.menu")}
								</Button>
								<Facts
									facts={[
										[t("city.rules"), view === null ? "—" : rulesLabel(locale, view.settings)],
										[t("city.engine"), engineLabel(locale, session?.engine ?? DEV_ENGINE)],
									]}
								/>
								<EngineNote engine={session?.engine ?? DEV_ENGINE} locale={locale} />
								<label
									mix={[
										css({
											display: "flex",
											alignItems: "center",
											justifyContent: "space-between",
											gap: "0.5rem",
											padding: "0.25rem 0",
										}),
										on("change", (event) =>
											speak((event.target as HTMLSelectElement).value as Language),
										),
									]}
								>
									{t("language.label")}
									<Select name="language">
										{LANGUAGES.map((language) => (
											<Select.Option
												key={language}
												value={language}
												selected={language === locale.language}
											>
												{t(`language.${language}`)}
											</Select.Option>
										))}
									</Select>
								</label>
							</div>
						</BarMenu>
					</BarArea>
					{view === null ? null : (
						<BarArea label={t("status.figures")}>
							<Stat
								art="people"
								label={t("city.population")}
								value={locale.shortInteger(view.stats.population)}
								exact={locale.integer(view.stats.population)}
							/>
							<Stat
								art="coins"
								label={t("city.treasury")}
								value={`${balance < 0 ? "−" : ""}${locale.shortMoney(Math.abs(balance))}`}
								exact={signedMoney(locale, balance)}
								tone={balance < 0 ? "down" : undefined}
							/>
							<DemandMeter
								label={t("status.demand", {
									homes: locale.integer(view.stats.demand.residential),
									commerce: locale.integer(view.stats.demand.commercial),
									industry: locale.integer(view.stats.demand.industrial),
								})}
								bars={[
									{
										key: "residential",
										letter: t("status.homesLetter"),
										value: view.stats.demand.residential,
										color: categoryColor("residential"),
									},
									{
										key: "commercial",
										letter: t("status.commerceLetter"),
										value: view.stats.demand.commercial,
										color: categoryColor("commercial"),
									},
									{
										key: "industrial",
										letter: t("status.industryLetter"),
										value: view.stats.demand.industrial,
										color: categoryColor("industrial"),
									},
								]}
							/>
						</BarArea>
					)}
					<BarArea label={t("status.timeArea")} end>
						{view === null ? null : (
							<Stat
								art="clock"
								label={t("city.date")}
								value={locale.day(view.time)}
								reserve={datesOfYear(locale, view.time)}
							/>
						)}
						<PaceControl label={t("toolbar.time")}>
							<PaceButton
								speed={0}
								label={t("toolbar.pause")}
								title={`${t("toolbar.pause")} (${keyFor("pause")})`}
								pressed={speed === 0}
							>
								❚❚
							</PaceButton>
							{SPEEDS.map((value) => (
								<PaceButton
									key={value}
									speed={value}
									label={t("toolbar.speed", { speed: value })}
									title={t("status.speedTitle", {
										speed: value,
										slower: keyFor("pace", -1),
										faster: keyFor("pace", 1),
									})}
									pressed={speed === value}
								>
									<span mix={css({ letterSpacing: "-0.2em", fontSize: "0.625rem" })}>
										{"▶".repeat(value)}
									</span>
								</PaceButton>
							))}
							<PaceMenu
								id="pace-menu"
								label={t("toolbar.speeds")}
								current={
									<span mix={css({ letterSpacing: "-0.2em", fontSize: "0.625rem" })}>
										{"▶".repeat(Math.max(1, speed))}
									</span>
								}
							>
								{SPEEDS.map((value) => (
									<PaceButton
										key={value}
										speed={value}
										label={t("toolbar.speed", { speed: value })}
										title={t("status.speedTitle", {
											speed: value,
											slower: keyFor("pace", -1),
											faster: keyFor("pace", 1),
										})}
										pressed={speed === value}
									>
										<span mix={css({ letterSpacing: "-0.2em", fontSize: "0.625rem" })}>
											{"▶".repeat(value)}
										</span>
									</PaceButton>
								))}
							</PaceMenu>
						</PaceControl>
					</BarArea>
				</StatusBar>
				<div mix={[css({ display: "contents" }), on("submit", (event) => foundCity(event))]}>
					<NewCityDialog id={NEW_CITY_DIALOG} locale={locale} replacing={playing} />
					<ShortcutsDialog
						id={SHORTCUTS_DIALOG}
						locale={locale}
						name={(action) => keyActionName(locale, action)}
					/>
				</div>
			</div>
		);
	};
});

/** The overlays the rail's view flyout toggles, in its order. */
const OVERLAY_TOGGLES: ReadonlyArray<keyof Overlays> = [
	"zoning",
	"electricity",
	"water",
	"sewerage",
	"traffic",
	"groundwater",
	"flood",
	"hundredYear",
	"landValue",
	"litter",
];

/** A window the rail opens: the city's figures, the advisor's reasons, policies, debt and trends. */
type WindowId = "city" | "why" | "policies" | "debt" | "trends";

/** The windows' rail tiles, in rail order. */
const WINDOWS: ReadonlyArray<WindowId> = ["city", "why", "policies", "debt", "trends"];

/** The map height, in CSS pixels, under which the left column holds one panel at a time. */
const SHORT_SCREEN = 560;

/** Room kept beside the cursor for the land value card with its usual handful of reasons. */
const LAND_CARD_HEIGHT = 220;

/** Room kept for the parcel card: its facts, four ways to pay and the button. */
const PARCEL_CARD_HEIGHT = 440;

/** The saves before the store opens: nothing to read, and writes wait for the store. */
const UNOPENED_SAVES: SaveStore = {
	read: async () => null,
	write: async () => failure(new Error("The save store is still opening")),
};

/** How many windows stay open at once, so the map keeps most of the screen. */
const MAX_WINDOWS = 2;

/** The drawing on a network's flyout group. */
function networkArt(network: string): ArtName {
	let art = `line:${network}`;
	return isArt(art) ? art : "networks";
}

/** The map overlay that shows a network's service, for the networks the renderer draws. */
function networkOverlay(network: string): "electricity" | "water" | "sewerage" | null {
	if (network === "electricity" || network === "water") return network;
	if (network === "sewer") return "sewerage";
	return null;
}

/**
 * A flyout's tool cards, everyday buildings first and the large works the catalog marks apart
 * under their own label, so a power station never hides among the small plants.
 */
function ToolCards(
	handle: Handle<{
		tools: ReadonlyArray<Tool>;
		current: Tool;
		locale: Locale;
		/** Whether each card shows its keyboard shortcut. */
		shortcuts?: boolean;
		/** Today's terms per power type, which a power card quotes. */
		terms?: Readonly<Record<string, PowerTerms>>;
		/** Who funds universities once the city outgrows paying for them, which a college card names. */
		funding?: GameSettings["universityFunding"];
		/** What each public building type costs to run a month, as the worker last priced it. */
		running?: Readonly<Record<string, CityRunningCost>>;
		/** Government names by id, for a card whose running cost another government pays. */
		governments?: Readonly<Record<string, { name: string }>>;
		/** The last closed month, whose treasury balance a monthly cost is weighed against. */
		last?: MonthlyRecord;
	}>,
) {
	return () => {
		let {
			current,
			funding,
			governments = {},
			last,
			locale,
			running = {},
			shortcuts = false,
			terms = {},
			tools,
		} = handle.props;
		let { everyday, major } = byScale(tools);
		let grid = (entries: Tool[]) => (
			<CardGrid>
				{entries.map((entry) => (
					<ToolCard
						key={entry}
						tool={entry}
						art={toolArt(entry)}
						name={toolName(locale, entry)}
						price={toolPrice(locale, entry)}
						detail={toolDetail(locale, entry, terms[entry.slice(6)], funding)}
						running={
							runningLine(
								locale,
								running[entry.slice(6)],
								last,
								governments[running[entry.slice(6)]?.payer ?? ""]?.name,
							) ?? undefined
						}
						shortcut={shortcuts ? keyForTool(entry) : undefined}
						active={current === entry}
					/>
				))}
			</CardGrid>
		);
		return (
			<>
				{everyday.length === 0 ? null : grid(everyday)}
				{major.length === 0 ? null : (
					<div data-major-works mix={css({ display: "grid", gap: "0.375rem" })}>
						<span
							mix={css({
								fontSize: "0.6875rem",
								fontWeight: "800",
								letterSpacing: "0.06em",
								textTransform: "uppercase",
								color: "var(--hud-muted)",
							})}
						>
							{locale.t("rail.majorWorks")}
						</span>
						{grid(major)}
					</div>
				)}
			</>
		);
	};
}

/** The drawing on a tool's card. */
function toolArt(tool: Tool): ArtName {
	if (tool.startsWith("build:")) {
		let id = tool.slice(6);
		return buildingArt(id, BUILDING_TYPES[id]?.category ?? "");
	}
	if (tool === "bus-line") return buildingArt("bus-depot", "transport");
	return isArt(tool) ? tool : "inspect";
}

/** A tool's name in its flyout. */
function toolName(locale: Locale, tool: Tool): string {
	if (tool.startsWith("zone:")) return locale.t(`zones.${tool.slice(5) as ZoneName}.name`);
	if (tool.startsWith("build:")) return buildingName(locale, tool.slice(6));
	return locale.t(
		`toolbar.${tool === "bus-line" ? "busLine" : (tool as "inspect" | "road" | "grade" | "demolish" | "reservoir" | "dredge" | "buy-land")}`,
	);
}

/** What a key does, as the shortcuts window names it: a tool by its name, the rest by kind. */
function keyActionName(locale: Locale, action: KeyAction): string {
	let { t } = locale;
	switch (action.kind) {
		case "tool":
			return toolName(locale, action.tool);
		case "cycle":
			return t(
				`keys.cycle.${action.group as "electricity" | "water" | "health" | "education" | "park"}`,
			);
		case "pace":
			return t(action.by > 0 ? "keys.actions.faster" : "keys.actions.slower");
		case "zoom":
			return t(action.by > 0 ? "keys.actions.zoom" : "keys.actions.zoomOut");
		case "zoom-level":
			return t("keys.actions.zoomLevel");
		case "scroll":
			return t("keys.actions.scroll");
		case "pause":
			return t("keys.actions.pause");
		case "shortcuts":
			return t("keys.actions.shortcuts");
	}
}

/**
 * The density tiers new zoning is painted at, as a row of buttons: each names its height limit,
 * and a tier some zones refuse says which. `picked` is the tier the current zone tool paints.
 */
function DensityPicker(
	handle: Handle<{ tiers: ReadonlyArray<DensityTier>; picked: string; locale: Locale }>,
) {
	return () => {
		let { tiers, picked, locale } = handle.props;
		let { t } = locale;
		return (
			<div
				role="group"
				aria-label={t("density.title")}
				mix={css({ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.375rem" })}
			>
				{tiers.map((tier) => {
					let refused = ZONE_TOOLS.filter(
						(zone) => zone.zone !== "none" && !tier.zones.includes(ZONE[zone.zone]),
					).map((zone) => t(`zones.${zone.zone}.name`));
					let limit =
						tier.maxFloors === null
							? t("density.unlimited")
							: t("density.floors", { floors: tier.maxFloors });
					return (
						<button
							key={tier.id}
							type="button"
							data-density={tier.id}
							aria-pressed={tier.id === picked}
							title={
								refused.length === 0
									? limit
									: `${limit} · ${t("density.not", { zones: refused.join(", ") })}`
							}
							mix={css({
								display: "grid",
								gap: "0.0625rem",
								padding: "0.375rem 0.5rem",
								border: "1px solid var(--hud-edge)",
								borderRadius: "10px",
								textAlign: "start",
								fontFamily: DISPLAY_FONT,
								color: "var(--hud-ink)",
								background: "var(--hud-well)",
								cursor: "pointer",
								"&:hover": { filter: "brightness(1.05)" },
								"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "1px" },
								'&[aria-pressed="true"]': {
									color: "#fff",
									borderColor: "transparent",
									background: "linear-gradient(180deg, #ff9d52, #f0731f)",
									boxShadow: "0 2px 0 #b8510c",
								},
							})}
						>
							<strong mix={css({ fontSize: "0.875rem" })}>
								{messageOr(locale, `density.tiers.${tier.id}`, tier.id)}
							</strong>
							<span mix={css({ fontSize: "0.75rem", fontWeight: "700", opacity: "0.85" })}>
								{limit}
							</span>
						</button>
					);
				})}
			</div>
		);
	};
}

/** A building tool's price in its flyout; other tools cost by the area they cover. */
function toolPrice(locale: Locale, tool: Tool): string | undefined {
	if (!tool.startsWith("build:")) return undefined;
	let type = PLACEABLE_TYPES.find((candidate) => candidate.id === tool.slice(6));
	return type === undefined ? undefined : locale.money(type.constructionCost);
}

/**
 * The side panel before a city is running: a line while the engine starts, or why it could not
 * start with a way to found a new city instead.
 */
function StartingState(handle: Handle<{ refusal: string | null; locale: Locale }>) {
	return () => {
		let { refusal, locale } = handle.props;
		if (refusal === null) return <p>{locale.t("start.founding")}</p>;
		return (
			<Callout kind="warning">
				<Callout.Title>{locale.t("start.failed")}</Callout.Title>
				<p>{refusal}</p>
				<Button type="button" size="sm" commandfor={NEW_CITY_DIALOG} command="show-modal">
					{locale.t("start.newCity")}
				</Button>
			</Callout>
		);
	};
}

/** Under the City panel, that newer rules apply to new cities only, when a new city would differ. */
function EngineNote(handle: Handle<{ engine: string; locale: Locale }>) {
	return () => {
		let { engine, locale } = handle.props;
		let note = engineNote(locale, engine, { dev: import.meta.env.DEV });
		if (note === null) return null;
		return <p mix={css({ margin: "0", fontSize: "0.8125rem", opacity: "0.8" })}>{note}</p>;
	};
}

/** A road design's name in the player's language, or the engine's name until a bundle has one. */
function designName(locale: Locale, id: string): string {
	return messageOr(locale, `roadDesigns.${id}`, ROAD_DESIGNS[id]?.name ?? id);
}

/**
 * Under the inspector, the road segment under the selected tile: its design, owner, peak flow
 * and toll, with the upgrade, toll and transfer forms one disclosure away. The engine decides
 * whether the player may change it, and the refusal shows under the map like any other.
 */
function RoadSegmentPanel(handle: Handle<{ view: WorldView; tile: Point | null; locale: Locale }>) {
	let attempt = 0;

	/** Fills the name field with the next unused name from the country's list for this kind. */
	function suggest(event: MouseEvent, segment: RoadSegment) {
		let { view } = handle.props;
		if (view.streetNames === null) return;
		let name = suggestStreetName(
			view.roads,
			view.streetNames,
			streetKindOf(segment.design),
			attempt++,
		);
		let field = (event.currentTarget as HTMLButtonElement).form?.elements.namedItem("name");
		if (name !== null && field instanceof HTMLInputElement) field.value = name;
	}

	return () => {
		let { view, tile, locale } = handle.props;
		let segment = tile === null ? undefined : segmentAt(view, tile);
		if (segment === undefined) return null;
		let { t, price, integer } = locale;
		let names = namesOf(view);
		let toll = segment.toll;
		let rows: Array<[string, string]> = [
			[t("road.design"), designName(locale, segment.design)],
			[t("road.owner"), accountName(locale, names, segment.owner)],
			[t("road.flow"), t("road.flowValue", { flow: integer(segment.flow) })],
			[t("road.load"), t("road.loadValue", { share: locale.percent(roadLoad(segment)) })],
			[
				t("road.toll"),
				toll === undefined
					? t("road.noToll")
					: t("road.tollValue", {
							car: price(toUnits(toll.car)),
							truck: price(toUnits(toll.truck)),
						}),
			],
		];
		let others = Object.values(view.governments).filter(
			(government) => government.id !== segment.owner,
		);
		let fieldRow = css({ display: "flex", gap: "0.5rem", alignItems: "end", flexWrap: "wrap" });
		return (
			<section mix={css({ display: "grid", gap: "0.25rem" })}>
				<h3 mix={css({ fontSize: "0.8125rem", margin: "0" })}>
					{streetTitle(locale, segment) ?? t("road.title")}
				</h3>
				<Facts facts={rows} />
				<Disclosure>
					<Disclosure.Trigger>{t("road.change")}</Disclosure.Trigger>
					<Disclosure.Panel>
						<form mix={css({ display: "grid", gap: "0.75rem", paddingBlock: "0.5rem" })}>
							<input type="hidden" name="segment" value={segment.id} />
							<input
								type="hidden"
								name="segments"
								value={streetStretch(view.roads, segment.id).join(",")}
							/>
							<div mix={fieldRow}>
								<Label>
									{t("road.streetName")}
									<Input
										name="name"
										aria-label={t("road.streetName")}
										maxLength={STREET_NAME_LENGTH}
										defaultValue={segment.name ?? ""}
										placeholder={t("road.streetNameNone")}
									/>
								</Label>
								{view.streetNames === null ? null : (
									<Button
										type="button"
										size="sm"
										variant="ghost"
										data-suggest-name=""
										mix={on("click", (event) => suggest(event, segment))}
									>
										{t("road.suggestName")}
									</Button>
								)}
								<Button type="submit" size="sm" name="intent" value="name-street">
									{t("road.rename")}
								</Button>
								<Button type="submit" size="sm" variant="ghost" name="intent" value="pick-blocks">
									{t("road.pickBlocks")}
								</Button>
							</div>
							<div mix={fieldRow}>
								<Select name="design" aria-label={t("road.design")}>
									{Object.keys(ROAD_DESIGNS)
										.filter((id) => id !== segment.design)
										.map((id) => (
											<Select.Option key={id} value={id}>
												{designName(locale, id)}
											</Select.Option>
										))}
								</Select>
								<Button type="submit" size="sm" name="intent" value="upgrade">
									{t("road.upgrade")}
								</Button>
							</div>
							<div mix={fieldRow}>
								<Label>
									{t("road.car")}
									<NumberField.Group mix={css({ inlineSize: "6rem" })}>
										<NumberField.Input
											name="car"
											min={0}
											step="any"
											defaultValue={toll === undefined ? 0 : toUnits(toll.car)}
										/>
									</NumberField.Group>
								</Label>
								<Label>
									{t("road.truck")}
									<NumberField.Group mix={css({ inlineSize: "6rem" })}>
										<NumberField.Input
											name="truck"
											min={0}
											step="any"
											defaultValue={toll === undefined ? 0 : toUnits(toll.truck)}
										/>
									</NumberField.Group>
								</Label>
								<Button type="submit" size="sm" name="intent" value="toll">
									{t("road.setToll")}
								</Button>
								{toll === undefined ? null : (
									<Button type="submit" size="sm" variant="ghost" name="intent" value="clear-toll">
										{t("road.clearToll")}
									</Button>
								)}
							</div>
							{others.length === 0 ? null : (
								<div mix={fieldRow}>
									<Select name="to" aria-label={t("road.transferTo")}>
										{others.map((government) => (
											<Select.Option key={government.id} value={government.id}>
												{accountName(locale, names, government.id)}
											</Select.Option>
										))}
									</Select>
									<Button type="submit" size="sm" variant="ghost" name="intent" value="transfer">
										{t("road.transfer")}
									</Button>
								</div>
							)}
						</form>
					</Disclosure.Panel>
				</Disclosure>
			</section>
		);
	};
}

/**
 * Under the inspector, the lot under the selected tile: its use, who holds it and on what
 * terms, as the engine's land owner recorded them. Nothing on land never parcelled out.
 */
function Lot(handle: Handle<{ view: WorldView; tile: Point | null; locale: Locale }>) {
	return () => {
		let { view, tile, locale } = handle.props;
		let parcel = tile === null ? undefined : parcelAt(view, tile);
		if (parcel === undefined) return null;
		let { t, money } = locale;
		let { lease } = parcel;
		let rows: Array<[string, string]> = [
			[t("lot.use"), t(`zoneNames.${parcel.use}`)],
			[t("inspector.area"), areaLine(locale, view, parcel)],
		];
		if (lease === null) rows.push([t("lot.holder"), t("lot.withCity")]);
		else {
			rows.push(
				[t("lot.holder"), accountName(locale, namesOf(view), lease.holder)],
				[
					t("lot.term"),
					lease.expiresAt === null
						? t("lot.freehold")
						: t("lot.until", {
								start: locale.month(lease.startsAt),
								end: locale.month(lease.expiresAt),
							}),
				],
				[t("lot.premium"), money(toUnits(lease.premium))],
			);
			if (lease.instalment > 0) {
				rows.push([
					t("lot.instalment"),
					t("lot.perMonth", { amount: money(toUnits(lease.instalment)) }),
				]);
			}
		}
		return (
			<section mix={css({ display: "grid", gap: "0.25rem" })}>
				<h3
					mix={css({
						margin: "0.5rem 0 0",
						fontFamily: DISPLAY_FONT,
						fontSize: "0.75rem",
						fontWeight: "900",
						letterSpacing: "0.06em",
						textTransform: "uppercase",
						color: "var(--hud-muted)",
					})}
				>
					{t("lot.title")}
				</h3>
				<Facts facts={rows} />
			</section>
		);
	};
}

/**
 * Under the inspector, who runs the selected school or clinic, with a button to contract it out
 * or bring it back in house when the player's government regulates it.
 */
function Operator(handle: Handle<{ view: WorldView; tile: Point | null; locale: Locale }>) {
	return () => {
		let { view, tile, locale } = handle.props;
		let building = tile === null ? undefined : buildingAt(view, tile);
		if (building === undefined) return null;
		let id = building.id;
		let provider = Object.values(view.providers).find((entry) => entry.buildings.includes(id));
		if (provider === undefined) return null;
		let next = provider.operator === "public" ? "private" : "public";
		return (
			<form mix={css({ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" })}>
				<span mix={css({ fontSize: "0.8125rem" })}>
					{locale.t(provider.operator === "public" ? "provider.public" : "provider.private")}
				</span>
				{provider.regulator === view.player ? (
					<>
						<input type="hidden" name="provider" value={provider.id} />
						<input type="hidden" name="operator" value={next} />
						<Button type="submit" size="sm" variant="ghost">
							{locale.t(next === "private" ? "provider.contractOut" : "provider.bringIn")}
						</Button>
					</>
				) : null}
			</form>
		);
	};
}

/**
 * Under the inspector, why the selected building holds or employs fewer people than it could,
 * each reason with what to do about it; nothing for a building with every need met.
 */
function HeldBack(handle: Handle<{ view: WorldView; tile: Point | null; locale: Locale }>) {
	return () => {
		let { view, tile, locale } = handle.props;
		let building = tile === null ? undefined : buildingAt(view, tile);
		if (building === undefined) return null;
		let { reasons } = capacityOf(locale, building, view.stats);
		if (reasons.length === 0) return null;
		return (
			<Callout kind="warning">
				<Callout.Title>{locale.t("inspector.belowCapacity")}</Callout.Title>
				{reasons.map((reason) => (
					<p key={reason}>{reason}</p>
				))}
			</Callout>
		);
	};
}

/**
 * Why the city is as it is: one line per topic from the engine, each opening onto every
 * sentence the engine wrote about it and the figures behind them.
 */
/** How many of the latest decisions the history list shows, newest first. */
const DECISIONS_SHOWN = 5;

/**
 * The latest decisions simulated governments took on their own, newest first, each with the
 * month it happened. Nothing until one happens, so sandbox games never show it.
 */
function Decisions(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { view, locale } = handle.props;
		if (view.decisions.length === 0) return null;
		let latest = view.decisions.slice(-DECISIONS_SHOWN).reverse();
		return (
			<section mix={css({ display: "grid", gap: "0.375rem" })}>
				<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>{locale.t("decisions.title")}</h2>
				<ol
					mix={css({
						display: "grid",
						gap: "0.375rem",
						margin: "0",
						paddingInlineStart: "0",
						listStyle: "none",
					})}
				>
					{latest.map((decision) => (
						<li
							key={`${decision.at}-${decision.government}-${decision.rule}`}
							mix={css({ fontSize: "0.8125rem" })}
						>
							<span mix={css({ opacity: "0.7" })}>{locale.month(decision.at)}</span> ·{" "}
							{decisionText(locale, namesOf(view), decision)}
						</li>
					))}
				</ol>
			</section>
		);
	};
}

/**
 * The city's months as small trend lines, each beside its latest reading in words. A utility
 * draws its supply in grey behind its use, on one scale, and turns red in a month of shortage.
 */
function Trends(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => (
		<section mix={css({ display: "grid", gap: "0.5rem" })}>
			<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>
				{handle.props.locale.t("trends.title")}
			</h2>
			{trends(handle.props.locale, handle.props.view.history).map((trend) => (
				<div key={trend.id} mix={css({ display: "grid", gap: "0.125rem" })}>
					<div
						mix={css({
							display: "flex",
							justifyContent: "space-between",
							gap: "0.5rem",
							fontSize: "0.8125rem",
						})}
					>
						<span>{trend.label}</span>
						<span mix={css({ opacity: "0.8" })}>{trend.latest}</span>
					</div>
					{trend.detail === undefined ? null : (
						<span data-trend-detail mix={css({ fontSize: "0.75rem", opacity: "0.7" })}>
							{trend.detail}
						</span>
					)}
					{trend.values.length === 0 ? null : (
						<div mix={css({ position: "relative" })}>
							{trend.supply === null ? null : (
								<Sparkline
									values={trend.supply}
									domain={trend.domain ?? undefined}
									label={handle.props.locale.t("trends.supply", { label: trend.label })}
									tone="neutral"
									dot={false}
								/>
							)}
							<Sparkline
								values={trend.values}
								domain={trend.domain ?? undefined}
								label={trend.label}
								tone={trend.short ? "danger" : "brand"}
								mix={trend.supply === null ? undefined : css({ position: "absolute", inset: "0" })}
							/>
						</div>
					)}
				</div>
			))}
		</section>
	);
}

/**
 * The height key over the map: the tint's ramp from the lowest to the highest land, marked in
 * metres, with the contour spacing, so the colours read as real heights.
 */
function Legend(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { locale } = handle.props;
		let ground = groundOf(handle.props.view);
		let stops = legendStops(ground.range);
		let gradient = stops
			.map(
				(stop, index) =>
					`${cssColor(stop.color)} ${(index / Math.max(1, stops.length - 1)) * 100}%`,
			)
			.join(", ");
		return (
			<details
				mix={[
					hudSurface(),
					css({
						borderRadius: "14px",
						fontSize: "0.75rem",
						"& > summary": {
							padding: "0.375rem 0.75rem",
							cursor: "pointer",
							fontWeight: "800",
							listStyle: "none",
						},
						"&[open] > summary": { paddingBlockEnd: "0" },
					}),
				]}
			>
				<summary>{locale.t("legend.title")}</summary>
				<figure
					aria-label={locale.t("legend.label")}
					mix={css({
						margin: "0",
						padding: "0.5rem 0.625rem",
						display: "grid",
						gap: "0.25rem",
						inlineSize: "14rem",
					})}
				>
					<figcaption>{locale.t("legend.title")}</figcaption>
					<div
						mix={css({ blockSize: "0.625rem", borderRadius: "0.25rem" })}
						style={{ background: `linear-gradient(to right, ${gradient})` }}
					/>
					<div mix={css({ display: "flex", justifyContent: "space-between" })}>
						{stops.map((stop) => (
							<span key={stop.meters}>{stop.meters}</span>
						))}
					</div>
					<span>
						{ground.interval === null
							? locale.t("legend.flat")
							: locale.t("legend.contours", { interval: ground.interval })}
					</span>
				</figure>
			</details>
		);
	};
}

/** The governments and accounts a message names by id, from the mirrored city when there is one. */
function namesOf(view: WorldView | null): Names {
	return { governments: view?.governments ?? {}, accounts: view?.accounts ?? {} };
}

/**
 * The line under the map for a previewed command: its cost when the engine accepts it, and
 * what to do about it when the engine refuses it.
 */
/**
 * The preview's line for a placement no line of the city reaches: that it stands apart and what
 * joining it takes, after the price the preview already named.
 */
/** The grid contract that waits for regional interconnection, which an agreement opens early. */
const LARGE_CONTRACT = "gridContractLarge";

/** Whether the worker's message answers with sewer or well offers, or a dredge's outlook. */
function isOffers(
	message: WorkerMessage,
): message is Extract<WorkerMessage, { type: "sewerage" | "wells" | "dredge-outlook" }> {
	return (
		message.type === "sewerage" || message.type === "wells" || message.type === "dredge-outlook"
	);
}

/** A panel floating at the top centre of the map, above the tools that open it. */
function topPanel() {
	return [
		hudSurface(),
		css({
			position: "absolute",
			insetBlockStart: HUD_INSET,
			insetInlineStart: "50%",
			transform: "translateX(-50%)",
			padding: HUD_INSET,
			borderRadius: "14px",
			zIndex: "4",
		}),
	];
}

/** What the notice says after the ground is raised, lowered or flattened. */
const SHAPED_SUMMARIES = {
	raise: "summary.raised",
	lower: "summary.lowered",
	flatten: "summary.flattened",
} as const;

/** What the notice says after each bus line command. */
const BUS_SUMMARIES: Partial<
	Record<Command["type"], "summary.busCreated" | "summary.busEdited" | "summary.busRemoved">
> = {
	"create-bus-line": "summary.busCreated",
	"edit-bus-line": "summary.busEdited",
	"remove-bus-line": "summary.busRemoved",
};

/** The commands that end the bus tool's drawing once the engine accepts them. */
const BUS_LINE_COMMANDS: ReadonlySet<Command["type"]> = new Set<Command["type"]>([
	"create-bus-line",
	"edit-bus-line",
	"remove-bus-line",
]);

/** Tiles from a click within which the bus line tool finds the junction the player meant. */
const BUS_JUNCTION_REACH = 4;

/** The tools that place a reception station, which deliver only what a bulk-water agreement buys. */
const RECEPTION_TOOLS: ReadonlySet<Tool> = new Set<Tool>([
	"build:aqueductStation",
	"build:aqueductStationLarge",
]);

/** The trunk main a reception station brings with it, added to the preview's line. */
function trunkHint(locale: Locale, hint: Notice | null, trunk: TrunkMain): Notice {
	return {
		ok: hint?.ok ?? true,
		text: () =>
			[
				hint?.text(),
				locale.t("water.trunk", {
					length: (trunk.length / 1000).toLocaleString(locale.tag, { maximumFractionDigits: 1 }),
					cost: locale.money(toUnits(trunk.cost)),
				}),
			]
				.filter((part) => part !== undefined && part !== "")
				.join(" · "),
	};
}

function apartHint(locale: Locale, hint: Notice | null, offer: ConnectionOffer): Notice {
	return {
		ok: true,
		text: () =>
			[hint?.text(), locale.t("connection.apart"), connectionLine(locale, offer)]
				.filter((part) => part !== undefined && part !== "")
				.join(" · "),
	};
}

function previewHint(
	locale: Locale,
	command: Command,
	cost: number,
	error: { code?: string; reason: Message } | undefined,
	names: Names,
	rightOfWay = 0,
): Notice | null {
	if (error?.code === "outside-limits") {
		return {
			ok: false,
			text: () => locale.t("land.whereToBuy", { reason: say(locale, names, error.reason) }),
		};
	}
	if (error !== undefined) return { ok: false, text: () => say(locale, names, error.reason) };
	if (command.type === "shape-ground") {
		let { area, mode } = command;
		return {
			ok: true,
			text: () =>
				locale.t("shape.preview", {
					verb: locale.t(`shape.${mode}`),
					width: area.width,
					height: area.height,
					cost: signedMoney(locale, cost),
				}),
		};
	}
	if (cost <= 0) return null;
	if (rightOfWay > 0) {
		return {
			ok: true,
			text: () =>
				locale.t("notice.costWithRightOfWay", {
					cost: signedMoney(locale, cost),
					rightOfWay: locale.money(rightOfWay),
				}),
		};
	}
	return { ok: true, text: () => locale.t("notice.cost", { cost: signedMoney(locale, cost) }) };
}

/** An amount of money in the locale's format, with a minus sign when negative. */
function signedMoney(locale: Locale, value: number): string {
	return `${value < 0 ? "−" : ""}${locale.money(Math.abs(value))}`;
}

/** The city's indicators, in the order a mayor reads them. */
/** The care bill lines, in the order money moves: charged, who paid, then what was left over. */
const CARE_BILL_LINES: ReadonlyArray<keyof CareClaims> = [
	"charged",
	"privatePays",
	"publicPays",
	"paidNow",
	"advanced",
	"unpaid",
	"repaid",
	"writtenOff",
	"owed",
];

/**
 * Last month's care bills and how they were paid, one disclosure away, from the engine's claims.
 * Lines with no money are left out, and the whole breakdown waits until a clinic charges anything.
 */
function CareBills(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { view, locale } = handle.props;
		let claims = view.stats.healthcare.claims;
		if (claims === undefined || (claims.charged <= 0 && claims.owed <= 0)) return null;
		return (
			<Disclosure>
				<Disclosure.Trigger>{locale.t("careBills.title")}</Disclosure.Trigger>
				<Disclosure.Panel>
					<Facts
						facts={CARE_BILL_LINES.filter((line) => claims[line] > 0).map(
							(line) =>
								[locale.t(`careBills.${line}`), locale.money(toUnits(claims[line]))] as const,
						)}
					/>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/** The river's flow this month and what intakes may take of it, once the map has a river. */
function riverRow(locale: Locale, view: WorldView): FactRows {
	if (view.river.flow <= 0) return [];
	return [
		[
			locale.t("city.river"),
			locale.t("city.riverValue", {
				flow: locale.integer(view.river.flow),
				allowance: locale.integer(view.river.allowance),
			}),
		],
	];
}

/**
 * Pupils without a school and patients without care, split the way the engine counts them: no
 * school or clinic within reach, or every reachable one full. Nothing while everyone is served.
 */
function shortfalls(locale: Locale, view: WorldView): FactRows {
	let { t, integer } = locale;
	let rows: Array<[string, string]> = [];
	let services: Array<[string, ServiceShortfall | undefined]> = [
		["education", view.stats.education.unmet],
		["healthcare", view.stats.healthcare.unmet],
	];
	for (let [service, unmet] of services) {
		if (unmet === undefined || unmet.unreached + unmet.full <= 0) continue;
		let reasons: string[] = [];
		if (unmet.unreached > 0) reasons.push(t("city.unreached", { count: integer(unmet.unreached) }));
		if (unmet.full > 0) reasons.push(t("city.full", { count: integer(unmet.full) }));
		rows.push([t(`city.unmet.${service}` as "city.unmet.education"), reasons.join(", ")]);
	}
	return rows;
}

/** The City window's sections, in the order it lists them; one is open at a time. */
type CityTab = "money" | "people" | "zones" | "services" | "networks" | "nature";

/**
 * The City window: its figures in sections that open one at a time,
 * money first. Sections with nothing to show yet are left out; the open one stays open while the
 * window does, as the month's figures change under it.
 */
function CityWindow(handle: Handle<{ view: WorldView; locale: Locale }>) {
	let open: CityTab | null = "money";

	/** Keeps `open` in step with the player's clicks; opening one section closes the others. */
	function toggled(tab: CityTab, event: Event) {
		let details = event.currentTarget as HTMLDetailsElement;
		if (details.open) open = tab;
		else if (open === tab) open = null;
	}

	return () => {
		let { view, locale } = handle.props;
		let { stats, diagnostics } = view;
		let { integer: count, percent, t } = locale;
		let treasury = treasuryFigures(locale, view.ledger.previous[view.treasury] ?? {});
		let economy = economyFacts(locale, namesOf(view), diagnostics);
		let moves = moveFacts(locale, diagnostics);
		let work = workFacts(locale, diagnostics, view.stats.wageLevel);
		let zones = zoneFacts(locale, diagnostics);
		let hasBook = treasury.incoming.length + treasury.outgoing.length > 0;
		let sections: Array<{ tab: CityTab; shown: boolean; body: RemixNode }> = [
			{
				tab: "money",
				shown: hasBook || economy.length > 0,
				body: (
					<>
						{hasBook ? (
							<>
								<Subhead>{t("city.groups.treasury")}</Subhead>
								<Total
									label={t("figures.cameIn")}
									value={`+${locale.money(treasury.totals.in)}`}
									tone="in"
								/>
								<Facts facts={treasury.incoming} />
								<Total
									label={t("figures.wentOut")}
									value={`−${locale.money(treasury.totals.out)}`}
									tone="out"
								/>
								<Facts facts={treasury.outgoing} />
								<Total
									label={t("figures.net")}
									value={signedMoney(locale, treasury.totals.net)}
									tone={iife(() => {
										if (treasury.totals.net > 0) return "in";
										if (treasury.totals.net < 0) return "out";
										return "flat";
									})}
								/>
							</>
						) : null}
						{economy.length === 0 ? null : (
							<details data-economy>
								<summary mix={css({ cursor: "pointer", fontWeight: "700" })}>
									{t("city.groups.economy")}
								</summary>
								<Facts facts={economy} />
							</details>
						)}
					</>
				),
			},
			{
				tab: "people",
				shown: true,
				body: (
					<>
						<Facts
							facts={[
								[
									t("city.housing"),
									t("city.housingValue", { count: count(stats.housingCapacity) }),
								],
								...rentFacts(locale, stats.housing, view.settings.vacancyRents),
								[
									t("city.jobs"),
									t("city.jobsValue", { jobs: count(stats.jobs), filled: count(stats.employed) }),
								],
								[t("city.commuters"), count(stats.commuters)],
								[t("city.unemployed"), count(stats.unemployed)],
							]}
						/>
						{work.length === 0 ? null : (
							<>
								<Subhead>{t("work.heading")}</Subhead>
								<Facts facts={work} />
							</>
						)}
						{moves.length === 0 ? null : (
							<>
								<Subhead>{t("city.groups.moves")}</Subhead>
								<Facts facts={moves} />
							</>
						)}
					</>
				),
			},
			{ tab: "zones", shown: zones.length > 0, body: <Facts facts={zones} /> },
			{
				tab: "services",
				shown: true,
				body: (
					<>
						<Facts
							facts={[
								[
									t("city.education"),
									t("city.educationValue", {
										enrolled: count(stats.education.enrolled),
										students: count(stats.education.students),
										seats: count(stats.education.capacity),
									}),
								],
								[
									t("city.healthcare"),
									t("city.healthcareValue", {
										treated: count(stats.healthcare.treated),
										demand: count(stats.healthcare.demand),
										capacity: count(stats.healthcare.capacity),
									}),
								],
								...shortfalls(locale, view),
							]}
						/>
						<CareBills view={view} locale={locale} />
					</>
				),
			},
			{
				tab: "networks",
				shown: true,
				body: (
					<>
						<Facts
							facts={[
								[
									t("city.electricity"),
									t("city.electricityValue", {
										demand: count(stats.electricity.demand),
										supply: count(stats.electricity.supply),
										share: percent(stats.electricity.satisfaction),
									}),
								],
								[
									t("city.water"),
									t("city.waterValue", {
										demand: count(stats.water.demand),
										supply: count(stats.water.supply),
										share: percent(stats.water.satisfaction),
									}),
								],
							]}
						/>
						<NetworkLoad diagnostics={diagnostics} locale={locale} />
					</>
				),
			},
			{
				tab: "nature",
				shown: true,
				body: (
					<Facts
						facts={[[t("city.weather"), weatherLine(locale, view)], ...riverRow(locale, view)]}
					/>
				),
			},
		];
		return (
			<div mix={css({ display: "grid", gap: "0.375rem" })}>
				{sections
					.filter((section) => section.shown)
					.map(({ tab, body }) => (
						<details
							key={tab}
							name="city-sections"
							data-city-section={tab}
							open={open === tab}
							mix={[
								css({
									borderBlockStart: "1px solid var(--hud-edge)",
									paddingBlockStart: "0.375rem",
								}),
								on("toggle", (event) => toggled(tab, event)),
							]}
						>
							<summary
								mix={css({
									cursor: "pointer",
									fontFamily: DISPLAY_FONT,
									fontSize: "0.8125rem",
									fontWeight: "900",
									letterSpacing: "0.04em",
									textTransform: "uppercase",
									color: "var(--hud-muted)",
									paddingBlock: "0.25rem",
								})}
							>
								{t(`city.groups.${tab}`)}
							</summary>
							<div mix={css({ display: "grid", gap: "0.375rem", paddingBlockStart: "0.25rem" })}>
								{body}
							</div>
						</details>
					))}
			</div>
		);
	};
}

/** A small heading inside a City window section. */
function Subhead(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<h4 mix={css({ margin: "0.25rem 0 0", fontSize: "0.75rem", fontWeight: "800" })}>
			{handle.props.children}
		</h4>
	);
}

/**
 * This month's weather against the climate's normal for the month: the mean temperature, the
 * rain so far as a share of the usual, and the sunshine, read from the engine's draw.
 */
function weatherLine(locale: Locale, view: WorldView): string {
	let { weather } = view;
	let normal = view.normals[weather.month];
	let rain =
		normal === undefined || normal.rainfall === 0 ? null : weather.rainfall / normal.rainfall;
	return locale.t("city.weatherValue", {
		temperature: locale.integer(weather.temperature),
		rainfall: locale.integer(weather.rainfall),
		normal: rain === null ? "—" : locale.percent(rain),
		sun: weather.irradiance.toLocaleString(locale.tag, { maximumFractionDigits: 1 }),
	});
}

/**
 * The last day of every month in the year `time` falls in, as the bar writes dates: the widest
 * date the bar shows that year is among them, so the date chip keeps one width all year.
 */
function datesOfYear(locale: Locale, time: number): Array<string> {
	let start = Math.floor(time / YEAR) * YEAR;
	return Array.from({ length: 12 }, (_, month) => locale.day(start + month * MONTH + 29 * DAY));
}

/** A short past-tense account of an accepted command. */
function summarize(locale: Locale, command: Command): string {
	let { t } = locale;
	let bus = BUS_SUMMARIES[command.type];
	if (bus !== undefined) return t(bus);
	if (command.type === "build-road") return t("summary.road");
	if (command.type === "name-street") {
		return command.name === ""
			? t("summary.streetNumbered")
			: t("summary.streetNamed", { name: command.name });
	}
	if (command.type === "zone") {
		let { width, height } = command.area;
		return command.zone === "none"
			? t("summary.dezoned", { width, height })
			: t("summary.zoned", { width, height, zone: t(`zoneNames.${command.zone}`) });
	}
	if (command.type === "demolish") return t("summary.demolished");
	if (command.type === "build-reservoir") return t("summary.reservoir");
	if (command.type === "dredge-river") return t("summary.dredge");
	if (command.type === "buy-land") return t("summary.boughtLand");
	if (command.type === "upgrade-building") {
		return t("summary.upgrading", { building: buildingName(locale, command.to) });
	}
	if (command.type === "shape-ground") {
		let { width, height } = command.area;
		if (command.mode === "level") {
			return t("summary.leveled", { width, height, elevation: command.elevation ?? 0 });
		}
		return t(SHAPED_SUMMARIES[command.mode], { width, height });
	}
	if (command.type === "place-building") {
		return t("summary.placed", { building: buildingName(locale, command.building) });
	}
	if (command.type === "respond-agreement" && command.site !== undefined) {
		return t("firmRequest.accepted");
	}
	if (command.type === "borrow")
		return t("summary.borrowed", { amount: locale.money(command.amount) });
	if (command.type === "repay")
		return t("summary.repaid", { amount: locale.money(command.amount) });
	if (command.type === "enact-policy")
		return t("summary.enacted", { policy: policyName(locale, command.policy) });
	if (command.type === "repeal-policy") {
		return t("summary.repealed", { mechanism: mechanismName(locale, command.key) });
	}
	return t("summary.done");
}
