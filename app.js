import {
  MAX_IMAGES,
  MAX_VIDEO_SAMPLES,
  TEMPLATES,
  buildViewEntries,
  chooseTemplate,
  escapeHtml,
  formatBytes,
  formatVideoPreflight,
  mapPositionAcrossModes,
  meanFrameDifference,
  sampleFrameTimes,
  searchItems,
  slugify,
  sortPhotoFiles,
  titleFromFilename,
} from "./album-core.js";
import { buildPortableAlbumDocument } from "./portable-export.js";
import { createSampleAlbumBlobs } from "./sample-album.js";

const APP_VERSION = "1.2.0";
const DB_NAME = "shelfkeep-public-alpha";
const DB_STORE = "albums";
const MAX_VIDEO_BYTES = 1.5 * 1024 ** 3;
const MAX_IMAGE_BATCH_BYTES = 1024 ** 3;
const LARGE_EXPORT_BYTES = 120 * 1024 ** 2;
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v"]);
const TILTS = [-0.7, 0.5, -0.35, 0.8];

const state = {
  source: "photos",
  selection: {
    photos: [],
    video: null,
  },
  album: null,
  mode: "double",
  position: 0,
  lightboxIndex: 0,
  objectUrls: new Set(),
  remember: true,
  previousRemember: null,
  lastRemoved: null,
  lastDialogTrigger: null,
  busy: false,
};

const elements = {
  form: document.getElementById("album-form"),
  title: document.getElementById("album-title"),
  template: document.getElementById("template-select"),
  tierInputs: Array.from(document.querySelectorAll('input[name="album-tier"]')),
  twinCoverField: document.getElementById("twin-cover-field"),
  coverFile: document.getElementById("cover-file"),
  photoFiles: document.getElementById("photo-files"),
  folderFiles: document.getElementById("folder-files"),
  videoFile: document.getElementById("video-file"),
  photoDropzone: document.getElementById("photo-dropzone"),
  videoDropzone: document.getElementById("video-dropzone"),
  photoSelectionCopy: document.getElementById("photo-selection-copy"),
  videoSelectionCopy: document.getElementById("video-selection-copy"),
  photoPanel: document.getElementById("photo-source-panel"),
  videoPanel: document.getElementById("video-source-panel"),
  sourceTabs: Array.from(document.querySelectorAll(".source-tab")),
  buildButton: document.getElementById("build-album-button"),
  formError: document.getElementById("form-error"),
  progress: document.getElementById("build-progress"),
  progressLabel: document.getElementById("progress-label"),
  progressPercent: document.getElementById("progress-percent"),
  progressBar: document.getElementById("progress-bar"),
  remember: document.getElementById("remember-album"),
  workspace: document.getElementById("album-workspace"),
  albumEyebrow: document.getElementById("album-eyebrow"),
  albumHeading: document.getElementById("album-heading"),
  albumSubheading: document.getElementById("album-subheading"),
  stage: document.getElementById("album-stage"),
  pageJump: document.getElementById("page-jump"),
  previousPage: document.getElementById("previous-page"),
  nextPage: document.getElementById("next-page"),
  viewButtons: Array.from(document.querySelectorAll(".view-button")),
  search: document.getElementById("album-search"),
  searchResults: document.getElementById("search-results"),
  indexList: document.getElementById("album-index-list"),
  fullscreen: document.getElementById("fullscreen-button"),
  downloadAlbum: document.getElementById("download-album"),
  clearAlbum: document.getElementById("clear-album"),
  dialog: document.getElementById("photo-dialog"),
  dialogPhoto: document.getElementById("dialog-photo"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogCaption: document.getElementById("dialog-caption"),
  dialogPosition: document.getElementById("dialog-position"),
  dialogSource: document.getElementById("dialog-source"),
  dialogPrevious: document.getElementById("dialog-previous"),
  dialogNext: document.getElementById("dialog-next"),
  downloadPhoto: document.getElementById("download-photo"),
  savePhotoNote: document.getElementById("save-photo-note"),
  closeDialog: document.getElementById("close-photo-dialog"),
  toast: document.getElementById("toast"),
  heroSample: document.getElementById("hero-sample-button"),
  intakeSample: document.getElementById("intake-sample-button"),
  restoreSlider: document.getElementById("restore-slider"),
  restoreCompare: document.getElementById("restore-compare"),
  openInquiry: document.getElementById("open-inquiry-dialog"),
  inquiryDialog: document.getElementById("inquiry-dialog"),
  closeInquiry: document.getElementById("close-inquiry-dialog"),
  inquiryService: document.getElementById("inquiry-service"),
  inquiryCount: document.getElementById("inquiry-count"),
  inquiryNotes: document.getElementById("inquiry-notes"),
  inquiryPreview: document.getElementById("inquiry-preview"),
  copyInquiry: document.getElementById("copy-inquiry"),
  mailtoInquiry: document.getElementById("mailto-inquiry"),
  inquirySource: document.getElementById("inquiry-source"),
  workspaceTemplate: document.getElementById("workspace-template"),
  videoPreflight: document.getElementById("video-preflight"),
  frameCuration: document.getElementById("frame-curation"),
  curationCount: document.getElementById("curation-count"),
  curationList: document.getElementById("frame-curation-list"),
  undoRemoveFrame: document.getElementById("undo-remove-frame"),
};

function yieldToMain() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function releaseCanvas(canvas) {
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function createId(prefix = "item") {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function fileExtension(file) {
  return String(file?.name || "").split(".").pop().toLowerCase();
}

function isSupportedImage(file) {
  return Boolean(file) && (
    String(file.type || "").startsWith("image/")
    && ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
    || IMAGE_EXTENSIONS.has(fileExtension(file))
  );
}

function isSupportedVideo(file) {
  return Boolean(file) && (
    String(file.type || "").startsWith("video/")
    && ["video/mp4", "video/webm", "video/quicktime"].includes(file.type)
    || VIDEO_EXTENSIONS.has(fileExtension(file))
  );
}

function showToast(message, duration = 3600) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), duration);
}

function showFormError(message) {
  elements.formError.textContent = message;
  elements.formError.hidden = !message;
}

function setProgress(label, value, visible = true) {
  const normalized = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  elements.progress.hidden = !visible;
  elements.progressLabel.textContent = label;
  elements.progressPercent.textContent = `${normalized}%`;
  elements.progressBar.value = normalized;
  elements.progressBar.textContent = `${normalized}%`;
}

function setBusy(busy) {
  state.busy = busy;
  elements.buildButton.disabled = busy;
  elements.downloadAlbum.disabled = busy;
  elements.buildButton.textContent = busy ? "Building locally..." : "Build my digital album";
}

function tierValue() {
  return elements.tierInputs.find((input) => input.checked)?.value || "replica";
}

function selectedTotalBytes(files) {
  return Array.from(files || []).reduce((total, file) => total + Number(file.size || 0), 0);
}

function inferTitle(files) {
  const first = Array.from(files || [])[0];
  const relativePath = first?.webkitRelativePath || "";
  if (relativePath.includes("/")) {
    return titleFromFilename(relativePath.split("/")[0]);
  }
  return first ? titleFromFilename(first.name).replace(/\s+(Img|Image|Photo|Scan)\s+\d+$/i, "") : "Family Album";
}

function setSource(source) {
  state.source = source;
  for (const tab of elements.sourceTabs) {
    const active = tab.dataset.source === source;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  elements.photoPanel.hidden = source !== "photos";
  elements.videoPanel.hidden = source !== "video";
  showFormError("");
}

function updatePhotoSelection(files) {
  const accepted = sortPhotoFiles(files).filter(isSupportedImage);
  const rejected = Array.from(files || []).filter((file) => !isSupportedImage(file));
  if (rejected.length) {
    showFormError(`Skipped ${rejected.length} unsupported file${rejected.length === 1 ? "" : "s"}. Choose JPG, PNG, WebP, or AVIF images.`);
  } else {
    showFormError("");
  }
  if (accepted.length > MAX_IMAGES) {
    state.selection.photos = [];
    elements.photoSelectionCopy.textContent = `The alpha accepts up to ${MAX_IMAGES} images at a time.`;
    showFormError(`This selection contains ${accepted.length} images. Please choose ${MAX_IMAGES} or fewer.`);
    return;
  }
  const bytes = selectedTotalBytes(accepted);
  if (bytes > MAX_IMAGE_BATCH_BYTES) {
    state.selection.photos = [];
    elements.photoSelectionCopy.textContent = "This folder is too large for the browser-only alpha.";
    showFormError(`The selected images total ${formatBytes(bytes)}. Keep one batch below 1 GB for this alpha.`);
    return;
  }
  state.selection.photos = accepted;
  if (!accepted.length) {
    elements.photoSelectionCopy.textContent = "or choose loose images, scanned pages, or a whole folder.";
    return;
  }
  const sourceName = accepted[0].webkitRelativePath?.split("/")[0];
  elements.photoSelectionCopy.textContent = `${accepted.length} image${accepted.length === 1 ? "" : "s"} selected${sourceName ? ` from ${sourceName}` : ""} - ${formatBytes(bytes)}.`;
  if (!elements.title.value.trim()) elements.title.value = inferTitle(accepted);
}

function updateVideoPreflight(file) {
  if (!elements.videoPreflight) return;
  if (!file) {
    elements.videoPreflight.textContent = "";
    elements.videoPreflight.classList.remove("is-warning");
    elements.videoPreflight.hidden = true;
    return;
  }
  const probeUrl = URL.createObjectURL(file);
  const probe = document.createElement("video");
  probe.preload = "metadata";
  probe.muted = true;
  elements.videoPreflight.textContent = `Checking ${file.name} (${formatBytes(file.size)}) locally...`;
  elements.videoPreflight.classList.remove("is-warning");
  elements.videoPreflight.hidden = false;
  const cleanup = () => {
    probe.removeAttribute("src");
    probe.load();
    URL.revokeObjectURL(probeUrl);
  };
  const metadataPromise = waitForMediaEvent(probe, "loadedmetadata", 10000, "Reading video length");
  probe.src = probeUrl;
  probe.load();
  metadataPromise
    .then(() => {
      if (state.selection.video !== file) return;
      const info = formatVideoPreflight(probe.duration, file.size, MAX_VIDEO_SAMPLES);
      const base = `Detected ${info.durationLabel} video — ShelfKeep will sample up to ${info.sampleCount} frames (~1 every ${info.spacingSeconds}s).`;
      elements.videoPreflight.textContent = info.warning ? `${base} ${info.warning}` : base;
      elements.videoPreflight.classList.toggle("is-warning", Boolean(info.warning));
      elements.videoPreflight.hidden = false;
    })
    .catch(() => {
      if (state.selection.video !== file) return;
      elements.videoPreflight.textContent = "Could not preview video length before building (try an H.264 MP4 or WebM if Chrome cannot decode this file).";
      elements.videoPreflight.classList.add("is-warning");
      elements.videoPreflight.hidden = false;
    })
    .finally(cleanup);
}

function updateVideoSelection(files) {
  const file = Array.from(files || [])[0];
  if (!file || !isSupportedVideo(file)) {
    state.selection.video = null;
    updateVideoPreflight(null);
    elements.videoSelectionCopy.textContent = "MP4, WebM, or a browser-readable MOV. Start on the cover and pause on each page; ShelfKeep samples locally.";
    if (file) showFormError("Choose an MP4, WebM, or browser-readable MOV video.");
    return;
  }
  if (file.size > MAX_VIDEO_BYTES) {
    state.selection.video = null;
    updateVideoPreflight(null);
    showFormError(`That video is ${formatBytes(file.size)}. The alpha limit is 1.5 GB.`);
    return;
  }
  state.selection.video = file;
  elements.videoSelectionCopy.textContent = `${file.name} selected - ${formatBytes(file.size)}.`;
  if (!elements.title.value.trim()) elements.title.value = inferTitle([file]);
  showFormError("");
  updateVideoPreflight(file);
}

function updateTierUi() {
  const isTwin = tierValue() === "twin";
  elements.twinCoverField.hidden = !isTwin;
  elements.template.disabled = false;
  const label = elements.template.previousElementSibling;
  if (label) label.textContent = isTwin ? "Fallback album framing" : "Replica template";
}

function bindDropzone(dropzone, onFiles) {
  dropzone.addEventListener("dragenter", (event) => {
    event.preventDefault();
    dropzone.classList.add("dragging");
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  });
  dropzone.addEventListener("dragleave", (event) => {
    if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove("dragging");
  });
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
    onFiles(event.dataTransfer?.files || []);
  });
}

function waitForMediaEvent(media, eventName, timeoutMs, label) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      media.removeEventListener(eventName, handleEvent);
      media.removeEventListener("error", handleError);
    };
    const finish = (callback) => (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback(value);
    };
    const handleEvent = finish(resolve);
    const handleError = finish(() => {
      const detail = media.error?.message || "the browser could not decode this media";
      reject(new Error(`${label}: ${detail}. Try an H.264 MP4 or a VP8/VP9 WebM video.`));
    });
    const timer = setTimeout(finish(() => reject(new Error(`${label} timed out. Try a shorter or browser-readable file.`))), timeoutMs);
    media.addEventListener(eventName, handleEvent, { once: true });
    media.addEventListener("error", handleError, { once: true });
  });
}

async function seekVideo(video, seconds) {
  const target = Math.max(0, Math.min(seconds, Math.max(0, video.duration - 0.01)));
  if (Math.abs(video.currentTime - target) < 0.005 && video.readyState >= 2) return;
  const event = waitForMediaEvent(video, "seeked", 12000, `Seeking to ${target.toFixed(1)} seconds`);
  video.currentTime = target;
  await event;
}

function canvasBlob(canvas, type = "image/jpeg", quality = 0.88) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The browser could not encode one of the extracted images."));
    }, type, quality);
  });
}

function captureSignature(canvas, signatureCanvas) {
  const width = 24;
  const height = 16;
  signatureCanvas.width = width;
  signatureCanvas.height = height;
  const context = signatureCanvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(canvas, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const signature = new Uint8Array(width * height);
  for (let index = 0; index < signature.length; index += 1) {
    const offset = index * 4;
    signature[index] = Math.round(
      pixels[offset] * 0.2126
      + pixels[offset + 1] * 0.7152
      + pixels[offset + 2] * 0.0722,
    );
  }
  return signature;
}

async function captureVideoFrame(video, canvas, signatureCanvas, seconds) {
  await seekVideo(video, seconds);
  const width = Math.max(1, Math.round(canvas.width));
  const height = Math.max(1, Math.round(canvas.height));
  const context = canvas.getContext("2d", { alpha: false });
  context.drawImage(video, 0, 0, width, height);
  return captureSignature(canvas, signatureCanvas);
}

function signatureSharpness(signature, width = 24, height = 16) {
  if (!signature || signature.length < width * height) return 0;
  let total = 0;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      if (x + 1 < width) {
        total += Math.abs(signature[idx] - signature[idx + 1]);
        count += 1;
      }
      if (y + 1 < height) {
        total += Math.abs(signature[idx] - signature[idx + width]);
        count += 1;
      }
    }
  }
  return count ? total / count / 255 : 0;
}

async function extractVideoAlbum(file) {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.className = "visually-hidden";
  video.setAttribute("aria-hidden", "true");
  document.body.append(video);
  let canvas = null;
  let signatureCanvas = null;

  try {
    setProgress("Reading video metadata...", 4);
    const metadataReady = waitForMediaEvent(video, "loadedmetadata", 20000, "Loading video metadata");
    video.src = objectUrl;
    video.load();
    await metadataReady;

    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) {
      throw new Error("This video has no readable duration or picture track.");
    }

    const times = sampleFrameTimes(video.duration, MAX_VIDEO_SAMPLES);
    if (!times.length) throw new Error("The video is too short to sample.");

    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
    canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(2, Math.round(video.videoHeight * scale));
    signatureCanvas = document.createElement("canvas");

    let cover = null;
    let previousSignature = null;
    const candidates = [];

    for (let index = 0; index < times.length; index += 1) {
      await yieldToMain();
      const time = times[index];
      setProgress(
        `Scanning local video frame ${index + 1} of ${times.length}...`,
        7 + (index / times.length) * 80,
      );

      let sampleTime = time;
      let firstSignature = await captureVideoFrame(video, canvas, signatureCanvas, sampleTime);
      let secondTime = Math.min(video.duration - 0.03, sampleTime + 0.18);
      let secondSignature = secondTime > sampleTime
        ? await captureVideoFrame(video, canvas, signatureCanvas, secondTime)
        : firstSignature;
      let motion = meanFrameDifference(firstSignature, secondSignature);
      if (motion >= 0.085 && sampleTime + 0.55 < video.duration - 0.1) {
        const retryTime = Math.min(video.duration - 0.25, sampleTime + 0.55);
        const retryFirst = await captureVideoFrame(video, canvas, signatureCanvas, retryTime);
        const retrySecondTime = Math.min(video.duration - 0.03, retryTime + 0.18);
        const retrySecond = retrySecondTime > retryTime
          ? await captureVideoFrame(video, canvas, signatureCanvas, retrySecondTime)
          : retryFirst;
        const retryMotion = meanFrameDifference(retryFirst, retrySecond);
        if (retryMotion < motion) {
          sampleTime = retryTime;
          secondTime = retrySecondTime;
          firstSignature = retryFirst;
          secondSignature = retrySecond;
          motion = retryMotion;
        }
      }
      const sharpness = signatureSharpness(secondSignature);
      const needsReview = motion >= 0.06 || sharpness < 0.025;
      const sceneChange = previousSignature ? meanFrameDifference(previousSignature, secondSignature) : 1;
      const stableEnough = motion < 0.085;
      const changedEnough = sceneChange > 0.017;

      if (!cover) {
        cover = {
          blob: await canvasBlob(canvas, "image/jpeg", 0.9),
          width: canvas.width,
          height: canvas.height,
          title: "Video cover frame",
          sourceName: file.name,
          timestamp: secondTime,
        };
      }

      if (stableEnough && changedEnough) {
        candidates.push({
          id: createId("frame"),
          title: `Video frame ${candidates.length + 1}`,
          caption: "",
          pageLabel: "Captured page",
          sourceName: `${file.name} at ${sampleTime.toFixed(1)}s`,
          timestamp: sampleTime,
          motion,
          sharpness,
          needsReview,
          blob: await canvasBlob(canvas, "image/jpeg", 0.89),
          width: canvas.width,
          height: canvas.height,
        });
        previousSignature = new Uint8Array(secondSignature);
      } else if (!candidates.length && index === times.length - 1) {
        candidates.push({
          id: createId("frame"),
          title: "Video frame 1",
          caption: "",
          pageLabel: "Captured page",
          sourceName: `${file.name} at ${sampleTime.toFixed(1)}s`,
          timestamp: sampleTime,
          motion,
          sharpness,
          needsReview: true,
          blob: await canvasBlob(canvas, "image/jpeg", 0.89),
          width: canvas.width,
          height: canvas.height,
        });
        previousSignature = new Uint8Array(secondSignature);
      }
    }

    if (!candidates.length) {
      throw new Error("No stable video frames were readable. Film with a short pause on each page and try again.");
    }

    const pages = candidates.length > 1 ? candidates.slice(1) : candidates;
    if (!cover) cover = pages[0];
    return {
      cover,
      items: pages,
      sampledFrames: times.length,
      duration: video.duration,
    };
  } finally {
    releaseCanvas(canvas);
    releaseCanvas(signatureCanvas);
    video.removeAttribute("src");
    video.load();
    video.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

async function decodeBitmap(blob) {
  if (!globalThis.createImageBitmap) return null;
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
}

function loadImageElement(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The browser could not decode this image."));
    };
    image.src = url;
  });
}

async function normalizeImage(file, maxDimension) {
  const bitmap = await decodeBitmap(file);
  const image = bitmap || await loadImageElement(file);
  const width = Number(bitmap?.width || image.naturalWidth || image.width || 0);
  const height = Number(bitmap?.height || image.naturalHeight || image.height || 0);
  if (!width || !height) {
    bitmap?.close();
    throw new Error(`${file.name}: the image has no readable width or height.`);
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(width * scale));
  canvas.height = Math.max(2, Math.round(height * scale));
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  bitmap?.close();

  const outWidth = canvas.width;
  const outHeight = canvas.height;
  const blob = await canvasBlob(canvas, "image/jpeg", 0.89);
  releaseCanvas(canvas);
  return { blob, width: outWidth, height: outHeight };
}

async function preparePhotoItems(files, tier) {
  const lowMem = (files.length > 40) || (globalThis.navigator?.deviceMemory && navigator.deviceMemory <= 4);
  const maxDimension = tier === "twin" ? (lowMem ? 2000 : 2600) : (lowMem ? 1600 : 1900);
  const items = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    await yieldToMain();
    setProgress(
      `Preparing image ${index + 1} of ${files.length}: ${file.name}`,
      5 + (index / files.length) * 88,
    );
    try {
      const normalized = await normalizeImage(file, maxDimension);
      items.push({
        id: createId(),
        title: titleFromFilename(file.name),
        caption: "",
        pageLabel: `Page ${index + 1}`,
        sourceName: file.webkitRelativePath || file.name,
        ...normalized,
      });
    } catch (error) {
      throw new Error(`${file.name} could not be opened. ${error.message}`);
    }
  }
  return items;
}

function hydrateAlbum(storedAlbum) {
  revokeAlbumUrls();
  const album = {
    ...storedAlbum,
    items: (storedAlbum.items || []).map((item) => ({
      ...item,
      url: item.blob ? URL.createObjectURL(item.blob) : "",
    })),
    cover: storedAlbum.cover
      ? {
          ...storedAlbum.cover,
          url: storedAlbum.cover.blob ? URL.createObjectURL(storedAlbum.cover.blob) : "",
        }
      : null,
  };
  for (const item of album.items) {
    if (item.url) state.objectUrls.add(item.url);
  }
  if (album.cover?.url) state.objectUrls.add(album.cover.url);
  return album;
}

function serializableAlbum(album) {
  return {
    id: album.id,
    title: album.title,
    tier: album.tier,
    layout: album.layout,
    sourceType: album.sourceType,
    templateId: album.templateId,
    createdAt: album.createdAt,
    updatedAt: album.updatedAt,
    remember: Boolean(state.remember),
    cover: album.cover
      ? {
          blob: album.cover.blob,
          width: album.cover.width,
          height: album.cover.height,
          title: album.cover.title,
          sourceName: album.cover.sourceName,
        }
      : null,
    items: album.items.map((item) => ({
      id: item.id,
      title: item.title,
      caption: item.caption,
      pageLabel: item.pageLabel,
      sourceName: item.sourceName,
      timestamp: item.timestamp,
      width: item.width,
      height: item.height,
      blob: item.blob,
    })),
  };
}

function revokeAlbumUrls() {
  for (const url of state.objectUrls) URL.revokeObjectURL(url);
  state.objectUrls.clear();
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(DB_STORE)) {
        database.createObjectStore(DB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local ShelfKeep storage."));
  });
}

async function saveLocalAlbum() {
  if (!state.album || !state.remember) return;
  const database = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).put(serializableAlbum(state.album), "latest");
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("The local album could not be saved."));
      transaction.onabort = () => reject(transaction.error || new Error("Saving the local album was cancelled."));
    });
  } finally {
    database.close();
  }
}

async function loadLocalAlbum() {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get("latest");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not read the local album."));
    });
  } finally {
    database.close();
  }
}

async function clearLocalAlbum() {
  const database = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).delete("latest");
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not clear the local album."));
    });
  } finally {
    database.close();
  }
}

async function persistOrNotify() {
  if (!state.remember) return;
  try {
    await saveLocalAlbum();
  } catch (error) {
    state.remember = false;
    elements.remember.checked = false;
    showToast(`Album is open in this tab, but local save failed: ${error.message}`, 6000);
  }
}

async function buildAlbum() {
  if (state.busy) return;
  showFormError("");
  const tier = tierValue();
  const files = state.source === "photos" ? state.selection.photos : state.selection.video ? [state.selection.video] : [];
  if (!files.length) {
    showFormError(state.source === "photos" ? "Choose at least one photo or a folder before building the album." : "Choose an album video before building the album.");
    return;
  }

  setBusy(true);
  setProgress("Starting local album build...", 1);
  try {
    let items = [];
    let cover = null;
    let videoStats = null;
    let sourceType = state.source;

    if (state.source === "video") {
      const result = await extractVideoAlbum(state.selection.video);
      items = result.items;
      cover = result.cover;
      videoStats = result;
    } else {
      items = await preparePhotoItems(state.selection.photos, tier);
      cover = null;
    }

    const explicitCover = elements.coverFile.files?.[0];
    if (explicitCover) {
      if (!isSupportedImage(explicitCover)) throw new Error("The cover must be a JPG, PNG, WebP, or AVIF image.");
      setProgress("Preparing the actual album cover...", 94);
      const normalized = await normalizeImage(explicitCover, tier === "twin" ? 2600 : 1900);
      cover = {
        ...normalized,
        title: `${elements.title.value.trim() || "Album"} cover`,
        sourceName: explicitCover.name,
      };
    } else if (!cover && items.length) {
      cover = {
        blob: items[0].blob,
        width: items[0].width,
        height: items[0].height,
        title: "Album cover",
        sourceName: items[0].sourceName,
      };
    }

    if (!items.length) throw new Error("No usable album pages or photos were produced.");
    const title = elements.title.value.trim() || inferTitle(state.selection.photos.length ? state.selection.photos : [state.selection.video]);
    const album = {
      id: createId("album"),
      title,
      tier,
      layout: tier === "twin" || sourceType === "video" ? "page-scan" : "mounted",
      sourceType,
      templateId: chooseTemplate(elements.template.value),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cover,
      items,
      videoStats: videoStats
        ? {
            duration: videoStats.duration,
            sampledFrames: videoStats.sampledFrames,
          }
        : null,
    };

    state.lastRemoved = null;
    state.remember = elements.remember.checked;
    state.previousRemember = null;
    state.album = hydrateAlbum(album);
    state.mode = "double";
    state.position = 0;
    if (state.remember) {
      await persistOrNotify();
    } else {
      try {
        await clearLocalAlbum();
      } catch (error) {
        showToast(`The new album is ready, but the older local copy could not be cleared: ${error.message}`, 6000);
      }
    }

    renderWorkspace();
    setProgress("Album ready. Open it below.", 100);
    showToast(`${items.length} ${album.layout === "mounted" ? "photos" : "pages"} added to ${title}.`);
    scrollToWorkspace();
    setTimeout(() => {
      if (!state.busy) elements.progress.hidden = true;
    }, 1800);
  } catch (error) {
    setProgress("The album was not built.", 0, false);
    showFormError(error.message || "The album could not be built in this browser.");
  } finally {
    setBusy(false);
  }
}

function styleForTemplate(templateId) {
  const template = TEMPLATES[templateId] || TEMPLATES.garden;
  return `--book-cover:${template.cover};--paper:${template.paper};--accent:${template.accent};`;
}

function printMarkup(item, index) {
  const portrait = Number(item.height) > Number(item.width);
  const classes = `mounted-print${portrait ? " portrait" : ""}`;
  const caption = item.caption ? `<span class="print-caption">${escapeHtml(item.caption)}</span>` : "";
  return `
    <button
      type="button"
      class="${classes}"
      data-open-item="${escapeHtml(item.id)}"
      style="--tilt:${TILTS[index % TILTS.length]}deg"
      title="Open ${escapeHtml(item.title)}"
    >
      <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" loading="lazy" />
      ${caption}
    </button>
  `;
}

function pageMarkup(items, side, pageNumber, startIndex) {
  const body = items.length
    ? items.map((item, index) => printMarkup(item, startIndex + index)).join("")
    : '<div class="page-empty">A little room for the next memory</div>';
  return `
    <section class="album-page ${side}">
      <div class="photo-grid">${body}</div>
      <span class="page-number">${pageNumber}</span>
    </section>
  `;
}

function renderCover() {
  const album = state.album;
  const title = escapeHtml(album.title);
  const coverImage = album.cover?.url;
  const body = coverImage
    ? `<span class="album-cover-image"><img src="${escapeHtml(coverImage)}" alt="${title} cover" /></span>`
    : '<span class="album-cover-blank"><span class="cover-monogram">S</span></span>';
  return `
    <button type="button" title="Open this album cover" class="album-cover ${coverImage ? "has-image" : ""}" data-open-cover="true" style="${styleForTemplate(album.templateId)}">
      ${body}
      <span class="album-cover-title">
        <h3>${title}</h3>
        <p>${album.tier === "twin" ? "Exact-page twin preview" : "Close-enough replica"}</p>
      </span>
    </button>
  `;
}

function renderStage() {
  const album = state.album;
  if (!album) return;
  const entries = buildViewEntries(album, state.mode);
  state.position = Math.max(0, Math.min(state.position, entries.length - 1));
  const entry = entries[state.position] || entries[0];

  if (entry.kind === "cover") {
    elements.stage.innerHTML = renderCover();
  } else if (entry.kind === "scan") {
    const item = entry.items[0];
    elements.stage.innerHTML = `
      <div class="scan-frame" style="${styleForTemplate(album.templateId)}">
        <button type="button" title="Open this page scan to view full size or add notes" data-open-item="${escapeHtml(item.id)}">
          <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" />
        </button>
        <div class="scan-label">${escapeHtml(entry.label)} - click the image for the story</div>
      </div>
    `;
  } else if (entry.kind === "photo") {
    const item = entry.items[0];
    elements.stage.innerHTML = `
      <div class="photo-focus">
        <button type="button" title="Open this photo to edit its title or story note" data-open-item="${escapeHtml(item.id)}">
          <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" />
        </button>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.caption || item.sourceName || "")}</p>
      </div>
    `;
  } else if (entry.kind === "single") {
    elements.stage.innerHTML = `
      <div class="album-book single" style="${styleForTemplate(album.templateId)}">
        ${pageMarkup(entry.items, "left", String(state.position), entry.startIndex)}
      </div>
    `;
  } else {
    const left = entry.items.slice(0, 4);
    const right = entry.items.slice(4, 8);
    elements.stage.innerHTML = `
      <div class="album-book" style="${styleForTemplate(album.templateId)}">
        ${pageMarkup(left, "left", String(state.position * 2 - 1), entry.startIndex)}
        <div class="album-gutter" aria-hidden="true">
          <span class="album-ring"></span>
          <span class="album-ring"></span>
          <span class="album-ring"></span>
        </div>
        ${pageMarkup(right, "right", String(state.position * 2), entry.startIndex + 4)}
      </div>
    `;
  }

  elements.previousPage.disabled = state.position <= 0;
  elements.nextPage.disabled = state.position >= entries.length - 1;
  elements.pageJump.innerHTML = entries
    .map((item, index) => `<option value="${index}">${escapeHtml(item.label)}</option>`)
    .join("");
  elements.pageJump.value = String(state.position);
  for (const button of elements.viewButtons) {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  document.getElementById("album-hint").textContent = `${entry.label} - Use the arrow keys or controls to move. Click a photo to add its story.`;
}

function renderIndex() {
  const items = state.album?.items || [];
  elements.indexList.innerHTML = items.map((item, index) => `
    <button type="button" class="index-item" title="Open ${escapeHtml(item.title)} in the photo viewer" data-index-item="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.url)}" alt="" loading="lazy" />
      <span class="index-copy">
        <strong>#${String(index + 1).padStart(2, "0")} - ${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.caption || item.pageLabel || item.sourceName || "")}</span>
      </span>
    </button>
  `).join("");
}

function scrollToWorkspace() {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      elements.workspace.scrollIntoView({ behavior: "smooth", block: "start" });
      elements.albumHeading?.focus({ preventScroll: true });
    });
  });
}

function updateAlbumSubheading() {
  const album = state.album;
  if (!album) return;
  const template = TEMPLATES[album.templateId] || TEMPLATES.garden;
  const sourceCopy = album.sourceType === "sample"
    ? `${album.items.length} synthetic sample keepsakes`
    : album.sourceType === "video"
    ? `${album.items.length} page${album.items.length === 1 ? "" : "s"} sampled in this browser`
    : `${album.items.length} photo${album.items.length === 1 ? "" : "s"} assembled locally`;
  elements.albumSubheading.textContent = `${sourceCopy}. ${template.name}. No files were uploaded.`;
}

function renderCuration() {
  if (!elements.frameCuration || !elements.curationList || !elements.curationCount) return;
  const items = state.album?.items || [];
  if (!items.length) {
    elements.frameCuration.hidden = true;
    return;
  }
  elements.frameCuration.hidden = false;
  elements.curationCount.textContent = String(items.length);
  if (elements.undoRemoveFrame) {
    elements.undoRemoveFrame.hidden = !state.lastRemoved;
  }
  const disableRemove = items.length <= 1;
  elements.curationList.innerHTML = items.map((item, index) => `
    <article class="curation-card">
      <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title)}" loading="lazy" />
      <div class="curation-meta">
        <strong>#${String(index + 1).padStart(2, "0")} - ${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.sourceName || item.pageLabel || "")}</span>
        ${item.needsReview ? '<span class="blur-pill">Check blur</span>' : ""}
      </div>
      <div class="curation-actions">
        <button type="button" class="nav-button" data-set-cover="${escapeHtml(item.id)}" title="Use ${escapeHtml(item.title)} as the album cover">Set cover</button>
        <button type="button" class="nav-button" data-remove-item="${escapeHtml(item.id)}" ${disableRemove ? "disabled" : ""} title="Remove ${escapeHtml(item.title)} from this album">Remove</button>
      </div>
    </article>
  `).join("");
}

async function removeCurationItem(itemId) {
  const items = state.album?.items || [];
  if (items.length <= 1) return;
  const index = itemIndexById(itemId);
  if (index < 0) return;
  const [removed] = items.splice(index, 1);
  state.lastRemoved = { item: removed, index };
  state.album.updatedAt = new Date().toISOString();
  const entries = buildViewEntries(state.album, state.mode);
  state.position = Math.max(0, Math.min(state.position, entries.length - 1));
  updateAlbumSubheading();
  renderStage();
  renderIndex();
  renderCuration();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast("Removed frame. Use Undo last removal to bring it back.");
}

async function undoRemoveCurationItem() {
  if (!state.album || !state.lastRemoved) return;
  const { item, index } = state.lastRemoved;
  const safeIndex = Math.max(0, Math.min(index, state.album.items.length));
  state.album.items.splice(safeIndex, 0, item);
  state.lastRemoved = null;
  state.album.updatedAt = new Date().toISOString();
  updateAlbumSubheading();
  renderStage();
  renderIndex();
  renderCuration();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast(`Restored "${item.title}".`);
}

async function setCoverFromItem(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0 || !state.album) return;
  const item = state.album.items[index];
  const oldCoverUrl = state.album.cover?.url;
  const newUrl = item.blob ? URL.createObjectURL(item.blob) : item.url;
  if (item.blob) state.objectUrls.add(newUrl);
  state.album.cover = {
    blob: item.blob,
    width: item.width,
    height: item.height,
    title: `${state.album.title} cover`,
    sourceName: item.sourceName,
    url: newUrl,
  };
  if (oldCoverUrl && oldCoverUrl !== item.url && !state.album.items.some((it) => it.url === oldCoverUrl)) {
    URL.revokeObjectURL(oldCoverUrl);
    state.objectUrls.delete(oldCoverUrl);
  }
  state.album.updatedAt = new Date().toISOString();
  renderStage();
  if (state.album.sourceType !== "sample") await persistOrNotify();
  showToast("Updated album cover.");
}

function renderWorkspace() {
  const album = state.album;
  if (!album) {
    elements.workspace.hidden = true;
    if (elements.frameCuration) elements.frameCuration.hidden = true;
    return;
  }
  elements.workspace.hidden = false;
  elements.albumEyebrow.textContent = album.tier === "twin" ? "True-twin alpha preview" : "Close-enough replica";
  elements.albumHeading.textContent = album.title;
  if (elements.workspaceTemplate) {
    elements.workspaceTemplate.value = TEMPLATES[album.templateId] ? album.templateId : "garden";
  }
  updateAlbumSubheading();
  elements.search.value = "";
  elements.searchResults.hidden = true;
  if (elements.frameCuration) {
    elements.frameCuration.open = album.sourceType === "video";
  }
  renderStage();
  renderIndex();
  renderCuration();
}

function ensureStageVisible() {
  const toolbar = document.querySelector(".album-toolbar");
  const stageShell = document.getElementById("album-stage-shell");
  if (!toolbar || !stageShell) return;
  const tbRect = toolbar.getBoundingClientRect();
  const stageRect = stageShell.getBoundingClientRect();
  if (stageRect.top < tbRect.bottom + 8) {
    const delta = stageRect.top - (tbRect.bottom + 14);
    window.scrollBy({ top: delta, behavior: "smooth" });
  }
}

function setMode(mode) {
  if (!state.album || !["double", "single", "photo"].includes(mode)) return;
  const nextPos = mapPositionAcrossModes(state.album, state.mode, state.position, mode);
  state.mode = mode;
  state.position = nextPos;
  renderStage();
  ensureStageVisible();
}

function stepPage(amount) {
  if (!state.album) return;
  const entries = buildViewEntries(state.album, state.mode);
  const next = Math.max(0, Math.min(state.position + amount, entries.length - 1));
  if (next !== state.position) {
    state.position = next;
    renderStage();
    ensureStageVisible();
  }
}

function itemIndexById(itemId) {
  return state.album?.items.findIndex((item) => item.id === itemId) ?? -1;
}

function openPhoto(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0) return;
  state.lightboxIndex = index;
  renderPhotoDialog();
  if (!elements.dialog.open) {
    state.lastDialogTrigger = document.activeElement;
    elements.dialog.showModal();
  }
}

function renderPhotoDialog() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return;
  elements.dialogPhoto.src = item.url;
  elements.dialogPhoto.alt = item.title;
  elements.dialogTitle.value = item.title;
  elements.dialogCaption.value = item.caption || "";
  elements.dialogPosition.textContent = `${state.lightboxIndex + 1} of ${state.album.items.length}`;
  elements.dialogSource.textContent = item.sourceName || "Local photo";
  elements.dialogPrevious.disabled = state.album.items.length < 2;
  elements.dialogNext.disabled = state.album.items.length < 2;
}

function movePhotoDialog(amount) {
  if (!state.album?.items.length) return;
  state.lightboxIndex = (
    state.lightboxIndex + amount + state.album.items.length
  ) % state.album.items.length;
  renderPhotoDialog();
}

async function savePhotoStory() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item) return;
  item.title = elements.dialogTitle.value.trim() || item.title;
  item.caption = elements.dialogCaption.value.trim();
  state.album.updatedAt = new Date().toISOString();
  renderPhotoDialog();
  renderStage();
  renderIndex();
  await persistOrNotify();
  showToast("Photo story saved locally.");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCurrentPhoto() {
  const item = state.album?.items[state.lightboxIndex];
  if (!item?.blob) return;
  const extension = item.blob.type === "image/png" ? "png" : "jpg";
  downloadBlob(item.blob, `${slugify(item.title)}.${extension}`);
}

function showSearchResults(query) {
  if (!state.album) return;
  const matches = searchItems(state.album.items, query);
  if (!String(query).trim()) {
    elements.searchResults.hidden = true;
    return;
  }
  elements.searchResults.hidden = false;
  const cards = matches.map((item) => `
    <button type="button" class="search-result-card" title="Jump to ${escapeHtml(item.title)}" data-search-item="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.url)}" alt="" loading="lazy" />
      <span>${escapeHtml(item.title)}</span>
    </button>
  `).join("");
  elements.searchResults.innerHTML = `
    <div class="search-results-header">
      <strong>${matches.length} match${matches.length === 1 ? "" : "es"}</strong>
      <span>Searches filenames, titles, and saved notes</span>
    </div>
    <div class="search-results-grid">${cards || "<span>No matching photos yet.</span>"}</div>
  `;
}

function openSearchItem(itemId) {
  const index = itemIndexById(itemId);
  if (index < 0) return;
  state.mode = "photo";
  state.position = index + 1;
  renderStage();
  openPhoto(itemId);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error("Could not encode an image for the portable album."));
    reader.readAsDataURL(blob);
  });
}

async function exportPortableAlbum() {
  if (!state.album) return;
  elements.downloadAlbum.disabled = true;
  const originalLabel = elements.downloadAlbum.textContent;
  elements.downloadAlbum.textContent = "Encoding album...";

  try {
    const blobs = [
      ...(state.album.cover?.blob ? [state.album.cover.blob] : []),
      ...state.album.items.map((item) => item.blob),
    ];
    const estimatedBytes = blobs.reduce((total, blob) => total + blob.size, 0);
    if (
      estimatedBytes > LARGE_EXPORT_BYTES
      && !window.confirm(`This portable album may be about ${formatBytes(estimatedBytes)} plus the HTML copy. Continue?`)
    ) {
      return;
    }

    const coverDataUrl = state.album.cover?.blob
      ? await blobToDataUrl(state.album.cover.blob)
      : null;
    const items = [];
    for (let index = 0; index < state.album.items.length; index += 1) {
      await yieldToMain();
      elements.downloadAlbum.textContent = `Encoding ${index + 1}/${state.album.items.length}...`;
      const item = state.album.items[index];
      items.push({
        ...item,
        url: undefined,
        blob: undefined,
        dataUrl: await blobToDataUrl(item.blob),
      });
    }
    const html = buildPortableAlbumDocument({
      ...state.album,
      cover: state.album.cover
        ? {
            ...state.album.cover,
            dataUrl: coverDataUrl,
          }
        : null,
      items,
    });
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${slugify(state.album.title)}.html`);
    showToast("Portable album downloaded. Open it in any modern browser.");
  } catch (error) {
    showToast(`The portable album could not be exported: ${error.message}`, 6500);
  } finally {
    elements.downloadAlbum.disabled = false;
    elements.downloadAlbum.textContent = originalLabel;
  }
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // Ignore exit errors and sync label below.
    }
    updateFullscreenLabel();
    return;
  }
  if (elements.workspace.classList.contains("is-fullscreen")) {
    elements.workspace.classList.remove("is-fullscreen");
    document.body.classList.remove("album-fullscreen");
    updateFullscreenLabel();
    return;
  }
  if (elements.workspace.requestFullscreen) {
    try {
      await elements.workspace.requestFullscreen();
    } catch {
      // Fall back to CSS overlay fullscreen below.
    }
  }
  if (!document.fullscreenElement) {
    elements.workspace.classList.add("is-fullscreen");
    document.body.classList.add("album-fullscreen");
  }
  updateFullscreenLabel();
}

function updateFullscreenLabel() {
  const active = Boolean(document.fullscreenElement) || elements.workspace.classList.contains("is-fullscreen");
  elements.fullscreen.textContent = active ? "Exit full screen" : "Full screen";
}

async function resetAlbum() {
  if (!state.album) return;
  const isSample = state.album.sourceType === "sample";
  const promptText = isSample
    ? "Close the sample album and return to the builder? (Any real album saved in this browser stays untouched.)"
    : "Start over and remove the locally saved ShelfKeep album from this browser?";
  if (!window.confirm(promptText)) return;
  revokeAlbumUrls();
  state.album = null;
  state.position = 0;
  state.lastRemoved = null;
  if (isSample && state.previousRemember !== null) {
    state.remember = state.previousRemember;
    elements.remember.checked = state.previousRemember;
    state.previousRemember = null;
  } else {
    state.remember = elements.remember.checked;
  }
  elements.workspace.hidden = true;
  if (elements.frameCuration) elements.frameCuration.hidden = true;
  elements.stage.innerHTML = "";
  if (!isSample) {
    try {
      await clearLocalAlbum();
    } catch (error) {
      showToast(`The album is closed, but the saved local copy could not be removed: ${error.message}`, 6000);
    }
  }
  document.getElementById("build").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadSampleAlbum() {
  if (state.busy) return;
  setBusy(true);
  showFormError("");
  try {
    setProgress("Drawing 6 synthetic keepsakes locally...", 15);
    await yieldToMain();
    const sample = await createSampleAlbumBlobs();
    const tier = tierValue();
    const templateId = chooseTemplate(elements.template.value);
    const album = {
      id: createId("album"),
      title: sample.title,
      tier,
      layout: tier === "twin" ? "page-scan" : "mounted",
      sourceType: "sample",
      templateId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      cover: sample.cover,
      items: sample.items,
      videoStats: null,
    };
    state.lastRemoved = null;
    // Never persist samples or overwrite the user's real saved album/preference.
    if (state.previousRemember === null) {
      state.previousRemember = elements.remember.checked;
    }
    state.remember = false;
    state.album = hydrateAlbum(album);
    state.mode = "double";
    state.position = 0;
    renderWorkspace();
    setProgress("Sample album ready.", 100);
    showToast(`Loaded 6 synthetic sample keepsakes (${TEMPLATES[templateId].name}; your saved album was not touched).`);
    scrollToWorkspace();
    setTimeout(() => setProgress("", 0, false), 1800);
  } catch (error) {
    showFormError(`The sample album could not be drawn: ${error.message}`);
    setProgress("", 0, false);
  } finally {
    setBusy(false);
  }
}

function updateInquiryPreview() {
  const service = elements.inquiryService?.value || "Photo restoration";
  const count = String(elements.inquiryCount?.value || "").trim() || "not sure yet";
  const notes = String(elements.inquiryNotes?.value || "").trim() || "None yet.";
  const source = String(elements.inquirySource?.value || "").trim();
  const subject = `ShelfKeep request: ${service}`;
  const lines = [
    "Hello,",
    "",
    `I would like help with: ${service}.`,
    `Approximate number of photos or pages: ${count}.`,
    `Anything else you should know: ${notes}`,
  ];
  if (source) lines.push(`How I heard about ShelfKeep: ${source}.`);
  lines.push("", "Please tell me what you need from me and what it would cost. Thank you!");
  const body = lines.join("\n");
  if (elements.inquiryPreview) elements.inquiryPreview.value = body;
  if (elements.mailtoInquiry) {
    elements.mailtoInquiry.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
}

async function copyInquiry() {
  updateInquiryPreview();
  const text = elements.inquiryPreview?.value || "";
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    elements.inquiryPreview?.select();
    document.execCommand("copy");
  }
  showToast("Request copied. Paste it into an email or message.");
}

function bindDropzoneKeyboard(dropzone, input) {
  dropzone?.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target === dropzone) {
      event.preventDefault();
      input?.click();
    }
  });
}

function bindEvents() {
  elements.heroSample?.addEventListener("click", () => void loadSampleAlbum());
  elements.intakeSample?.addEventListener("click", () => void loadSampleAlbum());
  elements.restoreSlider?.addEventListener("input", () => {
    elements.restoreCompare?.style.setProperty("--split", `${elements.restoreSlider.value}%`);
  });
  elements.openInquiry?.addEventListener("click", () => {
    state.lastDialogTrigger = document.activeElement;
    updateInquiryPreview();
    elements.inquiryDialog?.showModal();
  });
  elements.closeInquiry?.addEventListener("click", () => elements.inquiryDialog?.close());
  elements.inquiryDialog?.addEventListener("click", (event) => {
    if (event.target === elements.inquiryDialog) elements.inquiryDialog.close();
  });
  elements.inquiryDialog?.addEventListener("close", () => {
    if (state.lastDialogTrigger?.isConnected) state.lastDialogTrigger.focus();
  });
  for (const field of [elements.inquiryService, elements.inquiryCount, elements.inquiryNotes, elements.inquirySource]) {
    field?.addEventListener("input", updateInquiryPreview);
    field?.addEventListener("change", updateInquiryPreview);
  }
  elements.workspaceTemplate?.addEventListener("change", async () => {
    if (!state.album) return;
    const next = elements.workspaceTemplate.value;
    if (!TEMPLATES[next]) return;
    state.album.templateId = next;
    state.album.updatedAt = new Date().toISOString();
    updateAlbumSubheading();
    renderStage();
    if (state.album.sourceType !== "sample") await persistOrNotify();
    showToast(`Switched theme to ${TEMPLATES[next].name}.`);
  });
  elements.curationList?.addEventListener("click", (event) => {
    const rm = event.target.closest("[data-remove-item]");
    if (rm && !rm.disabled) {
      void removeCurationItem(rm.dataset.removeItem);
      return;
    }
    const cv = event.target.closest("[data-set-cover]");
    if (cv) void setCoverFromItem(cv.dataset.setCover);
  });
  elements.undoRemoveFrame?.addEventListener("click", () => void undoRemoveCurationItem());
  elements.dialog?.addEventListener("close", () => {
    if (state.lastDialogTrigger?.isConnected) state.lastDialogTrigger.focus();
  });
  elements.copyInquiry?.addEventListener("click", () => void copyInquiry());
  bindDropzoneKeyboard(elements.photoDropzone, elements.photoFiles);
  bindDropzoneKeyboard(elements.videoDropzone, elements.videoFile);
  elements.sourceTabs.forEach((button) => {
    button.addEventListener("click", () => setSource(button.dataset.source));
  });
  document.getElementById("choose-photos").addEventListener("click", () => elements.photoFiles.click());
  document.getElementById("choose-folder").addEventListener("click", () => elements.folderFiles.click());
  document.getElementById("choose-video").addEventListener("click", () => elements.videoFile.click());
  elements.photoFiles.addEventListener("change", () => updatePhotoSelection(elements.photoFiles.files));
  elements.folderFiles.addEventListener("change", () => updatePhotoSelection(elements.folderFiles.files));
  elements.videoFile.addEventListener("change", () => updateVideoSelection(elements.videoFile.files));
  elements.tierInputs.forEach((input) => input.addEventListener("change", updateTierUi));
  bindDropzone(elements.photoDropzone, updatePhotoSelection);
  bindDropzone(elements.videoDropzone, updateVideoSelection);
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    void buildAlbum();
  });
  elements.viewButtons.forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });
  elements.previousPage.addEventListener("click", () => stepPage(-1));
  elements.nextPage.addEventListener("click", () => stepPage(1));
  elements.pageJump.addEventListener("change", () => {
    state.position = Number(elements.pageJump.value);
    renderStage();
    elements.pageJump.blur();
  });
  elements.stage.addEventListener("click", (event) => {
    const target = event.target.closest("[data-open-item]");
    if (target) {
      openPhoto(target.dataset.openItem);
      return;
    }
    if (event.target.closest("[data-open-cover]")) stepPage(1);
  });
  elements.indexList.addEventListener("click", (event) => {
    const target = event.target.closest("[data-index-item]");
    if (target) openPhoto(target.dataset.indexItem);
  });
  elements.search.addEventListener("input", () => showSearchResults(elements.search.value));
  elements.searchResults.addEventListener("click", (event) => {
    const target = event.target.closest("[data-search-item]");
    if (target) openSearchItem(target.dataset.searchItem);
  });
  elements.fullscreen.addEventListener("click", () => void toggleFullscreen());
  document.addEventListener("fullscreenchange", updateFullscreenLabel);
  elements.downloadAlbum.addEventListener("click", () => void exportPortableAlbum());
  elements.clearAlbum.addEventListener("click", () => void resetAlbum());
  elements.dialogPrevious.addEventListener("click", () => movePhotoDialog(-1));
  elements.dialogNext.addEventListener("click", () => movePhotoDialog(1));
  elements.closeDialog.addEventListener("click", () => elements.dialog.close());
  elements.dialog.addEventListener("click", (event) => {
    if (event.target === elements.dialog) elements.dialog.close();
  });
  elements.downloadPhoto.addEventListener("click", downloadCurrentPhoto);
  elements.savePhotoNote.addEventListener("click", () => void savePhotoStory());
  document.addEventListener("keydown", (event) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
    if (elements.workspace.hidden) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (elements.dialog.open) movePhotoDialog(-1);
      else stepPage(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (elements.dialog.open) movePhotoDialog(1);
      else stepPage(1);
    }
    if (event.key === "Escape" && elements.workspace.classList.contains("is-fullscreen")) {
      elements.workspace.classList.remove("is-fullscreen");
      document.body.classList.remove("album-fullscreen");
      updateFullscreenLabel();
    }
  });
}

async function restoreSavedAlbum() {
  try {
    const stored = await loadLocalAlbum();
    if (!stored) return;
    state.remember = true;
    elements.remember.checked = true;
    state.album = hydrateAlbum(stored);
    state.mode = "double";
    state.position = 0;
    renderWorkspace();
    showToast(`Resumed "${state.album.title}" from this browser.`);
  } catch (error) {
    showToast(`Local resume is unavailable: ${error.message}`, 5000);
  }
}

async function initialize() {
  bindEvents();
  updateTierUi();
  setSource("photos");
  document.documentElement.dataset.shelfkeepVersion = APP_VERSION;
  await restoreSavedAlbum();
}

void initialize();
