/**
 * Everybody there is a drawing of, by the id the rules give them, with how each one is put together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stranger } from "~/app/services/game/requests/tales";
import type { Keeper, PersonId as Walker } from "~/app/services/game/types";

import type { Costume } from "./costume";

import { ADVENTURER_1 } from "./adventurer-1";
import { ADVENTURER_2 } from "./adventurer-2";
import { ADVENTURER_3 } from "./adventurer-3";
import { ADVENTURER_4 } from "./adventurer-4";
import { ADVENTURER_5 } from "./adventurer-5";
import { ADVENTURER_6 } from "./adventurer-6";
import { ADVENTURER_7 } from "./adventurer-7";
import { ADVENTURER_8 } from "./adventurer-8";
import { ADVENTURER_9 } from "./adventurer-9";
import { ADVENTURER_10 } from "./adventurer-10";
import { ADVENTURER_11 } from "./adventurer-11";
import { ADVENTURER_12 } from "./adventurer-12";
import { ADVENTURER_13 } from "./adventurer-13";
import { ADVENTURER_14 } from "./adventurer-14";
import { ADVENTURER_15 } from "./adventurer-15";
import { ADVENTURER_16 } from "./adventurer-16";
import { ADVENTURER_17 } from "./adventurer-17";
import { ADVENTURER_18 } from "./adventurer-18";
import { ADVENTURER_19 } from "./adventurer-19";
import { ADVENTURER_20 } from "./adventurer-20";
import { ADVENTURER_21 } from "./adventurer-21";
import { BANKER } from "./banker";
import { CARRIER } from "./carrier";
import { CLERK } from "./clerk";
import { COBBLER } from "./cobbler";
import { COOK } from "./cook";
import { ELVIRA } from "./elvira";
import { EMA } from "./ema";
import { ILAN } from "./ilan";
import { KEEPER_BANK } from "./keeper-bank";
import { KEEPER_GUILD } from "./keeper-guild";
import { KEEPER_SHOP } from "./keeper-shop";
import { KEEPER_SMITH } from "./keeper-smith";
import { NEIGHBOR_1 } from "./neighbor-1";
import { NEIGHBOR_2 } from "./neighbor-2";
import { NEIGHBOR_3 } from "./neighbor-3";
import { NEIGHBOR_4 } from "./neighbor-4";
import { NEIGHBOR_5 } from "./neighbor-5";
import { NEIGHBOR_6 } from "./neighbor-6";
import { NEIGHBOR_7 } from "./neighbor-7";
import { NEIGHBOR_8 } from "./neighbor-8";
import { NOA } from "./noa";
import { PORTER } from "./porter";
import { RUFO } from "./rufo";
import { TEO } from "./teo";

/** Everybody there is a drawing of. */
export type PersonId =
	| Walker
	| Keeper["id"]
	| "carrier"
	| "keeper-bank"
	| "banker"
	| "clerk"
	| "porter"
	| "cook"
	| "cobbler"
	| "ema"
	| "ilan"
	| Stranger;

/** Everybody in the town, neighbors first. */
export const COSTUMES: Readonly<Record<PersonId, Costume>> = {
	"neighbor-1": NEIGHBOR_1,
	"neighbor-2": NEIGHBOR_2,
	"neighbor-3": NEIGHBOR_3,
	"neighbor-4": NEIGHBOR_4,
	"neighbor-5": NEIGHBOR_5,
	"neighbor-6": NEIGHBOR_6,
	"neighbor-7": NEIGHBOR_7,
	"neighbor-8": NEIGHBOR_8,
	"adventurer-1": ADVENTURER_1,
	"adventurer-2": ADVENTURER_2,
	"adventurer-3": ADVENTURER_3,
	"adventurer-4": ADVENTURER_4,
	"adventurer-5": ADVENTURER_5,
	"adventurer-6": ADVENTURER_6,
	"adventurer-7": ADVENTURER_7,
	"adventurer-8": ADVENTURER_8,
	"adventurer-9": ADVENTURER_9,
	"adventurer-10": ADVENTURER_10,
	"adventurer-11": ADVENTURER_11,
	"adventurer-12": ADVENTURER_12,
	"adventurer-13": ADVENTURER_13,
	"adventurer-14": ADVENTURER_14,
	"adventurer-15": ADVENTURER_15,
	"adventurer-16": ADVENTURER_16,
	"adventurer-17": ADVENTURER_17,
	"adventurer-18": ADVENTURER_18,
	"adventurer-19": ADVENTURER_19,
	"adventurer-20": ADVENTURER_20,
	"adventurer-21": ADVENTURER_21,
	"keeper-guild": KEEPER_GUILD,
	"keeper-smith": KEEPER_SMITH,
	"keeper-shop": KEEPER_SHOP,
	"keeper-bank": KEEPER_BANK,
	clerk: CLERK,
	banker: BANKER,
	porter: PORTER,
	cook: COOK,
	cobbler: COBBLER,
	ema: EMA,
	ilan: ILAN,
	carrier: CARRIER,
	teo: TEO,
	elvira: ELVIRA,
	rufo: RUFO,
	noa: NOA,
};
