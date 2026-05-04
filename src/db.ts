import Database from "@tauri-apps/plugin-sql";

const DB_NAME = "sqlite:tagexplorer.db";

let instance: Database | null = null;

/** SQLite 싱글턴 인스턴스 반환 */
export async function getDb(): Promise<Database> {
  if (!instance) {
    instance = await Database.load(DB_NAME);
  }
  return instance;
}
