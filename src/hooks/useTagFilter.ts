import { useState, useEffect } from "react";
import type { Tag } from "../tags";
import { getTagsForPath, getPathsByTag } from "../tags";
import type { FileEntry } from "../types";

/** 태그 필터링 및 파일별 태그 맵 관리 */
export function useTagFilter(entries: FileEntry[]) {
  const [activeTagId, setActiveTagId] = useState<number | null>(null);
  const [taggedPaths, setTaggedPaths] = useState<Set<string>>(new Set());
  const [fileTagsMap, setFileTagsMap] = useState<Record<string, Tag[]>>({});
  const [tagRefreshKey, setTagRefreshKey] = useState(0);

  // 태그 필터 변경 시 해당 태그의 경로 목록 로드
  useEffect(() => {
    if (activeTagId !== null) {
      getPathsByTag(activeTagId).then((paths) => setTaggedPaths(new Set(paths)));
    } else {
      setTaggedPaths(new Set());
    }
  }, [activeTagId, tagRefreshKey]);

  // 현재 디렉토리 항목들의 태그 로드
  useEffect(() => {
    async function loadFileTags() {
      const map: Record<string, Tag[]> = {};
      await Promise.all(
        entries.map(async (entry) => {
          const tags = await getTagsForPath(entry.path);
          if (tags.length > 0) map[entry.path] = tags;
        })
      );
      setFileTagsMap(map);
    }
    if (entries.length > 0) loadFileTags();
  }, [entries, tagRefreshKey]);

  function refreshTags() {
    setTagRefreshKey((k) => k + 1);
  }

  return {
    activeTagId,
    setActiveTagId,
    taggedPaths,
    fileTagsMap,
    tagRefreshKey,
    refreshTags,
  };
}
