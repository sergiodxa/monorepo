/**
 * The envelope every integration snapshot is stored in, and the status each provider's sync
 * leaves behind, both kept in `CACHE` with no expiration. A page reads the last good snapshot
 * whatever the provider is doing, and a failed sync never overwrites one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cache } from "@sdxc/cache";
import type { Result } from "@sdxc/result";

import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import * as s from "remix/data-schema";

/**
 * The shape version every snapshot is written with. Raising it turns every stored snapshot into
 * a miss, so a change to a normalized type never reaches a page in its old shape.
 */
export const SNAPSHOT_VERSION = 1;

/** The providers the blog keeps snapshots of. */
export type IntegrationProvider = "anilist" | "apple-music";

/** What a provider's data is stored in. */
export interface Snapshot<T> {
	version: number;
	/** The ISO instant the data was read from the provider. */
	syncedAt: string;
	data: T;
}

/** How a provider's last sync went, which the CMS shows. */
export interface SyncStatus {
	/** The ISO instant of the last run that tried the provider. */
	lastAttemptAt: string | null;
	/** The ISO instant of the last run that replaced its snapshots. */
	lastSuccessAt: string | null;
	/** Why the last attempt failed; `null` once one succeeds. */
	lastError: string | null;
}

/** The status of a provider no run has tried yet. */
export const NEVER_SYNCED: SyncStatus = {
	lastAttemptAt: null,
	lastSuccessAt: null,
	lastError: null,
};

/** A stored status, which a page reads back as untrusted input. */
const STATUS_SCHEMA = s.object({
	lastAttemptAt: s.nullable(s.string()),
	lastSuccessAt: s.nullable(s.string()),
	lastError: s.nullable(s.string()),
});

/**
 * The key a snapshot lives under.
 *
 * @param provider Whose data it is.
 * @param name Which slice of it, such as `anime-watching`.
 */
export function snapshotKey(provider: IntegrationProvider, name: string): string {
	return `integrations:${provider}:${name}`;
}

/**
 * The key a provider's sync status lives under.
 *
 * @param provider Whose status it is.
 */
export function statusKey(provider: IntegrationProvider): string {
	return snapshotKey(provider, "status");
}

/**
 * Stores `data` as the provider's current snapshot, replacing the previous one. Call it only
 * with data that was fetched and validated in full.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose data it is.
 * @param name Which slice of it.
 * @param data The normalized data.
 * @param syncedAt When the data was read; defaults to now.
 * @returns The envelope written, or why the write failed.
 */
export async function writeSnapshot<T>(
	cache: Cache,
	provider: IntegrationProvider,
	name: string,
	data: T,
	syncedAt: Date = new Date(),
): Promise<Result<Snapshot<T>, Error>> {
	let snapshot: Snapshot<T> = { version: SNAPSHOT_VERSION, syncedAt: syncedAt.toISOString(), data };
	let written = await cache.write(snapshotKey(provider, name), snapshot);
	if (isFailure(written)) return failure(written.error);
	return success(snapshot);
}

/**
 * Reads a stored snapshot back through `schema`, which checks its data.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose data it is.
 * @param name Which slice of it.
 * @param schema What the data must look like.
 * @returns The snapshot, or `null` when it is missing, unreadable, from another shape version, or its data no longer matches `schema`.
 */
export async function readSnapshot<T>(
	cache: Cache,
	provider: IntegrationProvider,
	name: string,
	schema: s.Schema<unknown, T>,
): Promise<Snapshot<T> | null> {
	let stored = await cache.read(snapshotKey(provider, name));
	if (!isSuccess(stored) || stored.data === null) return null;

	let envelope = s.parseSafe(
		s.object({ version: s.literal(SNAPSHOT_VERSION), syncedAt: s.string(), data: schema }),
		stored.data,
	);
	if (!envelope.success) return null;

	return envelope.value;
}

/**
 * The provider's last recorded sync status.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose status it is.
 * @returns The stored status, or {@link NEVER_SYNCED} when none is stored or it cannot be read.
 */
export async function readSyncStatus(
	cache: Cache,
	provider: IntegrationProvider,
): Promise<SyncStatus> {
	let stored = await cache.read(statusKey(provider));
	if (!isSuccess(stored) || stored.data === null) return NEVER_SYNCED;

	let parsed = s.parseSafe(STATUS_SCHEMA, stored.data);
	return parsed.success ? parsed.value : NEVER_SYNCED;
}

/**
 * Records one sync attempt: a success moves `lastSuccessAt` and clears the error, a failure
 * keeps the previous `lastSuccessAt` so the CMS still shows when the data was last good.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose status it is.
 * @param outcome `null` for a success, or the error the attempt failed with.
 * @param at When the attempt ran; defaults to now.
 * @returns The status now stored, or why it could not be written.
 */
export async function recordSyncStatus(
	cache: Cache,
	provider: IntegrationProvider,
	outcome: Error | null,
	at: Date = new Date(),
): Promise<Result<SyncStatus, Error>> {
	let previous = await readSyncStatus(cache, provider);
	let attemptedAt = at.toISOString();
	let status: SyncStatus = {
		lastAttemptAt: attemptedAt,
		lastSuccessAt: outcome === null ? attemptedAt : previous.lastSuccessAt,
		lastError: outcome === null ? null : outcome.message,
	};

	let written = await cache.write(statusKey(provider), status);
	if (isFailure(written)) return failure(written.error);
	return success(status);
}

/**
 * The newest `syncedAt` among the snapshots that exist, which dates a page built from several.
 *
 * @returns The ISO instant, or `null` when none exists.
 */
export function newestSyncedAt(snapshots: Array<Snapshot<unknown> | null>): string | null {
	let stamps = snapshots.flatMap((snapshot) => (snapshot ? [snapshot.syncedAt] : []));
	if (stamps.length === 0) return null;
	return stamps.reduce((latest, stamp) => (stamp > latest ? stamp : latest));
}

/** A snapshot as the CMS lists it. */
export interface SnapshotSummary {
	name: string;
	/** The ISO instant it was read, `null` when none is stored. */
	syncedAt: string | null;
	/** How many items it holds. */
	count: number;
}

/**
 * How old and how big one stored snapshot is, whatever its item shape.
 *
 * @param cache The `CACHE` namespace.
 * @param provider Whose data it is.
 * @param name Which slice of it.
 */
export async function describeSnapshot(
	cache: Cache,
	provider: IntegrationProvider,
	name: string,
): Promise<SnapshotSummary> {
	let snapshot = await readSnapshot(cache, provider, name, s.array(s.any()));
	return { name, syncedAt: snapshot?.syncedAt ?? null, count: snapshot?.data.length ?? 0 };
}
