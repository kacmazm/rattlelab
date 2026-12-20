use std::collections::{HashMap, HashSet, VecDeque};
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};

use rattlelab_rust_engine::PathfindingRequest;
use serde_json::{Value, json};

fn request_json(value: Value) -> String {
    serde_json::to_string(&value).expect("request serializes")
}

fn run_cli(
    request: &str,
    trace_path: Option<&PathBuf>,
    limit: Option<usize>,
) -> std::process::Output {
    let mut command = Command::new(env!("CARGO_BIN_EXE_rattlelab-rust"));
    if let Some(path) = trace_path {
        command.arg("--trace-jsonl").arg(path);
        if let Some(limit) = limit {
            command.arg("--trace-limit-bytes").arg(limit.to_string());
        }
    }
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("CLI starts");
    child
        .stdin
        .take()
        .expect("stdin is piped")
        .write_all(request.as_bytes())
        .expect("request is written");
    child.wait_with_output().expect("CLI completes")
}

fn temp_trace(name: &str) -> PathBuf {
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir().join(format!(
        "rattlelab-{name}-{}-{stamp}.jsonl",
        std::process::id()
    ))
}

fn trace_events(path: &PathBuf) -> Vec<Value> {
    fs::read_to_string(path)
        .expect("trace file exists")
        .lines()
        .map(|line| serde_json::from_str(line).expect("each JSONL line parses"))
        .collect()
}

#[test]
fn traced_output_is_deterministic_and_path_result_matches_untraced_cli() {
    let request = include_str!("../../../tests/fixtures/obstacle-detour.request.json");
    let first_path = temp_trace("deterministic-a");
    let second_path = temp_trace("deterministic-b");
    let traced_a = run_cli(request, Some(&first_path), None);
    let traced_b = run_cli(request, Some(&second_path), None);
    let untraced = run_cli(request, None, None);
    assert!(traced_a.status.success());
    assert!(traced_b.status.success());
    assert!(untraced.status.success());
    assert_eq!(
        serde_json::from_slice::<Value>(&traced_a.stdout).unwrap(),
        serde_json::from_slice::<Value>(&untraced.stdout).unwrap()
    );
    assert_eq!(
        fs::read(&first_path).unwrap(),
        fs::read(&second_path).unwrap()
    );
    let stderr = String::from_utf8_lossy(&traced_a.stderr);
    let metadata: Value = stderr
        .lines()
        .find_map(|line| line.strip_prefix("rattlelab-trace-meta:"))
        .map(|text| serde_json::from_str(text).unwrap())
        .expect("trace metadata is present");
    assert_eq!(metadata["trace_version"], 1);
    assert_eq!(metadata["truncated"], false);
    fs::remove_file(first_path).unwrap();
    fs::remove_file(second_path).unwrap();
}

#[test]
fn trace_sequence_neighbors_parents_and_fifo_queue_are_consistent() {
    let request: PathfindingRequest = serde_json::from_str(include_str!(
        "../../../tests/fixtures/obstacle-detour.request.json"
    ))
    .unwrap();
    let request_text = serde_json::to_string(&request).unwrap();
    let path = temp_trace("queue");
    let output = run_cli(&request_text, Some(&path), None);
    assert!(output.status.success());
    let events = trace_events(&path);
    assert!(events.len() > 1);
    for (expected, event) in events.iter().enumerate() {
        assert_eq!(event["trace_version"], 1);
        assert_eq!(event["sequence"], expected as u64);
    }

    let mut queue = VecDeque::new();
    let mut discovered = HashSet::new();
    let mut parents = HashMap::new();
    let mut saw_boundary_rejection = false;
    let mut saw_obstacle_rejection = false;
    for record in &events {
        let event = &record["event"];
        let data = &event["data"];
        match event["type"].as_str().unwrap() {
            "cell_discovered" => assert!(discovered.insert((
                data["position"]["row"].as_u64().unwrap(),
                data["position"]["col"].as_u64().unwrap()
            ))),
            "parent_assigned" => {
                let position = (
                    data["position"]["row"].as_u64().unwrap(),
                    data["position"]["col"].as_u64().unwrap(),
                );
                parents.insert(position, data["parent"].clone());
            }
            "queue_enqueued" => {
                queue.push_back(data["position"].clone());
                assert_eq!(data["queue_size"].as_u64().unwrap() as usize, queue.len());
            }
            "queue_dequeued" => {
                assert_eq!(queue.pop_front().unwrap(), data["position"]);
                assert_eq!(data["queue_size"].as_u64().unwrap() as usize, queue.len());
            }
            "neighbor_evaluated" if data["reason"] == "out_of_bounds" => {
                saw_boundary_rejection = true
            }
            "neighbor_evaluated" if data["reason"] == "obstacle" => saw_obstacle_rejection = true,
            _ => {}
        }
    }
    let non_start_count = discovered.len() - 1;
    assert_eq!(parents.len(), non_start_count);
    assert!(saw_boundary_rejection);
    assert!(saw_obstacle_rejection);
    assert_eq!(events.last().unwrap()["event"]["type"], "search_completed");
    fs::remove_file(path).unwrap();
}

#[test]
fn equal_endpoint_and_unreachable_traces_complete_without_fabricated_path_steps() {
    let equal = request_json(
        json!({"schema_version":1,"width":1,"height":1,"start":{"row":0,"col":0},"destination":{"row":0,"col":0},"obstacles":[]}),
    );
    let equal_path = temp_trace("equal");
    let equal_output = run_cli(&equal, Some(&equal_path), None);
    assert!(equal_output.status.success());
    let equal_events = trace_events(&equal_path);
    assert_eq!(
        equal_events.last().unwrap()["event"]["data"]["path_length"],
        0
    );
    assert_eq!(
        equal_events
            .iter()
            .filter(|event| event["event"]["type"] == "path_step")
            .count(),
        1
    );

    let unreachable = include_str!("../../../tests/fixtures/unreachable.request.json");
    let unreachable_path = temp_trace("unreachable");
    let unreachable_output = run_cli(unreachable, Some(&unreachable_path), None);
    assert!(unreachable_output.status.success());
    let unreachable_events = trace_events(&unreachable_path);
    assert_eq!(
        unreachable_events.last().unwrap()["event"]["data"]["status"],
        "unreachable"
    );
    assert_eq!(
        unreachable_events
            .iter()
            .filter(|event| event["event"]["type"] == "path_step")
            .count(),
        0
    );
    fs::remove_file(equal_path).unwrap();
    fs::remove_file(unreachable_path).unwrap();
}

#[test]
fn trace_byte_limit_is_reported_as_truncation_and_keeps_completion_event() {
    let request = request_json(
        json!({"schema_version":1,"width":40,"height":40,"start":{"row":0,"col":0},"destination":{"row":39,"col":39},"obstacles":[]}),
    );
    let path = temp_trace("truncated");
    let output = run_cli(&request, Some(&path), Some(4096));
    assert!(output.status.success());
    let events = trace_events(&path);
    let completion = events.last().unwrap();
    assert_eq!(completion["event"]["type"], "search_completed");
    assert_eq!(completion["event"]["data"]["trace_truncated"], true);
    assert!(
        completion["event"]["data"]["dropped_event_count"]
            .as_u64()
            .unwrap()
            > 0
    );
    assert!(fs::metadata(&path).unwrap().len() <= 4096);
    fs::remove_file(path).unwrap();
}
