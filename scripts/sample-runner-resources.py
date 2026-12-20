#!/usr/bin/env python3
"""Sample Linux CPU, memory, swap, and workspace disk usage without dependencies."""

from __future__ import annotations

import argparse
import csv
import os
import shutil
import signal
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

STOP = False


def stop_sampling(_signum: int, _frame: object) -> None:
    global STOP
    STOP = True


def cpu_counters() -> tuple[int, int]:
    with Path("/proc/stat").open(encoding="ascii") as stream:
        fields = stream.readline().split()[1:]
    values = [int(value) for value in fields]
    idle = values[3] + (values[4] if len(values) > 4 else 0)
    return sum(values), idle


def memory_values() -> tuple[int, int, int, int]:
    data: dict[str, int] = {}
    for line in Path("/proc/meminfo").read_text(encoding="ascii").splitlines():
        key, value, *_ = line.replace(":", "").split()
        data[key] = int(value) * 1024
    total = data["MemTotal"]
    available = data.get("MemAvailable", data["MemFree"])
    swap_total = data.get("SwapTotal", 0)
    swap_free = data.get("SwapFree", 0)
    return total, available, swap_total, swap_total - swap_free


def sample(destination: Path, workspace: Path, interval: float) -> None:
    signal.signal(signal.SIGTERM, stop_sampling)
    signal.signal(signal.SIGINT, stop_sampling)
    destination.parent.mkdir(parents=True, exist_ok=True)
    columns = [
        "timestamp_utc", "cpu_busy_percent", "vcpus", "memory_total_bytes",
        "memory_available_bytes", "swap_total_bytes", "swap_used_bytes",
        "disk_total_bytes", "disk_used_bytes", "disk_available_bytes",
    ]
    previous_total, previous_idle = cpu_counters()
    with destination.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns)
        writer.writeheader()
        while not STOP:
            total, available, swap_total, swap_used = memory_values()
            disk = shutil.disk_usage(workspace)
            current_total, current_idle = cpu_counters()
            delta_total = current_total - previous_total
            delta_idle = current_idle - previous_idle
            cpu_percent = "" if delta_total <= 0 else round(
                100 * (delta_total - delta_idle) / delta_total, 2
            )
            writer.writerow({
                "timestamp_utc": datetime.now(timezone.utc).isoformat(),
                "cpu_busy_percent": cpu_percent,
                "vcpus": os.cpu_count() or 0,
                "memory_total_bytes": total,
                "memory_available_bytes": available,
                "swap_total_bytes": swap_total,
                "swap_used_bytes": swap_used,
                "disk_total_bytes": disk.total,
                "disk_used_bytes": disk.used,
                "disk_available_bytes": disk.free,
            })
            stream.flush()
            previous_total, previous_idle = current_total, current_idle
            for _ in range(max(1, int(interval * 10))):
                if STOP:
                    break
                time.sleep(0.1)


def summarize(source: Path) -> None:
    with source.open(newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    if not rows:
        raise SystemExit("resource sampler produced no samples")

    def values(column: str) -> list[int]:
        return [int(row[column]) for row in rows if row.get(column)]

    cpu = [float(row["cpu_busy_percent"]) for row in rows if row.get("cpu_busy_percent")]
    vcpus = values("vcpus")
    summary = {
        "sample_count": len(rows),
        "sample_interval_seconds": 5,
        "vcpus": max(vcpus, default=0),
        "peak_cpu_busy_percent_of_runner": max(cpu, default=None),
        "peak_cpu_busy_vcpu_equivalents": round(
            max(cpu, default=0) * max(vcpus, default=0) / 100, 2
        ),
        "peak_memory_used_bytes": max(
            (int(row["memory_total_bytes"]) - int(row["memory_available_bytes"]) for row in rows),
            default=0,
        ),
        "minimum_memory_available_bytes": min(values("memory_available_bytes"), default=0),
        "swap_total_bytes": max(values("swap_total_bytes"), default=0),
        "peak_swap_used_bytes": max(values("swap_used_bytes"), default=0),
        "disk_total_bytes": max(values("disk_total_bytes"), default=0),
        "peak_disk_used_bytes": max(values("disk_used_bytes"), default=0),
        "minimum_disk_available_bytes": min(values("disk_available_bytes"), default=0),
        "started_at_utc": rows[0]["timestamp_utc"],
        "ended_at_utc": rows[-1]["timestamp_utc"],
    }
    import json
    print(json.dumps(summary, indent=2))


def main() -> int:
    parser = argparse.ArgumentParser()
    subparsers = parser.add_subparsers(dest="mode", required=True)
    sample_parser = subparsers.add_parser("sample")
    sample_parser.add_argument("workspace", type=Path)
    sample_parser.add_argument("output", type=Path)
    sample_parser.add_argument("--interval", type=float, default=5)
    summary_parser = subparsers.add_parser("summary")
    summary_parser.add_argument("input", type=Path)
    args = parser.parse_args()
    if args.mode == "sample":
        sample(args.output, args.workspace, args.interval)
    else:
        summarize(args.input)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
