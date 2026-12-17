/**
 * The value that asks a list for every product, whether or not the connection was configured
 * with it. It is a symbol, so a catalog is free to name a product `any`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Keeps subscriptions to products a connection was configured without, for a caller asking
 * whether someone pays for anything at all.
 *
 * @example let page = await billing.subscriptions.list({ customer, product: ANY });
 */
export const ANY: unique symbol = Symbol.for("@sdxc/billing/any");
