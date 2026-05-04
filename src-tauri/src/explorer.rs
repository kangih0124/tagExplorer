use serde::Serialize;
use std::path::Path;
use std::time::UNIX_EPOCH;
use tauri::State;

use crate::cache::DirCache;

#[derive(Debug, Clone, Serialize)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    /// UNIX epoch 기준 밀리초
    pub modified: u64,
}

/// 디렉토리를 읽고 정렬된 항목을 반환한다.
/// 폴더 우선, 이름순 정렬. 5초 TTL 메모리 캐시 사용.
#[tauri::command]
pub fn read_directory(path: &str, cache: State<'_, DirCache>) -> Result<Vec<FileEntry>, String> {
    if let Some(cached) = cache.get(path) {
        return Ok(cached);
    }

    let dir = Path::new(path);
    if !dir.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }

    let mut entries: Vec<FileEntry> = std::fs::read_dir(dir)
        .map_err(|e| format!("Failed to read directory: {}", e))?
        .filter_map(|entry| {
            let entry = entry.ok()?;
            let metadata = entry.metadata().ok()?;
            let modified = metadata
                .modified()
                .ok()?
                .duration_since(UNIX_EPOCH)
                .ok()?
                .as_millis() as u64;

            Some(FileEntry {
                name: entry.file_name().to_string_lossy().to_string(),
                path: entry.path().to_string_lossy().to_string(),
                is_dir: metadata.is_dir(),
                size: metadata.len(),
                modified,
            })
        })
        .collect();

    // 폴더 우선, 이름순 정렬
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });

    cache.insert(path.to_string(), entries.clone());
    Ok(entries)
}

/// 파일명 기준 검색. ignore 크레이트(ripgrep 엔진) 사용.
/// 최대 깊이 10, 기본 최대 결과 200개.
#[tauri::command]
pub fn search_files(
    path: &str,
    query: &str,
    max_results: Option<usize>,
) -> Result<Vec<FileEntry>, String> {
    use ignore::WalkBuilder;

    let limit = max_results.unwrap_or(200);
    let dir = Path::new(path);
    if !dir.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }

    let query_lower = query.to_lowercase();
    let mut results = Vec::new();

    let walker = WalkBuilder::new(dir)
        .hidden(false)
        .max_depth(Some(10))
        .build();

    for entry in walker {
        if results.len() >= limit {
            break;
        }
        let entry = match entry {
            Ok(e) => e,
            Err(_) => continue,
        };
        let name = entry.file_name().to_string_lossy().to_string();
        if !name.to_lowercase().contains(&query_lower) {
            continue;
        }
        // 루트 디렉토리 자체는 건너뜀
        if entry.path() == dir {
            continue;
        }
        let metadata = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };
        let modified = metadata
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        results.push(FileEntry {
            name,
            path: entry.path().to_string_lossy().to_string(),
            is_dir: metadata.is_dir(),
            size: metadata.len(),
            modified,
        });
    }

    Ok(results)
}

/// 사용자 홈 디렉토리 경로를 반환한다.
#[tauri::command]
pub fn get_home_dir() -> Result<String, String> {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().to_string())
        .ok_or_else(|| "Could not determine home directory".to_string())
}

#[derive(Debug, Serialize)]
pub struct ReadmeInfo {
    pub filename: String,
    pub content: String,
    /// .md이면 true, 그 외 false
    pub is_markdown: bool,
}

/// 디렉토리에 README 파일이 있으면 내용을 반환한다.
/// 여러 README가 있으면 가장 최근 수정된 파일을 선택한다.
#[tauri::command]
pub fn get_readme(path: &str) -> Result<Option<ReadmeInfo>, String> {
    let dir = Path::new(path);
    if !dir.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }

    let candidates = [
        "README.md",
        "readme.md",
        "README.txt",
        "readme.txt",
        "README",
        "Readme.md",
    ];

    let mut best: Option<(String, std::time::SystemTime)> = None;

    for candidate in &candidates {
        let file_path = dir.join(candidate);
        if file_path.is_file() {
            if let Ok(meta) = file_path.metadata() {
                if let Ok(modified) = meta.modified() {
                    match &best {
                        None => best = Some((candidate.to_string(), modified)),
                        Some((_, best_time)) if modified > *best_time => {
                            best = Some((candidate.to_string(), modified));
                        }
                        _ => {}
                    }
                }
            }
        }
    }

    match best {
        None => Ok(None),
        Some((filename, _)) => {
            let file_path = dir.join(&filename);
            let content = std::fs::read_to_string(&file_path)
                .map_err(|e| format!("Failed to read {}: {}", filename, e))?;
            let is_markdown = filename.to_lowercase().ends_with(".md");
            Ok(Some(ReadmeInfo {
                filename,
                content,
                is_markdown,
            }))
        }
    }
}

/// 파일을 지정 프로그램 또는 기본 프로그램으로 실행한다.
#[tauri::command]
pub fn open_file(file_path: &str, program_path: &str) -> Result<(), String> {
    if program_path.is_empty() {
        open::that(file_path).map_err(|e| format!("Failed to open file: {}", e))
    } else {
        std::process::Command::new(program_path)
            .arg(file_path)
            .spawn()
            .map_err(|e| format!("Failed to launch program: {}", e))?;
        Ok(())
    }
}
