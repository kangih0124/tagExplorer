import { useState, useEffect } from "react";
import type { Tag } from "./tags";
import { deleteTag, getTagsInDirectory } from "./tags";

interface TagFilterProps {
  activeTagId: number | null;
  currentDir: string;
  onFilterChange: (tagId: number | null) => void;
  onTagDeleted: () => void;
  refreshKey: number;
}

export default function TagFilter({ activeTagId, currentDir, onFilterChange, onTagDeleted, refreshKey }: TagFilterProps) {
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    getTagsInDirectory(currentDir).then(setTags);
  }, [refreshKey, currentDir]);

  async function handleDeleteTag(tagId: number, e: React.MouseEvent) {
    e.stopPropagation();
    await deleteTag(tagId);
    if (activeTagId === tagId) onFilterChange(null);
    const updated = await getTagsInDirectory(currentDir);
    setTags(updated);
    onTagDeleted();
  }

  if (tags.length === 0) return null;

  return (
    <div className="tag-filter">
      <button
        className={`tag-chip ${activeTagId === null ? "active" : ""}`}
        onClick={() => onFilterChange(null)}
      >
        All
      </button>
      {tags.map((tag) => (
        <button
          key={tag.id}
          className={`tag-chip ${activeTagId === tag.id ? "active" : ""}`}
          onClick={() => onFilterChange(activeTagId === tag.id ? null : tag.id)}
        >
          {tag.name}
          <span
            className="tag-chip-delete"
            onClick={(e) => handleDeleteTag(tag.id, e)}
            role="button"
            aria-label={`Delete tag ${tag.name}`}
          >
            ✕
          </span>
        </button>
      ))}
    </div>
  );
}
