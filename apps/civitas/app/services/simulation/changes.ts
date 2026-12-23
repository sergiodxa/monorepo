/**
 * The incremental changes the engine reports after each command and tick. A consumer keeps a
 * read-only mirror of the world by applying them in order to the snapshot it started from,
 * which is how a renderer in another thread follows the simulation without owning it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Agreement } from "./agreements";
import type { Weather } from "./climate";
import type { Loan } from "./debt";
import type { Diagnostics } from "./diagnostics";
import type { FloodRecord } from "./flood";
import type { Decision, FiscalState } from "./governance";
import type { Aquifer, RiverMonth } from "./hydrology";
import type { Parcel } from "./land";
import type { Bill, Chamber } from "./legislature";
import type { Neighbourhood, NeighbourhoodEvent, NeighbourhoodLabels } from "./neighbourhoods";
import type { Opinion } from "./opinion";
import type { AggregateCity } from "./region";
import type { BreakdownAlert } from "./reliability";
import type { Deposit } from "./resources";
import type { DredgeUnderWay } from "./river-quality";
import type { RoadNode, RoadSegment } from "./road-graph";
import type { GameSettings } from "./settings";
import type {
	Account,
	Building,
	BusLine,
	CorridorAdvice,
	Government,
	LayerName,
	Ledger,
	MonthlyRecord,
	Provider,
	Stats,
} from "./types";
import type { UtilityNetwork, UtilityNode, UtilitySegment } from "./utility-networks";

/** One system's new diagnostics record, keyed by the system that wrote it. */
export type DiagnosticsChange = {
	[Key in keyof Diagnostics]: { type: "diagnostics"; key: Key; value: Diagnostics[Key] };
}[keyof Diagnostics];

/** One tile whose value changed in a layer. */
export interface TileChange {
	x: number;
	y: number;
	value: number;
}

/** A change to the world, small enough to post between threads every frame. */
export type WorldChange =
	| { type: "time"; time: number }
	| { type: "building"; building: Building }
	| { type: "building-removed"; id: string }
	/** A road segment created or changed, by an edit, an upgrade, a toll or a transfer. */
	| { type: "road-segment"; segment: RoadSegment }
	| { type: "road-segment-removed"; id: string }
	/** A bus line drawn or changed, or its month's riders and costs updated. */
	| { type: "transit-line"; line: BusLine }
	| { type: "transit-line-removed"; id: string }
	/** The line the transport advisor proposes, opened as a draft; null once served or dismissed. */
	| { type: "transit-corridor"; corridor: CorridorAdvice | null }
	| { type: "road-node"; node: RoadNode }
	| { type: "road-node-removed"; id: string }
	/** A utility segment created or changed; its network names which lines it belongs to. */
	| { type: "utility-segment"; network: UtilityNetwork; segment: UtilitySegment }
	| { type: "utility-segment-removed"; network: UtilityNetwork; id: string }
	| { type: "utility-node"; network: UtilityNetwork; node: UtilityNode }
	| { type: "utility-node-removed"; network: UtilityNetwork; id: string }
	| { type: "tiles"; layer: LayerName; tiles: TileChange[] }
	| { type: "stats"; stats: Stats }
	| { type: "account"; account: Account }
	| { type: "government"; government: Government }
	| { type: "ledger"; ledger: Ledger }
	| { type: "history"; record: MonthlyRecord }
	| { type: "weather"; weather: Weather }
	| { type: "groundwater"; aquifers: Aquifer[]; river: RiverMonth }
	| { type: "deposits"; deposits: Deposit[] }
	| { type: "flood"; record: FloodRecord }
	| { type: "neighbourhood"; event: NeighbourhoodEvent; neighbourhood: Neighbourhood }
	/** Where each live neighbourhood's name is drawn, sent at a month's start when one moved. */
	| { type: "neighbourhood-labels"; labels: NeighbourhoodLabels }
	/** The block green's map tile indexes, sent at a month's start when it changed. */
	| { type: "block-green"; tiles: number[] }
	| { type: "loan"; loan: Loan }
	| { type: "loan-repaid"; id: string }
	| { type: "decision"; decision: Decision }
	| { type: "fiscal"; government: string; fiscal: FiscalState }
	| { type: "aggregate"; aggregate: AggregateCity }
	| { type: "agreement"; agreement: Agreement }
	| { type: "opinion"; government: string; opinion: Opinion }
	| { type: "bill"; bill: Bill }
	| { type: "bill-removed"; id: string }
	| { type: "chamber"; chamber: Chamber }
	/** A school or clinic provider was founded or changed operator. */
	| { type: "provider"; provider: Provider }
	| { type: "provider-removed"; id: string }
	/** A parcel was leased, renewed or returned to the government. */
	| { type: "parcel"; parcel: Parcel }
	| { type: "parcel-removed"; id: string }
	| { type: "breakdown"; alert: BreakdownAlert }
	| { type: "debt-revenue"; government: string; revenue: number[] }
	| { type: "settings"; settings: GameSettings }
	/** The river's dredges under way, sent whole when one is ordered or done. */
	| { type: "river-dredging"; dredges: DredgeUnderWay[] }
	/**
	 * Every retaining wall, sent whole when one is built or taken down: by tile as `y × width + x`,
	 * a mask of the sides it stands on, north 1, east 2, south 4, west 8.
	 */
	| { type: "walls"; walls: Record<string, number> }
	| DiagnosticsChange;

/**
 * Collects changes between two flushes. Repeated updates to one building or account keep only
 * the latest copy, and tile changes are grouped per layer, so a busy tick stays one message.
 */
export class ChangeLog {
	/** Whether changes are kept; a headless run turns it off, since nothing reads them. */
	enabled = true;
	#entries: WorldChange[] = [];
	#tiles = new Map<LayerName, TileChange[]>();
	#buildings = new Map<string, number>();
	#accounts = new Map<string, number>();
	#diagnostics = new Map<string, number>();

	/** Records a change, replacing an earlier copy of the same building, account or record. */
	push(change: WorldChange) {
		if (!this.enabled) return;
		if (change.type === "tiles") {
			let tiles = this.#tiles.get(change.layer);
			if (tiles === undefined) this.#tiles.set(change.layer, [...change.tiles]);
			else tiles.push(...change.tiles);
			return;
		}
		if (change.type === "building")
			return this.#replace(this.#buildings, change.building.id, change);
		if (change.type === "account") return this.#replace(this.#accounts, change.account.id, change);
		if (change.type === "diagnostics") return this.#replace(this.#diagnostics, change.key, change);
		if (change.type === "building-removed") this.#buildings.delete(change.id);
		this.#entries.push(change);
	}

	/** The changes since the last flush, tile changes first, and an empty log afterwards. */
	flush(): WorldChange[] {
		let changes: WorldChange[] = [];
		for (let [layer, tiles] of this.#tiles) changes.push({ type: "tiles", layer, tiles });
		changes.push(...this.#entries);
		this.#entries = [];
		this.#tiles.clear();
		this.#buildings.clear();
		this.#accounts.clear();
		this.#diagnostics.clear();
		return changes;
	}

	#replace(index: Map<string, number>, id: string, change: WorldChange) {
		let at = index.get(id);
		if (at !== undefined) {
			this.#entries[at] = change;
			return;
		}
		index.set(id, this.#entries.length);
		this.#entries.push(change);
	}
}
