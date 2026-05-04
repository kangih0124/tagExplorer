import { getDb } from "./db";

export interface FileAssociation {
  id: number;
  extension: string;
  program_path: string;
}

export async function getAssociation(extension: string): Promise<string | null> {
  const d = await getDb();
  const rows = await d.select<FileAssociation[]>(
    "SELECT id, extension, program_path FROM file_associations WHERE extension = $1",
    [extension.toLowerCase()]
  );
  return rows.length > 0 ? rows[0].program_path : null;
}

export async function setAssociation(extension: string, programPath: string): Promise<void> {
  const d = await getDb();
  await d.execute(
    `INSERT INTO file_associations (extension, program_path) VALUES ($1, $2)
     ON CONFLICT(extension) DO UPDATE SET program_path = $2`,
    [extension.toLowerCase(), programPath]
  );
}

export async function removeAssociation(extension: string): Promise<void> {
  const d = await getDb();
  await d.execute("DELETE FROM file_associations WHERE extension = $1", [extension.toLowerCase()]);
}

export async function getAllAssociations(): Promise<FileAssociation[]> {
  const d = await getDb();
  return await d.select<FileAssociation[]>(
    "SELECT id, extension, program_path FROM file_associations ORDER BY extension"
  );
}
