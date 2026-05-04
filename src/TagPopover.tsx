import { useState, useEffect, useRef } from "react";
import type { Tag } from "./tags";
import {
  createTag,
  deleteTag,
  addTagToPath,
  removeTagFromPath,
  getTagsForPath,
  getTagsInDirectory,
} from "./tags";

interface TagPopoverProps {
  filePath: string;
  currentDir: string;
  onClose: () => void;
  position: { x: number; y: number };
}

export default function TagPopover({ filePath, currentDir, onClose, position }: TagPopoverProps) {
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [fileTags, setFileTags] = useState<Tag[]>([]);
  const [newTagName, setNewTagName] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    loadData();
  }, [filePath]);

  useEffect(() => {
    // 마운트 직후 150ms 동안 바깥 클릭 무시
    mountedRef.current = false;
    const mountTimer = setTimeout(() => { mountedRef.current = true; }, 150);

    const handler = (e: MouseEvent) => {
      if (!mountedRef.current) return;
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => {
      clearTimeout(mountTimer);
      document.removeEventListener("mousedown", handler);
    };
  }, [onClose]);

  async function loadData() {
    const [dirTags, current] = await Promise.all([
      getTagsInDirectory(currentDir),
      getTagsForPath(filePath),
    ]);
    // show directory tags + any tags on this file (union, deduplicated)
    const tagMap = new Map<number, Tag>();
    dirTags.forEach((t) => tagMap.set(t.id, t));
    current.forEach((t) => tagMap.set(t.id, t));
    setAllTags(Array.from(tagMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
    setFileTags(current);
  }

  async function handleToggleTag(tag: Tag) {
    const hasTag = fileTags.some((t) => t.id === tag.id);
    if (hasTag) {
      await removeTagFromPath(filePath, tag.id);
    } else {
      await addTagToPath(filePath, tag.id);
    }
    await loadData();
  }

  async function handleCreateTag() {
    const name = newTagName.trim();
    if (!name) return;
    try {
      const tag = await createTag(name);
      await addTagToPath(filePath, tag.id);
      setNewTagName("");
      await loadData();
    } catch (e) {
      console.error("Failed to create tag:", e);
    }
  }

  // 팝오버가 화면 밖으로 나가지 않도록 위치 조정
  const [adjustedPos, setAdjustedPos] = useState(position);
  useEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      let y = position.y;
      let x = position.x;
      if (y + rect.height > window.innerHeight) {
        y = window.innerHeight - rect.height - 8;
      }
      if (x + rect.width > window.innerWidth) {
        x = window.innerWidth - rect.width - 8;
      }
      if (y < 0) y = 8;
      if (x < 0) x = 8;
      setAdjustedPos({ x, y });
    }
  }, [position, allTags]);

  return (
    <div
      ref={ref}
      className="tag-popover"
      style={{ top: adjustedPos.y, left: adjustedPos.x }}
    >
      <div className="tag-popover-title">Tags</div>
      <div className="tag-popover-list">
        {allTags.map((tag) => {
          const active = fileTags.some((t) => t.id === tag.id);
          return (
            <div key={tag.id} className="tag-popover-row">
              <button
                className={`tag-popover-item ${active ? "active" : ""}`}
                onClick={() => handleToggleTag(tag)}
              >
                {active ? "✓" : " "} {tag.name}
              </button>
              <span
                className="tag-popover-delete"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await deleteTag(tag.id);
                    await loadData();
                  } catch (err) {
                    console.error("Failed to delete tag:", err);
                  }
                }}
                role="button"
                aria-label={`Delete tag ${tag.name}`}
              >
                🗑
              </span>
            </div>
          );
        })}
      </div>
      <form
        className="tag-popover-create"
        onSubmit={(e) => {
          e.preventDefault();
          handleCreateTag();
        }}
      >
        <input
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          placeholder="New tag..."
          className="tag-popover-input"
          aria-label="New tag name"
        />
        <button type="submit" className="tag-popover-add">+</button>
      </form>
    </div>
  );
}
