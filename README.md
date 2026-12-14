---
title: Howard 0.6B
emoji: 🔊
colorFrom: green
colorTo: gray
sdk: gradio
sdk_version: "6.15.0"
python_version: "3.12.12"
app_file: gpu_app.py
license: apache-2.0
models:
  - aungzaythant/Howard-0.6B
short_description: Burmese text-to-speech with English code-switching
---

# Howard 0.6B

Enter up to 1,000 characters of Burmese or Burmese mixed with English. Preview a female or male reference voice, then generate speech and download one WAV.

The Space runs the [Howard BF16 checkpoint](https://huggingface.co/aungzaythant/Howard-0.6B) on [Hugging Face ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu). Long passages are split at sentence, clause, or word boundaries and returned as one 24 kHz mono audio file.

## Voice references

The male preset uses the reference published with the Howard model. The female preset uses Wasa, a synthetic voice from Thant Zin Phyo’s [Burmese Daily Dialogue Corpus](https://huggingface.co/datasets/thantzinphyo/Burmese-Daily-Dialogue-Corpus), train sample 6763, resampled to 24 kHz mono under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
