use rattlelab_rust_engine::{
    Coordinate, PathValidationError, PathfindingRequest, PathfindingResult, validate_result,
};

fn request() -> PathfindingRequest {
    PathfindingRequest {
        schema_version: 1,
        width: 3,
        height: 3,
        start: Coordinate::new(1, 0),
        destination: Coordinate::new(1, 2),
        obstacles: vec![Coordinate::new(1, 1)],
    }
}

fn found(path: Vec<Coordinate>, moves: usize) -> PathfindingResult {
    PathfindingResult::Found {
        schema_version: 1,
        path,
        moves,
    }
}

#[test]
fn accepts_a_path_that_satisfies_each_runtime_property() {
    let result = found(
        vec![
            Coordinate::new(1, 0),
            Coordinate::new(0, 0),
            Coordinate::new(0, 1),
            Coordinate::new(0, 2),
            Coordinate::new(1, 2),
        ],
        4,
    );
    assert_eq!(validate_result(&request(), &result), Ok(()));
}

#[test]
fn rejects_a_path_with_the_wrong_start_or_destination() {
    let wrong_start = found(
        vec![
            Coordinate::new(0, 0),
            Coordinate::new(1, 0),
            Coordinate::new(1, 2),
        ],
        2,
    );
    assert_eq!(
        validate_result(&request(), &wrong_start),
        Err(PathValidationError::WrongStart)
    );

    let wrong_destination = found(vec![Coordinate::new(1, 0), Coordinate::new(0, 0)], 1);
    assert_eq!(
        validate_result(&request(), &wrong_destination),
        Err(PathValidationError::WrongDestination)
    );
}

#[test]
fn rejects_out_of_bounds_blocked_and_non_adjacent_cells() {
    let out_of_bounds = found(
        vec![
            Coordinate::new(1, 0),
            Coordinate::new(9, 9),
            Coordinate::new(1, 2),
        ],
        2,
    );
    assert_eq!(
        validate_result(&request(), &out_of_bounds),
        Err(PathValidationError::CoordinateOutOfBounds)
    );

    let blocked = found(
        vec![
            Coordinate::new(1, 0),
            Coordinate::new(1, 1),
            Coordinate::new(1, 2),
        ],
        2,
    );
    assert_eq!(
        validate_result(&request(), &blocked),
        Err(PathValidationError::ObstacleInPath)
    );

    let diagonal = found(
        vec![
            Coordinate::new(1, 0),
            Coordinate::new(0, 1),
            Coordinate::new(1, 2),
        ],
        2,
    );
    assert_eq!(
        validate_result(&request(), &diagonal),
        Err(PathValidationError::NonAdjacentSteps)
    );
}

#[test]
fn rejects_wrong_move_count_empty_paths_and_non_v1_results() {
    let wrong_count = found(
        vec![
            Coordinate::new(1, 0),
            Coordinate::new(0, 0),
            Coordinate::new(0, 1),
            Coordinate::new(0, 2),
            Coordinate::new(1, 2),
        ],
        3,
    );
    assert_eq!(
        validate_result(&request(), &wrong_count),
        Err(PathValidationError::MoveCountMismatch)
    );
    assert_eq!(
        validate_result(&request(), &found(Vec::new(), 0)),
        Err(PathValidationError::EmptyPath)
    );

    let wrong_version = PathfindingResult::Found {
        schema_version: 2,
        path: vec![Coordinate::new(1, 0), Coordinate::new(1, 2)],
        moves: 1,
    };
    assert_eq!(
        validate_result(&request(), &wrong_version),
        Err(PathValidationError::WrongSchemaVersion)
    );
}
