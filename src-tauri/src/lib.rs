use std::fs;
use std::sync::Mutex;
use rusqlite::types::{Value as SqlValue, ValueRef};
use rusqlite::{params_from_iter, Connection};
use serde::Deserialize;
use serde_json::{Map, Number, Value as JsonValue};
use tauri::{Manager, State};

struct DbState(Mutex<Connection>);

#[derive(Deserialize)]
struct SqlBatchItem {
    sql: String,
    #[serde(default)]
    params: Vec<JsonValue>,
}

fn json_to_sql(v: JsonValue) -> SqlValue {
    match v {
        JsonValue::Null => SqlValue::Null,
        JsonValue::Bool(b) => SqlValue::Integer(i64::from(b)),
        JsonValue::Number(n) => n
            .as_i64()
            .map(SqlValue::Integer)
            .unwrap_or_else(|| SqlValue::Real(n.as_f64().unwrap_or(0.0))),
        JsonValue::String(s) => SqlValue::Text(s),
        other => SqlValue::Text(other.to_string()),
    }
}

fn sql_ref_to_json(v: ValueRef<'_>) -> JsonValue {
    match v {
        ValueRef::Null => JsonValue::Null,
        ValueRef::Integer(i) => JsonValue::from(i),
        ValueRef::Real(f) => Number::from_f64(f).map_or(JsonValue::Null, JsonValue::Number),
        ValueRef::Text(b) | ValueRef::Blob(b) => {
            JsonValue::String(String::from_utf8_lossy(b).into_owned())
        }
    }
}

#[tauri::command]
fn db_exec(state: State<'_, DbState>, sql: String) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    conn.execute_batch(&sql).map_err(|e| e.to_string())
}

#[tauri::command]
fn db_run(state: State<'_, DbState>, sql: String, params: Vec<JsonValue>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    let bound = params.into_iter().map(json_to_sql);
    conn.execute(&sql, params_from_iter(bound))
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn db_batch(state: State<'_, DbState>, statements: Vec<SqlBatchItem>) -> Result<(), String> {
    let mut conn = state.0.lock().map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    for item in statements {
        let bound = item.params.into_iter().map(json_to_sql);
        tx.execute(&item.sql, params_from_iter(bound))
            .map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())
}

#[tauri::command]
fn db_query(
    state: State<'_, DbState>,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<Vec<Map<String, JsonValue>>, String> {
    let conn = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let col_names: Vec<String> = stmt.column_names().into_iter().map(String::from).collect();
    let bound = params.into_iter().map(json_to_sql);
    let mut rows = stmt.query(params_from_iter(bound)).map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    while let Some(row) = rows.next().map_err(|e| e.to_string())? {
        let mut obj = Map::with_capacity(col_names.len());
        for (idx, name) in col_names.iter().enumerate() {
            let val = row.get_ref(idx).map_err(|e| e.to_string())?;
            obj.insert(name.clone(), sql_ref_to_json(val));
        }
        out.push(obj);
    }
    Ok(out)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            fs::create_dir_all(&data_dir)?;
            let conn = Connection::open(data_dir.join("todoo.db"))
                .map_err(|e| Box::new(e) as Box<dyn std::error::Error>)?;
            conn.execute_batch("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;")
                .map_err(|e| Box::new(e) as Box<dyn std::error::Error>)?;
            app.manage(DbState(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![db_exec, db_run, db_batch, db_query])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
