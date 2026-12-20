use crate::coordinate::Coordinate;
use crate::grid::Grid;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ReconstructionError {
    MissingPredecessor,
    CycleDetected,
}

pub fn reconstruct_path(
    grid: &Grid,
    parent: &[usize],
    start: usize,
    destination: usize,
) -> Result<Vec<Coordinate>, ReconstructionError> {
    let mut reverse_path = Vec::new();
    let mut current = destination;

    for _ in 0..=grid.cell_count() {
        reverse_path.push(grid.coordinate(current));
        if current == start {
            reverse_path.reverse();
            return Ok(reverse_path);
        }
        current = *parent
            .get(current)
            .ok_or(ReconstructionError::MissingPredecessor)?;
        if current == usize::MAX {
            return Err(ReconstructionError::MissingPredecessor);
        }
    }

    Err(ReconstructionError::CycleDetected)
}
