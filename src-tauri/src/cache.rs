use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use crate::explorer::FileEntry;

const CACHE_TTL: Duration = Duration::from_secs(5);
const MAX_CACHE_ENTRIES: usize = 50;

struct CacheEntry {
    entries: Vec<FileEntry>,
    created: Instant,
}

pub struct DirCache {
    map: Mutex<HashMap<String, CacheEntry>>,
}

impl DirCache {
    pub fn new() -> Self {
        Self {
            map: Mutex::new(HashMap::new()),
        }
    }

    /// 캐시된 항목이 유효하면 반환한다.
    pub fn get(&self, path: &str) -> Option<Vec<FileEntry>> {
        let map = self.map.lock().ok()?;
        let entry = map.get(path)?;
        if entry.created.elapsed() < CACHE_TTL {
            Some(entry.entries.clone())
        } else {
            None
        }
    }

    /// 캐시에 항목을 삽입한다. 한도 초과 시 가장 오래된 항목을 제거한다.
    pub fn insert(&self, path: String, entries: Vec<FileEntry>) {
        if let Ok(mut map) = self.map.lock() {
            // 만료된 항목 제거
            map.retain(|_, v| v.created.elapsed() < CACHE_TTL);

            // 한도 초과 시 가장 오래된 항목 제거
            if map.len() >= MAX_CACHE_ENTRIES {
                if let Some(oldest_key) = map
                    .iter()
                    .min_by_key(|(_, v)| v.created)
                    .map(|(k, _)| k.clone())
                {
                    map.remove(&oldest_key);
                }
            }

            map.insert(path, CacheEntry {
                entries,
                created: Instant::now(),
            });
        }
    }

    /// 특정 경로의 캐시를 무효화한다.
    #[allow(dead_code)]
    pub fn invalidate(&self, path: &str) {
        if let Ok(mut map) = self.map.lock() {
            map.remove(path);
        }
    }
}
