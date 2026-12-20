use std::io::Write;
use std::process::{Command, Stdio};

use rattlelab_rust_engine::{ErrorCode, PathfindingResult};

fn run_cli(input: &str) -> std::process::Output {
    let mut child = Command::new(env!("CARGO_BIN_EXE_rattlelab-rust"))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child
        .stdin
        .take()
        .unwrap()
        .write_all(input.as_bytes())
        .unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn cli_writes_only_result_json_to_stdout_and_metrics_to_stderr() {
    let input = include_str!("../../../tests/fixtures/straight-line.request.json");
    let output = run_cli(input);
    assert!(output.status.success());
    let result: PathfindingResult = serde_json::from_slice(&output.stdout).unwrap();
    assert!(result.found_parts().is_some());
    let stderr = String::from_utf8(output.stderr).unwrap();
    assert!(stderr.contains("rattlelab-metrics:{"));
    assert!(
        !String::from_utf8(output.stdout)
            .unwrap()
            .contains("rattlelab-metrics")
    );
}

#[test]
fn cli_returns_structured_error_for_malformed_json() {
    let output = run_cli("{not valid json");
    assert_eq!(output.status.code(), Some(2));
    let result: PathfindingResult = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(
        result,
        PathfindingResult::invalid(ErrorCode::MalformedRequest)
    );
    assert!(
        String::from_utf8(output.stderr)
            .unwrap()
            .contains("malformed request")
    );
}

#[test]
fn cli_returns_structured_error_for_semantically_invalid_input() {
    let output = run_cli(
        r#"{"schema_version":1,"width":0,"height":1,"start":{"row":0,"col":0},"destination":{"row":0,"col":0},"obstacles":[]}"#,
    );
    assert_eq!(output.status.code(), Some(2));
    let result: PathfindingResult = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(
        result,
        PathfindingResult::invalid(ErrorCode::InvalidDimensions)
    );
}
