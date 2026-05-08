use crate::crypto;
use crate::db::Database;
use crate::models::{Collection, FileItem};
use rusqlite::params;
use tauri::State;
use uuid::Uuid;

fn now() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let d = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    let secs = d.as_secs();
    let days = secs / 86400;
    let time_of_day = secs % 86400;

    let (y, m, day) = days_to_date(days as i64);
    let h = time_of_day / 3600;
    let min = (time_of_day % 3600) / 60;
    let s = time_of_day % 60;

    format!(
        "{:04}-{:02}-{:02} {:02}:{:02}:{:02}",
        y, m, day, h, min, s
    )
}

fn days_to_date(mut days: i64) -> (i64, i64, i64) {
    days += 719468;
    let era = if days >= 0 { days } else { days - 146096 } / 146097;
    let doe = days - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    (y, m, day)
}

fn validate_password(password: &str) -> Result<(), String> {
    if password.len() < 8 {
        return Err("密码至少需要8个字符".into());
    }
    if !password.chars().any(|c| c.is_uppercase()) {
        return Err("密码需要包含大写字母".into());
    }
    if !password.chars().any(|c| c.is_lowercase()) {
        return Err("密码需要包含小写字母".into());
    }
    if !password.chars().any(|c| c.is_ascii_digit()) {
        return Err("密码需要包含数字".into());
    }
    if !password.chars().any(|c| "!@#$%^&*()_+-=[]{};':\"\\|,.<>/?".contains(c)) {
        return Err("密码需要包含特殊字符".into());
    }
    Ok(())
}

#[tauri::command]
pub fn register(state: State<Database>, username: String, password: String) -> Result<String, String> {
    validate_password(&password)?;

    let conn = state.conn.lock().unwrap();
    let salt = crypto::generate_salt();
    let hash = crypto::hash_password(&password, &salt)?;
    let id = Uuid::new_v4().to_string();

    conn.execute(
        "INSERT INTO users (id, username, password_hash, salt) VALUES (?1, ?2, ?3, ?4)",
        params![id, username, hash, salt],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "用户名已存在".to_string()
        } else {
            format!("注册失败: {}", e)
        }
    })?;

    Ok("ok".into())
}

#[tauri::command]
pub fn login(state: State<Database>, username: String, password: String) -> Result<String, String> {
    let conn = state.conn.lock().unwrap();

    let (hash, salt): (String, String) = conn
        .query_row(
            "SELECT password_hash, salt FROM users WHERE username = ?1",
            params![username],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .map_err(|_| "用户名或密码错误".to_string())?;

    let verify_hash = crypto::hash_password(&password, &salt)?;
    if verify_hash != hash {
        return Err("用户名或密码错误".into());
    }

    let key = crypto::derive_key(&password, &salt);
    state.set_key(key);

    Ok("ok".into())
}

#[tauri::command]
pub fn logout(state: State<Database>) -> Result<(), String> {
    let mut k = state.key.lock().unwrap();
    *k = None;
    Ok(())
}

#[tauri::command]
pub fn create_collection(state: State<Database>, name: String) -> Result<Collection, String> {
    let conn = state.conn.lock().unwrap();
    let id = Uuid::new_v4().to_string();
    let user_id: String = conn
        .query_row("SELECT id FROM users LIMIT 1", [], |row| row.get(0))
        .map_err(|_| "未找到用户".to_string())?;

    let created_at = now();

    conn.execute(
        "INSERT INTO collections (id, user_id, name, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![id, user_id, name, created_at],
    )
    .map_err(|e| e.to_string())?;

    Ok(Collection {
        id,
        name,
        created_at,
    })
}

#[tauri::command]
pub fn list_collections(state: State<Database>) -> Result<Vec<Collection>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare("SELECT id, name, created_at FROM collections ORDER BY created_at DESC")
        .map_err(|e| e.to_string())?;

    let list = stmt
        .query_map([], |row| {
            Ok(Collection {
                id: row.get(0)?,
                name: row.get(1)?,
                created_at: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(list)
}

#[tauri::command]
pub fn delete_collection(state: State<Database>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM files WHERE collection_id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM collections WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn create_file(
    state: State<Database>,
    collection_id: String,
    name: String,
) -> Result<FileItem, String> {
    let key = state.get_key().ok_or("未登录")?;
    let conn = state.conn.lock().unwrap();
    let id = Uuid::new_v4().to_string();
    let created_at = now();

    let encrypted = crypto::encrypt(&key, b"")?;

    conn.execute(
        "INSERT INTO files (id, collection_id, name, content, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![id, collection_id, name, encrypted, created_at, created_at],
    )
    .map_err(|e| e.to_string())?;

    Ok(FileItem {
        id,
        collection_id,
        name,
        created_at: created_at.clone(),
        updated_at: created_at,
    })
}

#[tauri::command]
pub fn list_files(state: State<Database>, collection_id: String) -> Result<Vec<FileItem>, String> {
    let conn = state.conn.lock().unwrap();
    let mut stmt = conn
        .prepare(
            "SELECT id, collection_id, name, created_at, updated_at FROM files WHERE collection_id = ?1 ORDER BY updated_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let list = stmt
        .query_map(params![collection_id], |row| {
            Ok(FileItem {
                id: row.get(0)?,
                collection_id: row.get(1)?,
                name: row.get(2)?,
                created_at: row.get(3)?,
                updated_at: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    Ok(list)
}

#[tauri::command]
pub fn read_file(state: State<Database>, id: String) -> Result<String, String> {
    let key = state.get_key().ok_or("未登录")?;
    let conn = state.conn.lock().unwrap();

    let encrypted: Vec<u8> = conn
        .query_row("SELECT content FROM files WHERE id = ?1", params![id], |row| {
            row.get(0)
        })
        .map_err(|e| e.to_string())?;

    let decrypted = crypto::decrypt(&key, &encrypted)?;
    String::from_utf8(decrypted).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn save_file(state: State<Database>, id: String, content: String) -> Result<(), String> {
    let key = state.get_key().ok_or("未登录")?;
    let conn = state.conn.lock().unwrap();

    let encrypted = crypto::encrypt(&key, content.as_bytes())?;

    conn.execute(
        "UPDATE files SET content = ?1, updated_at = datetime('now','localtime') WHERE id = ?2",
        params![encrypted, id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn delete_file(state: State<Database>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().unwrap();
    conn.execute("DELETE FROM images WHERE file_id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM files WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn upload_image(
    state: State<Database>,
    file_id: String,
    name: String,
    content_type: String,
    data: Vec<u8>,
) -> Result<String, String> {
    let key = state.get_key().ok_or("未登录")?;
    let conn = state.conn.lock().unwrap();
    let id = Uuid::new_v4().to_string();

    let encrypted_data = crypto::encrypt(&key, &data)?;

    conn.execute(
        "INSERT INTO images (id, file_id, data, content_type, name) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![id, file_id, encrypted_data, content_type, name],
    )
    .map_err(|e| e.to_string())?;

    Ok(id)
}

#[tauri::command]
pub fn read_image(state: State<Database>, id: String) -> Result<Vec<u8>, String> {
    let key = state.get_key().ok_or("未登录")?;
    let conn = state.conn.lock().unwrap();

    let encrypted: Vec<u8> = conn
        .query_row(
            "SELECT data FROM images WHERE id = ?1",
            params![id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    crypto::decrypt(&key, &encrypted)
}
