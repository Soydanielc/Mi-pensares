const API_URL = "https://mi-pensares.onrender.com";
const PALETTE_STORAGE_KEY = "quantum_stellar_palette";

// Catálogo de paletas estelares
const STELLAR_PALETTES = [
  {
    id: "sol-estelar",
    nombre: "Sol Estelar",
    descripcion: "Oro cósmico clásico y vacío profundo.",
    primary: "#FFD700",
    glow: "#FFE14D",
    bg: "#06070d",
  },
  {
    id: "nebula-violeta",
    nombre: "Nébula Violeta",
    descripcion: "Amatista orbital y polvo de galaxia.",
    primary: "#c084fc",
    glow: "#e9d5ff",
    bg: "#080512",
  },
  {
    id: "supernova-cian",
    nombre: "Supernova Cian",
    descripcion: "Destello azul eléctrico de alta energía.",
    primary: "#38bdf8",
    glow: "#bae6fd",
    bg: "#040b12",
  },
  {
    id: "gigante-roja",
    nombre: "Gigante Roja",
    descripcion: "Carmesí estelar en fase expansiva.",
    primary: "#fb7185",
    glow: "#fecdd3",
    bg: "#100508",
  },
  {
    id: "aurora-esmeralda",
    nombre: "Aurora Esmeralda",
    descripcion: "Viento solar verde sobre horizonte oscuro.",
    primary: "#34d399",
    glow: "#a7f3d0",
    bg: "#040e0b",
  },
  {
    id: "luz-luna",
    nombre: "Luz de Luna",
    descripcion: "Plata sideral y serenidad nocturna.",
    primary: "#cbd5e1",
    glow: "#f8fafc",
    bg: "#07090e",
  },
];

// Contenido de la bitácora
const paragraphs = [
  "En la luna y el sol se encuentran la belleza y el poder de Dios y, aun así, al mirar tu reflejo puedo ver su mejor creación.",
  "Hace meses pense en entregarte esto, tuve un intento, uno que sinceramente no se como termino, ahora, sin conocer tal cosa quisiera auque sea no quedarme yo solo con esto que he decidido que te pertenece.",
  "Me gustas... o tal vez podría decir que me encantas.",
  "He tratado de decírtelo, aunque los nervios me ganan; mi mente se nubla al estar cerca de ti. Sinceramente, el simple hecho de estar a solas contigo es suficiente para no pensar en nada más.",
  "Hubiera querido decírtelo antes, pero mi mente me saboteaba. De hecho, más de una vez escribí mensajes diciéndote lo que siento... y terminé borrándolos.",
  "Aun cuando los nervios me ganan, no quisiera perder la oportunidad de decírtelo. Lastimosamente, no suelo darte muchos halagos sobre tu belleza, pero me encantaría que supieras lo única, bella, hermosa y preciosa que eres. Eres alguien muy especial para mí. Me encanta cuando sonríes; me fascina escucharte. Tu canto desvía toda mi atención hacia tu voz, y tu forma de distraerte suele convertirse en mi momento favorito de admiración.",
];

// Estado global de la aplicación
const state = {
  currentParagraphIndex: 0,
  charIndex: 0,
  currentDiv: null,
  currentTextNode: null,
  poemasCargados: false,
  musicasCargadas: false,
  playlist: [],
  currentSongIndex: 0,
  isUploading: false,
  isShuffle: false,
  shuffleQueue: [],
  isSeeking: false,
  currentPalette: STELLAR_PALETTES[0].id,
};

// Referencias al DOM
const dom = {
  music: document.getElementById("bg-music"),
  musicToggleBtn: document.getElementById("music-toggle"),
  playerPlayBtn: document.getElementById("player-play-btn"),
  songTitle: document.getElementById("current-song-title"),
  box: document.getElementById("message-box"),
  nextBtn: document.getElementById("next-trigger"),
  welcome: document.getElementById("welcome-screen"),
  terminal: document.getElementById("main-terminal"),
  finalPanel: document.getElementById("final-panel"),
  sidebarPoemasBtn: document.getElementById("open-sidebar-btn"),
  sidebarMusicBtn: document.getElementById("open-music-btn"),
  sidebarPaletteBtn: document.getElementById("open-palette-btn"),
  progressSlider: document.getElementById("song-progress"),
  currentTimeEl: document.getElementById("current-time"),
  totalDurationEl: document.getElementById("total-duration"),
  playModeBtn: document.getElementById("play-mode-btn"),
  playModeLabel: document.getElementById("play-mode-label"),
  fileInput: document.getElementById("song-file-input"),
  fileChosenName: document.getElementById("file-chosen-name"),
  uploadOverlay: document.getElementById("upload-overlay"),
};

// ==========================================
// INICIALIZACIÓN UNIFICADA
// ==========================================
window.addEventListener("DOMContentLoaded", async () => {
  initStellarPalette();
  buildSpace();

  if (dom.music) {
    dom.music.volume = 0.5;
    dom.music.addEventListener("play", () => syncAudioUI(true));
    dom.music.addEventListener("pause", () => syncAudioUI(false));
    dom.music.addEventListener("ended", nextSong);
    dom.music.addEventListener("loadedmetadata", updateProgressUI);
    dom.music.addEventListener("timeupdate", updateProgressUI);
  }

  await initMusicCatalog();

  const savedShuffle = localStorage.getItem("quantum_play_shuffle") === "true";
  applyPlayModeUI(savedShuffle);
  if (savedShuffle && state.playlist.length > 0) {
    refillShuffleQueue(state.currentSongIndex);
  }

  if (dom.progressSlider) {
    dom.progressSlider.addEventListener("input", () => {
      state.isSeeking = true;
      if (
        dom.music &&
        Number.isFinite(dom.music.duration) &&
        dom.music.duration > 0
      ) {
        const previewTime =
          (dom.progressSlider.value / 100) * dom.music.duration;
        if (dom.currentTimeEl)
          dom.currentTimeEl.innerText = formatTime(previewTime);
      }
    });

    dom.progressSlider.addEventListener("change", () => {
      if (
        dom.music &&
        Number.isFinite(dom.music.duration) &&
        dom.music.duration > 0
      ) {
        dom.music.currentTime =
          (dom.progressSlider.value / 100) * dom.music.duration;
      }
      state.isSeeking = false;
    });
  }

  if (dom.fileInput && dom.fileChosenName) {
    dom.fileInput.addEventListener("change", () => {
      const file = dom.fileInput.files?.[0];
      dom.fileChosenName.innerText = file ? file.name : "Seleccionar archivo";
    });
  }
});

// ==========================================
// SISTEMA DE PALETAS ESTELARES PERSISTENTE
// ==========================================
function initStellarPalette() {
  let savedPaletteId = STELLAR_PALETTES[0].id;
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (stored && STELLAR_PALETTES.some((p) => p.id === stored)) {
      savedPaletteId = stored;
    }
  } catch (err) {
    console.warn("No se pudo leer la paleta desde localStorage:", err);
  }
  applyStellarPalette(savedPaletteId, false);
}

function applyStellarPalette(paletteId, persist = true) {
  const selected =
    STELLAR_PALETTES.find((p) => p.id === paletteId) || STELLAR_PALETTES[0];

  state.currentPalette = selected.id;
  document.documentElement.setAttribute("data-palette", selected.id);

  if (persist) {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, selected.id);
    } catch (err) {
      console.warn("No se pudo guardar la paleta en localStorage:", err);
    }
  }

  renderPaletteCards(selected.id);
}

function togglePaletteSidebar(open) {
  const sidebar = document.getElementById("sidebar-paletas");
  if (!sidebar) return;

  if (open) {
    sidebar.classList.add("active");
    renderPaletteCards(state.currentPalette);
  } else {
    sidebar.classList.remove("active");
  }
}

function renderPaletteCards(activeId) {
  const container = document.getElementById("palette-cards-container");
  if (!container) return;

  container.innerHTML = "";

  STELLAR_PALETTES.forEach((palette) => {
    const isActive = palette.id === activeId;

    const card = document.createElement("div");
    card.classList.add("poem-card");
    if (isActive) {
      card.classList.add("active-palette-card");
    }

    const header = document.createElement("div");
    header.className = "palette-card-header";

    const title = document.createElement("h3");
    title.textContent = isActive ? `✦ ${palette.nombre}` : palette.nombre;

    const swatches = document.createElement("span");
    swatches.className = "palette-swatches";

    [palette.primary, palette.glow, palette.bg].forEach((hex) => {
      const dot = document.createElement("span");
      dot.className = "palette-dot";
      dot.style.backgroundColor = hex;
      swatches.appendChild(dot);
    });

    const desc = document.createElement("p");
    desc.className = "palette-card-desc";
    desc.textContent = palette.descripcion;

    header.appendChild(title);
    header.appendChild(swatches);
    card.appendChild(header);
    card.appendChild(desc);

    card.onclick = () => applyStellarPalette(palette.id, true);
    container.appendChild(card);
  });
}

// ==========================================
// PROGRESO, MODO ALEATORIO Y BLOQUEO DE SUBIDA
// ==========================================
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function updateProgressUI() {
  if (!dom.music) return;
  const current = dom.music.currentTime || 0;
  const duration = Number.isFinite(dom.music.duration) ? dom.music.duration : 0;

  if (dom.totalDurationEl) {
    dom.totalDurationEl.innerText = formatTime(duration);
  }

  if (!state.isSeeking) {
    if (dom.currentTimeEl) {
      dom.currentTimeEl.innerText = formatTime(current);
    }
    if (dom.progressSlider) {
      dom.progressSlider.value = duration > 0 ? (current / duration) * 100 : 0;
    }
  }
}

function refillShuffleQueue(excludeIndex = -1) {
  const indices = state.playlist
    .map((_, idx) => idx)
    .filter((idx) => idx !== excludeIndex);

  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  state.shuffleQueue = indices;
}

function applyPlayModeUI(isShuffle) {
  state.isShuffle = Boolean(isShuffle);
  if (dom.playModeBtn) {
    dom.playModeBtn.classList.toggle("is-shuffle", state.isShuffle);
  }
  if (dom.playModeLabel) {
    dom.playModeLabel.innerText = state.isShuffle ? "Aleatoria" : "Seguida";
  }
}

function togglePlayMode() {
  const nextShuffleState = !state.isShuffle;
  applyPlayModeUI(nextShuffleState);
  localStorage.setItem("quantum_play_shuffle", String(state.isShuffle));

  if (state.isShuffle && state.playlist.length > 0) {
    refillShuffleQueue(state.currentSongIndex);
  }
}

function setUploadOverlay(active) {
  if (!dom.uploadOverlay) return;
  dom.uploadOverlay.classList.toggle("active", active);
  dom.uploadOverlay.setAttribute("aria-hidden", String(!active));
}

// ==========================================
// FONDO ESTELAR
// ==========================================
function buildSpace() {
  const container = document.getElementById("space-container");
  if (!container) return;

  const fragment = document.createDocumentFragment();
  const density = 140;

  for (let i = 0; i < density; i++) {
    const star = document.createElement("div");
    star.classList.add("star");
    if (Math.random() > 0.65) star.classList.add("yellow");

    const size = `${Math.random() * 2.5}px`;
    star.style.width = size;
    star.style.height = size;
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 100}%`;
    star.style.animationDuration = `${Math.random() * 4 + 2}s`;
    fragment.appendChild(star);
  }

  container.innerHTML = "";
  container.appendChild(fragment);
}

// ==========================================
// BITÁCORA Y EFECTO TYPEWRITER
// ==========================================
function typeParagraph() {
  const text = paragraphs[state.currentParagraphIndex];

  if (state.charIndex < text.length) {
    state.currentTextNode.nodeValue += text.charAt(state.charIndex);
    state.charIndex++;
    setTimeout(typeParagraph, 22);
  } else {
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    state.currentDiv.appendChild(cursor);

    state.currentParagraphIndex++;
    dom.nextBtn.innerText =
      state.currentParagraphIndex < paragraphs.length
        ? "Siguiente fragmento"
        : "Abrir transmisión final";

    dom.nextBtn.style.display = "block";
    smoothScroll();
  }
}

function advanceParagraph() {
  dom.nextBtn.style.display = "none";

  if (state.currentDiv) {
    const cursor = state.currentDiv.querySelector(".cursor");
    if (cursor) cursor.remove();
    state.currentDiv.classList.add("faded");
  }

  if (state.currentParagraphIndex < paragraphs.length) {
    state.charIndex = 0;
    state.currentDiv = document.createElement("div");
    state.currentDiv.classList.add("paragraph-block");

    state.currentTextNode = document.createTextNode("");
    state.currentDiv.appendChild(state.currentTextNode);
    dom.box.appendChild(state.currentDiv);

    typeParagraph();
  } else {
    dom.finalPanel.style.display = "block";
    smoothScroll();
  }
}

function startExperience() {
  playAudioSafely();

  // Mostrar control de volumen superior y ocultar botones laterales durante la lectura
  dom.musicToggleBtn?.classList.remove("hidden");
  dom.sidebarPoemasBtn?.classList.add("hidden-state");
  dom.sidebarMusicBtn?.classList.add("hidden-state");
  dom.sidebarPaletteBtn?.classList.add("hidden-state");

  dom.welcome.style.opacity = "0";
  dom.welcome.style.transform = "translateY(-20px)";

  setTimeout(() => {
    dom.welcome.style.display = "none";
    dom.terminal.style.display = "block";
    setTimeout(() => {
      dom.terminal.style.opacity = "1";
      dom.terminal.style.transform = "scale(1)";
      advanceParagraph();
    }, 50);
  }, 1000);
}

function resetExperience() {
  state.currentParagraphIndex = 0;
  state.charIndex = 0;
  state.currentDiv = null;
  state.currentTextNode = null;
  dom.box.innerHTML = "";

  dom.terminal.style.display = "none";
  dom.terminal.style.opacity = "0";
  dom.terminal.style.transform = "scale(0.95)";
  dom.finalPanel.style.display = "none";
  dom.nextBtn.style.display = "none";

  // Restaurar visibilidad de los botones laterales
  dom.sidebarPoemasBtn?.classList.remove("hidden-state");
  dom.sidebarMusicBtn?.classList.remove("hidden-state");
  dom.sidebarPaletteBtn?.classList.remove("hidden-state");

  dom.welcome.style.display = "flex";
  setTimeout(() => {
    dom.welcome.style.opacity = "1";
    dom.welcome.style.transform = "translateY(0)";
  }, 50);

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function smoothScroll() {
  setTimeout(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }, 100);
}

// ==========================================
// SISTEMA DE AUDIO UNIFICADO
// ==========================================
function syncAudioUI(isPlaying) {
  if (dom.musicToggleBtn) {
    dom.musicToggleBtn.innerHTML = isPlaying
      ? '<i class="fa-solid fa-volume-high"></i>'
      : '<i class="fa-solid fa-volume-xmark"></i>';
    dom.musicToggleBtn.classList.toggle("muted", !isPlaying);
  }

  if (dom.playerPlayBtn) {
    dom.playerPlayBtn.innerHTML = isPlaying
      ? '<i class="fa-solid fa-pause"></i>'
      : '<i class="fa-solid fa-play"></i>';
  }
}

async function playAudioSafely() {
  if (!dom.music) return;
  try {
    await dom.music.play();
  } catch (err) {
    console.warn("Reproducción bloqueada o pendiente de carga:", err);
    syncAudioUI(false);
  }
}

function toggleMusic() {
  if (!dom.music) return;
  if (dom.music.paused) {
    playAudioSafely();
  } else {
    dom.music.pause();
  }
}

async function initMusicCatalog() {
  await fetchMusicas();

  const savedSongUrl = localStorage.getItem("last_quantum_song_url");
  const idx = state.playlist.findIndex((s) => s.url === savedSongUrl);

  if (idx !== -1) {
    setSong(idx, false);
  } else if (state.playlist.length > 0) {
    setSong(0, false);
  } else {
    dom.music.src = "./musica.mp3";
    dom.songTitle.innerText = "Archivo Local Original";
  }
}

function setSong(index, autoPlay = true) {
  if (index < 0 || index >= state.playlist.length) return;
  state.currentSongIndex = index;

  const song = state.playlist[index];
  dom.music.src = song.url;
  dom.music.load();
  dom.songTitle.innerText = song.titulo;

  localStorage.setItem("last_quantum_song_url", song.url);
  localStorage.setItem("last_quantum_song_title", song.titulo);

  if (autoPlay) {
    playAudioSafely();
  }
}

function nextSong() {
  if (state.playlist.length === 0) return;

  if (state.isShuffle) {
    if (state.playlist.length === 1) {
      setSong(0, true);
      return;
    }
    if (state.shuffleQueue.length === 0) {
      refillShuffleQueue(state.currentSongIndex);
    }
    const nextIdx = state.shuffleQueue.shift();
    setSong(nextIdx, true);
    return;
  }

  const nextIdx = (state.currentSongIndex + 1) % state.playlist.length;
  setSong(nextIdx, true);
}

function prevSong() {
  if (state.playlist.length === 0) return;
  const prevIdx =
    (state.currentSongIndex - 1 + state.playlist.length) %
    state.playlist.length;
  setSong(prevIdx, true);
}

// ==========================================
// SIDEBAR DE POEMAS Y MODAL
// ==========================================
function toggleSidebar(open) {
  const sidebar = document.getElementById("sidebar-poemas");
  if (!sidebar) return;

  if (open) {
    sidebar.classList.add("active");
    if (!state.poemasCargados) fetchPoemas();
  } else {
    sidebar.classList.remove("active");
  }
}

async function fetchPoemas() {
  const container = document.getElementById("cards-container");
  try {
    const response = await fetch(`${API_URL}/poemas`);
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

    const result = await response.json();
    const poemas = result.data || [];

    if (poemas.length === 0) {
      container.innerHTML =
        '<p class="loading-text">Aún no hay poemas guardados por el sistema.</p>';
      return;
    }

    container.innerHTML = "";
    poemas.forEach((poema) => {
      const card = document.createElement("div");
      card.classList.add("poem-card");

      const h3 = document.createElement("h3");
      h3.textContent = poema.titulo;
      card.appendChild(h3);

      card.onclick = () => openNotebook(poema.titulo, poema.contenido);
      container.appendChild(card);
    });

    state.poemasCargados = true;
  } catch (error) {
    console.error("Error cargando poemas:", error);
    container.innerHTML =
      '<p class="loading-text">Fallo en el enlace cuántico de datos.</p>';
  }
}

function openNotebook(titulo, contenido) {
  document.getElementById("notebook-title").innerText = titulo;
  document.getElementById("notebook-content").innerText = contenido;
  document.getElementById("notebook-modal").style.display = "flex";
}

function closeNotebook() {
  document.getElementById("notebook-modal").style.display = "none";
}

// ==========================================
// SIDEBAR DE MÚSICA Y SUBIDA
// ==========================================
function toggleMusicSidebar(open) {
  const sidebar = document.getElementById("sidebar-musica");
  if (!sidebar) return;

  if (open) {
    sidebar.classList.add("active");
    if (!state.musicasCargadas) fetchMusicas();
  } else {
    sidebar.classList.remove("active");
  }
}

function toggleUploadForm(show) {
  const form = document.getElementById("upload-section");
  if (form) form.style.display = show ? "block" : "none";
}

async function fetchMusicas() {
  const container = document.getElementById("music-cards-container");
  try {
    const response = await fetch(`${API_URL}/musicas`);
    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

    const result = await response.json();
    const musicas = result.data || [];

    if (musicas.length === 0) {
      container.innerHTML =
        '<p class="loading-text">No hay frecuencias en el catálogo.</p>';
      return;
    }

    state.playlist = musicas;
    container.innerHTML = "";

    musicas.forEach((musica, index) => {
      const card = document.createElement("div");
      card.classList.add("poem-card");

      const h3 = document.createElement("h3");
      const icon = document.createElement("i");
      icon.className = "fa-solid fa-music";
      icon.style.color = "var(--yellow-primary)";
      icon.style.marginRight = "10px";

      h3.appendChild(icon);
      h3.appendChild(document.createTextNode(musica.titulo));
      card.appendChild(h3);

      card.onclick = () => setSong(index, true);
      container.appendChild(card);
    });

    state.musicasCargadas = true;
  } catch (error) {
    console.error("Error sintonizando catálogo:", error);
    container.innerHTML =
      '<p class="loading-text">Error de enlace en red musical.</p>';
  }
}

async function uploadSong() {
  if (state.isUploading) return;

  const titleInput = document.getElementById("song-title-input");
  const fileInput = document.getElementById("song-file-input");
  const uploadBtn = document.querySelector("#upload-section .action-btn");

  const titulo = titleInput.value.trim();
  const file = fileInput.files[0];

  if (!titulo || !file) {
    alert("Por favor, introduce un título y selecciona un archivo de audio.");
    return;
  }

  state.isUploading = true;
  setUploadOverlay(true);
  const originalBtnText = uploadBtn.innerText;
  uploadBtn.disabled = true;
  uploadBtn.innerText = "Transmitiendo a la órbita...";

  try {
    const formData = new FormData();
    formData.append("titulo", titulo);
    formData.append("archivo", file);

    const response = await fetch(`${API_URL}/musicas`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

    titleInput.value = "";
    fileInput.value = "";
    if (dom.fileChosenName) {
      dom.fileChosenName.innerText = "Seleccionar archivo";
    }
    toggleUploadForm(false);
    alert("¡Pista enviada a la constelación con éxito!");

    await fetchMusicas();
    const newIndex = state.playlist.findIndex((s) => s.titulo === titulo);
    setSong(newIndex !== -1 ? newIndex : 0, true);
  } catch (error) {
    console.error("Error en la subida cuántica:", error);
    alert("Hubo un error al procesar el archivo de audio.");
  } finally {
    state.isUploading = false;
    setUploadOverlay(false);
    uploadBtn.disabled = false;
    uploadBtn.innerText = originalBtnText;
  }
}
