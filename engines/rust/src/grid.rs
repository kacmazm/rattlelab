use crate::coordinate::Coordinate;
use crate::trace::Candidate;

#[derive(Debug)]
pub struct Grid {
    width: usize,
    height: usize,
    blocked: Vec<bool>,
}

impl Grid {
    pub(crate) fn new(width: usize, height: usize, blocked: Vec<bool>) -> Self {
        debug_assert_eq!(blocked.len(), width * height);
        Self {
            width,
            height,
            blocked,
        }
    }

    #[must_use]
    pub const fn width(&self) -> usize {
        self.width
    }

    #[must_use]
    pub const fn height(&self) -> usize {
        self.height
    }

    #[must_use]
    pub fn cell_count(&self) -> usize {
        self.blocked.len()
    }

    #[must_use]
    pub fn contains(&self, coordinate: Coordinate) -> bool {
        coordinate.row < self.height && coordinate.col < self.width
    }

    #[must_use]
    pub fn is_blocked(&self, coordinate: Coordinate) -> bool {
        self.contains(coordinate) && self.blocked[self.index(coordinate)]
    }

    #[must_use]
    pub(crate) fn index(&self, coordinate: Coordinate) -> usize {
        debug_assert!(self.contains(coordinate));
        coordinate.row * self.width + coordinate.col
    }

    #[must_use]
    pub(crate) fn coordinate(&self, index: usize) -> Coordinate {
        debug_assert!(index < self.cell_count());
        Coordinate::new(index / self.width, index % self.width)
    }

    #[must_use]
    pub(crate) fn is_index_blocked(&self, index: usize) -> bool {
        self.blocked[index]
    }

    #[must_use]
    pub(crate) fn neighbors(&self, index: usize) -> [Option<usize>; 4] {
        debug_assert!(index < self.cell_count());
        let row = index / self.width;
        let col = index % self.width;

        let up = (row > 0).then(|| index - self.width);
        let right = (col + 1 < self.width).then(|| index + 1);
        let down = (row + 1 < self.height).then(|| index + self.width);
        let left = (col > 0).then(|| index - 1);
        [up, right, down, left]
    }

    #[must_use]
    pub(crate) fn neighbor_candidates(&self, index: usize) -> [Candidate; 4] {
        debug_assert!(index < self.cell_count());
        let row = (index / self.width) as i64;
        let col = (index % self.width) as i64;
        [
            Candidate { row: row - 1, col },
            Candidate { row, col: col + 1 },
            Candidate { row: row + 1, col },
            Candidate { row, col: col - 1 },
        ]
    }
}

#[cfg(test)]
mod tests {
    use super::Grid;
    use crate::coordinate::Coordinate;

    #[test]
    fn neighbors_are_bounded_and_ordered_up_right_down_left() {
        let grid = Grid::new(3, 3, vec![false; 9]);
        let neighbors = grid.neighbors(grid.index(Coordinate::new(1, 1)));
        let coordinates = neighbors
            .into_iter()
            .flatten()
            .map(|index| grid.coordinate(index))
            .collect::<Vec<_>>();
        assert_eq!(
            coordinates,
            [
                Coordinate::new(0, 1),
                Coordinate::new(1, 2),
                Coordinate::new(2, 1),
                Coordinate::new(1, 0)
            ]
        );
        assert_eq!(
            grid.neighbors(grid.index(Coordinate::new(0, 0)))
                .into_iter()
                .flatten()
                .map(|index| grid.coordinate(index))
                .collect::<Vec<_>>(),
            [Coordinate::new(0, 1), Coordinate::new(1, 0)]
        );
    }
}
