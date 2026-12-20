use serde::Serialize;

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct SearchMetrics {
    /// Unique cells discovered and marked visited, including the start cell.
    pub visited_cell_count: usize,
    /// Edge count for a found path; null when the destination is unreachable.
    pub path_length: Option<usize>,
    /// Search setup, traversal, and path reconstruction; excludes JSON I/O and validation.
    pub algorithm_duration_ns: u128,
    pub max_queue_size: usize,
}
