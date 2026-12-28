/**
 * The mechanics the engine ships with. A match always has the first list; a pack asks for any of the
 * second by id, and another game adds its own beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnyExtension } from "../types";

import { ATTACK } from "./attack";
import { BUILD } from "./build";
import { CARRY } from "./carry";
import { COMPUTER } from "./computer";
import { CONQUEST } from "./conquest";
import { CONTROL } from "./control";
import { CONVERT } from "./convert";
import { DEPLOY } from "./deploy";
import { DEPOSIT, GATHER, STORE } from "./economy";
import { EXCHANGE } from "./exchange";
import { HEAL } from "./heal";
import { HEALTH } from "./health";
import { LEADER } from "./leader";
import { MOVE } from "./move";
import { OBEY } from "./obey";
import { POPULATION } from "./population";
import { POWER } from "./power";
import { PRODUCE } from "./produce";
import { SHIELD } from "./shield";
import { SIGHT } from "./sight";
import { STRUCTURE } from "./structure";
import { TRADE } from "./trade";
import { WONDER } from "./wonder";

/** What every match has. The order is the one their rules run in, and who answers a click first. */
export const ALWAYS: ReadonlyArray<AnyExtension> = [
	STRUCTURE,
	HEALTH,
	SIGHT,
	COMPUTER,
	OBEY,
	MOVE,
	ATTACK,
	BUILD,
	DEPOSIT,
	STORE,
	GATHER,
	PRODUCE,
	POPULATION,
	CONTROL,
	CONQUEST,
];

/** What a pack can ask for. */
export const OPTIONAL: ReadonlyArray<AnyExtension> = [
	SHIELD,
	POWER,
	HEAL,
	CONVERT,
	EXCHANGE,
	WONDER,
	CARRY,
	TRADE,
	DEPLOY,
	LEADER,
];
