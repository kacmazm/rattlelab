use proptest::prelude::*;
use proptest::test_runner::RngSeed;
use rattlelab_rust_engine::{
    Coordinate, PathfindingRequest, PathfindingResult, ResultStatus, shortest_path,
    validate_request, validate_result,
};

fn dijkstra_distance(request: &PathfindingRequest) -> Option<usize> {
    let width = request.width;
    let height = request.height;
    let count = width * height;
    let mut blocked = vec![false; count];
    for obstacle in &request.obstacles {
        blocked[obstacle.row * width + obstacle.col] = true;
    }
    let start = request.start.row * width + request.start.col;
    let goal = request.destination.row * width + request.destination.col;
    let mut distance = vec![usize::MAX; count];
    let mut settled = vec![false; count];
    distance[start] = 0;

    loop {
        let current = (0..count)
            .filter(|&index| !settled[index] && distance[index] != usize::MAX)
            .min_by_key(|&index| distance[index]);
        let current = current?;
        if current == goal {
            return Some(distance[current]);
        }
        settled[current] = true;

        let row = current / width;
        let col = current % width;
        let candidates = [
            (row.checked_sub(1), Some(col)),
            (Some(row), col.checked_add(1).filter(|&next| next < width)),
            (row.checked_add(1).filter(|&next| next < height), Some(col)),
            (Some(row), col.checked_sub(1)),
        ];
        for (next_row, next_col) in candidates {
            if let (Some(next_row), Some(next_col)) = (next_row, next_col) {
                let next = next_row * width + next_col;
                if !blocked[next] && !settled[next] {
                    distance[next] = distance[next].min(distance[current] + 1);
                }
            }
        }
    }
}

proptest! {
    #![proptest_config(ProptestConfig {
        cases: 128,
        rng_seed: RngSeed::Fixed(0x5254_4c45),
        ..ProptestConfig::default()
    })]

    #[test]
    fn bfs_matches_independent_dijkstra(
        width in 1usize..=6,
        height in 1usize..=6,
        obstacle_mask in any::<u64>(),
    ) {
        let start = Coordinate::new(0, 0);
        let destination = Coordinate::new(height - 1, width - 1);
        let obstacles = (0..width * height)
            .filter(|&index| index != 0 && index != (height - 1) * width + width - 1)
            .filter(|&index| obstacle_mask & (1 << index) != 0)
            .map(|index| Coordinate::new(index / width, index % width))
            .collect();
        let request = PathfindingRequest {
            schema_version: 1,
            width,
            height,
            start,
            destination,
            obstacles,
        };

        let expected_distance = dijkstra_distance(&request);
        let validated = validate_request(&request).unwrap();
        let outcome = shortest_path(&validated).unwrap();
        prop_assert_eq!(
            outcome.result.status() == ResultStatus::Found,
            expected_distance.is_some()
        );
        if outcome.result.status() == ResultStatus::Found {
            prop_assert!(validate_result(&request, &outcome.result).is_ok());
        }
        match (outcome.result, expected_distance) {
            (PathfindingResult::Found { path, moves, .. }, Some(expected)) => {
                prop_assert_eq!(moves, expected);
                prop_assert_eq!(path.len(), moves + 1);
            }
            (PathfindingResult::Unreachable { .. }, None) => {}
            (result, expected) => {
                prop_assert!(false, "BFS result {result:?} disagrees with Dijkstra distance {expected:?}");
            }
        }
    }
}
