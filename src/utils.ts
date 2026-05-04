/** 바이트 수를 읽기 좋은 단위로 변환 */
export function formatSize(bytes: number): string {
  if (bytes === 0) return "-";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** 밀리초 타임스탬프를 한국어 날짜 문자열로 변환 */
export function formatDate(ms: number): string {
  if (ms === 0) return "-";
  return new Date(ms).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** 현재 디렉토리 기준 상대 경로의 부모 폴더를 축약 표시 */
export function shortenPath(fullPath: string, basePath: string): string {
  const lastSep = fullPath.lastIndexOf("\\");
  if (lastSep < 0) return "";
  const parentDir = fullPath.substring(0, lastSep);

  const base = basePath.endsWith("\\") ? basePath.slice(0, -1) : basePath;
  let relative = parentDir.startsWith(base)
    ? parentDir.substring(base.length).replace(/^\\/, "")
    : parentDir;

  if (!relative) return "";

  const parts = relative.split("\\");
  if (parts.length <= 3) return relative;
  return "...\\" + parts.slice(-3).join("\\");
}
