use crate::coordinate::Coordinate;
use crate::grid::Grid;
use crate::protocol::{ErrorCode, PathfindingRequest, SCHEMA_VERSION};

pub const MAX_DIMENSION: usize = 256;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct InputError {
    pub code: ErrorCode,
    pub detail: &'static str,
}

#[derive(Debug)]
pub struct ValidatedInput {
    pub(crate) grid: Grid,
    pub(crate) start: Coordinate,
    pub(crate) destination: Coordinate,
}

pub fn validate_request(request: &PathfindingRequest) -> Result<ValidatedInput, InputError> {
    if request.schema_version != SCHEMA_VERSION {
        return Err(InputError {
            code: ErrorCode::MalformedRequest,
            detail: "unsupported schema_version",
        });
    }
    if request.width == 0
        || request.height == 0
        || request.width > MAX_DIMENSION
        || request.height > MAX_DIMENSION
    {
        return Err(InputError {
            code: ErrorCode::InvalidDimensions,
            detail: "width and height must each be in 1..=256",
        });
    }

    let cell_count = request.width * request.height;
    let coordinate_in_bounds =
        |point: Coordinate| point.row < request.height && point.col < request.width;
    if !coordinate_in_bounds(request.start) || !coordinate_in_bounds(request.destination) {
        return Err(InputError {
            code: ErrorCode::CoordinateOutOfBounds,
            detail: "start or destination is outside the grid",
        });
    }

    let mut blocked = vec![false; cell_count];
    for &obstacle in &request.obstacles {
        if !coordinate_in_bounds(obstacle) {
            return Err(InputError {
                code: ErrorCode::CoordinateOutOfBounds,
                detail: "obstacle is outside the grid",
            });
        }
        let index = obstacle.row * request.width + obstacle.col;
        if blocked[index] {
            return Err(InputError {
                code: ErrorCode::DuplicateObstacle,
                detail: "obstacle coordinates must be unique",
            });
        }
        blocked[index] = true;
    }

    if blocked[request.start.row * request.width + request.start.col]
        || blocked[request.destination.row * request.width + request.destination.col]
    {
        return Err(InputError {
            code: ErrorCode::EndpointBlocked,
            detail: "start and destination must be walkable",
        });
    }

    Ok(ValidatedInput {
        grid: Grid::new(request.width, request.height, blocked),
        start: request.start,
        destination: request.destination,
    })
}

#[cfg(test)]
mod tests {
    use super::{MAX_DIMENSION, validate_request};
    use crate::coordinate::Coordinate;
    use crate::protocol::{ErrorCode, PathfindingRequest};

    fn request(width: usize, height: usize) -> PathfindingRequest {
        PathfindingRequest {
            schema_version: 1,
            width,
            height,
            start: Coordinate::new(0, 0),
            destination: Coordinate::new(0, 0),
            obstacles: Vec::new(),
        }
    }

    #[test]
    fn rejects_empty_and_oversized_dimensions() {
        for (width, height) in [
            (0, 1),
            (1, 0),
            (MAX_DIMENSION + 1, 1),
            (1, MAX_DIMENSION + 1),
        ] {
            assert_eq!(
                validate_request(&request(width, height)).unwrap_err().code,
                ErrorCode::InvalidDimensions
            );
        }
    }

    #[test]
    fn rejects_out_of_bounds_endpoints_and_obstacles() {
        let mut input = request(2, 2);
        input.destination = Coordinate::new(2, 0);
        assert_eq!(
            validate_request(&input).unwrap_err().code,
            ErrorCode::CoordinateOutOfBounds
        );

        input = request(2, 2);
        input.obstacles.push(Coordinate::new(0, 2));
        assert_eq!(
            validate_request(&input).unwrap_err().code,
            ErrorCode::CoordinateOutOfBounds
        );
    }

    #[test]
    fn rejects_blocked_endpoints_and_duplicate_obstacles() {
        let mut input = request(3, 3);
        input.obstacles.push(input.start);
        assert_eq!(
            validate_request(&input).unwrap_err().code,
            ErrorCode::EndpointBlocked
        );

        input = request(3, 3);
        input.obstacles = vec![Coordinate::new(1, 1), Coordinate::new(1, 1)];
        assert_eq!(
            validate_request(&input).unwrap_err().code,
            ErrorCode::DuplicateObstacle
        );
    }

    #[test]
    fn accepts_maximum_supported_dimensions() {
        let input = request(MAX_DIMENSION, MAX_DIMENSION);
        let validated = validate_request(&input).unwrap();
        assert_eq!(validated.grid.cell_count(), MAX_DIMENSION * MAX_DIMENSION);
    }
}
