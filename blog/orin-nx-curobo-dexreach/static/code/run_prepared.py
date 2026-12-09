"""Execute and score a prepared cpp_runtime benchmark output directory on this device.

Reuses run_benchmarks.py's run_native/aggregate/render functions with an already-built
curobo_benchmark executable, which the runner itself cannot do after --prepare-only --target-device.
usage: python run_prepared.py OUTPUT_DIR EXECUTABLE [--suite all|motion|ik] [--disable-inverse-dynamics]
"""
import argparse, json, sys, time
from datetime import datetime, timezone
from pathlib import Path
import importlib.util
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT))
spec = importlib.util.spec_from_file_location("run_benchmarks", ROOT / "cpp_runtime/benchmarks/run_benchmarks.py")
rb = importlib.util.module_from_spec(spec); spec.loader.exec_module(rb)

ap = argparse.ArgumentParser(); ap.add_argument("output", type=Path); ap.add_argument("executable", type=Path)
ap.add_argument("--suite", choices=("all", "motion", "ik"), default="all"); ap.add_argument("--disable-inverse-dynamics", action="store_true")
a = ap.parse_args(); output = a.output.resolve(); executable = a.executable.resolve()
inputs = json.load(open(output / "inputs.json")); datasets = inputs["motion"] if a.suite != "ik" else {}; cases = inputs["ik"] if a.suite != "motion" else []
provenance = json.load(open(output / "provenance.json"))
summary = {"backend": "C++ runtime", "profile": None, "cuda_graph": True, "timeopt": True,
           "partial": provenance.get("max_problems", 0) > 0, "motion": {}, "ik": {}, "device": json.load(open(output / "target_device.json"))}
timing = {}
if datasets:
    first = next(iter(datasets.values()))
    summary["motion_num_knots"] = first["num_knots"]; summary["motion_inverse_dynamics"] = not a.disable_inverse_dynamics
    summary["motion_scene_capacities"] = {"cuboid": first["max_cuboids"], "capsule": 0, "cylinder": 0, "mesh": 0, "voxel": 0}
    summary["motion_interpolation_buffer_size"] = first["interpolation_buffer_size"]
for has_payload in (False, True):
    if not datasets: break
    for name, dataset in datasets.items():
        stem = f"{name}_{'3kg' if has_payload else '0kg'}"; print(f"Running {stem}: {dataset['count']} problems", flush=True); t = time.time()
        rb.run_native([str(executable), "motion", dataset["artifact"], dataset["input"], str(output / f"{stem}.jsonl"), str(int(has_payload)), "0",
                       str(dataset["max_cuboids"]), str(dataset["num_knots"]), *(["--disable-inverse-dynamics"] if a.disable_inverse_dynamics else [])],
                      output / f"{stem}.log", None)
        timing[stem] = time.time() - t
    summary["motion"]["3kg" if has_payload else "0kg"] = rb.aggregate_motion(output, datasets, has_payload); rb.save_json(output / "summary.json", summary)
for case in cases:
    print(f"Running {case['name']}: 500 IK queries", flush=True); t = time.time(); path = output / f"{case['name']}.jsonl"
    rb.run_native([str(executable), "ik", case["artifact"], case["input"], str(path), str(int(case["collision_free"])), case["config"]], output / f"{case['name']}.log", None)
    timing[case["name"]] = time.time() - t
    summary["ik"][case["name"]] = rb.aggregate_ik(rb.read_records(path, 500)); rb.save_json(output / "summary.json", summary)
provenance["completed_utc"] = datetime.now(timezone.utc).isoformat(); provenance["executable_sha256"] = rb.sha256(executable)
provenance["results"] = {p.name: rb.sha256(p) for p in output.iterdir() if p.suffix in (".jsonl", ".f32")}
provenance["native_wall_seconds"] = timing; rb.save_json(output / "provenance.json", provenance)
(output / "tables.rst").write_text(rb.render_tables(summary)); print(json.dumps(summary, indent=2), flush=True); print("RUN_PREPARED_DONE")
