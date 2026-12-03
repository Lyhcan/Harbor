use crate::ai_subtitles::config::{validate_save_folder, AiSubtitlesConfig};
use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::Manager;

const DEFAULT_SUBFOLDER: &str = "ai-subtitles";
const INTERNAL_CACHE_SUBFOLDER: &str = "cache";
const PORTABLE_CACHE_SUBFOLDER: &str = "harbor-ai-subtitles-cache";

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageInfo {
    pub default_save_folder: String,
    pub effective_save_folder: String,
    pub using_custom_save_folder: bool,
    pub effective_cache_folder: String,
    pub cache_in_save_folder: bool,
    pub save_folder_exists: bool,
    pub cache_folder_exists: bool,
    pub cache_entry_count: usize,
    pub cache_size_bytes: u64,
}

fn dir_stats(path: &Path) -> (usize, u64) {
    let Ok(entries) = std::fs::read_dir(path) else {
        return (0, 0);
    };
    let mut count = 0usize;
    let mut bytes = 0u64;
    for entry in entries.flatten() {
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if meta.is_dir() {
            let (sub_count, sub_bytes) = dir_stats(&entry.path());
            count += sub_count;
            bytes += sub_bytes;
        } else if meta.is_file() {
            count += 1;
            bytes += meta.len();
        }
    }
    (count, bytes)
}

pub fn resolve_storage_info(
    app: &tauri::AppHandle,
    config: &AiSubtitlesConfig,
) -> Result<StorageInfo, String> {
    let app_data = app
        .path()
        .app_data_dir()
        .map_err(|err| format!("Could not resolve Harbor data folder: {err}"))?;
    let default_save = app_data.join(DEFAULT_SUBFOLDER);
    let custom_save = validate_save_folder(&config.save_folder)?;
    let (effective_save, using_custom) = match custom_save {
        Some(custom) => (PathBuf::from(custom), true),
        None => (default_save.clone(), false),
    };

    let effective_cache = if config.store_cache_in_save_folder {
        effective_save.join(PORTABLE_CACHE_SUBFOLDER)
    } else {
        default_save.join(INTERNAL_CACHE_SUBFOLDER)
    };

    let save_folder_exists = effective_save.is_dir();
    let cache_folder_exists = effective_cache.is_dir();
    let (cache_entry_count, cache_size_bytes) = if cache_folder_exists {
        dir_stats(&effective_cache)
    } else {
        (0, 0)
    };

    Ok(StorageInfo {
        default_save_folder: default_save.to_string_lossy().into_owned(),
        effective_save_folder: effective_save.to_string_lossy().into_owned(),
        using_custom_save_folder: using_custom,
        effective_cache_folder: effective_cache.to_string_lossy().into_owned(),
        cache_in_save_folder: config.store_cache_in_save_folder,
        save_folder_exists,
        cache_folder_exists,
        cache_entry_count,
        cache_size_bytes,
    })
}
