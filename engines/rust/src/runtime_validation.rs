use crate::coordinate::Coordinate;
use crate::protocol::{PathfindingRequest, PathfindingResult, ResultStatus, SCHEMA_VERSION};
use crate::validation::{InputError, validate_request};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum PathValidationError {
    InvalidRequest(InputError),
    WrongSchemaVersion,
    ResultIsNotFound,
    EmptyPath,
    WrongStart,
    WrongDestination,
    CoordinateOutOfBounds,
    ObstacleInPath,
    NonAdjacentSteps,
    MoveCountMismatch,
}

pub fn validate_result(
    request: &PathfindingRequest,
    result: &PathfindingResult,
) -> Result<(), PathValidationError> {
    let input = validate_request(request).map_err(PathValidationError::InvalidRequest)?;
    let result_version = match result {
        PathfindingResult::Found { schema_version, .. }
        | PathfindingResult::Unreachable { schema_version, .. }
        | PathfindingResult::InvalidInput { schema_version, .. } => *schema_version,
    };
    if result_version != SCHEMA_VERSION {
        return Err(PathValidationError::WrongSchemaVersion);
    }
    if result.status() != ResultStatus::Found {
        return Err(PathValidationError::ResultIsNotFound);
    }
    let (path, moves) = result
        .found_parts()
        .ok_or(PathValidationError::ResultIsNotFound)?;
    let first = path
        .first()
        .copied()
        .ok_or(PathValidationError::EmptyPath)?;
    let last = path.last().copied().ok_or(PathValidationError::EmptyPath)?;

    if first != request.start {
        return Err(PathValidationError::WrongStart);
    }
    if last != request.destination {
        return Err(PathValidationError::WrongDestination);
    }

    for &coordinate in path {
        if !input.grid.contains(coordinate) {
            return Err(PathValidationError::CoordinateOutOfBounds);
        }
        if input.grid.is_blocked(coordinate) {
            return Err(PathValidationError::ObstacleInPath);
        }
    }
    for pair in path.windows(2) {
        if !are_adjacent(pair[0], pair[1]) {
            return Err(PathValidationError::NonAdjacentSteps);
        }
    }
    if moves != path.len() - 1 {
        return Err(PathValidationError::MoveCountMismatch);
    }

    Ok(())
}

#[must_use]
pub fn are_adjacent(first: Coordinate, second: Coordinate) -> bool {
    first.row.abs_diff(second.row) + first.col.abs_diff(second.col) == 1
}
