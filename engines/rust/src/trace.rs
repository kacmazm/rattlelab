use std::fs::OpenOptions;
use std::io::{self, BufWriter, Write};
use std::path::Path;
use std::time::Instant;

use serde::Serialize;

use crate::coordinate::Coordinate;

pub const DEFAULT_TRACE_LIMIT_BYTES: usize = 16 * 1024 * 1024;
const FINAL_EVENT_RESERVE_BYTES: usize = 2 * 1024;
const MAX_TRACE_EVENTS: u64 = 150_000;

#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum CellRole {
    Start,
    Open,
    Destination,
}

#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum NeighborReason {
    Accepted,
    OutOfBounds,
    Obstacle,
    AlreadyVisited,
}

#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum SearchStatus {
    Found,
    Unreachable,
}

#[derive(Clone, Copy, Debug, Serialize)]
pub struct Candidate {
    pub row: i64,
    pub col: i64,
}

#[derive(Clone, Debug, Serialize)]
#[serde(tag = "type", content = "data", rename_all = "snake_case")]
pub enum TraceEvent {
    SearchStarted {
        width: usize,
        height: usize,
        start: Coordinate,
        destination: Coordinate,
    },
    CellDiscovered {
        position: Coordinate,
        role: CellRole,
    },
    QueueEnqueued {
        position: Coordinate,
        queue_size: usize,
    },
    QueueDequeued {
        position: Coordinate,
        queue_size: usize,
    },
    CellProcessingStarted {
        position: Coordinate,
    },
    CellProcessingCompleted {
        position: Coordinate,
    },
    NeighborEvaluated {
        from: Coordinate,
        candidate: Candidate,
        decision: &'static str,
        reason: NeighborReason,
    },
    ParentAssigned {
        position: Coordinate,
        parent: Coordinate,
    },
    DestinationDiscovered {
        position: Coordinate,
        parent: Coordinate,
    },
    PathReconstructionStarted {
        destination: Coordinate,
    },
    PathStep {
        index: usize,
        position: Coordinate,
    },
    SearchCompleted {
        status: SearchStatus,
        path_length: Option<usize>,
        visited_cell_count: usize,
        max_queue_size: usize,
        trace_truncated: bool,
        dropped_event_count: usize,
    },
}

#[derive(Serialize)]
struct TraceRecord<'a> {
    trace_version: u8,
    sequence: u64,
    event: &'a TraceEvent,
}

#[derive(Clone, Debug, Serialize)]
pub struct TraceMetadata {
    pub trace_version: u8,
    pub bytes_written: usize,
    pub event_count: u64,
    pub truncated: bool,
    pub dropped_event_count: usize,
    pub trace_collection_duration_ns: u128,
}

pub struct TraceWriter {
    writer: BufWriter<std::fs::File>,
    max_bytes: usize,
    bytes_written: usize,
    event_count: u64,
    truncated: bool,
    dropped_event_count: usize,
    collection_duration_ns: u128,
    metadata: Option<TraceMetadata>,
}

impl TraceWriter {
    pub fn create(path: &Path, max_bytes: usize) -> io::Result<Self> {
        let file = OpenOptions::new()
            .create(true)
            .truncate(true)
            .write(true)
            .open(path)?;
        Ok(Self {
            writer: BufWriter::new(file),
            max_bytes,
            bytes_written: 0,
            event_count: 0,
            truncated: false,
            dropped_event_count: 0,
            collection_duration_ns: 0,
            metadata: None,
        })
    }

    pub fn emit(&mut self, event: TraceEvent) -> io::Result<()> {
        let started = Instant::now();
        if self.truncated || self.event_count >= MAX_TRACE_EVENTS {
            self.truncated = true;
            self.dropped_event_count = self.dropped_event_count.saturating_add(1);
            self.collection_duration_ns = self
                .collection_duration_ns
                .saturating_add(started.elapsed().as_nanos());
            return Ok(());
        }
        let record = TraceRecord {
            trace_version: 1,
            sequence: self.event_count,
            event: &event,
        };
        let mut line = serde_json::to_vec(&record).map_err(io::Error::other)?;
        line.push(b'\n');
        if self
            .bytes_written
            .saturating_add(line.len())
            .saturating_add(FINAL_EVENT_RESERVE_BYTES)
            > self.max_bytes
        {
            self.truncated = true;
            self.dropped_event_count = self.dropped_event_count.saturating_add(1);
        } else {
            self.writer.write_all(&line)?;
            self.bytes_written += line.len();
            self.event_count += 1;
        }
        self.collection_duration_ns = self
            .collection_duration_ns
            .saturating_add(started.elapsed().as_nanos());
        Ok(())
    }

    pub fn complete(
        &mut self,
        status: SearchStatus,
        path_length: Option<usize>,
        visited_cell_count: usize,
        max_queue_size: usize,
    ) -> io::Result<TraceMetadata> {
        let started = Instant::now();
        let event = TraceEvent::SearchCompleted {
            status,
            path_length,
            visited_cell_count,
            max_queue_size,
            trace_truncated: self.truncated,
            dropped_event_count: self.dropped_event_count,
        };
        let record = TraceRecord {
            trace_version: 1,
            sequence: self.event_count,
            event: &event,
        };
        let mut line = serde_json::to_vec(&record).map_err(io::Error::other)?;
        line.push(b'\n');
        if self.bytes_written.saturating_add(line.len()) > self.max_bytes {
            return Err(io::Error::new(
                io::ErrorKind::WriteZero,
                "trace limit cannot fit completion event",
            ));
        }
        self.writer.write_all(&line)?;
        self.writer.flush()?;
        self.bytes_written += line.len();
        self.event_count += 1;
        self.collection_duration_ns = self
            .collection_duration_ns
            .saturating_add(started.elapsed().as_nanos());
        let metadata = TraceMetadata {
            trace_version: 1,
            bytes_written: self.bytes_written,
            event_count: self.event_count,
            truncated: self.truncated,
            dropped_event_count: self.dropped_event_count,
            trace_collection_duration_ns: self.collection_duration_ns,
        };
        self.metadata = Some(metadata.clone());
        Ok(metadata)
    }

    pub fn metadata(&self) -> Option<&TraceMetadata> {
        self.metadata.as_ref()
    }
}
