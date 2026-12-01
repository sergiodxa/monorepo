/**
 * Validation for the CMS integrations screen: the Music User Token MusicKit JS posts back, and
 * the library playlists the owner marks public.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { array, object, optional, string, union } from "remix/data-schema";

/** The upper bound on a posted token, far above any Apple issues, so a junk post stays small. */
const MAX_TOKEN_LENGTH = 8192;

/** The token Apple granted; empty or oversized posts are refused. */
export const AppleMusicTokenSchema = object({
	token: string().refine(
		(token) => token.length > 0 && token.length <= MAX_TOKEN_LENGTH,
		"Expected a Music User Token",
	),
});

/**
 * The checked playlists: none, one or several `playlist` fields, which the controller reads
 * as a list. An empty selection makes every playlist private.
 */
export const AppleMusicPlaylistsSchema = object({
	playlist: optional(union([string(), array(string())])),
});
