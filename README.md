---
title: Voice
description: Burmese text-to-speech with your own voice recording
sdk: gradio
sdk_version: "6.15.0"
python_version: "3.12.12"
app_file: gpu_app.py
license: apache-2.0
models:
  - aungzaythant/Howard-0.6B
---

# Voice — Burmese Text-to-Speech

Voice uses Howard 0.6B to read Burmese text, including Burmese-English mixed text. Upload a WAV recording of your own voice and provide the exact words spoken in that recording. The app then reads your text in a voice based on that reference and returns a WAV file.

## Run locally

Python 3.12 and an NVIDIA GPU with CUDA are required. The current app uses `device_map="cuda"` and Hugging Face ZeroGPU through `spaces.GPU`, so it will not run as-is on a CPU-only computer.

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python gpu_app.py
```

On first launch, the Howard model is downloaded from Hugging Face.

## Uploading a voice reference

- WAV files only; use a clear recording between 2 and 30 seconds.
- Enter the exact words spoken in the recording. A mismatch can reduce speech quality.
- Use your own voice or a voice for which you have explicit permission.
- Uploaded recordings are used temporarily for synthesis and are removed from Gradio's temporary upload directory when possible. Actual retention also depends on the hosting environment.
- Disclose that generated speech is AI-generated when listeners could mistake it for a real recording.

## License and attribution

The app and Howard 0.6B are distributed under Apache License 2.0. Include `LICENSE`, `NOTICE`, and `UPSTREAM-LICENSE.txt` when redistributing. Upstream Qwen materials remain subject to their applicable license. Model: [Howard 0.6B](https://huggingface.co/aungzaythant/Howard-0.6B).
