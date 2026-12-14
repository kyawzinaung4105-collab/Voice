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
const referenceAudioInput = document.querySelector("#reference-audio");
const referenceTextInput = document.querySelector("#reference-text");
const voicePreview = document.querySelector("#voice-preview");

let busy = false;
let audioUrl;
let previewUrl;
let connection;

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function updateControls() {
  const length = Array.from(input.value).length;
  const tooLong = length > maxCharacters;
  counter.textContent = `${length} / ${maxCharacters}`;
  counter.classList.toggle("over-limit", tooLong);
  input.setAttribute("aria-invalid", String(tooLong));
  generateButton.disabled = busy || tooLong || input.value.trim().length === 0;
  input.readOnly = busy;
  referenceAudioInput.disabled = busy;
  referenceTextInput.readOnly = busy;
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

function onInputChange() {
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

async function generateSpeech(chunks, referenceAudio, referenceText) {
  const client = await getClient();
  const job = client.submit("/generate", {
    chunks,
    reference_audio: referenceAudio,
    reference_text: referenceText.trim(),
  });
  for await (const message of job) {
    if (message.type === "status" && message.stage === "error") {
      throw new Error(message.message || "Speech generation failed. Please try again.");
    }
    if (message.type === "status" && message.stage === "generating") {
      showStatus("Generating speech…");
    }
    if (message.type === "data") {
      const file = message.data[0];
      const filePath = typeof file === "string" ? file : file?.path;
      let fileUrl = typeof file === "object" && file?.url ? file.url : "";
      if (!fileUrl && filePath) {
        const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
        fileUrl = `/gradio_api/file=${encodedPath}`;
      }
      if (!fileUrl) break;
      const url = new URL(fileUrl, location.origin);
      const response = await fetch(url.pathname + url.search, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the audio file. Please try again.");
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

input.addEventListener("input", onInputChange);
referenceTextInput.addEventListener("input", onInputChange);
referenceAudioInput.addEventListener("change", () => {
  showStatus("");
  clearAudio();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  const file = referenceAudioInput.files?.[0];
  previewUrl = file ? URL.createObjectURL(file) : undefined;
  if (previewUrl) {
    voicePreview.src = previewUrl;
    voicePreview.hidden = false;
  } else {
    voicePreview.removeAttribute("src");
    voicePreview.hidden = true;
  }
  updateControls();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (generateButton.disabled) return;
  const referenceAudio = referenceAudioInput.files?.[0];
  const referenceText = referenceTextInput.value.trim();
  if (!referenceAudio) {
    showStatus("Select a WAV recording of your voice.", true);
    return;
  }
  if (!referenceAudio.name.toLowerCase().endsWith(".wav")) {
    showStatus("Please select a WAV audio file.", true);
    return;
  }
  if (referenceAudio.size > 15 * 1024 * 1024) {
    showStatus("The audio file must be smaller than 15 MB.", true);
    return;
  }
  if (!referenceText) {
    showStatus("Enter the exact words spoken in the recording.", true);
    return;
  }

  busy = true;
  updateControls();
  clearAudio();
  voicePreview.pause();
  showStatus("Uploading your recording…");

  try {
    const chunks = splitPassage(input.value.trim(), maxChunkCharacters).map((chunk) => chunk.trim()).filter(Boolean);
    const speech = await generateSpeech(chunks, referenceAudio, referenceText);
    audioUrl = URL.createObjectURL(speech);
    audio.src = audioUrl;
    download.href = audioUrl;
    result.hidden = false;
    showStatus("Your audio is ready.");
  } catch (error) {
    showStatus(error instanceof TypeError ? "Could not reach the server. Please try again." : error.message, true);
  } finally {
    busy = false;
    updateControls();
  }
});

updateControls();
