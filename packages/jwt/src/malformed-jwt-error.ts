/**
 * The one error `JWT.decode` throws for input that is not a compact JWS: a wrong segment
 * count, a segment that is not base64url, or a header or claim set that is not a JSON
 * object. Catching it apart from every other failure tells a garbled token from a bug.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A token that cannot be read as a JWT at all. `cause` carries the underlying parse failure.
 *
 * @example
 * try { JWT.decode(raw) } catch (error) { if (error instanceof MalformedJWTError) return null; throw error }
 */
export class MalformedJWTError extends Error {
	override name = "MalformedJWTError";
}
