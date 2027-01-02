#![cfg(feature = "modeling")]

use engine_core::{
    assets::{cache, model},
    ffi::modeling::{engine_modeling_create, engine_modeling_free, engine_modeling_mesh},
};
use std::{path::PathBuf, process::Command, time::SystemTime};

#[test]
fn modeling_restores_across_processes_and_rebuilds_corrupt_records() {
    const DIRECTORY: &str = "NAYAN_TEST_MODELING_CACHE_DIRECTORY";
    if let Ok(root) = std::env::var(DIRECTORY) {
        cache::set_directory(&root).unwrap();
        let recipe = br#"{"code":"base = box(2,1,1)\ncover = box(1,1,1) | move(3,0,0)","scene":true,"center":false,"fit":3}"#;
        let id = unsafe {
            let result = engine_modeling_create(recipe.as_ptr(), recipe.len());
            let id = engine_modeling_mesh(result);
            engine_modeling_free(result);
            id
        };
        assert!(id >= 0);
        let model = model::get(id as _).unwrap();
        assert_eq!(model.half_extents.max_element(), 1.5);
        assert!(model.indices.len() >= 72);
        return;
    }

    let root = std::env::temp_dir().join(format!("nayan-modeling-cache-{}", std::process::id()));
    let run_fresh_core = || {
        let run = Command::new(std::env::current_exe().unwrap())
            .args(["--exact", "modeling_restores_across_processes_and_rebuilds_corrupt_records"])
            .env(DIRECTORY, &root)
            .output()
            .unwrap();
        assert!(run.status.success(), "{}", String::from_utf8_lossy(&run.stdout));
    };
    run_fresh_core();
    let records: Vec<PathBuf> = std::fs::read_dir(root.join("nayan-engine-assets-v1"))
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .collect();
    assert_eq!(records.len(), 1);
    let record = &records[0];
    let original = std::fs::read(record).unwrap();
    std::fs::File::open(record).unwrap().set_modified(SystemTime::UNIX_EPOCH).unwrap();
    run_fresh_core();
    assert_eq!(std::fs::metadata(record).unwrap().modified().unwrap(), SystemTime::UNIX_EPOCH);
    std::fs::write(record, b"corrupt").unwrap();
    run_fresh_core();
    assert_eq!(std::fs::read(record).unwrap(), original);
    std::fs::remove_dir_all(root).unwrap();
}
