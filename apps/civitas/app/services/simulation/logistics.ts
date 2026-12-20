/**
 * Goods at aggregate level: tonnes a zone ships or receives, routed through the market endpoint
 * that delivers them cheapest while it has capacity, priced by a market that pays less the more
 * the city sells, with a queue where a port runs out of berths.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { compareIds } from "./graph";

/** Tonnes one truck carries, which turns goods into truck trips on the roads. */
export const TRUCK_PAYLOAD_TONNES = 20;

/** Road space one truck takes, in passenger-car units. */
export const TRUCK_PCU = 2.5;

/**
 * How strongly the export price falls once the city sells more than the market's reference
 * volume: at 2, doubling sales lowers the price by about 29%. Expansion stops where the price no
 * longer covers costs.
 */
export const EXPORT_PRICE_ELASTICITY = 2;

/** Whether goods leave the city or arrive in it. */
export type FreightDirection = "export" | "import";

/** Where goods meet the world outside: the highway entry, a port's quay, a rail terminal. */
export interface MarketEndpoint {
	/** "me-<n>". */
	id: string;
	/** The travel zone it enters through. */
	zone: string;
	/** Currency units the market pays per tonne sold and charges per tonne bought. */
	sell: number;
	buy: number;
	/** Currency units per tonne to carry goods between the endpoint and the market beyond it. */
	linehaul: number;
	/** Currency units per tonne the endpoint's operator charges, such as port charges. */
	handling: number;
	/** Tonnes a day it handles in each direction. */
	capacity: number;
}

/** Tonnes a day one zone ships or receives. */
export interface Shipment {
	zone: string;
	direction: FreightDirection;
	tonnes: number;
}

/** Tonnes a day sent from one zone through one endpoint, and what each tonne nets or costs. */
export interface Route {
	zone: string;
	endpoint: string;
	direction: FreightDirection;
	tonnes: number;
	/** For exports, what a tonne earns after carriage; for imports, what it costs delivered. */
	perTonne: number;
}

/** Every shipment's routes, and what no endpoint had room for. */
export interface Routing {
	routes: Route[];
	unrouted: Shipment[];
	/** Tonnes a day each endpoint handles in each direction. */
	used: Map<string, { export: number; import: number }>;
}

/**
 * What a tonne nets at the city's gate through `endpoint` (exports), or costs there (imports),
 * after the road leg from the zone.
 *
 * @param roadLeg Currency units per tonne to truck it between the zone and the endpoint.
 */
export function perTonne(
	endpoint: MarketEndpoint,
	direction: FreightDirection,
	roadLeg: number,
): number {
	let carriage = endpoint.linehaul + endpoint.handling + roadLeg;
	return direction === "export" ? endpoint.sell - carriage : endpoint.buy + carriage;
}

/**
 * Routes each shipment, in the order given, through the endpoints from the best price to the
 * worst, filling each up to its capacity before the next. Equal prices go to the lower endpoint
 * id. Tonnes no endpoint can take are left unrouted.
 *
 * @param roadLeg Currency units per tonne between a zone and an endpoint; Infinity is unreachable.
 */
export function routeGoods(
	shipments: ReadonlyArray<Shipment>,
	endpoints: ReadonlyArray<MarketEndpoint>,
	roadLeg: (zone: string, endpoint: MarketEndpoint) => number,
): Routing {
	let used = new Map<string, { export: number; import: number }>();
	for (let endpoint of endpoints) used.set(endpoint.id, { export: 0, import: 0 });
	let routes: Route[] = [];
	let unrouted: Shipment[] = [];
	for (let shipment of shipments) {
		if (shipment.tonnes <= 0) continue;
		let options = endpoints
			.map((endpoint) => ({ endpoint, leg: roadLeg(shipment.zone, endpoint) }))
			.filter((option) => Number.isFinite(option.leg))
			.map((option) => ({
				endpoint: option.endpoint,
				price: perTonne(option.endpoint, shipment.direction, option.leg),
			}))
			.sort((a, b) => {
				let better = shipment.direction === "export" ? b.price - a.price : a.price - b.price;
				return better !== 0 ? better : compareIds(a.endpoint.id, b.endpoint.id);
			});
		let left = shipment.tonnes;
		for (let option of options) {
			if (left <= 0) break;
			let load = used.get(option.endpoint.id);
			if (load === undefined) continue;
			let room = option.endpoint.capacity - load[shipment.direction];
			let tonnes = Math.min(left, room);
			if (tonnes <= 0) continue;
			load[shipment.direction] += tonnes;
			left -= tonnes;
			routes.push({
				zone: shipment.zone,
				endpoint: option.endpoint.id,
				direction: shipment.direction,
				tonnes,
				perTonne: option.price,
			});
		}
		if (left > 0) unrouted.push({ ...shipment, tonnes: left });
	}
	return { routes, unrouted, used };
}

/**
 * The export price once the city sells `sold` tonnes a day: the base price up to the market's
 * `reference` volume, then falling with constant elasticity, so each extra tonne earns less.
 */
export function exportPrice(
	base: number,
	sold: number,
	reference: number,
	elasticity = EXPORT_PRICE_ELASTICITY,
): number {
	if (reference <= 0 || sold <= reference) return base;
	return base * (sold / reference) ** (-1 / elasticity);
}

/**
 * A port's queue after a day: cargo waiting plus arrivals, less what its berths handle. The
 * queue is a stock in tonnes, saved from day to day.
 */
export function nextQueue(waiting: number, arrivals: number, capacity: number): number {
	return Math.max(0, waiting + arrivals - Math.max(0, capacity));
}

/** Days a tonne arriving now waits behind the queue; a port with no capacity never clears it. */
export function queueDays(waiting: number, capacity: number): number {
	if (waiting <= 0) return 0;
	return capacity > 0 ? waiting / capacity : Infinity;
}

/** Truck trips a day that carry `tonnes` a day, in passenger-car units for the assignment. */
export function truckPcu(tonnes: number): number {
	return (Math.max(0, tonnes) / TRUCK_PAYLOAD_TONNES) * TRUCK_PCU;
}
