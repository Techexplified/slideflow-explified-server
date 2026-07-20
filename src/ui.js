/* global Blob, URL */
const app = document.getElementById("app");
const body = document.body;
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeIconSun = document.getElementById("themeIconSun");
const themeIconMoon = document.getElementById("themeIconMoon");
const closeBtn = document.getElementById("closeBtn");
const backBtn = document.getElementById("backBtn");

// Close button message posting
closeBtn.onclick = () => {
  parent.postMessage({ pluginMessage: { type: 'close' } }, '*');
};

// Light/Dark Theme toggle
themeToggleBtn.onclick = () => {
  if (body.classList.contains("dark-mode")) {
    body.classList.remove("dark-mode");
    themeIconSun.style.display = "block";
    themeIconMoon.style.display = "none";
  } else {
    body.classList.add("dark-mode");
    themeIconSun.style.display = "none";
    themeIconMoon.style.display = "block";
  }
};

// Define screen HTML templates

const dashboardHTML = `
<div class="dashboard-container">
    <!-- Left Column -->
    <div class="column-left">
        
        <!-- 1. Presentation Type -->
        <div class="dashboard-section">
            <div class="section-header">
                <span>1. Presentation Type</span>
            </div>
            <textarea id="presDescription" class="pres-textarea" placeholder="Explain what type of ppt you want....."></textarea>
            
            <div class="pres-type-list">
                <div class="pres-type-item active" data-type="pitch">
                    <div class="card-icon-container purple-tint">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                    </div>
                    <div class="card-info">
                        <div class="card-title">Product Pitch</div>
                        <div class="card-subtitle">Pitch your product to investors</div>
                    </div>
                    <div class="check-indicator">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>
                
                <div class="pres-type-item" data-type="case">
                    <div class="card-icon-container blue-tint">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                    </div>
                    <div class="card-info">
                        <div class="card-title">Case Study</div>
                        <div class="card-subtitle">Showcase your project case study</div>
                    </div>
                    <div class="check-indicator">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>

                <div class="pres-type-item" data-type="client">
                    <div class="card-icon-container green-tint">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                    </div>
                    <div class="card-info">
                        <div class="card-title">Client Review</div>
                        <div class="card-subtitle">Present work to your clients</div>
                    </div>
                    <div class="check-indicator">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>
            </div>
        </div>

        <!-- 2. Number of frames -->
        <div class="dashboard-section">
            <div class="section-header">
                <span>2.Number of frames</span>
            </div>
            <div class="frame-count-stepper-container">
                <div class="frame-count-stepper">
                    <span id="frameCountVal">0</span>
                    <div class="stepper-arrows">
                        <button id="stepUp" type="button">
                            <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M4 1L7 5H1L4 1Z" fill="currentColor"/></svg>
                        </button>
                        <button id="stepDown" type="button">
                            <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M4 5L1 1H7L4 5Z" fill="currentColor"/></svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 3. Slide Layouts -->
        <div class="dashboard-section">
            <div class="section-header">
                <span>3. Slide Layouts</span>
            </div>
            <div class="layout-grid-row">
                <div class="layout-card active" data-layout="single">
                    <div class="layout-sketch-container">
                        <div class="sketch-single"></div>
                    </div>
                    <div class="card-title">Single Screen</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>
                
                <div class="layout-card" data-layout="two">
                    <div class="layout-sketch-container">
                        <div class="sketch-two">
                            <div></div><div></div>
                        </div>
                    </div>
                    <div class="card-title">Two Screens</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>

                <div class="layout-card" data-layout="grid">
                    <div class="layout-sketch-container">
                        <div class="sketch-grid">
                            <div></div><div></div><div></div><div></div>
                        </div>
                    </div>
                    <div class="card-title">Grid (4)</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>
            </div>
        </div>

        <!-- 4. Theme -->
        <div class="dashboard-section">
            <div class="section-header">
                <span>4. Theme</span>
            </div>
            <div class="layout-grid-row">
                <div class="theme-card active" data-theme="light">
                    <div class="theme-sketch-container">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                    </div>
                    <div class="card-title">Light</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>

                <div class="theme-card" data-theme="dark">
                    <div class="theme-sketch-container">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                    </div>
                    <div class="card-title">Dark</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>

                <div class="theme-card" data-theme="minimal">
                    <div class="theme-sketch-container">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect></svg>
                    </div>
                    <div class="card-title">Minimal</div>
                    <div class="check-badge">
                        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                </div>
            </div>
        </div>

    </div>

    <!-- Right Column -->
    <div class="column-right">
        
        <!-- 5. Options -->
        <div class="dashboard-section">
            <div class="section-header">
                <span>5. Options</span>
            </div>
            <div class="options-card">
                <div class="option-item">
                    <span class="option-label">Add Section Headers</span>
                    <label class="switch-toggle">
                        <input type="checkbox" id="addSectionHeaders" checked>
                        <span class="switch-slider green"></span>
                    </label>
                </div>
                <div class="option-item">
                    <span class="option-label">Add Page Numbers</span>
                    <label class="switch-toggle">
                        <input type="checkbox" id="addPageNumbers" checked>
                        <span class="switch-slider blue"></span>
                    </label>
                </div>
                <div class="option-item">
                    <span class="option-label">Use Frame Names as Titles</span>
                    <label class="switch-toggle">
                        <input type="checkbox" id="useFrameNames">
                        <span class="switch-slider"></span>
                    </label>
                </div>
            </div>
        </div>

        <!-- Generate Presentation button -->
        <div class="generate-btn-container">
            <button id="previewSlidesBtn" class="generate-btn" style="background-color: #22c55e; box-shadow: 0 4px 14px rgba(34, 197, 94, 0.45);">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4.5 16.5c-1.5 1.25-2.5 3.5-2.5 3.5s2.25-1 3.5-2.5M12 2C6.5 2 2 6.5 2 12c0 2 1 3.5 1 3.5s1.5-3 5.5-3.5c4-.5 7.5-3 9-4.5 1.5-1.5 3.5-5 3.5-5s-3.5 2-5 3.5c-1.5 1.5-4 5-4.5 9-.5 4-3.5 5.5-3.5 5.5s1.5 1 3.5 1c5.5 0 10-4.5 10-10C22 6.5 17.5 2 12 2z"></path>
                </svg>
                Generate Presentation
            </button>
        </div>

    </div>
</div>
`;

// Slide Data Array
let slidesData = [];

let editingSlideId = null;
let activeSelectedLayout = "single";
let activeSelectedTheme = "light";
let currentScreen = "dashboard";
let activePreviewView = "grid";
let hasUserToggledPreviewView = false;
let activeAddSectionHeaders = true;
let activeAddPageNumbers = true;
let activeUseFrameNames = false;
let isProcessingInsert = false;
let isProcessingDownload = false;

// Saved states for dashboard screen reconstruction
let savedActivePresTypeIdx = 0;
let savedPresDescriptionVal = "";

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function getImageMimeType(bytes) {
  if (bytes && bytes.length > 4) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
      return 'image/png';
    }
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
      return 'image/jpeg';
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
      return 'image/gif';
    }
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return 'image/webp';
    }
  }
  return 'image/png';
}

async function fetchImageBytes(imageUrl) {
  const proxyUrl = `http://localhost:3000/proxy-image?url=${encodeURIComponent(imageUrl)}`;
  const response = await fetch(proxyUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image bytes: ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

function updateSlidePreviewImage(slideId, bytes) {
  const slideIdx = slidesData.findIndex(s => s.id === slideId);
  if (slideIdx !== -1) {
    const blob = new Blob([bytes], { type: 'image/png' });
    const blobUrl = URL.createObjectURL(blob);
    slidesData[slideIdx].localUrl = blobUrl;
    
    // Update the img element in the DOM if it exists
    const imgEl = document.getElementById(`slideImg-${slideId}`);
    if (imgEl) {
      imgEl.src = blobUrl;
      // Hide loading spinner if present
      const spinner = imgEl.nextElementSibling;
      if (spinner) {
        spinner.style.display = 'none';
      }
    }
  }
}

function checkIfAllImagesLoaded() {
  const pending = slidesData.filter(s => s.imageUrl && !s.imageBytes);
  const insertBtn = document.getElementById("insertDesignBtn");
  const downloadBtn = document.getElementById("downloadPptBtn");
  
  if (pending.length === 0) {
    if (insertBtn) {
      insertBtn.disabled = false;
    }
    if (downloadBtn) {
      downloadBtn.disabled = false;
    }
  } else {
    if (insertBtn) {
      insertBtn.disabled = true;
    }
    if (downloadBtn) {
      downloadBtn.disabled = true;
    }
  }
}

function buildDescriptionHTML(description, index, fontSize = 8.5, maxHeight = 55) {
  const paragraphs = (description || "").split(/\n+/).filter(p => p.trim().length > 0);
  const pBlocks = paragraphs.map((p, idx) => {
    const marginBottom = (idx === paragraphs.length - 1) ? '0' : '4px';
    return `<p class="mockup-slide-desc" style="font-size: ${fontSize}px; line-height: 1.35; opacity: 0.85; margin: 0 0 ${marginBottom} 0; padding: 0;">${p.trim()}</p>`;
  }).join('');

  return `
    <div class="desc-wrapper" style="position: relative; width: 100%; pointer-events: auto; z-index: 20; max-height: ${maxHeight}px; overflow-y: auto; padding-right: 4px; box-sizing: border-box;">
      ${pBlocks}
    </div>
  `;
}

function buildEditDescriptionHTML(description, id) {
  const maxChars = 140;
  const isLong = (description || "").length > maxChars;
  
  const paragraphs = (description || "").split(/\n+/).filter(p => p.trim().length > 0);
  const formattedFull = paragraphs.map((p, idx) => {
    const marginBottom = (idx === paragraphs.length - 1) ? '0' : '8px';
    return `<p style="margin: 0 0 ${marginBottom} 0; line-height: 1.4; color: var(--text-secondary); font-size: 0.825rem;">${p.trim()}</p>`;
  }).join('');

  if (!isLong) {
    return `<div class="slide-info-desc" style="white-space: normal; line-height: 1.4;">${formattedFull}</div>`;
  }

  // Create truncated short preview
  const truncated = description.substring(0, maxChars) + "...";
  const truncatedParagraphs = truncated.split(/\n+/).filter(p => p.trim().length > 0);
  const formattedShort = truncatedParagraphs.map((p, idx) => {
    const marginBottom = (idx === truncatedParagraphs.length - 1) ? '0' : '4px';
    return `<p style="margin: 0 0 ${marginBottom} 0; line-height: 1.4; color: var(--text-secondary); font-size: 0.825rem; display: inline;">${p.trim()}</p>`;
  }).join('');

  return `
    <div class="info-desc-wrapper" style="white-space: normal; width: 100%;">
      <div id="info-desc-short-${id}" class="slide-info-desc-short" style="display: block; line-height: 1.4;">
        ${formattedShort}
        <span class="read-more-link" onclick="toggleEditReadMore(${id}, event)" style="color: #7c3aed; font-weight: 700; cursor: pointer; margin-left: 4px; text-decoration: underline; white-space: nowrap; font-size: 0.8rem;">Read More</span>
      </div>
      <div id="info-desc-full-${id}" class="slide-info-desc-full" style="display: none; line-height: 1.4; overflow-y: auto; max-height: 80px; padding-right: 4px; box-sizing: border-box;">
        ${formattedFull}
        <span class="read-less-link" onclick="toggleEditReadMore(${id}, event)" style="color: #7c3aed; font-weight: 700; cursor: pointer; margin-left: 4px; text-decoration: underline; white-space: nowrap; font-size: 0.8rem;">Read Less</span>
      </div>
    </div>
  `;
}

window.toggleEditReadMore = function (id, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  const shortEl = document.getElementById(`info-desc-short-${id}`);
  const fullEl = document.getElementById(`info-desc-full-${id}`);
  if (shortEl && fullEl) {
    if (shortEl.style.display === 'none') {
      shortEl.style.display = 'block';
      fullEl.style.display = 'none';
    } else {
      shortEl.style.display = 'none';
      fullEl.style.display = 'block';
    }
  }
};

function generateMockupHTML(index, title, description, mockupClass, tag, imageUrl, localUrl) {
  const isCover = index === 0;
  const isThankYou = index === slidesData.length - 1;

  const showTag = activeAddSectionHeaders || isCover || isThankYou;
  let tagText = showTag ? (tag || "") : "";
  if (!tagText) {
    if (isCover) {
      tagText = "Cover Slide";
    } else if (isThankYou) {
      tagText = "Thank You";
    } else {
      tagText = `Slide ${index}`;
    }
  }

  let tagClass = "general-tag";
  if (tagText.toLowerCase() === "problem") {
    tagClass = "problem-tag";
  } else if (tagText.toLowerCase() === "solution") {
    tagClass = "solution-tag";
  }

  const tagBlock = (showTag && tagText) ? `<div class="mockup-slide-tag ${tagClass}">${tagText}</div>` : "";
  const pageNumHTML = (activeAddPageNumbers && !isCover && !isThankYou) ? `<div class="mockup-page-number" style="position: absolute; bottom: 8px; right: 12px; font-size: 8px; font-weight: 600; color: #94a3b8; z-index: 10;">Page ${index}</div>` : "";

  // Cover slide layout (large, centered text if needed, or split with image)
  if (isCover) {
    const displaySrc = localUrl || (imageUrl ? `http://localhost:3000/proxy-image?url=${encodeURIComponent(imageUrl)}` : "");
    const imgBlock = imageUrl ? `
      <div style="position: relative; width: 40%; height: 100%; border-radius: 8px; overflow: hidden; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">
        <img id="slideImg-${index + 1}" src="${displaySrc}" style="width: 100%; height: 100%; object-fit: cover;" />
        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: ${localUrl ? 'none' : 'flex'}; flex-direction: column; align-items: center; justify-content: center; background-color: #f1f5f9; border-radius: 8px; border: 1px dashed #cbd5e1; box-sizing: border-box;">
           <div style="width: 16px; height: 16px; border: 2px solid #cbd5e1; border-top-color: #7c3aed; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 4px;"></div>
           <span style="font-size: 7px; font-weight: 600; color: #64748b; text-align: center;">Generating image...</span>
        </div>
      </div>
    ` : "";

    return `
      <div style="display: flex; flex-direction: row; align-items: center; justify-content: space-between; height: 100%; padding: 20px 24px; box-sizing: border-box; text-align: left; width: 100%; gap: 16px;">
        <div style="display: flex; flex-direction: column; justify-content: center; align-items: flex-start; width: ${imageUrl ? '55%' : '100%'}; height: 100%;">
          ${tagBlock}
          <h2 class="mockup-slide-title" style="font-size: 14px; font-weight: 800; line-height: 1.3; margin-bottom: 8px;">${title}</h2>
          ${buildDescriptionHTML(description, index, 8.5, 120)}
        </div>
        ${imgBlock}
      </div>
    `;
  }

  // Thank You layout (large, centered text if needed, or split with image)
  if (isThankYou) {
    const displaySrc = localUrl || (imageUrl ? `http://localhost:3000/proxy-image?url=${encodeURIComponent(imageUrl)}` : "");
    const imgBlock = imageUrl ? `
      <div style="position: relative; width: 40%; height: 100%; border-radius: 8px; overflow: hidden; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">
        <img id="slideImg-${index + 1}" src="${displaySrc}" style="width: 100%; height: 100%; object-fit: cover;" />
        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: ${localUrl ? 'none' : 'flex'}; flex-direction: column; align-items: center; justify-content: center; background-color: #f1f5f9; border-radius: 8px; border: 1px dashed #cbd5e1; box-sizing: border-box;">
           <div style="width: 16px; height: 16px; border: 2px solid #cbd5e1; border-top-color: #7c3aed; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 4px;"></div>
           <span style="font-size: 7px; font-weight: 600; color: #64748b; text-align: center;">Generating image...</span>
        </div>
      </div>
    ` : "";

    return `
      <div style="display: flex; flex-direction: row; align-items: center; justify-content: space-between; height: 100%; padding: 20px 24px; box-sizing: border-box; text-align: left; width: 100%; gap: 16px;">
        <div style="display: flex; flex-direction: column; justify-content: center; align-items: flex-start; width: ${imageUrl ? '55%' : '100%'}; height: 100%;">
          ${tagBlock}
          <h2 class="mockup-slide-title" style="font-size: 14px; font-weight: 800; line-height: 1.3; margin-bottom: 8px; color: #7c3aed;">${title}</h2>
          ${buildDescriptionHTML(description, index, 8.5, 120)}
        </div>
        ${imgBlock}
      </div>
    `;
  }

  // If there's a slide image and it's a standard slide
  if (imageUrl) {
    const displaySrc = localUrl || `http://localhost:3000/proxy-image?url=${encodeURIComponent(imageUrl)}`;
    const imgBlock = `
      <div style="position: relative; width: 40%; height: 100%; border-radius: 8px; overflow: hidden; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">
        <img id="slideImg-${index + 1}" src="${displaySrc}" style="width: 100%; height: 100%; object-fit: cover;" />
        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: ${localUrl ? 'none' : 'flex'}; flex-direction: column; align-items: center; justify-content: center; background-color: #f1f5f9; border-radius: 8px; border: 1px dashed #cbd5e1; box-sizing: border-box;">
           <div style="width: 16px; height: 16px; border: 2px solid #cbd5e1; border-top-color: #7c3aed; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 4px;"></div>
           <span style="font-size: 7px; font-weight: 600; color: #64748b; text-align: center;">Generating image...</span>
        </div>
      </div>
    `;

    return `
      <div style="display: flex; flex-direction: row; align-items: center; justify-content: space-between; height: 100%; padding: 20px 24px; box-sizing: border-box; text-align: left; width: 100%; gap: 16px;">
        <div style="display: flex; flex-direction: column; justify-content: center; align-items: flex-start; width: 55%; height: 100%;">
          ${tagBlock}
          <h2 class="mockup-slide-title" style="font-size: 14px; font-weight: 800; line-height: 1.3; margin-bottom: 8px;">${title}</h2>
          ${buildDescriptionHTML(description, index, 8.5, 120)}
        </div>
        ${imgBlock}
        ${pageNumHTML}
      </div>
    `;
  }

  // Standard slide layout
  return `
    <div style="display: flex; flex-direction: column; justify-content: center; align-items: flex-start; height: 100%; padding: 32px 40px; box-sizing: border-box; text-align: left; width: 100%;">
      ${tagBlock}
      <h2 class="mockup-slide-title" style="font-size: 18px; font-weight: 800; line-height: 1.3; margin-bottom: 8px;">${title}</h2>
      ${buildDescriptionHTML(description, index, 9.5, 100)}
      ${pageNumHTML}
    </div>
  `;
}

function getSlidesListHTML() {
  const contentSlides = slidesData.slice(1, slidesData.length - 1);
  return contentSlides.map((slide, idx) => {
    const isEditing = editingSlideId === slide.id;

    let rightColHTML = '';
    if (isEditing) {
      rightColHTML = `
      <div class="slide-edit-col">
          <div style="display: flex; flex-direction: column; gap: 4px; width: 100%;">
              <span style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">Slide Title</span>
              <input type="text" id="editTitle-${slide.id}" class="edit-input-field" value="${slide.type}" placeholder="Slide Title">
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px; width: 100%; margin-top: 8px;">
              <span style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">Description</span>
              <textarea id="editDesc-${slide.id}" class="edit-input-field" style="height: 70px; resize: none; font-family: inherit; font-size: 0.8rem; padding: 6px; box-sizing: border-box;" placeholder="Slide Description">${slide.desc}</textarea>
          </div>
          <div class="edit-actions-row">
              <button class="edit-action-save" onclick="saveSlide(${slide.id})">Save</button>
              <button class="edit-action-cancel" onclick="cancelSlide()">Cancel</button>
          </div>
      </div>
      `;
    } else {
      const hexMatch = (slide.editColorClass || '').match(/#([a-fA-F0-9]{6})/);
      const themeColor = hexMatch ? `#${hexMatch[1]}` : '#7c3aed';

      rightColHTML = `
      <div class="slide-info-col">
          <div style="display: flex; flex-direction: column; gap: 4px; width: 100%; min-height: 0; overflow: hidden;">
              <h3 style="margin: 0; margin-bottom: 4px;">${slide.type}</h3>
              ${buildEditDescriptionHTML(slide.desc, slide.id)}
          </div>
          <button class="slide-edit-btn" style="--btn-color: ${themeColor}; margin-top: 8px;" onclick="startEditSlide(${slide.id})">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"></path></svg>
              Edit
          </button>
      </div>
      `;
    }

    const mockupContent = generateMockupHTML(idx + 1, slide.type, slide.desc, slide.mockupClass, slide.tag, slide.imageUrl, slide.localUrl);
    let badgeText = idx + 1;

    return `
    <div class="slide-list-item">
        <div class="slide-number-badge">${badgeText}</div>
        <div class="slide-preview-frame">
            <div class="slide-mockup ${slide.mockupClass}">
                ${mockupContent}
            </div>
        </div>
        ${rightColHTML}
    </div>
    `;
  }).join('');
}

function loadPreviewScreen() {
  currentScreen = "preview";
  if (backBtn) {
    backBtn.style.display = "flex";
    backBtn.onclick = () => {
      loadDashboardScreen();
    };
  }

  const displaySlideCount = slidesData.length - 2;

  if (!hasUserToggledPreviewView) {
    activePreviewView = (activeSelectedLayout === 'two' || activeSelectedLayout === 'grid') ? 'grid' : 'list';
  }

  const isGridActive = activePreviewView === 'grid';

  app.innerHTML = `
  <div class="preview-screen-container ${activePreviewView === 'grid' ? 'view-grid' : 'view-list'}">
      <!-- Header -->
      <div class="preview-header">
          <div class="preview-title-block">
              <h2>Preview (${displaySlideCount} Slides)</h2>
              <p>This is how your presentation will look</p>
          </div>
          <div class="view-toggles">
              <button id="viewToggleGridBtn" class="view-toggle-btn ${isGridActive ? 'active' : ''}" title="Grid View">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
              </button>
              <button id="viewToggleListBtn" class="view-toggle-btn ${!isGridActive ? 'active' : ''}" title="List View">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
              </button>
          </div>
      </div>

      <!-- Scrollable list of slide cards -->
      <div class="preview-scroll-list" id="slidesListContainer">
          ${getSlidesListHTML()}
      </div>

      <!-- Sticky Bottom Bar -->
      <div class="preview-sticky-bar">
          <button id="insertDesignBtn" class="pill-action-btn">
              Insert into design
          </button>
          <button id="downloadPptBtn" class="pill-action-btn secondary">
              Download PPT
          </button>
      </div>
  </div>
  `;

  // Insert design click
  document.getElementById("insertDesignBtn").onclick = async () => {
    if (isProcessingInsert) return;

    const serializedSlides = slidesData.map(slide => {
      return {
        ...slide,
        imageBytes: slide.imageBytes ? Array.from(slide.imageBytes) : null
      };
    });

    parent.postMessage({
      pluginMessage: {
        type: 'generate-presentation',
        action: 'insert-design',
        slides: serializedSlides,
        layout: activeSelectedLayout,
        theme: activeSelectedTheme,
        addSectionHeaders: activeAddSectionHeaders,
        addPageNumbers: activeAddPageNumbers
      }
    }, '*');
  };

  // Download PPT click
  document.getElementById("downloadPptBtn").onclick = async () => {
    if (isProcessingDownload) return;

    parent.postMessage({
      pluginMessage: {
        type: 'notify',
        message: 'Generating PowerPoint file. Download started...'
      }
    }, '*');

    try {
      if (typeof window.PptxGenJS === 'undefined') {
        throw new Error("PowerPoint generation library is not loaded. Please check your network connection.");
      }

      const pptx = new window.PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';

      const contentSlides = slidesData.slice(1, slidesData.length - 1);

      const groupedContent = [];
      if (activeSelectedLayout === 'two') {
        for (let i = 0; i < contentSlides.length; i += 2) {
          groupedContent.push(contentSlides.slice(i, i + 2));
        }
      } else if (activeSelectedLayout === 'grid') {
        for (let i = 0; i < contentSlides.length; i += 4) {
          groupedContent.push(contentSlides.slice(i, i + 4));
        }
      } else {
        for (let i = 0; i < contentSlides.length; i++) {
          groupedContent.push([contentSlides[i]]);
        }
      }

      function getThemeColors(mockupClass) {
        let bgColor = "FFFFFF";
        let textColor = "0F172A"; // Slate 900
        let descColor = "64748B"; // Slate 500
        let tagColor = "7C3AED"; // Purple 600
        let cardBgColor = "FFFFFF";
        let cardBorderColor = "E2E8F0";

        if (mockupClass === 'purple-bg') {
          bgColor = "1E1B4B"; // Deep Indigo
          textColor = "FFFFFF";
          descColor = "CBD5E1"; // Slate 300
          tagColor = "A78BFA"; // Purple 400
          cardBgColor = "2A276E";
          cardBorderColor = "3D3987";
        } else if (mockupClass === 'minimal-bg') {
          bgColor = "FFFFFF"; // Pure White
          textColor = "0F172A";
          descColor = "475569";
          tagColor = "7C3AED";
          cardBgColor = "FFFFFF";
          cardBorderColor = "E2E8F0";
        } else if (mockupClass === 'soft-purple-bg') {
          bgColor = "FDFAFF"; // Soft Purple
          textColor = "0F172A";
          descColor = "64748B";
          tagColor = "7C3AED";
          cardBgColor = "FFFFFF";
          cardBorderColor = "E2E8F0";
        } else if (mockupClass === 'gradient-blue-bg') {
          bgColor = "EFF6FF"; // Soft Blue
          textColor = "0F172A";
          descColor = "64748B";
          tagColor = "3B82F6";
          cardBgColor = "FFFFFF";
          cardBorderColor = "E2E8F0";
        } else if (mockupClass === 'gradient-green-bg') {
          bgColor = "F0FDF4"; // Soft Green
          textColor = "0F172A";
          descColor = "64748B";
          tagColor = "16A34A";
          cardBgColor = "FFFFFF";
          cardBorderColor = "E2E8F0";
        } else if (mockupClass === 'thank-you-bg') {
          bgColor = "FAF5FF"; // Soft CTA/Thank You Purple
          textColor = "7C3AED";
          descColor = "64748B";
          tagColor = "7C3AED";
          cardBgColor = "FFFFFF";
          cardBorderColor = "E2E8F0";
        }
        return { bgColor, textColor, descColor, tagColor, cardBgColor, cardBorderColor };
      }
      // Helper to add card to slide
      function addPptCard(pSlide, title, description, tag, imageBytes, x, y, w, h, colors) {
        const isGrid = h < 4.0;
        const isTwo = w < 10.0 && h > 4.0;
        const isSingle = w > 10.0;
        const hasImage = !!(imageBytes && imageBytes.length > 0);

        let tagFontSize = 11;
        let titleFontSize = 28;
        let descFontSize = 14;

        if (isGrid) {
          tagFontSize = 8;
          titleFontSize = 14;
          descFontSize = 9.5;
        } else if (isTwo) {
          tagFontSize = 9;
          titleFontSize = 20;
          descFontSize = hasImage ? 10.5 : 11.5;
        } else if (isSingle) {
          tagFontSize = 11;
          titleFontSize = 28;
          descFontSize = hasImage ? 12 : 14;
        }

        const padding = isGrid ? 0.35 : 0.55; // Slightly reduced padding for non-grid cards to maximize space
        const titleOffset = isGrid ? 0.25 : 0.45;

        // Add tag
        if (tag && activeAddSectionHeaders) {
          pSlide.addText(tag.toUpperCase(), {
            x: x + padding,
            y: y + padding,
            w: w - padding * 2,
            h: 0.3,
            fontSize: tagFontSize,
            bold: true,
            color: colors.tagColor,
            fontFace: "Inter"
          });
        }

        const hasImageBool = !!(imageBytes && imageBytes.length > 0);
        
        if (hasImageBool) {
          const mimeType = getImageMimeType(imageBytes);
          const imageBase64 = `data:${mimeType};base64,${arrayBufferToBase64(imageBytes)}`;
          
          const availableWidth = w - padding * 2;
          const gap = isGrid ? 0.2 : (isTwo ? 0.28 : 0.35);
          const imgPercent = isGrid ? 0.45 : (isTwo ? 0.40 : 0.43);
          const descWidth = (availableWidth - gap) * (1 - imgPercent);
          const imgWidth = (availableWidth - gap) * imgPercent;
          const contentHeight = h - padding * 2 - titleOffset;

          // Merge Title and Description into a single text node to prevent any overlaps
          pSlide.addText([
            { text: (title || "") + "\n\n", options: { fontSize: titleFontSize, bold: true, color: colors.textColor } },
            { text: description || "", options: { fontSize: descFontSize, color: colors.descColor } }
          ], {
            x: x + padding,
            y: y + padding + titleOffset,
            w: descWidth,
            h: contentHeight,
            fontFace: "Inter"
          });

          pSlide.addImage({
            data: imageBase64,
            x: x + padding + descWidth + gap,
            y: y + padding + titleOffset,
            w: imgWidth,
            h: contentHeight,
            sizing: { type: 'cover' }
          });
        } else {
          // No image: full width layout
          pSlide.addText([
            { text: (title || "") + "\n\n", options: { fontSize: titleFontSize, bold: true, color: colors.textColor } },
            { text: description || "", options: { fontSize: descFontSize, color: colors.descColor } }
          ], {
            x: x + padding,
            y: y + padding + titleOffset,
            w: w - padding * 2,
            h: h - padding * 2 - titleOffset,
            fontFace: "Inter"
          });
        }
      }

      // 2. Add Grouped Content Slides
      groupedContent.forEach((group, slideIdx) => {
        const pSlide = pptx.addSlide();
        const primarySlide = group[0];
        const colors = getThemeColors(primarySlide.mockupClass);
        pSlide.background = { fill: colors.bgColor };

        if (activeSelectedLayout === 'two') {
          const screen1 = group[0];
          const screen2 = group[1];

          // Draw vertical divider in middle
          pSlide.addShape(pptx.shapes.RECTANGLE, {
            x: 6.66, y: 0.5, w: 0.02, h: 6.5,
            fill: { color: colors.cardBorderColor },
            line: { width: 0 }
          });

          // Screen 1: Left Partition
          addPptCard(
            pSlide,
            screen1.type,
            screen1.desc,
            screen1.tag || `Screen ${slideIdx * 2 + 1}`,
            screen1.imageBytes,
            0, 0, 6.66, 7.5,
            colors
          );

          // Screen 2: Right Partition
          if (screen2) {
            addPptCard(
              pSlide,
              screen2.type,
              screen2.desc,
              screen2.tag || `Screen ${slideIdx * 2 + 2}`,
              screen2.imageBytes,
              6.66, 0, 6.66, 7.5,
              colors
            );
          } else {
            addPptCard(
              pSlide,
              "Placeholder Screen",
              "Add another screen in the dashboard setup.",
              "EMPTY",
              null,
              6.66, 0, 6.66, 7.5,
              colors
            );
          }
        } else if (activeSelectedLayout === 'grid') {
          const w = 6.66;
          const h = 3.75;

          // Draw vertical divider
          pSlide.addShape(pptx.shapes.RECTANGLE, {
            x: 6.66, y: 0.5, w: 0.02, h: 6.5,
            fill: { color: colors.cardBorderColor },
            line: { width: 0 }
          });

          // Draw horizontal divider
          pSlide.addShape(pptx.shapes.RECTANGLE, {
            x: 0.5, y: 3.75, w: 12.33, h: 0.02,
            fill: { color: colors.cardBorderColor },
            line: { width: 0 }
          });

          for (let gIdx = 0; gIdx < 4; gIdx++) {
            const screen = group[gIdx];
            const row = Math.floor(gIdx / 2);
            const col = gIdx % 2;
            const x = col * w;
            const y = row * h;

            if (screen) {
              addPptCard(
                pSlide,
                screen.type,
                screen.desc,
                screen.tag || `Screen ${slideIdx * 4 + gIdx + 1}`,
                screen.imageBytes,
                x, y, w, h,
                colors
              );
            } else {
              addPptCard(
                pSlide,
                `Grid Slot ${gIdx + 1}`,
                "Add more screen frames in the setup.",
                "EMPTY",
                null,
                x, y, w, h,
                colors
              );
            }
          }
        } else {
          // Single Screen Layout
          const screen = group[0];
          addPptCard(
            pSlide,
            screen.type,
            screen.desc,
            screen.tag || "Screen",
            screen.imageBytes,
            0, 0, 13.33, 7.5,
            colors
          );
        }

        if (activeAddPageNumbers) {
          pSlide.addText(String(slideIdx + 1), {
            x: 12.5,
            y: 7.0,
            w: 0.5,
            h: 0.3,
            fontSize: 10,
            color: colors.descColor,
            fontFace: "Inter",
            align: "right"
          });
        }
      });

      // Save presentation file
      pptx.writeFile({ fileName: 'SlideFlow-Presentation.pptx' })
        .then(() => {
          parent.postMessage({
            pluginMessage: {
              type: 'notify',
              message: 'Presentation downloaded successfully!'
            }
          }, '*');
        })
        .catch(err => {
          console.error(err);
          parent.postMessage({
            pluginMessage: {
              type: 'notify',
              message: 'Download failed: ' + err.message
            }
          }, '*');
        });
    } catch (e) {
      console.error(e);
      parent.postMessage({
        pluginMessage: {
          type: 'notify',
          message: 'Error generating PPTX: ' + e.message
        }
      }, '*');
    }
  };

  // Handle Grid/List layout view toggling
  const gridToggleBtn = document.getElementById("viewToggleGridBtn");
  const listToggleBtn = document.getElementById("viewToggleListBtn");
  const previewContainer = document.querySelector(".preview-screen-container");

  if (gridToggleBtn && listToggleBtn && previewContainer) {
    gridToggleBtn.onclick = () => {
      hasUserToggledPreviewView = true;
      activePreviewView = "grid";
      gridToggleBtn.classList.add("active");
      listToggleBtn.classList.remove("active");
      previewContainer.classList.remove("view-list");
      previewContainer.classList.add("view-grid");
    };

    listToggleBtn.onclick = () => {
      hasUserToggledPreviewView = true;
      activePreviewView = "list";
      listToggleBtn.classList.add("active");
      gridToggleBtn.classList.remove("active");
      previewContainer.classList.remove("view-grid");
      previewContainer.classList.add("view-list");
    };
  }
  checkIfAllImagesLoaded();
}



window.startEditSlide = function (id) {
  editingSlideId = id;
  updateSlidesList();
};

window.cancelSlide = function () {
  editingSlideId = null;
  updateSlidesList();
};

window.saveSlide = function (id) {
  const titleVal = document.getElementById(`editTitle-${id}`).value;
  const descVal = document.getElementById(`editDesc-${id}`).value;

  const slideIdx = slidesData.findIndex(s => s.id === id);
  if (slideIdx !== -1) {
    slidesData[slideIdx].type = titleVal;
    slidesData[slideIdx].desc = descVal;
  }

  editingSlideId = null;
  updateSlidesList();

  parent.postMessage({
    pluginMessage: {
      type: 'notify',
      message: 'Slide ' + id + ' updated successfully.'
    }
  }, '*');
};

function updateSlidesList() {
  const listContainer = document.getElementById("slidesListContainer");
  if (listContainer) {
    listContainer.innerHTML = getSlidesListHTML();
  }
}

function updateLayoutOptions() {
  const layoutCards = document.querySelectorAll(".layout-card");
  if (!layoutCards.length) return;

  layoutCards.forEach(card => {
    const layout = card.getAttribute("data-layout");
    let allowed = true;

    if (frameCount === 1) {
      allowed = (layout === 'single');
    } else if (frameCount === 2) {
      allowed = (layout === 'single' || layout === 'two');
    } else if (frameCount === 3) {
      allowed = (layout === 'single' || layout === 'two');
    } else if (frameCount === 4) {
      allowed = (layout === 'single' || layout === 'two' || layout === 'grid');
    } else {
      allowed = false;
    }

    if (allowed) {
      card.style.opacity = "1";
      card.style.pointerEvents = "auto";
      card.style.filter = "none";
    } else {
      card.style.opacity = "0.4";
      card.style.pointerEvents = "none";
      card.style.filter = "grayscale(100%)";
      if (card.classList.contains("active")) {
        card.classList.remove("active");
      }
    }
  });

  // Ensure at least one allowed layout is selected
  const activeLayout = document.querySelector(".layout-card.active");
  if (!activeLayout) {
    let activated = false;
    layoutCards.forEach(card => {
      if (!activated) {
        const layout = card.getAttribute("data-layout");
        let allowed = false;
        if (frameCount === 1) allowed = (layout === 'single');
        else if (frameCount === 2) allowed = (layout === 'single' || layout === 'two');
        else if (frameCount === 3) allowed = (layout === 'single' || layout === 'two');
        else if (frameCount === 4) allowed = (layout === 'single' || layout === 'two' || layout === 'grid');

        if (allowed) {
          card.classList.add("active");
          activeSelectedLayout = layout;
          activated = true;
        }
      }
    });
  }
}

const DEFAULT_SENTENCES = {
  pitch: "Investor pitch deck for an AI startup",
  case: "Case study for a mobile banking app redesign",
  client: "Client review presentation for website redesign project"
};

function cleanTopic(input) {
  let topic = input.trim();
  
  // List of prefixes to strip case-insensitively
  const prefixes = [
    /^investor pitch deck for\s+/i,
    /^case study for\s+/i,
    /^client review presentation for\s+/i,
    /^product pitch presentation for\s+/i,
    /^product pitch for\s+/i,
    /^case study of\s+/i,
    /^client review for\s+/i,
    /^(presentation|ppt|deck|slides|pitch|topic|about)\s+(for|of|about|on)\s+/i
  ];
  
  let modified = true;
  while (modified) {
    modified = false;
    for (const prefix of prefixes) {
      const newTopic = topic.replace(prefix, '');
      if (newTopic !== topic) {
        topic = newTopic;
        modified = true;
      }
    }
  }
  
  // Strip leading/trailing punctuation and spaces
  topic = topic.trim().replace(/^[,.\-\s]+|[,.\-\s]+$/g, '');
  return topic;
}

let frameCount = 0;

function loadDashboardScreen() {
  currentScreen = "dashboard";
  if (backBtn) {
    backBtn.style.display = "none";
  }
  app.innerHTML = dashboardHTML;

  // Initialize frameCountVal
  const frameCountVal = document.getElementById("frameCountVal");
  if (frameCountVal) {
    frameCountVal.innerText = frameCount;
  }

  // Update layout options availability
  updateLayoutOptions();

  // Restore toggle settings checkbox states & set change listeners
  const addSectionHeadersCheckbox = document.getElementById("addSectionHeaders");
  const addPageNumbersCheckbox = document.getElementById("addPageNumbers");
  const useFrameNamesCheckbox = document.getElementById("useFrameNames");

  if (addSectionHeadersCheckbox) {
    addSectionHeadersCheckbox.checked = activeAddSectionHeaders;
    addSectionHeadersCheckbox.onchange = () => {
      activeAddSectionHeaders = addSectionHeadersCheckbox.checked;
    };
  }
  if (addPageNumbersCheckbox) {
    addPageNumbersCheckbox.checked = activeAddPageNumbers;
    addPageNumbersCheckbox.onchange = () => {
      activeAddPageNumbers = addPageNumbersCheckbox.checked;
    };
  }
  if (useFrameNamesCheckbox) {
    useFrameNamesCheckbox.checked = activeUseFrameNames;
    useFrameNamesCheckbox.onchange = () => {
      activeUseFrameNames = useFrameNamesCheckbox.checked;
    };
  }

  // Handle frame stepper increments/decrements
  const stepUp = document.getElementById("stepUp");
  const stepDown = document.getElementById("stepDown");
  if (stepUp) {
    stepUp.onclick = () => {
      if (frameCount < 4) {
        frameCount++;
        if (frameCountVal) frameCountVal.innerText = frameCount;
        updateLayoutOptions();
      }
    };
  }
  if (stepDown) {
    stepDown.onclick = () => {
      if (frameCount > 0) {
        frameCount--;
        if (frameCountVal) frameCountVal.innerText = frameCount;
        updateLayoutOptions();
      }
    };
  }

  // Handle Presentation Type selection (single select)
  const presTypes = document.querySelectorAll(".pres-type-item");
  const presDescItem = document.getElementById("presDescription");

  // Restore previous description state
  if (presDescItem) {
    if (savedPresDescriptionVal) {
      presDescItem.value = savedPresDescriptionVal;
    }
    presDescItem.oninput = () => {
      savedPresDescriptionVal = presDescItem.value;
    };
  }

  presTypes.forEach((item, idx) => {
    // Restore active state
    if (savedActivePresTypeIdx === idx) {
      presTypes.forEach(t => t.classList.remove("active"));
      item.classList.add("active");
    }

    item.onclick = () => {
      presTypes.forEach(t => t.classList.remove("active"));
      item.classList.add("active");
      savedActivePresTypeIdx = idx;

      const dataType = item.getAttribute("data-type");
      if (presDescItem) {
        const currentValue = presDescItem.value.trim();
        const isDefault = currentValue === "" ||
          currentValue === DEFAULT_SENTENCES.pitch ||
          currentValue === DEFAULT_SENTENCES.case ||
          currentValue === DEFAULT_SENTENCES.client;

        if (isDefault) {
          let sentence = "";
          if (dataType === "pitch") {
            sentence = DEFAULT_SENTENCES.pitch;
          } else if (dataType === "case") {
            sentence = DEFAULT_SENTENCES.case;
          } else if (dataType === "client") {
            sentence = DEFAULT_SENTENCES.client;
          } else {
            const cardTitleNode = item.querySelector(".card-title");
            sentence = cardTitleNode ? cardTitleNode.innerText : "";
          }
          presDescItem.value = sentence;
        } else {
          const cleaned = cleanTopic(currentValue);
          if (cleaned === "") {
            let sentence = "";
            if (dataType === "pitch") {
              sentence = DEFAULT_SENTENCES.pitch;
            } else if (dataType === "case") {
              sentence = DEFAULT_SENTENCES.case;
            } else if (dataType === "client") {
              sentence = DEFAULT_SENTENCES.client;
            } else {
              const cardTitleNode = item.querySelector(".card-title");
              sentence = cardTitleNode ? cardTitleNode.innerText : "";
            }
            presDescItem.value = sentence;
          } else {
            let sentence = "";
            if (dataType === "pitch") {
              sentence = "Investor pitch deck for " + cleaned;
            } else if (dataType === "case") {
              sentence = "Case study for " + cleaned;
            } else if (dataType === "client") {
              sentence = "Client review presentation for " + cleaned;
            } else {
              sentence = cleaned;
            }
            presDescItem.value = sentence;
          }
        }
        savedPresDescriptionVal = presDescItem.value;
      }
    };
  });

  // Handle Slide Layout selection
  const layoutCards = document.querySelectorAll(".layout-card");
  layoutCards.forEach(card => {
    if (card.getAttribute("data-layout") === activeSelectedLayout) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
    card.onclick = () => {
      layoutCards.forEach(c => c.classList.remove("active"));
      card.classList.add("active");
      activeSelectedLayout = card.getAttribute("data-layout");
    };
  });

  // Handle Theme selection
  const themeCards = document.querySelectorAll(".theme-card");
  themeCards.forEach(card => {
    if (card.getAttribute("data-theme") === activeSelectedTheme) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
    card.onclick = () => {
      themeCards.forEach(c => c.classList.remove("active"));
      card.classList.add("active");
      activeSelectedTheme = card.getAttribute("data-theme");
    };
  });

  // Handle Generate Presentation click -> loads preview screen
    const previewSlidesBtn = document.getElementById("previewSlidesBtn");
    if (previewSlidesBtn) {
      previewSlidesBtn.onclick = async () => {
        const activePresItem = document.querySelector(".pres-type-item.active");
        
        let activePresType = "Product Pitch";
        if (activePresItem) {
          const cardTitleNode = activePresItem.querySelector(".card-title");
          activePresType = cardTitleNode ? cardTitleNode.innerText.trim() : "Product Pitch";
        }
      
      const activeLayoutItem = document.querySelector(".layout-card.active");
      activeSelectedLayout = activeLayoutItem ? activeLayoutItem.getAttribute("data-layout") : "single";
      
      const activeThemeItem = document.querySelector(".theme-card.active");
      activeSelectedTheme = activeThemeItem ? activeThemeItem.getAttribute("data-theme") : "light";
      
      activeAddSectionHeaders = document.getElementById("addSectionHeaders").checked;
      activeAddPageNumbers = document.getElementById("addPageNumbers").checked;
      activeUseFrameNames = document.getElementById("useFrameNames").checked;

      const presDescItem = document.getElementById("presDescription");
      const descriptionVal = presDescItem ? presDescItem.value : "";
      
      // Save descriptionVal so it is preserved
      savedPresDescriptionVal = descriptionVal;

      if (!descriptionVal || descriptionVal.trim() === "") {
        alert("Please enter a presentation topic/description");
        return;
      }

      if (frameCount <= 0) {
        alert("Please select a number of frames");
        return;
      }
      let finalFrameCount = Math.min(frameCount, 4);

      previewSlidesBtn.disabled = true;
      previewSlidesBtn.style.opacity = "0.8";
      previewSlidesBtn.innerText = "Generating Presentation...";

      const dbContainer = document.querySelector(".dashboard-container");
      if (dbContainer) {
        dbContainer.classList.add("disabled");
      }

      // Post request to Figma to get the current up-to-date selected frames
      parent.postMessage({
        pluginMessage: {
          type: 'request-selection-for-generate',
          presentationType: activePresType,
          description: descriptionVal,
          frameCount: finalFrameCount,
          layout: activeSelectedLayout,
          theme: activeSelectedTheme,
          addSectionHeaders: activeAddSectionHeaders,
          addPageNumbers: activeAddPageNumbers,
          useFrameNames: activeUseFrameNames
        }
      }, '*');
    };
  }
}

async function generatePresentationWithFrames(frames, payload) {
  const previewSlidesBtn = document.getElementById("previewSlidesBtn");
  try {
    const response = await fetch("http://localhost:3000/generate-presentation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        presentationType: payload.presentationType,
        description: payload.description,
        frameCount: payload.frameCount,
        frames: frames,
        layout: payload.layout,
        theme: payload.theme,
        addSectionHeaders: payload.addSectionHeaders,
        addPageNumbers: payload.addPageNumbers,
        useFrameNames: payload.useFrameNames
      })
    });

    const data = await response.json();

    if (data.success && data.result && data.result.slides) {
      slidesData = data.result.slides.map((slide, index) => {
        let mockupClass = "soft-purple-bg";
        const isCover = index === 0;
        const isThankYou = index === data.result.slides.length - 1;

        if (payload.theme === "dark") {
          mockupClass = "purple-bg";
        } else if (payload.theme === "minimal") {
          mockupClass = "minimal-bg";
        } else {
          if (isCover) {
            mockupClass = "soft-purple-bg";
          } else if (isThankYou) {
            mockupClass = "thank-you-bg";
          } else if (index % 3 === 1) {
            mockupClass = "gradient-blue-bg";
          } else if (index % 3 === 2) {
            mockupClass = "gradient-green-bg";
          } else {
            mockupClass = "soft-purple-bg";
          }
        }

        return {
          id: index + 1,
          type: slide.title,
          desc: slide.description,
          tag: slide.tag || "",
          imageUrl: slide.imageUrl || "",
          localUrl: "", // dynamically loaded in background
          imageBytes: null,
          mockupClass: mockupClass
        };
      });

      // Trigger background fetches for all images sequentially
      (async () => {
        for (const slide of slidesData) {
          if (slide.imageUrl) {
            // Wait for a brief delay between starting each fetch to reduce concurrent hits
            await new Promise(resolve => setTimeout(resolve, 800));
            fetchImageBytes(slide.imageUrl).then(bytes => {
              slide.imageBytes = bytes;
              updateSlidePreviewImage(slide.id, bytes);
              checkIfAllImagesLoaded();
            }).catch(err => {
              console.error(`[Frontend] Error fetching bytes for slide ${slide.id}:`, err);
              slide.imageBytes = new Uint8Array(); // Use fallback empty array so it doesn't block the user
              checkIfAllImagesLoaded();
            });
          }
        }
      })();

      loadPreviewScreen();
    } else {
      alert("Error: " + (data.error || "Failed to generate presentation."));
      resetBtn();
    }
  } catch (err) {
    console.error(err);
    alert("Could not connect to backend server. Make sure node server.js is running.");
    resetBtn();
  }

  function resetBtn() {
    const dbContainer = document.querySelector(".dashboard-container");
    if (dbContainer) {
      dbContainer.classList.remove("disabled");
    }
    if (previewSlidesBtn) {
      previewSlidesBtn.disabled = false;
      previewSlidesBtn.style.opacity = "1";
      previewSlidesBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4.5 16.5c-1.5 1.25-2.5 3.5-2.5 3.5s2.25-1 3.5-2.5M12 2C6.5 2 2 6.5 2 12c0 2 1 3.5 1 3.5s1.5-3 5.5-3.5c4-.5 7.5-3 9-4.5 1.5-1.5 3.5-5 3.5-5s-3.5 2-5 3.5c-1.5 1.5-4 5-4.5 9-.5 4-3.5 5.5-3.5 5.5s1.5 1 3.5 1c5.5 0 10-4.5 10-10C22 6.5 17.5 2 12 2z"></path>
        </svg>
        Generate Presentation
      `;
    }
  }
}

// Load initial screen directly
loadDashboardScreen();

// Selection states variable
let currentSelectedFrames = [];

// Handle incoming messages from Figma code.ts
window.onmessage = (event) => {
  const msg = event.data ? event.data.pluginMessage : null;
  if (!msg) return;

  if (msg.type === 'selection-change') {
    currentSelectedFrames = msg.frames || [];
    
    // Automatically update the frameCount to match selected frames, capped at 4, only on dashboard screen
    if (currentScreen === "dashboard") {
      frameCount = Math.min(currentSelectedFrames.length, 4);
      const frameCountVal = document.getElementById("frameCountVal");
      if (frameCountVal) {
        frameCountVal.innerText = frameCount;
      }
      updateLayoutOptions();
    }
  } else if (msg.type === 'selection-for-generate') {
    generatePresentationWithFrames(msg.frames, msg.payload);
  }
};
