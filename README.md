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

Voice uses Howard 0.6B to read Burmese text, including Burmese-English mixed text. Upload a WAV recording of your own voice, enter the text you want spoken, and download the generated WAV. The app uses Qwen's x-vector-only cloning mode, so it does not ask for a transcript of the uploaded recording; voice similarity may be lower than transcript-assisted cloning.

The text input supports up to 5,000 characters. The app splits passages into short sections, synthesizes them one at a time to reduce peak GPU memory use, and joins the audio into one WAV file. Longer passages take more time to generate.

## Run locally

Python 3.12 and an NVIDIA GPU with CUDA are required. The app runs directly on a CUDA GPU outside Hugging Face Spaces, and uses Hugging Face ZeroGPU only when deployed as a Space. It will not run as-is on a CPU-only computer.

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python gpu_app.py
```

On first launch, the Howard model is downloaded from Hugging Face.

## Quick run in Google Colab

Open the prepared notebook directly in Colab: [Voice Burmese TTS](https://colab.research.google.com/github/kyawzinaung4105-collab/Voice/blob/main/Voice_Colab.ipynb).

1. Open [Google Colab](https://colab.research.google.com/) and create a new notebook.
2. Select **Runtime → Change runtime type → T4 GPU** (or another available GPU).
3. Run the following in a notebook cell. This downloads the repository and model, installs dependencies, and starts the app:

```bash
!git clone https://github.com/kyawzinaung4105-collab/Voice.git
%cd Voice
!pip install -r requirements.txt
!python gpu_app.py
```

4. When the server starts, open the `gradio.live` link printed in the output. Leave the notebook running while using the app. The app accepts up to 5,000 characters and synthesizes sections sequentially before joining them into one WAV file. Running in Colab avoids this app's Hugging Face ZeroGPU quota, but it does not provide unlimited free GPU use: free Colab access, GPU availability, and session duration are limited and controlled by Google. The notebook must stay running while the app is in use.

## Run in Kaggle as a backup

If Colab cannot provide a GPU, use the prepared [Kaggle notebook](https://github.com/kyawzinaung4105-collab/Voice/blob/main/Voice_Kaggle.ipynb). Import or upload the notebook into Kaggle, turn **Internet** on, select **Accelerator → GPU**, and run its cells from top to bottom. It clones this repository, installs the pinned dependencies, checks that the GPU is visible, and starts the same app with a temporary `gradio.live` link. Kaggle GPU capacity and usage are limited; sessions can queue or stop, and the link works only while that session is running. Anyone who gets the link may be able to use it while the session is active, so share it only with trusted people and stop the runtime when finished. Use only one GPU runtime at a time; the two providers have separate limits and will not automatically switch over.

## Uploading a voice reference

- WAV files only; use a clear recording between 2 and 30 seconds.
- No transcript of the uploaded recording is required. The app uses x-vector-only mode; voice similarity may be lower than when a reference transcript is provided.
- Use your own voice or a voice for which you have explicit permission.
- Uploaded recordings are used temporarily for synthesis and are removed from Gradio's temporary upload directory when possible. Actual retention also depends on the hosting environment.
- Disclose that generated speech is AI-generated when listeners could mistake it for a real recording.

## License and attribution

The app and Howard 0.6B are distributed under Apache License 2.0. Include `LICENSE`, `NOTICE`, and `UPSTREAM-LICENSE.txt` when redistributing. Upstream Qwen materials remain subject to their applicable license. Model: [Howard 0.6B](https://huggingface.co/aungzaythant/Howard-0.6B).
