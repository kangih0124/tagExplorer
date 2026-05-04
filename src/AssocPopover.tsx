import { useState, useEffect } from "react";
import { setAssociation, removeAssociation } from "./fileAssoc";

interface AssocPopoverProps {
  ext: string;
  x: number;
  y: number;
  currentProgram: string | null;
  onClose: () => void;
}

/** 확장자별 실행 프로그램 연결 팝오버 */
export default function AssocPopover({
  ext,
  x,
  y,
  currentProgram,
  onClose,
}: AssocPopoverProps) {
  const [program, setProgram] = useState(currentProgram || "");

  useEffect(() => {
    setProgram(currentProgram || "");
  }, [currentProgram]);

  return (
    <div className="assoc-popover" style={{ top: y, left: x }}>
      <div className="assoc-title">Open "{ext}" with:</div>
      <input
        className="assoc-input"
        value={program}
        onChange={(e) => setProgram(e.target.value)}
        placeholder="Program path (e.g. C:\...\code.exe)"
        aria-label="Program path"
      />
      <div className="assoc-actions">
        <button
          className="assoc-btn"
          onClick={async () => {
            if (program.trim()) {
              await setAssociation(ext, program.trim());
            }
            onClose();
          }}
        >
          Save
        </button>
        <button
          className="assoc-btn"
          onClick={async () => {
            await removeAssociation(ext);
            onClose();
          }}
        >
          Reset
        </button>
        <button className="assoc-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
