import { getDb } from "./db";

export interface Tag {
  id: number;
  name: string;
}

/** Get all tags */
export async function getAllTags(): Promise<Tag[]> {
  const d = await getDb();
  return await d.select<Tag[]>("SELECT id, name FROM tags ORDER BY name");
}

/** Create a new tag */
export async function createTag(name: string): Promise<Tag> {
  const d = await getDb();
  await d.execute("INSERT OR IGNORE INTO tags (name) VALUES ($1)", [name]);
  const rows = await d.select<Tag[]>("SELECT id, name FROM tags WHERE name = $1", [name]);
  return rows[0];
}

/** Delete a tag */
export async function deleteTag(tagId: number): Promise<void> {
  const d = await getDb();
  await d.execute("DELETE FROM file_tags WHERE tag_id = $1", [tagId]);
  await d.execute("DELETE FROM tags WHERE id = $1", [tagId]);
}

/** Get tags for a specific file/folder path */
export async function getTagsForPath(path: string): Promise<Tag[]> {
  const d = await getDb();
  return await d.select<Tag[]>(
    `SELECT t.id, t.name FROM tags t
     INNER JOIN file_tags ft ON ft.tag_id = t.id
     WHERE ft.path = $1 ORDER BY t.name`,
    [path]
  );
}

/** Add a tag to a file/folder */
export async function addTagToPath(path: string, tagId: number): Promise<void> {
  const d = await getDb();
  await d.execute(
    "INSERT OR IGNORE INTO file_tags (path, tag_id) VALUES ($1, $2)",
    [path, tagId]
  );
}

/** Remove a tag from a file/folder */
export async function removeTagFromPath(path: string, tagId: number): Promise<void> {
  const d = await getDb();
  await d.execute(
    "DELETE FROM file_tags WHERE path = $1 AND tag_id = $2",
    [path, tagId]
  );
}

/** Get all paths that have a specific tag */
export async function getPathsByTag(tagId: number): Promise<string[]> {
  const d = await getDb();
  const rows = await d.select<{ path: string }[]>(
    "SELECT path FROM file_tags WHERE tag_id = $1",
    [tagId]
  );
  return rows.map((r) => r.path);
}

/** Get tags that are used in a specific directory (by files in that directory) */
export async function getTagsInDirectory(dirPath: string): Promise<Tag[]> {
  const d = await getDb();
  // match files whose path starts with dirPath but don't go deeper (no additional backslash)
  const pattern = dirPath.endsWith("\\") ? dirPath + "%" : dirPath + "\\%";
  return await d.select<Tag[]>(
    `SELECT DISTINCT t.id, t.name FROM tags t
     INNER JOIN file_tags ft ON ft.tag_id = t.id
     WHERE ft.path LIKE $1
     AND ft.path NOT LIKE $2
     ORDER BY t.name`,
    [pattern, dirPath.endsWith("\\") ? dirPath + "%\\%" : dirPath + "\\%\\%"]
  );
}
