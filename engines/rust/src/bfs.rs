use std::collections::VecDeque;
use std::time::Instant;

use crate::metrics::SearchMetrics;
use crate::path::{ReconstructionError, reconstruct_path};
use crate::protocol::PathfindingResult;
use crate::trace::{CellRole, NeighborReason, SearchStatus, TraceEvent, TraceWriter};
use crate::validation::ValidatedInput;

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum SearchError {
    BrokenPredecessorChain(ReconstructionError),
    TraceFailure,
}

#[derive(Clone, Debug)]
pub struct SearchOutcome {
    pub result: PathfindingResult,
    pub metrics: SearchMetrics,
}

pub fn shortest_path(input: &ValidatedInput) -> Result<SearchOutcome, SearchError> {
    shortest_path_with_trace(input, None)
}

pub fn shortest_path_with_trace(
    input: &ValidatedInput,
    mut trace: Option<&mut TraceWriter>,
) -> Result<SearchOutcome, SearchError> {
    let started = Instant::now();
    let grid = &input.grid;
    let cell_count = grid.cell_count();
    let start = grid.index(input.start);
    let destination = grid.index(input.destination);

    let mut visited = vec![false; cell_count];
    let mut parent = vec![usize::MAX; cell_count];
    let mut queue = VecDeque::new();
    visited[start] = true;
    queue.push_back(start);
    let mut visited_cell_count = 1;
    let mut max_queue_size = queue.len();
    let mut reached_destination = false;

    macro_rules! emit_trace {
        ($event:expr) => {
            if let Some(writer) = trace.as_deref_mut() {
                writer.emit($event).map_err(|_| SearchError::TraceFailure)?;
            }
        };
    }

    emit_trace!(TraceEvent::SearchStarted {
        width: grid.width(),
        height: grid.height(),
        start: input.start,
        destination: input.destination,
    });
    emit_trace!(TraceEvent::CellDiscovered {
        position: input.start,
        role: CellRole::Start
    });
    emit_trace!(TraceEvent::QueueEnqueued {
        position: input.start,
        queue_size: queue.len()
    });

    while let Some(current) = queue.pop_front() {
        let current_coordinate = grid.coordinate(current);
        emit_trace!(TraceEvent::QueueDequeued {
            position: current_coordinate,
            queue_size: queue.len()
        });
        emit_trace!(TraceEvent::CellProcessingStarted {
            position: current_coordinate
        });
        if current == destination {
            reached_destination = true;
            emit_trace!(TraceEvent::CellProcessingCompleted {
                position: current_coordinate
            });
            break;
        }

        if trace.is_some() {
            for candidate in grid.neighbor_candidates(current) {
                let in_bounds = candidate.row >= 0
                    && candidate.col >= 0
                    && candidate.row < grid.height() as i64
                    && candidate.col < grid.width() as i64;
                if !in_bounds {
                    emit_trace!(TraceEvent::NeighborEvaluated {
                        from: current_coordinate,
                        candidate,
                        decision: "rejected",
                        reason: NeighborReason::OutOfBounds,
                    });
                    continue;
                }

                let next_coordinate = crate::coordinate::Coordinate::new(
                    candidate.row as usize,
                    candidate.col as usize,
                );
                let next = grid.index(next_coordinate);
                if visited[next] {
                    emit_trace!(TraceEvent::NeighborEvaluated {
                        from: current_coordinate,
                        candidate,
                        decision: "rejected",
                        reason: NeighborReason::AlreadyVisited,
                    });
                    continue;
                }
                if grid.is_index_blocked(next) {
                    emit_trace!(TraceEvent::NeighborEvaluated {
                        from: current_coordinate,
                        candidate,
                        decision: "rejected",
                        reason: NeighborReason::Obstacle,
                    });
                    continue;
                }

                emit_trace!(TraceEvent::NeighborEvaluated {
                    from: current_coordinate,
                    candidate,
                    decision: "accepted",
                    reason: NeighborReason::Accepted,
                });
                visited[next] = true;
                parent[next] = current;
                visited_cell_count += 1;
                let role = if next == destination {
                    CellRole::Destination
                } else {
                    CellRole::Open
                };
                emit_trace!(TraceEvent::CellDiscovered {
                    position: next_coordinate,
                    role
                });
                emit_trace!(TraceEvent::ParentAssigned {
                    position: next_coordinate,
                    parent: current_coordinate
                });
                if next == destination {
                    emit_trace!(TraceEvent::DestinationDiscovered {
                        position: next_coordinate,
                        parent: current_coordinate
                    });
                }
                queue.push_back(next);
                max_queue_size = max_queue_size.max(queue.len());
                emit_trace!(TraceEvent::QueueEnqueued {
                    position: next_coordinate,
                    queue_size: queue.len()
                });
            }
        } else {
            for next in grid.neighbors(current).into_iter().flatten() {
                if !visited[next] && !grid.is_index_blocked(next) {
                    visited[next] = true;
                    parent[next] = current;
                    visited_cell_count += 1;
                    queue.push_back(next);
                    max_queue_size = max_queue_size.max(queue.len());
                }
            }
        }
        emit_trace!(TraceEvent::CellProcessingCompleted {
            position: current_coordinate
        });
    }

    let result = if reached_destination {
        emit_trace!(TraceEvent::PathReconstructionStarted {
            destination: input.destination
        });
        let path = reconstruct_path(grid, &parent, start, destination)
            .map_err(SearchError::BrokenPredecessorChain)?;
        for (index, &position) in path.iter().enumerate() {
            emit_trace!(TraceEvent::PathStep { index, position });
        }
        PathfindingResult::found(path)
    } else {
        PathfindingResult::unreachable()
    };
    let path_length = result.found_parts().map(|(_, moves)| moves);
    let metrics = SearchMetrics {
        visited_cell_count,
        path_length,
        algorithm_duration_ns: started.elapsed().as_nanos(),
        max_queue_size,
    };

    if let Some(writer) = trace {
        writer
            .complete(
                if reached_destination {
                    SearchStatus::Found
                } else {
                    SearchStatus::Unreachable
                },
                metrics.path_length,
                metrics.visited_cell_count,
                metrics.max_queue_size,
            )
            .map_err(|_| SearchError::TraceFailure)?;
    }

    Ok(SearchOutcome { result, metrics })
}
