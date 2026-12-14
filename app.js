import { Client } from "./vendor/gradio/browser.js";
import { splitPassage } from "./passage.js";

const maxCharacters = 1000;
const maxChunkCharacters = 140;
const form = document.querySelector("#speech-form");
const input = document.querySelector("#speech-text");
const counter = document.querySelector("#character-count");
const generateButton = document.querySelector("#generate");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const audio = document.querySelector("#audio");
const download = document.querySelector("#download");
const voices = document.querySelector("#voices");
const voicePreview = document.querySelector("#voice-preview");
const sampleButtons = document.querySelectorAll("[data-example]");

const examples = {
  burmese: input.defaultValue,
  mixed: "ဒီနေ့ meeting ကို online ကနေ တက်ပါမယ်။",
};

let busy = false;
let audioUrl;
let connection;

function updateControls() {
  const length = Array.from(input.value).length;
  const tooLong = length > maxCharacters;
  counter.textContent = `${length} / ${maxCharacters}`;
  counter.classList.toggle("over-limit", tooLong);
  input.setAttribute("aria-invalid", String(tooLong));
  generateButton.disabled = busy || tooLong || input.value.trim().length === 0;
  input.readOnly = busy;
  voices.disabled = busy;
  sampleButtons.forEach((button) => { button.disabled = busy; });
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function clearAudio() {
  if (audioUrl) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    download.removeAttribute("href");
    URL.revokeObjectURL(audioUrl);
    audioUrl = undefined;
  }
  result.hidden = true;
}

function onTextChange() {
  showStatus("");
  clearAudio();
  updateControls();
}

function getClient() {
  connection ??= Client.connect(location.origin).catch((error) => {
    connection = undefined;
    throw error;
  });
  return connection;
}

async function generateSpeech(chunks, voice) {
  const client = await getClient();
  const job = client.submit("/generate", { chunks, voice });
  for await (const message of job) {
    if (message.type === "status" && message.stage === "error") {
      throw new Error(message.message || "Generation failed. Please try again.");
    }
    if (message.type === "status" && message.stage === "generating") {
      showStatus("Generating audio…");
    }
    if (message.type === "data") {
      const file = message.data[0];
      if (!file?.url) break;
      const url = new URL(file.url, location.origin);
      const response = await fetch(url.pathname + url.search, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the WAV. Please try again.");
      const wav = await response.arrayBuffer();
      const header = new DataView(wav);
      if (header.byteLength > 44 && header.getUint32(0) === 0x52494646 && header.getUint32(8) === 0x57415645) {
        return new Blob([wav], { type: "audio/wav" });
      }
      break;
    }
  }
  throw new Error("No audio was received. Please try again.");
}

input.addEventListener("input", onTextChange);
voices.addEventListener("change", () => {
  const voice = form.elements.voice.value;
  voicePreview.src = `/static/assets/voice-${voice}.wav`;
  onTextChange();
});
sampleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    input.value = examples[button.dataset.example];
    onTextChange();
    input.focus();
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (generateButton.disabled) return;

  const voice = form.elements.voice.value;
  busy = true;
  updateControls();
  clearAudio();
  voicePreview.pause();
  showStatus("Waiting for GPU…");

  try {
    const chunks = splitPassage(input.value.trim(), maxChunkCharacters).map((chunk) => chunk.trim()).filter(Boolean);
    const speech = await generateSpeech(chunks, voice);

    audioUrl = URL.createObjectURL(speech);
    audio.src = audioUrl;
    download.href = audioUrl;
    result.hidden = false;
    showStatus("Audio ready.");
  } catch (error) {
    showStatus(error instanceof TypeError ? "Could not reach Howard. Please try again." : error.message, true);
  } finally {
    busy = false;
    updateControls();
  }
});

updateControls();
