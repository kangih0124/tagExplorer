import { useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { FileEntry, ReadmeInfo } from "../types";

export interface UseDirectoryReturn {
  currentPath: string;
  entries: FileEntry[];
  loading: boolean;
  error: string | null;
  readme: ReadmeInfo | null;
  showReadme: boolean;
  setShowReadme: (v: boolean) => void;
  setEntries: (entries: FileEntry[]) => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  loadDirectory: (path: string) => Promise<void>;
  inputPath: string;
  setInputPath: (path: string) => void;
}

/** 디렉토리 탐색, README 로드, 마지막 경로 저장을 관리하는 훅 */
export function useDirectory(): UseDirectoryReturn {
  const [currentPath, setCurrentPath] = useState("");
  const [inputPath, setInputPath] = useState("");
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readme, setReadme] = useState<ReadmeInfo | null>(null);
  const [showReadme, setShowReadme] = useState(true);

  const loadDirectory = useCallback(async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<FileEntry[]>("read_directory", { path });
      setEntries(result);
      setCurrentPath(path);
      setInputPath(path);
      localStorage.setItem("lastPath", path);
      try {
        const readmeResult = await invoke<ReadmeInfo | null>("get_readme", { path });
        setReadme(readmeResult);
        setShowReadme(true);
      } catch {
        setReadme(null);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    currentPath,
    entries,
    loading,
    error,
    readme,
    showReadme,
    setShowReadme,
    setEntries,
    setError,
    setLoading,
    loadDirectory,
    inputPath,
    setInputPath,
  };
}
