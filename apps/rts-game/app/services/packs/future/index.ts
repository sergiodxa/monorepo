/**
 * The futuristic game: three resources, energy, shields and aircraft, with three factions further apart
 * from each other than the medieval ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackSource } from "~/app/services/engine/pack";

import { ENTITIES } from "./entities";
import { LOOKS } from "./looks";

/** The pack, plain data from end to end. */
export const FUTURE: PackSource = {
	id: "future",
	name: { en: "Red Frontier", es: "Frontera roja" },
	about: {
		en: "Reactors, tanks and aircraft on a distant world. Three resources, energy and shields.",
		es: "Reactores, tanques y naves en un mundo lejano. Tres recursos, energía y escudos.",
	},
	extensions: ["shield", "power", "heal"],
	theme: { accent: "#4fd0e0", panel: "#161d2b", ink: "#dcecf5" },
	resources: {
		biomass: { name: { en: "Biomass", es: "Biomasa" }, color: "#7cc65a", start: 200 },
		metal: { name: { en: "Metal", es: "Metal" }, color: "#a9b6c6", start: 300 },
		crystal: { name: { en: "Crystal", es: "Cristal" }, color: "#5fd2ea", start: 100 },
	},
	terrains: {
		sand: { open: ["ground"], buildable: true, colors: ["#a9603f", "#b66d4a", "#985336"] },
		dust: { open: ["ground"], buildable: true, colors: ["#8a5a4c", "#966657", "#7a4d41"] },
		rock: { open: ["ground"], buildable: false, colors: ["#6b5751", "#78635c", "#5c4a45"] },
		acid: { open: [], buildable: false, colors: ["#5d9a4a", "#6fb058", "#4e843e"], isLiquid: true },
	},
	map: {
		base: "sand",
		patches: [
			{ terrain: "dust", count: 16, radius: 4, clear: 0 },
			{ terrain: "rock", count: 8, radius: 3, clear: 11 },
			{ terrain: "acid", count: 5, radius: 3, clear: 14 },
		],
		near: [
			{ type: "fungus", count: 12, distance: 8, groups: 2 },
			{ type: "metal-vein", count: 6, distance: 8, groups: 2 },
			{ type: "crystals", count: 5, distance: 10, groups: 1 },
		],
		wild: [
			{ type: "fungus", count: 14, groups: 10 },
			{ type: "metal-vein", count: 6, groups: 9 },
			{ type: "crystals", count: 5, groups: 8 },
		],
	},
	rules: { population: 120 },
	start: [
		{ type: "command-center", count: 1 },
		{ type: "engineer", count: 5 },
		{ type: "speeder", count: 1 },
	],
	entities: ENTITIES,
	technologies: {
		"level-2": {
			name: { en: "Technology level 2", es: "Nivel tecnológico 2" },
			about: {
				en: "Opens tanks, aircraft and laboratories.",
				es: "Abre tanques, naves y laboratorios.",
			},
			cost: { biomass: 300, metal: 200 },
			time: 45,
			requires: ["quarters"],
			effects: [{ on: "#building", path: "health.max", multiply: 1.1 }],
		},
		"level-3": {
			name: { en: "Technology level 3", es: "Nivel tecnológico 3" },
			about: {
				en: "Opens artillery and the heaviest machines.",
				es: "Abre la artillería y las máquinas más pesadas.",
			},
			cost: { biomass: 450, metal: 350, crystal: 200 },
			time: 60,
			requires: ["level-2", "laboratory"],
			effects: [{ on: "#building", path: "health.max", multiply: 1.15 }],
		},
		exosuits: {
			name: { en: "Exosuits", es: "Exotrajes" },
			about: {
				en: "Engineers carry more, faster.",
				es: "Los ingenieros cargan más y van más rápido.",
			},
			cost: { biomass: 100, metal: 100 },
			time: 30,
			requires: ["level-2"],
			effects: [
				{ on: "engineer", path: "gather.carry", add: 5 },
				{ on: "engineer", path: "move.speed", multiply: 1.1 },
			],
		},
		"deep-drills": {
			name: { en: "Deep drills", es: "Taladros profundos" },
			about: {
				en: "Metal and crystal come 20% faster.",
				es: "Metal y cristal llegan un 20% más rápido.",
			},
			cost: { biomass: 100, metal: 80 },
			time: 22,
			effects: [
				{ on: "engineer", path: "gather.rates.metal", multiply: 1.2 },
				{ on: "engineer", path: "gather.rates.crystal", multiply: 1.2 },
			],
		},
		"gene-crops": {
			name: { en: "Gene crops", es: "Cultivos genéticos" },
			about: { en: "Biomass comes 20% faster.", es: "La biomasa llega un 20% más rápido." },
			cost: { metal: 120 },
			time: 22,
			effects: [{ on: "engineer", path: "gather.rates.biomass", multiply: 1.2 }],
		},
		"focused-beams": {
			name: { en: "Focused beams", es: "Rayos concentrados" },
			about: { en: "+2 energy and +1 kinetic damage.", es: "+2 de daño de energía y +1 cinético." },
			cost: { metal: 150, crystal: 100 },
			time: 32,
			effects: [
				{ on: "#machine", path: "attack.damage.energy", multiply: 1, add: 2 },
				{ on: "#infantry", path: "attack.damage.kinetic", add: 1 },
			],
		},
		"shield-harmonics": {
			name: { en: "Shield harmonics", es: "Armónicos de escudo" },
			about: { en: "Shields hold 40% more.", es: "Los escudos resisten un 40% más." },
			cost: { metal: 100, crystal: 150 },
			time: 35,
			effects: [
				{ on: "#soldier", path: "shield.max", multiply: 1.4 },
				{ on: "#building", path: "shield.max", multiply: 1.4 },
			],
		},
		servomotors: {
			name: { en: "Servomotors", es: "Servomotores" },
			about: { en: "Vehicles move 15% faster.", es: "Los vehículos van un 15% más rápido." },
			cost: { metal: 200, crystal: 50 },
			time: 30,
			effects: [{ on: "#vehicle", path: "move.speed", multiply: 1.15 }],
		},
	},
	factions: {
		league: {
			name: { en: "Solar League", es: "Liga Solar" },
			about: {
				en: "Heavy industry: sturdier vehicles and cheaper reactors. Unique unit: strider.",
				es: "Industria pesada: vehículos más duros y reactores más baratos. Unidad única: caminante.",
			},
			effects: [
				{ on: "#vehicle", path: "health.max", multiply: 1.15 },
				{ on: "reactor", path: "cost", multiply: 0.6 },
			],
		},
		order: {
			name: { en: "Order of the Prism", es: "Orden del Prisma" },
			about: {
				en: "Few and well protected: shields hold half as much again. No artillery. Unique unit: adept.",
				es: "Pocos y bien protegidos: escudos un 50% más fuertes. Sin artillería. Unidad única: adepto.",
			},
			effects: [
				{ on: "#soldier", path: "shield.max", multiply: 1.5 },
				{ on: "#soldier", path: "cost.crystal", multiply: 0.85 },
			],
			lacks: ["artillery"],
		},
		collective: {
			name: { en: "Machine Collective", es: "Colectivo Máquina" },
			about: {
				en: "Robots made of metal, never biomass, cheap and without shields or medics. Unique unit: swarm drone.",
				es: "Robots de metal, nunca de biomasa, baratos y sin escudos ni médicos. Unidad única: dron de enjambre.",
			},
			effects: [
				{ on: "trooper", path: "cost", set: { metal: 50 } },
				{ on: "trooper", path: "shield.max", set: 0 },
				{ on: "trooper", path: "tags", set: ["machine", "infantry", "soldier"] },
				{ on: "trooper", path: "look", set: "robot-trooper" },
				{ on: "rocketeer", path: "cost", set: { metal: 80 } },
				{ on: "rocketeer", path: "shield.max", set: 0 },
				{ on: "rocketeer", path: "look", set: "robot-rocketeer" },
				{ on: "engineer", path: "look", set: "robot-engineer" },
				{ on: "#soldier", path: "time", multiply: 0.75 },
			],
			lacks: ["medic"],
		},
	},
	computer: {
		worker: "engineer",
		house: "habitat",
		gather: { biomass: 5, metal: 7, crystal: 2 },
		plan: [
			{ make: "engineer", count: 10 },
			{ make: "refinery", count: 1 },
			{ make: "engineer", count: 13 },
			{ make: "quarters", count: 1 },
			{ make: "engineer", count: 17 },
			{ make: "trooper", count: 3 },
			{ make: "reactor", count: 1 },
			{ research: "level-2" },
			{ make: "factory", count: 1 },
			{ make: "engineer", count: 22 },
			{ make: "trooper", count: 6 },
			{ make: "laboratory", count: 1 },
			{ make: "turret", count: 1 },
			{ make: "airfield", count: 1 },
			{ make: "engineer", count: 28 },
			{ research: "focused-beams" },
			{ make: "reactor", count: 2 },
			{ research: "level-3" },
			{ make: "engineer", count: 34 },
			{ research: "shield-harmonics" },
		],
		army: {
			trooper: 4,
			rocketeer: 2,
			medic: 1,
			tank: 3,
			interceptor: 2,
			artillery: 1,
			strider: 2,
			adept: 5,
			drone: 6,
		},
		wave: { first: 8, grow: 6, after: 240 },
	},
	looks: LOOKS,
	shots: {
		bolt: { shape: "beam", color: "#7df3ff", size: 0.45, arc: 0 },
		plasma: { shape: "ball", color: "#ffd166", size: 0.13, arc: 0.06 },
		rocket: { shape: "dart", color: "#ff9a5c", size: 0.4, arc: 0.1 },
	},
	terms: {
		kinetic: { en: "kinetic", es: "cinético" },
		energy: { en: "energy", es: "de energía" },
	},
};
