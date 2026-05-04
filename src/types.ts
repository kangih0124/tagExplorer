export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  /** milliseconds since UNIX epoch */
  modified: number;
}

export interface ReadmeInfo {
  filename: string;
  content: string;
  is_markdown: boolean;
}
