/**
 * Public surface of `@sdxc/bench`: entry-point weight, HTTP latency sampling, duration-budget
 * parsing, and the suite a package's `bench/cases.ts` declares for `sdxc-bench compare`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { budgetMs, parseBudgetFlag } from "./budget.js";
export { assertHttpBudgets, HttpBudgetError, percentile, sampleHttp } from "./http.js";
export type { HttpBudgets, HttpReport, HttpSample, SampleHttpOptions } from "./http.js";
export { defineCase, verifyTask } from "./suite.js";
export type { BenchCase, Library, LibraryDefinition, SampleOptions, Suite, Task } from "./suite.js";
export { assertWeight, weigh } from "./weigh.js";
export type { Weight, WeightBudget } from "./weigh.js";
export { WeightError } from "./weight-error.js";
export type { WeightErrorCode } from "./weight-error.js";
