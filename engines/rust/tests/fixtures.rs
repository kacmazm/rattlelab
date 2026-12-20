use std::fs;
use std::path::PathBuf;

use rattlelab_rust_engine::{
    PathfindingRequest, PathfindingResult, ResultStatus, shortest_path, validate_request,
    validate_result,
};

fn fixture_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures")
}

#[test]
fn all_six_phase_one_fixtures_match_the_shared_contract() {
    for name in [
        "straight-line",
        "boundary-start",
        "obstacle-detour",
        "unreachable",
        "equal-endpoints",
        "depth-first-counterexample",
    ] {
        let directory = fixture_dir();
        let request: PathfindingRequest = serde_json::from_str(
            &fs::read_to_string(directory.join(format!("{name}.request.json"))).unwrap(),
        )
        .unwrap();
        let expected: PathfindingResult = serde_json::from_str(
            &fs::read_to_string(directory.join(format!("{name}.expected.json"))).unwrap(),
        )
        .unwrap();

        let validated = validate_request(&request).unwrap();
        let outcome = shortest_path(&validated).unwrap();
        assert_eq!(outcome.result, expected, "fixture {name}");
        assert!(outcome.metrics.visited_cell_count <= request.width * request.height);
        assert!(outcome.metrics.max_queue_size > 0);
        if outcome.result.status() == ResultStatus::Found {
            validate_result(&request, &outcome.result).unwrap();
        }
    }
}

#[test]
fn schema_round_trip_preserves_unreachable_null_fields() {
    let result = PathfindingResult::unreachable();
    let value = serde_json::to_value(&result).unwrap();
    assert_eq!(value["status"], "unreachable");
    assert!(value["path"].is_null());
    assert!(value["moves"].is_null());
}

#[test]
fn searches_across_the_maximum_supported_grid() {
    let request = PathfindingRequest {
        schema_version: 1,
        width: 256,
        height: 256,
        start: rattlelab_rust_engine::Coordinate::new(0, 0),
        destination: rattlelab_rust_engine::Coordinate::new(255, 255),
        obstacles: Vec::new(),
    };
    let validated = validate_request(&request).unwrap();
    let outcome = shortest_path(&validated).unwrap();
    let (path, moves) = outcome.result.found_parts().unwrap();

    assert_eq!(moves, 510);
    assert_eq!(path.len(), 511);
    assert_eq!(outcome.metrics.visited_cell_count, 256 * 256);
}
