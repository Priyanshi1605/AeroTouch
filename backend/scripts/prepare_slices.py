"""Turn data/raw/MRHead.nrrd into numbered JPEG slices plus a manifest.json."""

import json
from pathlib import Path

import nrrd
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]  # the aerotouch folder
SOURCE = ROOT / "data" / "raw" / "MRHead.nrrd"
OUTPUT = ROOT / "frontend" / "public" / "slices" / "mrhead"
COUNT = 100


def main() -> None:
    volume, _ = nrrd.read(str(SOURCE))  # axes: front-back, top-bottom, left-right

    # Stretch brightness to 0-255, ignoring the few extreme voxels
    low, high = np.percentile(volume, (0.5, 99.5))
    pixels = (np.clip((volume - low) / (high - low), 0, 1) * 255).astype(np.uint8)

    # Keep the middle slices: the outermost ones are mostly empty
    first = (pixels.shape[2] - COUNT) // 2

    OUTPUT.mkdir(parents=True, exist_ok=True)
    files = []
    for number in range(1, COUNT + 1):
        side_view = pixels[:, :, first + number - 1].T  # rows = top to bottom
        name = f"{number:03d}.jpg"
        Image.fromarray(side_view).save(OUTPUT / name, quality=90)
        files.append(name)

    manifest = {
        "title": "Brain MRI (sample)",
        "modality": "MR",
        "sliceCount": COUNT,
        "source": "3D Slicer sample data (MRHead)",
        "licence": "See data/LICENSES.md",
        "files": files,
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"Wrote {COUNT} slices to {OUTPUT}")


if __name__ == "__main__":
    main()