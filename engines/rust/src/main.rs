use std::env;
use std::ffi::OsStr;
use std::io::{self, Read, Write};
use std::path::PathBuf;
use std::process::ExitCode;

use rattlelab_rust_engine::trace::{DEFAULT_TRACE_LIMIT_BYTES, TraceWriter};
use rattlelab_rust_engine::{
    ErrorCode, PathfindingRequest, PathfindingResult, SearchError, shortest_path_with_trace,
    validate_request, validate_result,
};

struct TraceOptions {
    output: Option<PathBuf>,
    max_bytes: usize,
}

impl TraceOptions {
    fn parse() -> Result<Self, String> {
        let mut output = None;
        let mut max_bytes = DEFAULT_TRACE_LIMIT_BYTES;
        let mut arguments = env::args_os().skip(1);
        while let Some(argument) = arguments.next() {
            if argument == OsStr::new("--trace-jsonl") {
                let value = arguments
                    .next()
                    .ok_or("--trace-jsonl requires a file path")?;
                if output.replace(PathBuf::from(value)).is_some() {
                    return Err("--trace-jsonl may be specified only once".to_owned());
                }
            } else if argument == OsStr::new("--trace-limit-bytes") {
                let value = arguments
                    .next()
                    .ok_or("--trace-limit-bytes requires a byte count")?;
                let value = value
                    .to_str()
                    .ok_or("trace byte limit must be an integer")?;
                max_bytes = value
                    .parse()
                    .map_err(|_| "trace byte limit must be an integer")?;
                if !(4 * 1024..=DEFAULT_TRACE_LIMIT_BYTES).contains(&max_bytes) {
                    return Err("trace byte limit must be between 4096 and 16777216".to_owned());
                }
            } else {
                return Err(format!("unknown argument: {}", argument.to_string_lossy()));
            }
        }
        Ok(Self { output, max_bytes })
    }
}

fn main() -> ExitCode {
    let trace_options = match TraceOptions::parse() {
        Ok(options) => options,
        Err(error) => {
            eprintln!("rattlelab-rust: {error}");
            return ExitCode::from(2);
        }
    };
    match run(trace_options) {
        Ok(code) => code,
        Err(error) => {
            eprintln!("rattlelab-rust: {error}");
            ExitCode::FAILURE
        }
    }
}

fn run(trace_options: TraceOptions) -> Result<ExitCode, String> {
    let mut input = String::new();
    io::stdin()
        .read_to_string(&mut input)
        .map_err(|error| format!("could not read stdin: {error}"))?;

    let request: PathfindingRequest = match serde_json::from_str(&input) {
        Ok(request) => request,
        Err(error) => {
            eprintln!("rattlelab-rust: malformed request: {error}");
            write_result(&PathfindingResult::invalid(ErrorCode::MalformedRequest))?;
            return Ok(ExitCode::from(2));
        }
    };

    let validated = match validate_request(&request) {
        Ok(validated) => validated,
        Err(error) => {
            eprintln!("rattlelab-rust: {}", error.detail);
            write_result(&PathfindingResult::invalid(error.code))?;
            return Ok(ExitCode::from(2));
        }
    };

    let mut trace_writer = trace_options
        .output
        .as_deref()
        .map(|path| {
            TraceWriter::create(path, trace_options.max_bytes)
                .map_err(|error| format!("could not create trace file: {error}"))
        })
        .transpose()?;
    let outcome =
        shortest_path_with_trace(&validated, trace_writer.as_mut()).map_err(
            |error| match error {
                SearchError::BrokenPredecessorChain(problem) => {
                    format!("internal path reconstruction failure: {problem:?}")
                }
                SearchError::TraceFailure => "could not write execution trace".to_owned(),
            },
        )?;
    if outcome.result.found_parts().is_some() {
        validate_result(&request, &outcome.result)
            .map_err(|error| format!("runtime result validation failed: {error:?}"))?;
    }

    let metrics = serde_json::to_string(&outcome.metrics)
        .map_err(|error| format!("could not serialize metrics: {error}"))?;
    eprintln!("rattlelab-metrics:{metrics}");
    if let Some(metadata) = trace_writer.as_ref().and_then(TraceWriter::metadata) {
        let metadata = serde_json::to_string(metadata)
            .map_err(|error| format!("could not serialize trace metadata: {error}"))?;
        eprintln!("rattlelab-trace-meta:{metadata}");
    }
    write_result(&outcome.result)?;
    Ok(ExitCode::SUCCESS)
}

fn write_result(result: &PathfindingResult) -> Result<(), String> {
    let stdout = io::stdout();
    let mut output = stdout.lock();
    serde_json::to_writer(&mut output, result)
        .map_err(|error| format!("could not serialize result: {error}"))?;
    output
        .write_all(b"\n")
        .map_err(|error| format!("could not write result: {error}"))
}
