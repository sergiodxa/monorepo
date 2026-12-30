/**
 * The bank's counter: savings, anything sold for part of its worth, what is owed with its payments, the
 * loans for pieces on sale in town, and the next home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage, Loan } from "~/app/services/game/economy/state";
import type { Offer as OnSale } from "~/app/services/game/market";
import type { Item, TradeId, Progress } from "~/app/services/game/types";

import { HOMES } from "~/app/services/game/economy/balance";
import {
	borrowForItem,
	deposit,
	feeOf,
	equipmentLimit,
	homeLimit,
	isBehind,
	loanFor,
	loanTerms,
	payGuildDebt,
	payLoan,
	sellToBank,
	withdraw,
} from "~/app/services/game/economy/bank";
import { buyHome, homePrice, nextHome } from "~/app/services/game/economy/home";
import { fundsOf } from "~/app/services/game/economy/state";
import { roomIn, takeItem } from "~/app/services/game/inventory";
import { wearsDown } from "~/app/services/game/items";
import { buyOffer, stockToday } from "~/app/services/game/market";
import { isPriceless, isTraded, pricesOf } from "~/app/services/game/prices";

import { briefSheetOf, priceWords, sheetOf } from "../item-words";
import { iconFor, itemName, qualityText } from "../items";
import { priceNote } from "../trade-offers";

import type { Dealing, Desk, Refusal, Visitor } from "./dealing";

import { carry, dealing } from "./dealing";
import { askTogether, totalOf } from "./selling";

/** What an offer of the savings says: that they are safe, and what the bank keeps where it has a fee. */
function savingsNote({ bank = "town", t }: Visitor, isDeposit: boolean, amount: number): string {
	let note = t(`economy.bank.${isDeposit ? "depositNote" : "withdrawNote"}`);
	let fee = feeOf(bank, amount);
	if (fee === 0) return note;
	let left = amount - fee;
	return t(`economy.bank.${isDeposit ? "depositFee" : "withdrawFee"}`, { fee, left });
}

/** Coins into the bank and out of it, all of them or half. */
function savingsOffers(visitor: Visitor): Dealing[] {
	let { bank, patron, t } = visitor;
	let { coins, economy } = patron;
	let moves = [
		{ id: "depositAll", amount: coins, move: deposit },
		{ id: "depositHalf", amount: Math.floor(coins / 2), move: deposit },
		{ id: "withdrawAll", amount: economy.savings, move: withdraw },
		{ id: "withdrawHalf", amount: Math.floor(economy.savings / 2), move: withdraw },
	] as const;
	return moves.map(({ amount, id, move }) => {
		let isDeposit = move === deposit;
		return dealing(
			visitor,
			{
				id,
				icon: isDeposit ? "coin" : undefined,
				name: t(`economy.bank.${id}`),
				price: amount || null,
				note: savingsNote(visitor, isDeposit, amount),
			},
			{
				run: (from) => carry(from, move(from, amount, bank)),
				thanks: t(`economy.keepers.bank.${isDeposit ? "saved" : "taken"}`),
				sound: "coins",
			},
		);
	});
}

/** An item in the bag, sold for part of what it is worth. */
function saleOffer(visitor: Visitor, item: Item): Dealing {
	let { t } = visitor;
	let name = itemName(t, item);
	let price = isPriceless(item) ? null : pricesOf(visitor.patron, item).bank;
	let prices = priceWords(t, visitor.patron, item, { pays: "bank" });
	let note = price === null ? "" : t("economy.bank.sellNote");
	return dealing(
		visitor,
		{
			id: `sell:${item.id}`,
			item,
			sheet: briefSheetOf(t, sheetOf(t, visitor.patron.gear, item), item),
			drawing: iconFor(item),
			name,
			price,
			earns: true,
			condition: wearsDown(item) ? item.condition : undefined,
			prices,
			note: `${qualityText(t, item)} ${note}`.trim(),
		},
		{
			run: (from) => {
				let refusal = carry(from, sellToBank(from, item));
				if (refusal === null) takeItem(from, "bag", item.id);
				return refusal;
			},
			thanks: t("economy.keepers.bank.bought"),
			sound: "coins",
			ask: {
				title: t("economy.bank.askSell"),
				note: `${t("economy.bank.askSellNote", { name, price })} ${priceNote(prices)}`.trim(),
				confirm: t("economy.bank.sell"),
				cancel: t("trade.cancel"),
			},
		},
	);
}

/** Some sales as a single deal: either the bank takes everything or nothing changes. One alone keeps its own question. */
export function sellAllToBank(
	visitor: Visitor,
	sales: ReadonlyArray<Dealing>,
): Dealing | undefined {
	let { t } = visitor;
	let [first] = sales;
	if (first === undefined) return undefined;
	let { ask, sound, thanks } = first.action;
	let runAll = (from: Progress): Refusal | null => {
		for (let { action } of sales) {
			let refusal = action.run(from);
			if (refusal !== null) return refusal;
		}
		return null;
	};
	return dealing(
		visitor,
		{ id: "together", name: "", price: totalOf(sales), earns: true, note: "" },
		{
			run: (from) => runAll(structuredClone(from)) ?? runAll(from),
			thanks,
			sound,
			ask: sales.length === 1 ? ask : askTogether(t, sales),
		},
	);
}

/** What is asked before a payment, with what there is to pay with. */
function askPayment({ patron, t }: Visitor, price: number) {
	return {
		title: t("economy.bank.askPay"),
		note: t("economy.bank.askPayNote", {
			price,
			coins: patron.coins,
			savings: patron.economy.savings,
		}),
		confirm: t("economy.bank.pay"),
		cancel: t("trade.cancel"),
	};
}

/** The payments of a loan: what is late or the next week's, and all that is left when it is more. */
function loanOffers(visitor: Visitor, loan: Loan): Dealing[] {
	let { t } = visitor;
	let { installment, late, next, owed, purpose } = loan;
	let name = t(`economy.bank.${purpose.kind === "home" ? "homeLoan" : "equipmentLoan"}`);
	let state = t("economy.bank.owed", {
		owed,
		coins: Math.min(owed, installment + late),
		day: next,
	});
	let note = late > 0 ? t("economy.bank.late", { coins: late }) : state;
	let week = Math.min(owed, late > 0 ? late : installment);
	let payments = [{ id: late > 0 ? ("payLate" as const) : ("payWeek" as const), coins: week }];
	let all = { id: "payAll" as const, coins: owed };
	return [...payments, ...(owed > week ? [all] : [])].map(({ coins, id }) =>
		dealing(
			visitor,
			{
				id: `${id}:${purpose.kind}`,
				icon: "coin",
				name: t(`economy.bank.${id}`, { loan: name }),
				price: coins,
				note,
			},
			{
				run: (from) => carry(from, payLoan(from, purpose.kind, coins)),
				thanks: t("economy.keepers.bank.paid"),
				sound: "coins",
				ask: askPayment(visitor, coins),
			},
		),
	);
}

/**
 * What is owed to the Guild for rescues, paid whole or as far as the coins go. The Guild and the bank
 * take the same payment, so both counters show this offer.
 */
export function guildDebtOffer(visitor: Visitor): Dealing | null {
	let { patron, t } = visitor;
	let { guildDebt } = patron.economy;
	if (guildDebt === 0) return null;
	let coins = Math.min(guildDebt, fundsOf(patron) || guildDebt);
	return dealing(
		visitor,
		{
			id: "pay-guild",
			icon: "coin",
			name: t("economy.guild.payDebt"),
			price: coins,
			note: `${t("economy.guild.debt", { coins: guildDebt })} ${t("economy.guild.debtNote")}`,
		},
		{
			run: (from) => carry(from, payGuildDebt(from, coins)),
			thanks: t("economy.keepers.bank.paid"),
			sound: "coins",
			ask: askPayment(visitor, coins),
		},
	);
}

/** What a loan takes to pay back, with why it costs more where it does. */
function termsOf({ bank = "town", patron, t }: Visitor, lent: number): string {
	let terms = t("economy.bank.terms", { ...loanTerms(patron, lent, bank) });
	return bank === "town" ? terms : `${terms} ${t(`economy.below.${bank}.interest`)}`;
}

/** Buys a piece on sale with everything the character has and a loan for the rest, or changes nothing. */
function buyWithLoan(
	from: Progress,
	{ bank, priceRate, seed }: Visitor,
	{ building, lent, sale }: { building: TradeId; lent: number; sale: OnSale },
): Refusal | null {
	if (roomIn(from, "bag") === 0) return "full";
	let { item, price } = sale;
	let refusal = carry(from, borrowForItem(from, { bank, item: item.id, price, lent }));
	if (refusal !== null) return refusal;
	if (from.coins < price) carry(from, withdraw(from, price - from.coins));
	let isBought = buyOffer(seed, from, building, item.id, priceRate).status === "success";
	return isBought ? null : "nothing";
}

/** The pieces on sale that the character can pay only with the bank's help. */
function borrowOffers(visitor: Visitor): Dealing[] {
	let { patron, priceRate, seed, t } = visitor;
	if (loanFor(patron.economy, "equipment") !== null || isBehind(patron.economy)) return [];
	let own = fundsOf(patron);
	let limit = equipmentLimit(patron);
	return (["smith", "shop"] as const).flatMap((building) =>
		stockToday(seed, patron, building, priceRate)
			.filter(({ price }) => price > own && price - own <= limit)
			.map((sale) => {
				let lent = sale.price - own;
				let name = itemName(t, sale.item);
				let terms = termsOf(visitor, lent);
				let quality = qualityText(t, sale.item);
				let shares = t("economy.bank.borrowNote", { own, lent });
				return dealing(
					visitor,
					{
						id: `borrow:${sale.item.id}`,
						drawing: iconFor(sale.item),
						name: t("economy.bank.borrow", { name }),
						price: sale.price,
						note: `${quality} ${terms}`,
					},
					{
						run: (from) => buyWithLoan(from, visitor, { building, lent, sale }),
						thanks: t("economy.keepers.bank.lent"),
						sound: "buy",
						ask: {
							title: t("economy.bank.askBorrow"),
							note: `${name}. ${quality} ${shares} ${terms} ${t("economy.bank.pledge")}`,
							confirm: t("economy.bank.sign"),
							cancel: t("trade.cancel"),
						},
					},
				);
			}),
	);
}

/** What a home gives, in a few words each. */
function givesOf({ t }: Visitor, stage: HomeStage): string {
	let { blessings, chest, rest, showcase, yard } = HOMES[stage];
	return [
		t("economy.homes.chest", { count: chest }),
		t("economy.homes.rest", { percent: Math.round(rest * 100) }),
		t("economy.homes.blessings", { count: blessings }),
		yard ? t("economy.homes.yard") : "",
		showcase ? t("economy.homes.showcase") : "",
	]
		.join(" ")
		.trim();
}

/** The next home: with the character's coins, and with the bank's while they fall short. */
function homeOffers(visitor: Visitor): Dealing[] {
	let { bank, patron, t } = visitor;
	let stage = nextHome(patron.economy);
	if (stage === null) return [];
	let price = homePrice(stage);
	let name = t(`economy.homes.${stage}`);
	let gives = givesOf(visitor, stage);
	let missing = price - fundsOf(patron);
	let lent = Math.min(homeLimit(patron, stage, bank), missing);
	let deal = (id: "buy" | "buyWithLoan", coins: number, note: string) =>
		dealing(
			visitor,
			{ id: `home:${id}`, icon: undefined, name: t(`economy.homes.${id}`, { name }), price, note },
			{
				run: (from) => carry(from, buyHome(from, coins, bank)),
				thanks: t("economy.keepers.bank.moved"),
				sound: "buy",
				ask: {
					title: t("economy.homes.ask"),
					note: `${t("economy.homes.askNote", { name, price, gives })}${coins > 0 ? ` ${note} ${t("economy.bank.homeSafe")}` : ""}`,
					confirm: t("economy.homes.move"),
					cancel: t("trade.cancel"),
				},
			},
		);
	let own = deal("buy", 0, gives);
	if (missing <= 0 || lent <= 0) return [own];
	let terms = termsOf(visitor, lent);
	let help = t("economy.homes.lend", { lent, own: price - lent });
	let isEnough = lent === missing;
	return [own, deal("buyWithLoan", lent, isEnough ? `${help} ${terms}` : help)];
}

/** Everything a bank does, by parts. The banker of a safe zone keeps savings and lends for pieces. */
export function bankDesks(visitor: Visitor): Desk[] {
	let { bank, patron, t } = visitor;
	let debt = guildDebtOffer(visitor);
	let desks: Desk[] = [
		{ id: "savings", name: t("economy.bank.tabs.savings"), offers: savingsOffers(visitor) },
		{
			id: "sell",
			name: t("economy.bank.tabs.sell"),
			offers: patron.bag.items.filter(isTraded).map((item) => saleOffer(visitor, item)),
			empty: t("economy.bank.nothingToSell"),
			isGrid: true,
			isSale: true,
		},
		{
			id: "debts",
			name: t("economy.bank.tabs.debts"),
			offers: [
				...patron.economy.loans.flatMap((loan) => loanOffers(visitor, loan)),
				...(debt === null ? [] : [debt]),
				...borrowOffers(visitor),
			],
			empty: t("economy.bank.noLoans"),
		},
		{
			id: "home",
			name: t("economy.bank.tabs.home"),
			offers: homeOffers(visitor),
			isDirect: true,
			empty: t("economy.homes.best"),
		},
	];
	return bank === "zone" ? desks.filter(({ id }) => id === "savings" || id === "debts") : desks;
}
