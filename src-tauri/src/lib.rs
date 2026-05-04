mod cache;
mod explorer;

use cache::DirCache;
use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create tags and file_tags tables",
            sql: "CREATE TABLE IF NOT EXISTS tags (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL UNIQUE
            );
            CREATE TABLE IF NOT EXISTS file_tags (
                id INTEGER PRIMARY KEY,
                path TEXT NOT NULL,
                tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                UNIQUE(path, tag_id)
            );
            CREATE INDEX IF NOT EXISTS idx_file_tags_path ON file_tags(path);
            CREATE INDEX IF NOT EXISTS idx_file_tags_tag ON file_tags(tag_id);",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create favorites table",
            sql: "CREATE TABLE IF NOT EXISTS favorites (
                id INTEGER PRIMARY KEY,
                path TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL
            );",
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "create file_associations table",
            sql: "CREATE TABLE IF NOT EXISTS file_associations (
                id INTEGER PRIMARY KEY,
                extension TEXT NOT NULL UNIQUE,
                program_path TEXT NOT NULL
            );",
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:tagexplorer.db", migrations)
                .build(),
        )
        .manage(DirCache::new())
        .invoke_handler(tauri::generate_handler![
            explorer::read_directory,
            explorer::search_files,
            explorer::get_home_dir,
            explorer::get_readme,
            explorer::open_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
