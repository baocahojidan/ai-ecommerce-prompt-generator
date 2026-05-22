const form = document.querySelector("#prompt-form");
const fileInput = document.querySelector("#product-image");
const uploadCard = document.querySelector(".upload-card");
const previewWrap = document.querySelector("#image-preview-wrap");
const previewImage = document.querySelector("#image-preview");
const removeImageButton = document.querySelector("#remove-image");
const resultList = document.querySelector("#result-list");
const statusCard = document.querySelector("#status-card");
const copyAllButton = document.querySelector("#copy-all");
const generateButton = document.querySelector("#generate-button");
const analysisCard = document.querySelector("#analysis-card");
const productAnalysis = document.querySelector("#product-analysis");
const toast = document.querySelector("#toast");

let uploadedImageName = "";
let uploadedImageDataUrl = "";
let currentResults = [];

const clean = (value) => value.trim().replace(/\s+/g, " ");

function setStatus(message, state = "idle") {
  statusCard.className = `status-card ${state}`;
  statusCard.innerHTML = `<span class="empty-dot"></span><p>${message}</p>`;
}

function setLoading(isLoading) {
  generateButton.disabled = isLoading;
  generateButton.querySelector("span").textContent = isLoading ? "生成中..." : "生成 Prompt";
}

function renderResults(payload) {
  currentResults = Array.isArray(payload.results) ? payload.results : [];
  resultList.innerHTML = "";

  if (payload.productAnalysis) {
    productAnalysis.textContent = payload.productAnalysis;
    analysisCard.classList.remove("hidden");
  } else {
    analysisCard.classList.add("hidden");
  }

  if (!currentResults.length) {
    copyAllButton.disabled = true;
    setStatus("接口返回成功，但没有生成可显示的结果。", "error");
    return;
  }

  statusCard.classList.add("hidden");
  copyAllButton.disabled = false;

  currentResults.forEach((item) => {
    const card = document.createElement("article");
    card.className = "result-card";

    const head = document.createElement("div");
    head.className = "result-head";

    const title = document.createElement("h2");
    title.className = "result-title";
    title.textContent = item.label;

    const copyButton = document.createElement("button");
    copyButton.className = "copy-button";
    copyButton.type = "button";
    copyButton.textContent = "复制";
    copyButton.addEventListener("click", () => copyText(item.text));

    const text = document.createElement("pre");
    text.className = "result-text";
    text.textContent = item.text;

    head.append(title, copyButton);
    card.append(head, text);
    resultList.append(card);
  });
}

async function submitGenerate() {
  const productType = clean(document.querySelector("#product-type").value);
  const country = clean(document.querySelector("#country").value);
  const style = clean(document.querySelector("#style").value);

  if (!productType || !country || !style) return;

  setLoading(true);
  setStatus("正在调用 /api/generate，GPT-4.1 正在分析产品并生成内容...", "loading");
  resultList.innerHTML = "";
  analysisCard.classList.add("hidden");
  copyAllButton.disabled = true;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productType,
        country,
        style,
        productImage: uploadedImageDataUrl
          ? {
              name: uploadedImageName,
              dataUrl: uploadedImageDataUrl,
            }
          : null,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `接口返回 ${response.status}`);
    }

    renderResults(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成失败，请稍后重试。";
    setStatus(message, "error");
  } finally {
    setLoading(false);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  showToast();
}

function showToast() {
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 1400);
}

function showPreview(file) {
  if (!file) return;

  uploadedImageName = file.name;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    uploadedImageDataUrl = reader.result;
    previewImage.src = uploadedImageDataUrl;
    previewWrap.classList.remove("hidden");
  });
  reader.readAsDataURL(file);
}

function resetImage() {
  uploadedImageName = "";
  uploadedImageDataUrl = "";
  fileInput.value = "";
  previewImage.removeAttribute("src");
  previewWrap.classList.add("hidden");
}

fileInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  showPreview(file);
});

["dragenter", "dragover"].forEach((eventName) => {
  uploadCard.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadCard.classList.add("drag-over");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  uploadCard.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadCard.classList.remove("drag-over");
  });
});

uploadCard.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (!file || !file.type.startsWith("image/")) return;

  const transfer = new DataTransfer();
  transfer.items.add(file);
  fileInput.files = transfer.files;
  showPreview(file);
});

removeImageButton.addEventListener("click", resetImage);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitGenerate();
});

form.addEventListener("reset", () => {
  window.setTimeout(() => {
    resetImage();
    currentResults = [];
    resultList.innerHTML = "";
    analysisCard.classList.add("hidden");
    statusCard.classList.remove("hidden");
    setStatus("填写左侧信息后，点击“生成 Prompt”。结果将由 /api/generate 返回并显示在这里。");
    copyAllButton.disabled = true;
    setLoading(false);
  }, 0);
});

copyAllButton.addEventListener("click", () => {
  if (!currentResults.length) return;

  const allText = currentResults
    .map((item) => `【${item.label}】\n${item.text}`)
    .join("\n\n");
  copyText(allText);
});
