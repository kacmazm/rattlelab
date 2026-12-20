use serde::{Deserialize, Serialize};

use crate::coordinate::Coordinate;

pub const SCHEMA_VERSION: u8 = 1;

#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(deny_unknown_fields)]
pub struct PathfindingRequest {
    pub schema_version: u8,
    pub width: usize,
    pub height: usize,
    pub start: Coordinate,
    pub destination: Coordinate,
    pub obstacles: Vec<Coordinate>,
}

#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorCode {
    MalformedRequest,
    InvalidDimensions,
    CoordinateOutOfBounds,
    EndpointBlocked,
    DuplicateObstacle,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ResultStatus {
    Found,
    Unreachable,
    InvalidInput,
}

#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum PathfindingResult {
    Found {
        schema_version: u8,
        path: Vec<Coordinate>,
        moves: usize,
    },
    Unreachable {
        schema_version: u8,
        path: Option<Vec<Coordinate>>,
        moves: Option<usize>,
    },
    InvalidInput {
        schema_version: u8,
        error_code: ErrorCode,
    },
}

impl PathfindingResult {
    #[must_use]
    pub const fn status(&self) -> ResultStatus {
        match self {
            Self::Found { .. } => ResultStatus::Found,
            Self::Unreachable { .. } => ResultStatus::Unreachable,
            Self::InvalidInput { .. } => ResultStatus::InvalidInput,
        }
    }

    #[must_use]
    pub fn found_parts(&self) -> Option<(&[Coordinate], usize)> {
        match self {
            Self::Found { path, moves, .. } => Some((path, *moves)),
            Self::Unreachable { .. } | Self::InvalidInput { .. } => None,
        }
    }

    #[must_use]
    pub const fn invalid(error_code: ErrorCode) -> Self {
        Self::InvalidInput {
            schema_version: SCHEMA_VERSION,
            error_code,
        }
    }

    #[must_use]
    pub const fn unreachable() -> Self {
        Self::Unreachable {
            schema_version: SCHEMA_VERSION,
            path: None,
            moves: None,
        }
    }

    #[must_use]
    pub fn found(path: Vec<Coordinate>) -> Self {
        let moves = path.len().saturating_sub(1);
        Self::Found {
            schema_version: SCHEMA_VERSION,
            path,
            moves,
        }
    }
}
