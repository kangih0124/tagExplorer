import { getDb } from "./db";

export interface Favorite {
  id: number;
  path: string;
  name: string;
}

export async function getAllFavorites(): Promise<Favorite[]> {
  const d = await getDb();
  return await d.select<Favorite[]>("SELECT id, path, name FROM favorites ORDER BY name");
}

export async function addFavorite(path: string, name: string): Promise<void> {
  const d = await getDb();
  await d.execute("INSERT OR IGNORE INTO favorites (path, name) VALUES ($1, $2)", [path, name]);
}

export async function removeFavorite(id: number): Promise<void> {
  const d = await getDb();
  await d.execute("DELETE FROM favorites WHERE id = $1", [id]);
}
