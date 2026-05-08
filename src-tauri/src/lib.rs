mod auth;
mod commands;
mod crypto;
mod db;
mod models;

use db::Database;
use std::path::PathBuf;

fn get_db_path() -> Result<PathBuf, String> {
    if let Ok(path) = std::env::var("NOTEBOOK_DB_PATH") {
        return Ok(PathBuf::from(path));
    }

    if let Some(home) = dirs_next() {
        return Ok(home.join("notebook").join("data.db"));
    }

    Err("无法确定数据存储路径".into())
}

#[cfg(target_os = "windows")]
fn dirs_next() -> Option<PathBuf> {
    std::env::var("APPDATA")
        .ok()
        .map(|p| PathBuf::from(p).join("notebook"))
}

#[cfg(not(target_os = "windows"))]
fn dirs_next() -> Option<PathBuf> {
    dirs::data_dir().map(|p| p.join("notebook"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let db_path = get_db_path().expect("Failed to determine database path");
    let database = Database::new(db_path).expect("Failed to initialize database");

    tauri::Builder::default()
        .manage(database)
        .invoke_handler(tauri::generate_handler![
            commands::register,
            commands::login,
            commands::logout,
            commands::create_collection,
            commands::list_collections,
            commands::delete_collection,
            commands::create_file,
            commands::list_files,
            commands::read_file,
            commands::save_file,
            commands::delete_file,
            commands::upload_image,
            commands::read_image,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
