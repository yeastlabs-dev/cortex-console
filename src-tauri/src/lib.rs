use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            // Stronghold salt sits next to the vault in app local data dir;
            // with_argon2 auto-creates it on first run, then derives the 32-byte
            // Stronghold key from (user-provided password, on-disk salt). The JS
            // side passes a fixed app-domain seed for Day 1 — Day 2+ replaces
            // that with an OS keychain-issued secret.
            let mut salt_path = app
                .path()
                .app_local_data_dir()
                .expect("app local data dir resolvable");
            std::fs::create_dir_all(&salt_path).ok();
            salt_path.push("stronghold.salt");
            app.handle()
                .plugin(tauri_plugin_stronghold::Builder::with_argon2(&salt_path).build())?;

            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
