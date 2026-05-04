interface ContextMenuProps {
  path: string;
  name: string;
  isDir: boolean;
  x: number;
  y: number;
  onTagClick: (path: string, x: number, y: number) => void;
  onAssocClick: (name: string, x: number, y: number) => void;
  onClose: () => void;
}

/** 파일/폴더 우클릭 컨텍스트 메뉴 */
export default function ContextMenu({
  path,
  name,
  isDir,
  x,
  y,
  onTagClick,
  onAssocClick,
  onClose,
}: ContextMenuProps) {
  return (
    <div className="context-menu" style={{ top: y, left: x }}>
      <button
        className="context-menu-item"
        onMouseDown={(e) => {
          e.preventDefault();
          onTagClick(path, x, y);
          onClose();
        }}
      >
        🏷 Tags
      </button>
      {!isDir && (
        <button
          className="context-menu-item"
          onMouseDown={(e) => {
            e.preventDefault();
            onAssocClick(name, x, y);
            onClose();
          }}
        >
          ⚙ Open with...
        </button>
      )}
    </div>
  );
}
