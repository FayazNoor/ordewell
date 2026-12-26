import * as fs from 'fs';
import * as path from 'path';
import { getSessionsDir, realPathOf, type KnownProject } from '@ordewell/core';

/**
 * The folders this computer has saved sessions in, the last used first: what a
 * phone may start a session in. A saved session is what counts, not an
 * `.ordewell` folder, which a pin or a leftover makes too: a session's file is
 * written by the daemon alone, so a phone cannot make a folder a project.
 *
 * Judged by the files' names and times: a session can be megabytes, and this
 * is asked for on every start.
 *
 * One folder named twice, by a link to it too, is one project, by the name
 * that comes first.
 */
export function knownProjects(folders: Iterable<string>): KnownProject[] {
  const found: { path: string; at: number }[] = [];
  const places = new Set<string>();
  for (const folder of new Set(folders)) {
    const at = savedAt(folder);
    if (at === undefined) continue;
    const place = placeOf(folder);
    if (places.has(place)) continue;
    places.add(place);
    found.push({ path: folder, at });
  }
  return found
    .sort((a, b) => b.at - a.at || (a.path < b.path ? -1 : 1))
    .map(({ path: folder, at }) => ({ path: folder, lastUsedAt: new Date(at).toISOString() }));
}

/** Whether a folder has a saved session, by whichever of its names. */
export function hasSessions(folder: string): boolean {
  return savedAt(folder) !== undefined;
}

function savedAt(folder: string): number | undefined {
  return path.isAbsolute(folder) ? lastSaved(getSessionsDir(folder)) : undefined;
}

function placeOf(folder: string): string {
  try {
    return realPathOf(folder);
  } catch {
    return folder;
  }
}

function lastSaved(sessions: string): number | undefined {
  let latest: number | undefined;
  try {
    for (const entry of fs.readdirSync(sessions, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      latest = Math.max(latest ?? 0, fs.statSync(path.join(sessions, entry.name)).mtimeMs);
    }
  } catch {
    // Gone, or not to be read: no project of anyone's.
  }
  return latest;
}
