import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { FileEntry } from "../types";

interface UseSearchParams {
  currentPath: string;
  loadDirectory: (path: string) => Promise<void>;
  setEntries: (entries: FileEntry[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

/** 실시간 파일 검색 (300ms 디바운스) */
export function useSearch({
  currentPath,
  loadDirectory,
  setEntries,
  setLoading,
  setError,
}: UseSearchParams) {
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!currentPath) return;
    if (!searchQuery.trim()) {
      if (searchQuery === "") {
        loadDirectory(currentPath);
      }
      return;
    }
    const timer = setTimeout(() => {
      (async () => {
        setLoading(true);
        setError(null);
        try {
          const result = await invoke<FileEntry[]>("search_files", {
            path: currentPath,
            query: searchQuery,
            maxResults: 200,
          });
          setEntries(result);
        } catch (e) {
          setError(String(e));
        } finally {
          setLoading(false);
        }
      })();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, currentPath]);

  return { searchQuery, setSearchQuery };
}
