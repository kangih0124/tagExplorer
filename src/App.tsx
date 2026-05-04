import { useRef, useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useVirtualizer } from "@tanstack/react-virtual";
import Markdown from "react-markdown";
import type { FileEntry } from "./types";
import { useDirectory, useSearch, useFavorites, useTagFilter } from "./hooks";
import { getAssociation } from "./fileAssoc";
import { formatSize, formatDate, shortenPath } from "./utils";
import TagPopover from "./TagPopover";
import TagFilter from "./TagFilter";
import ContextMenu from "./ContextMenu";
import AssocPopover from "./AssocPopover";
import "./App.css";

function App() {
  const dir = useDirectory();
  const search = useSearch({
    currentPath: dir.currentPath,
    loadDirectory: dir.loadDirectory,
    setEntries: dir.setEntries,
    setLoading: dir.setLoading,
    setError: dir.setError,
  });
  const fav = useFavorites();
  const tags = useTagFilter(dir.entries);

  const [appReady, setAppReady] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [tagPopover, setTagPopover] = useState<{ path: string; x: number; y: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ path: string; name: string; isDir: boolean; x: number; y: number } | null>(null);
  const [assocPopover, setAssocPopover] = useState<{ ext: string; x: number; y: number; currentProgram: string | null } | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const parentRef = useRef<HTMLDivElement>(null);
  const pathInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 앱 시작 시 마지막 경로 또는 홈 디렉토리 로드
  useEffect(() => {
    (async () => {
      const lastPath = localStorage.getItem("lastPath");
      if (lastPath) {
        try {
          await dir.loadDirectory(lastPath);
          fav.refreshFavorites();
          setAppReady(true);
          return;
        } catch {
          // 저장된 경로가 유효하지 않으면 홈으로 폴백
        }
      }
      try {
        const home = await invoke<string>("get_home_dir");
        await dir.loadDirectory(home);
      } catch {
        await dir.loadDirectory("C:\\");
      }
      fav.refreshFavorites();
      setAppReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // F1: 경로 입력 포커스 + 즐겨찾기, F2: 검색 포커스
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "F1") {
        e.preventDefault();
        pathInputRef.current?.focus();
        fav.setShowFavDropdown(true);
        fav.setFavSelectedIndex(-1);
      }
      if (e.key === "F2") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // entries 변경 시 선택 초기화 + 파일 목록에 포커스 복원
  useEffect(() => {
    setSelectedIndex(-1);
    // 입력 필드에 포커스가 있으면 빼앗지 않음
    const active = document.activeElement;
    if (active?.tagName === "INPUT") return;
    parentRef.current?.focus();
  }, [dir.entries]);

  const handleGoUp = useCallback(() => {
    const parent = dir.currentPath.replace(/\\[^\\]+\\?$/, "");
    if (parent && parent !== dir.currentPath) {
      search.setSearchQuery("");
      dir.loadDirectory(parent.endsWith("\\") ? parent : parent + "\\");
    }
  }, [dir.currentPath, dir.loadDirectory, search]);

  // 태그 필터 적용
  const filteredEntries = tags.activeTagId !== null
    ? dir.entries.filter((e) => tags.taggedPaths.has(e.path))
    : dir.entries;

  // ".." 상위 폴더 항목 추가
  const parentPath = dir.currentPath.replace(/\\[^\\]+\\?$/, "");
  const hasParent = parentPath && parentPath !== dir.currentPath;
  const displayEntries: FileEntry[] = hasParent
    ? [
        {
          name: "..",
          path: parentPath.endsWith("\\") ? parentPath : parentPath + "\\",
          is_dir: true,
          size: 0,
          modified: 0,
        },
        ...filteredEntries,
      ]
    : filteredEntries;

  const isSearching = search.searchQuery.trim().length > 0;

  const virtualizer = useVirtualizer({
    count: displayEntries.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => (isSearching ? 48 : 32),
    overscan: 20,
  });

  /** 그리드 뷰에서 한 행의 아이템 수를 계산 */
  const getGridColumns = useCallback(() => {
    const container = parentRef.current;
    if (!container) return 1;
    // grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)) + gap 4px + padding 8px
    const width = container.clientWidth - 16; // padding 좌우 8px
    const minItemWidth = 100 + 4; // minmax(100px) + gap
    return Math.max(1, Math.floor(width / minItemWidth));
  }, []);

  // 키보드 네비게이션
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (displayEntries.length === 0) return;

      const isGrid = viewMode === "grid";
      const cols = isGrid ? getGridColumns() : 1;

      switch (e.key) {
        case "ArrowRight": {
          if (!isGrid) break;
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, displayEntries.length - 1));
          break;
        }
        case "ArrowLeft": {
          if (!isGrid) break;
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        }
        case "ArrowDown":
          e.preventDefault();
          if (isGrid) {
            setSelectedIndex((prev) => Math.min(prev + cols, displayEntries.length - 1));
          } else {
            setSelectedIndex((prev) => {
              const next = Math.min(prev + 1, displayEntries.length - 1);
              virtualizer.scrollToIndex(next);
              return next;
            });
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          if (isGrid) {
            setSelectedIndex((prev) => Math.max(prev - cols, 0));
          } else {
            setSelectedIndex((prev) => {
              const next = Math.max(prev - 1, 0);
              virtualizer.scrollToIndex(next);
              return next;
            });
          }
          break;
        case "Enter": {
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < displayEntries.length) {
            const entry = displayEntries[selectedIndex];
            if (entry.is_dir) dir.loadDirectory(entry.path);
          }
          break;
        }
        case "Backspace":
          if (document.activeElement?.tagName !== "INPUT") {
            e.preventDefault();
            handleGoUp();
          }
          break;
        case "Home":
          e.preventDefault();
          setSelectedIndex(0);
          if (!isGrid) virtualizer.scrollToIndex(0);
          break;
        case "End":
          e.preventDefault();
          setSelectedIndex(displayEntries.length - 1);
          if (!isGrid) virtualizer.scrollToIndex(displayEntries.length - 1);
          break;
        case "PageDown": {
          e.preventDefault();
          const container = parentRef.current;
          if (!container) break;
          if (isGrid) {
            const rowsPerPage = Math.floor(container.clientHeight / 88);
            const next = Math.min(selectedIndex + rowsPerPage * cols, displayEntries.length - 1);
            setSelectedIndex(next);
          } else {
            const rowHeight = isSearching ? 48 : 32;
            const pageSize = Math.floor(container.clientHeight / rowHeight);
            const next = Math.min(selectedIndex + pageSize, displayEntries.length - 1);
            setSelectedIndex(next);
            virtualizer.scrollToIndex(next);
          }
          break;
        }
        case "PageUp": {
          e.preventDefault();
          const container = parentRef.current;
          if (!container) break;
          if (isGrid) {
            const rowsPerPage = Math.floor(container.clientHeight / 88);
            const next = Math.max(selectedIndex - rowsPerPage * cols, 0);
            setSelectedIndex(next);
          } else {
            const rowHeight = isSearching ? 48 : 32;
            const pageSize = Math.floor(container.clientHeight / rowHeight);
            const next = Math.max(selectedIndex - pageSize, 0);
            setSelectedIndex(next);
            virtualizer.scrollToIndex(next);
          }
          break;
        }
        default: {
          const char = e.key;
          if (/^[a-zA-Z0-9]$/.test(char)) {
            const lower = char.toLowerCase();
            const startIdx = selectedIndex + 1;
            for (let i = 0; i < displayEntries.length; i++) {
              const idx = (startIdx + i) % displayEntries.length;
              const name = displayEntries[idx].name;
              if (name !== ".." && name.toLowerCase().startsWith(lower)) {
                setSelectedIndex(idx);
                if (!isGrid) virtualizer.scrollToIndex(idx);
                break;
              }
            }
          }
          break;
        }
      }
    },
    [displayEntries, selectedIndex, dir.loadDirectory, handleGoUp, isSearching, virtualizer, viewMode, getGridColumns]
  );

  if (!appReady) {
    return (
      <main className="app">
        <div className="status" style={{ paddingTop: "40vh" }}>Loading...</div>
      </main>
    );
  }

  return (
    <main className="app">
      {/* 툴바: 경로 입력 + 즐겨찾기 + 검색 */}
      <div className="toolbar">
        <div className="path-wrapper">
          <form
            className="path-form"
            onSubmit={(e) => {
              e.preventDefault();
              fav.setShowFavDropdown(false);
              dir.loadDirectory(dir.inputPath);
              setTimeout(() => parentRef.current?.focus(), 100);
            }}
          >
            <input
              ref={pathInputRef}
              className="path-input"
              value={dir.inputPath}
              onChange={(e) => dir.setInputPath(e.target.value)}
              onFocus={() => {
                fav.setShowFavDropdown(true);
                fav.setFavSelectedIndex(-1);
              }}
              onBlur={() => setTimeout(() => fav.setShowFavDropdown(false), 200)}
              onKeyDown={(e) => {
                if (!fav.showFavDropdown || fav.favorites.length === 0) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  fav.setFavSelectedIndex((prev) =>
                    Math.min(prev + 1, fav.favorites.length - 1)
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  fav.setFavSelectedIndex((prev) => Math.max(prev - 1, 0));
                } else if (e.key === "Enter" && fav.favSelectedIndex >= 0) {
                  e.preventDefault();
                  const f = fav.favorites[fav.favSelectedIndex];
                  fav.setShowFavDropdown(false);
                  fav.setFavSelectedIndex(-1);
                  dir.loadDirectory(f.path);
                  setTimeout(() => parentRef.current?.focus(), 100);
                } else if (e.key === "Escape") {
                  fav.setShowFavDropdown(false);
                  fav.setFavSelectedIndex(-1);
                }
              }}
              aria-label="Directory path"
            />
          </form>
          {fav.showFavDropdown && (
            <div className="fav-dropdown">
              <div className="fav-dropdown-header">
                <span>Favorites</span>
                <button
                  className="fav-add-btn"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    fav.handleAddFavorite(dir.currentPath);
                  }}
                  aria-label="Add current path to favorites"
                >
                  + Add current
                </button>
              </div>
              {fav.favorites.length === 0 ? (
                <div className="fav-empty">No favorites yet</div>
              ) : (
                fav.favorites.map((f, idx) => (
                  <div
                    key={f.id}
                    className={`fav-item ${fav.favSelectedIndex === idx ? "fav-selected" : ""}`}
                  >
                    <button
                      className="fav-item-btn"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        fav.setShowFavDropdown(false);
                        dir.loadDirectory(f.path);
                        setTimeout(() => parentRef.current?.focus(), 100);
                      }}
                    >
                      <span className="fav-name">{f.name}</span>
                      <span className="fav-path">{f.path}</span>
                    </button>
                    <span
                      className="fav-delete"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fav.handleRemoveFavorite(f.id);
                      }}
                      role="button"
                      aria-label={`Remove ${f.name}`}
                    >
                      ✕
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        <div className="search-wrapper">
          <input
            ref={searchInputRef}
            className="search-input"
            value={search.searchQuery}
            onChange={(e) => search.setSearchQuery(e.target.value)}
            placeholder="Search files..."
            aria-label="Search files"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                parentRef.current?.focus();
                setSelectedIndex(0);
              }
            }}
          />
          {search.searchQuery && (
            <button
              className="search-clear"
              onClick={() => {
                search.setSearchQuery("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {dir.error && <div className="error">{dir.error}</div>}

      {/* 메인 콘텐츠: 파일 목록 + README 패널 */}
      <div className="content">
        <div className="file-panel">
          <div className="action-bar">
            <div className="view-toggle">
              <button
                className={`view-toggle-btn ${viewMode === "list" ? "active" : ""}`}
                onClick={() => {
                  setViewMode("list");
                  parentRef.current?.focus();
                }}
                aria-label="List view"
              >
                ☰
              </button>
              <button
                className={`view-toggle-btn ${viewMode === "grid" ? "active" : ""}`}
                onClick={() => {
                  setViewMode("grid");
                  parentRef.current?.focus();
                }}
                aria-label="Grid view"
              >
                ▦
              </button>
            </div>
          </div>
          {viewMode === "list" && (
            <div className="file-header">
              <span className="col-name">Name</span>
              <span className="col-size">Size</span>
              <span className="col-date">Modified</span>
            </div>
          )}

          <div className={`file-list ${viewMode === "grid" ? "file-list-grid" : ""}`} ref={parentRef} onKeyDown={handleKeyDown} tabIndex={0}>
            {dir.loading ? (
              <div className="status">Loading...</div>
            ) : displayEntries.length === 0 ? (
              <div className="status">
                {tags.activeTagId !== null ? "No tagged files" : "Empty directory"}
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid-container">
                {displayEntries.map((entry, idx) => {
                  const entryTags = tags.fileTagsMap[entry.path] || [];
                  return (
                    <div
                      key={entry.path}
                      className={`grid-item ${entry.is_dir ? "dir" : "file"} ${
                        idx === selectedIndex ? "selected" : ""
                      }`}
                      onClick={() => {
                        if (tagPopover || contextMenu || assocPopover) {
                          setTagPopover(null);
                          setContextMenu(null);
                          setAssocPopover(null);
                          tags.refreshTags();
                          return;
                        }
                        setSelectedIndex(idx);
                      }}
                      onDoubleClick={async () => {
                        if (entry.is_dir) {
                          dir.loadDirectory(entry.path);
                        } else {
                          const ext = entry.name.includes(".")
                            ? "." + entry.name.split(".").pop()!.toLowerCase()
                            : "";
                          try {
                            const customProgram = ext ? await getAssociation(ext) : null;
                            await invoke("open_file", {
                              filePath: entry.path,
                              programPath: customProgram || "",
                            });
                          } catch (e) {
                            dir.setError(String(e));
                          }
                        }
                      }}
                      onContextMenu={(e) => {
                        if (entry.name === "..") return;
                        e.preventDefault();
                        setContextMenu({
                          path: entry.path,
                          name: entry.name,
                          isDir: entry.is_dir,
                          x: e.clientX,
                          y: e.clientY,
                        });
                        setTagPopover(null);
                        setAssocPopover(null);
                      }}
                    >
                      <div className="grid-icon">{entry.is_dir ? "📁" : "📄"}</div>
                      <div className="grid-name">{entry.name}</div>
                      {entryTags.length > 0 && (
                        <div className="grid-tags">
                          {entryTags.map((t) => (
                            <span key={t.id} className="inline-tag">{t.name}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  width: "100%",
                  position: "relative",
                }}
              >
                {virtualizer.getVirtualItems().map((virtualItem) => {
                  const entry = displayEntries[virtualItem.index];
                  const entryTags = tags.fileTagsMap[entry.path] || [];
                  return (
                    <div
                      key={virtualItem.key}
                      className={`file-row ${entry.is_dir ? "dir" : "file"} ${
                        virtualItem.index === selectedIndex ? "selected" : ""
                      }`}
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        width: "100%",
                        height: `${virtualItem.size}px`,
                        transform: `translateY(${virtualItem.start}px)`,
                      }}
                      onClick={() => {
                        if (tagPopover || contextMenu || assocPopover) {
                          setTagPopover(null);
                          setContextMenu(null);
                          setAssocPopover(null);
                          tags.refreshTags();
                          return;
                        }
                        setSelectedIndex(virtualItem.index);
                      }}
                      onDoubleClick={async () => {
                        if (entry.is_dir) {
                          dir.loadDirectory(entry.path);
                        } else {
                          const ext = entry.name.includes(".")
                            ? "." + entry.name.split(".").pop()!.toLowerCase()
                            : "";
                          try {
                            const customProgram = ext ? await getAssociation(ext) : null;
                            await invoke("open_file", {
                              filePath: entry.path,
                              programPath: customProgram || "",
                            });
                          } catch (e) {
                            dir.setError(String(e));
                          }
                        }
                      }}
                      onContextMenu={(e) => {
                        if (entry.name === "..") return;
                        e.preventDefault();
                        setContextMenu({
                          path: entry.path,
                          name: entry.name,
                          isDir: entry.is_dir,
                          x: e.clientX,
                          y: e.clientY,
                        });
                        setTagPopover(null);
                        setAssocPopover(null);
                      }}
                      role={entry.is_dir ? "button" : undefined}
                      tabIndex={entry.is_dir ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (entry.is_dir && (e.key === "Enter" || e.key === " ")) {
                          dir.loadDirectory(entry.path);
                        }
                      }}
                    >
                      <span className="col-name">
                        {entry.is_dir ? "📁" : "📄"} {entry.name}
                        {entryTags.map((t) => (
                          <span key={t.id} className="inline-tag">
                            {t.name}
                          </span>
                        ))}
                        {isSearching && entry.name !== ".." && (
                          <span className="search-path">
                            {shortenPath(entry.path, dir.currentPath)}
                          </span>
                        )}
                      </span>
                      <span className="col-size">
                        {entry.is_dir ? "-" : formatSize(entry.size)}
                      </span>
                      <span className="col-date">{formatDate(entry.modified)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {dir.showReadme && dir.readme && (
          <div className="readme-panel">
            <div className="readme-header">
              <span className="readme-title">📖 {dir.readme.filename}</span>
              <button
                className="readme-close"
                onClick={() => dir.setShowReadme(false)}
                aria-label="Close readme"
              >
                ✕
              </button>
            </div>
            <div className="readme-content" tabIndex={0}>
              {dir.readme.is_markdown ? (
                <Markdown>{dir.readme.content}</Markdown>
              ) : (
                <pre>{dir.readme.content}</pre>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 태그 필터 바 */}
      {Object.keys(tags.fileTagsMap).length > 0 && (
        <TagFilter
          activeTagId={tags.activeTagId}
          currentDir={dir.currentPath}
          onFilterChange={tags.setActiveTagId}
          onTagDeleted={tags.refreshTags}
          refreshKey={tags.tagRefreshKey}
        />
      )}

      {/* 태그 팝오버 */}
      {tagPopover && (
        <TagPopover
          filePath={tagPopover.path}
          currentDir={dir.currentPath}
          position={{ x: tagPopover.x, y: tagPopover.y }}
          onClose={() => {
            setTagPopover(null);
            tags.refreshTags();
          }}
        />
      )}

      {/* 컨텍스트 메뉴 */}
      {contextMenu && (
        <ContextMenu
          path={contextMenu.path}
          name={contextMenu.name}
          isDir={contextMenu.isDir}
          x={contextMenu.x}
          y={contextMenu.y}
          onTagClick={(path, x, y) => setTagPopover({ path, x, y })}
          onAssocClick={async (name, x, y) => {
            const ext = name.includes(".")
              ? "." + name.split(".").pop()!.toLowerCase()
              : "";
            const current = ext ? await getAssociation(ext) : null;
            setAssocPopover({ ext, x, y, currentProgram: current });
          }}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* 파일 연결 프로그램 팝오버 */}
      {assocPopover && (
        <AssocPopover
          ext={assocPopover.ext}
          x={assocPopover.x}
          y={assocPopover.y}
          currentProgram={assocPopover.currentProgram}
          onClose={() => setAssocPopover(null)}
        />
      )}
    </main>
  );
}

export default App;
