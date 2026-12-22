/**
 * Public debt as records with a lender: a government borrows from the external market at a rate
 * priced by how much of its revenue already goes to debt service, and repays each month in
 * transfers. An instalment the borrower cannot pay becomes arrears, so no money is ever created.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Government, WorldState } from "./types";
import type { World } from "./world";

/** A loan a government owes, in whole centavos; it leaves the books once fully repaid. */
export interface Loan {
	id: string;
	/** The borrowing government's id. */
	borrower: string;
	/** The account that lent the money and receives every repayment. */
	lender: string;
	principal: number;
	/** Principal still owed plus any interest left unpaid, which accrues interest in turn. */
	outstanding: number;
	/** Yearly, as a fraction; fixed when the loan is taken. */
	rate: number;
	termMonths: number;
	/** The level monthly payment that clears the principal over the term. */
	instalment: number;
	/** What fell due and went unpaid, owed on top of the next instalment; part of `outstanding`. */
	arrears: number;
	takenAt: number;
	/**
	 * `shared-revenue` pledges the borrower's revenue-sharing settlements: arrears are paid from
	 * them before the borrower can spend them.
	 */
	guarantee?: "shared-revenue";
}

/** Every government's debt, kept by the public-finance system. */
export interface Debt {
	loans: Record<string, Loan>;
	/** Each government's revenue in the months closed so far, oldest first, at most a year. */
	revenue: Record<string, number[]>;
}

/** Interest the external market charges a borrower with no debt service, as a yearly fraction. */
export const MARKET_BASE_RATE = 0.08;

/** Spread added per unit of debt service over revenue: 15% of revenue in service adds 3 points. */
export const SPREAD_PER_SERVICE_SHARE = 0.2;

/** The highest spread the market charges, reached by a borrower with no revenue to show. */
export const MAX_SPREAD = 0.25;

/** Extra spread on any borrower with an instalment past due. */
export const ARREARS_SPREAD = 0.05;

/** Share of the spread a lender keeps on a loan guaranteed by shared revenue. */
export const GUARANTEED_SPREAD_SHARE = 0.5;

/** Shortest and longest terms the market lends for, in months. */
export const TERM_LIMITS = { min: 12, max: 360 } as const;

/** Months of revenue the market looks back over when pricing a loan. */
export const REVENUE_MONTHS = 12;

/** Ledger reasons that are no revenue of the government receiving them. */
const NOT_REVENUE: ReadonlySet<string> = new Set(["loan-disbursement", "founding-grant"]);

/** The level payment that repays `principal` over `months` at `rate` a year, rounded up. */
export function instalmentFor(principal: number, rate: number, months: number): number {
	let monthly = rate / 12;
	if (monthly === 0) return Math.ceil(principal / months);
	return Math.ceil((principal * monthly) / (1 - (1 + monthly) ** -months));
}

/** What `government` pays each month for land bought in instalments with interest. */
function landInstalments(
	state: Partial<Pick<WorldState, "agreements">>,
	government: string,
): number {
	let total = 0;
	for (let agreement of Object.values(state.agreements ?? {})) {
		if (agreement.kind !== "cession" || agreement.status !== "active") continue;
		if (agreement.terms.to !== government) continue;
		total += agreement.terms.instalment ?? 0;
	}
	return total;
}

/** The loans `government` owes, oldest first. */
export function loansOf(state: Pick<WorldState, "debt">, government: string): Loan[] {
	return Object.values(state.debt.loans).filter((loan) => loan.borrower === government);
}

/** Whether `government` has any instalment past due, which bars it from borrowing more. */
export function inArrears(state: Pick<WorldState, "debt">, government: string): boolean {
	return loansOf(state, government).some((loan) => loan.arrears > 0);
}

/**
 * `government`'s revenue over the last year, scaled up to a full year when fewer months have
 * closed; zero before the first month closes.
 */
export function annualRevenue(state: Pick<WorldState, "debt">, government: string): number {
	let months = state.debt.revenue[government] ?? [];
	if (months.length === 0) return 0;
	let total = months.reduce((sum, month) => sum + month, 0);
	return (total * REVENUE_MONTHS) / months.length;
}

/** What the market would lend at: its yearly rate and the monthly instalment it implies. */
export interface Quote {
	rate: number;
	instalment: number;
	/** Yearly debt service over yearly revenue once this loan is taken; Infinity with no revenue. */
	serviceShare: number;
}

/**
 * Prices a loan of `amount` centavos over `termMonths` for `government`: the market's base rate
 * plus a spread that grows with the share of revenue its debt service would take, this loan and
 * land it pays for in instalments included, halved for a loan guaranteed by shared revenue, and a premium while any instalment
 * is past due.
 */
export function quoteLoan(
	state: Pick<WorldState, "debt"> & Partial<Pick<WorldState, "agreements">>,
	government: string,
	amount: number,
	termMonths: number,
	guarantee?: Loan["guarantee"],
): Quote {
	let existing =
		loansOf(state, government).reduce((sum, loan) => sum + loan.instalment, 0) +
		landInstalments(state, government);
	let service = 12 * (existing + instalmentFor(amount, MARKET_BASE_RATE, termMonths));
	let revenue = annualRevenue(state, government);
	let serviceShare = revenue > 0 ? service / revenue : Number.POSITIVE_INFINITY;
	let spread = Math.min(MAX_SPREAD, SPREAD_PER_SERVICE_SHARE * serviceShare);
	if (guarantee === "shared-revenue") spread *= GUARANTEED_SPREAD_SHARE;
	if (inArrears(state, government)) spread += ARREARS_SPREAD;
	let rate = MARKET_BASE_RATE + spread;
	return { rate, instalment: instalmentFor(amount, rate, termMonths), serviceShare };
}

/**
 * Lends `amount` centavos from the external market to `government` at the quoted rate and pays
 * it out at once.
 */
export function takeLoan(
	world: World,
	government: Government,
	amount: number,
	termMonths: number,
	guarantee?: Loan["guarantee"],
): Loan {
	let { rate, instalment } = quoteLoan(world.data, government.id, amount, termMonths, guarantee);
	let loan: Loan = {
		id: world.nextId("l"),
		borrower: government.id,
		lender: world.data.city.external,
		principal: amount,
		outstanding: amount,
		rate,
		termMonths,
		instalment,
		arrears: 0,
		takenAt: world.data.time,
		...(guarantee === undefined ? {} : { guarantee }),
	};
	world.data.debt.loans[loan.id] = loan;
	world.transfer(loan.lender, government.account, amount, "loan-disbursement");
	world.changes.push({ type: "loan", loan: { ...loan } });
	return loan;
}

/**
 * Pays `amount` centavos from the borrower to the lender, interest first, and returns what
 * moved; a borrower short of money pays what its balance allows.
 */
function pay(world: World, loan: Loan, account: string, amount: number, interest: number): number {
	let paid = world.transfer(account, loan.lender, Math.min(amount, interest), "interest");
	if (paid === Math.min(amount, interest) && amount > interest) {
		paid += world.transfer(account, loan.lender, amount - interest, "principal");
	}
	return paid;
}

/**
 * Runs one month of a loan: interest accrues on what is outstanding, then the instalment and
 * any arrears fall due. What the borrower cannot pay stays owed as arrears, and a loan with
 * nothing left owed leaves the books.
 */
export function serviceLoan(world: World, loan: Loan): void {
	let account = world.data.governments[loan.borrower]?.account;
	if (account === undefined) return;
	let interest = Math.round((loan.outstanding * loan.rate) / 12);
	loan.outstanding += interest;
	let due = Math.min(loan.instalment + loan.arrears, loan.outstanding);
	let paid = pay(world, loan, account, due, interest);
	loan.outstanding -= paid;
	loan.arrears = due - paid;
	settle(world, loan);
}

/**
 * Pays down up to `amount` centavos of a loan ahead of schedule, past-due amounts first, and
 * returns what moved.
 */
export function prepay(world: World, loan: Loan, amount: number): number {
	let account = world.data.governments[loan.borrower]?.account;
	if (account === undefined) return 0;
	let paid = world.transfer(account, loan.lender, Math.min(amount, loan.outstanding), "principal");
	loan.outstanding -= paid;
	loan.arrears = Math.max(0, loan.arrears - paid);
	settle(world, loan);
	return paid;
}

/**
 * Pays the arrears of `government`'s guaranteed loans, oldest first, out of `available`
 * centavos of revenue-sharing it was just paid, and returns what went to its lenders.
 */
export function serviceArrears(world: World, government: string, available: number): number {
	let account = world.data.governments[government]?.account;
	if (account === undefined) return 0;
	let paid = 0;
	for (let loan of loansOf(world.data, government)) {
		if (loan.guarantee !== "shared-revenue" || loan.arrears === 0 || paid >= available) continue;
		let moved = world.transfer(
			account,
			loan.lender,
			Math.min(loan.arrears, available - paid),
			"debt-guarantee",
		);
		loan.outstanding -= moved;
		loan.arrears -= moved;
		paid += moved;
		settle(world, loan);
	}
	return paid;
}

/** Reports a loan's new state to the page, and takes a loan with nothing owed off the books. */
function settle(world: World, loan: Loan) {
	if (loan.outstanding > 0) {
		world.changes.push({ type: "loan", loan: { ...loan } });
		return;
	}
	delete world.data.debt.loans[loan.id];
	world.changes.push({ type: "loan-repaid", id: loan.id });
}

/**
 * Adds the month the economy just closed to each government's revenue record: what reached its
 * account, borrowing and founding grants aside, keeping the last year, and sends each record to
 * the page so its loan quotes price as the engine does.
 */
export function recordRevenue(world: World): void {
	for (let government of Object.values(world.data.governments)) {
		let lines = world.data.ledger.previous[government.account] ?? {};
		let revenue = Object.entries(lines)
			.filter(([reason, amount]) => amount > 0 && !NOT_REVENUE.has(reason))
			.reduce((sum, [, amount]) => sum + amount, 0);
		let months = (world.data.debt.revenue[government.id] ??= []);
		months.push(revenue);
		if (months.length > REVENUE_MONTHS) months.splice(0, months.length - REVENUE_MONTHS);
		world.changes.push({ type: "debt-revenue", government: government.id, revenue: [...months] });
	}
}
