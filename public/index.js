document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  if (!form) return;
  const introCard = document.querySelector(".intro-card");
  const searchInput = form.querySelector("input[name='song']");
  const bgContainer = document.querySelector(".background-container");
  const recentContainer = document.querySelector(".recent-searches");

  // ---------- helpers ----------
  const hexToHSL = (hex) => {
    hex = hex.replace("#", "");
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0,
      s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h, s, l };
  };

  const darkenColor = (hex, amount = 0.35) => {
    hex = hex.replace("#", "");
    let r = parseInt(hex.slice(0, 2), 16);
    let g = parseInt(hex.slice(2, 4), 16);
    let b = parseInt(hex.slice(4, 6), 16);
    r = Math.max(0, Math.floor(r * (1 - amount)));
    g = Math.max(0, Math.floor(g * (1 - amount)));
    b = Math.max(0, Math.floor(b * (1 - amount)));
    return `rgb(${r}, ${g}, ${b})`;
  };

  const pickAccent = (colors) => {
    if (!Array.isArray(colors) || !colors.length) return "#00ffff";
    return colors
      .map((hex) => {
        const { s, l } = hexToHSL(hex);
        return { hex, score: s * 100 - Math.abs(l * 100 - 50) };
      })
      .sort((a, b) => b.score - a.score)[0].hex;
  };

  const setAccent = (hex) => {
    document.documentElement.style.setProperty("--accent", hex);
    document.documentElement.style.setProperty(
      "--accent-dark",
      darkenColor(hex)
    );
    console.log("🎨 Accent:", hex);
  };

  const saveRecent = (songTitle) => {
    const key = "recentSongs";
    let recent = JSON.parse(localStorage.getItem(key)) || [];
    recent = recent.filter((s) => s !== songTitle);
    recent.unshift(songTitle);
    recent = recent.slice(0, 6);
    localStorage.setItem(key, JSON.stringify(recent));
    renderRecent();
  };

  const renderRecent = () => {
    if (!recentContainer) return;
    const recent = JSON.parse(localStorage.getItem("recentSongs")) || [];
    recentContainer.innerHTML = "";

    recent.forEach((title) => {
      const btn = document.createElement("button");
      btn.classList.add("action-btn");
      btn.type = "button";
      btn.textContent = title;
      btn.addEventListener("click", () => {
        searchInput.value = title;
        submitSearch(title);
      });
      recentContainer.appendChild(btn);
    });
  };

  const setShareUrl = (songTitle) => {
    const url = new URL(window.location.href);
    url.searchParams.set("song", songTitle);
    window.history.replaceState({}, "", url);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      console.log("✅ Copied to clipboard");
      toast("Copied!");
    } catch (e) {
      console.warn("Clipboard failed:", e);
      toast("Copy failed");
    }
  };

  const toast = (msg) => {
    const el = document.createElement("div");
    el.textContent = msg;
    el.style.position = "fixed";
    el.style.bottom = "20px";
    el.style.left = "50%";
    el.style.transform = "translateX(-50%)";
    el.style.padding = "10px 14px";
    el.style.borderRadius = "999px";
    el.style.background = "rgba(0,0,0,0.6)";
    el.style.color = "white";
    el.style.zIndex = "9999";
    el.style.backdropFilter = "blur(8px)";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  };

  // ---------- UI builders ----------
  const clearResults = () => {
    document
      .querySelectorAll(".song-card, .color-palette, p.error, .intro")
      .forEach((el) => el.remove());
  };

  const attachAudioReactiveGlow = (audioEl) => {
    if (!audioEl) return;

    const setGlowMode = (mode) => {
      // CSS controls you can use in glow if you want later too
      if (mode === "play") {
        document.documentElement.style.setProperty("--glow-speed", "9s");
        document.documentElement.style.setProperty("--glow-opacity", "1");
      } else {
        document.documentElement.style.setProperty("--glow-speed", "16s");
        document.documentElement.style.setProperty("--glow-opacity", "0.9");
      }
    };

    audioEl.addEventListener("play", () => setGlowMode("play"));
    audioEl.addEventListener("pause", () => setGlowMode("pause"));
    audioEl.addEventListener("ended", () => setGlowMode("pause"));

    setGlowMode("pause");
  };

  const buildSongCard = (data) => {
    const card = document.createElement("div");
    card.className = "song-card";

    card.innerHTML = `
      <img src="${data.song.album.cover_medium}" alt="Album cover">
      <h2>${data.song.title}</h2>
      <p>${data.song.artist.name}</p>
      ${
        data.song.preview
          ? `<audio controls src="${data.song.preview}"></audio>`
          : `<p>No preview available</p>`
      }
      <div class="song-actions"></div>
    `;

    // buttons row
    const actions = card.querySelector(".song-actions");

    const shareBtn = document.createElement("button");
    shareBtn.classList.add("action-btn");
    shareBtn.type = "button";
    shareBtn.textContent = "Copy link";
    shareBtn.addEventListener("click", () =>
      copyToClipboard(window.location.href)
    );

    const vibeBtn = document.createElement("button");
    vibeBtn.classList.add("action-btn");
    vibeBtn.type = "button";
    vibeBtn.textContent = "Copy vibe";
    vibeBtn.addEventListener("click", () => {
      const accent = getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim();
      const colors = (data.colors || []).join(", ");
      const text =
        `AURA vibe\n` +
        `Song: ${data.song.title} — ${data.song.artist.name}\n` +
        `Accent: ${accent}\n` +
        `Palette: ${colors}\n` +
        `Link: ${window.location.href}`;
      copyToClipboard(text);
    });

    actions.appendChild(shareBtn);
    actions.appendChild(vibeBtn);

    // audio reactive
    const audioEl = card.querySelector("audio");
    attachAudioReactiveGlow(audioEl);

    return card;
  };

  const buildPalette = (colors) => {
    if (!Array.isArray(colors) || !colors.length) return null;

    const palette = document.createElement("div");
    palette.className = "color-palette";

    colors.forEach((hex) => {
      const block = document.createElement("span");
      block.className = "color-block";
      block.style.backgroundColor = hex;
      block.dataset.hex = hex;

      block.addEventListener("click", () => {
        setAccent(hex);
      });

      palette.appendChild(block);
    });

    return palette;
  };

  // ---------- main search flow ----------
  const submitSearch = async (songTitle) => {
    if (!songTitle) return;

    console.clear();
    console.log("🔍 Searching:", songTitle);

    clearResults();

    // move intro up
    introCard?.classList.add("submitted");
    introCard.closest(".aura-frame")?.classList.add("submitted");

    try {
      const response = await fetch("/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ song: songTitle }),
      });

      const data = await response.json();
      console.log("📦 /search response:", data);

      if (data.error) {
        const errorP = document.createElement("p");
        errorP.className = "error";
        errorP.textContent = data.error;
        form.insertAdjacentElement("afterend", errorP);
        return;
      }

      // accent from palette
      const accent = pickAccent(data.colors);
      setAccent(accent);

      // share url
      setShareUrl(data.song.title);

      // recent searches
      saveRecent(data.song.title);

      // song card
      const card = buildSongCard(data);
      form.insertAdjacentElement("afterend", card);

      // palette goes INSIDE card (so it overlaps cleanly if you style it absolute later)
      const palette = buildPalette(data.colors);
      if (palette) card.appendChild(palette);

      // title uses accent
      card.querySelector("h2").style.color = accent;

      // background image
      try {
        const imgRes = await fetch("/picsum", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: data.song.title }),
        });
        const imgData = await imgRes.json();
        console.log("🖼 /picsum response:", imgData);

        if (imgData?.image?.urls?.full && bgContainer) {
          bgContainer.style.backgroundImage = `url(${imgData.image.urls.full})`;
        }
      } catch (bgErr) {
        console.warn("Background fetch failed:", bgErr);
      }

      // keep input readable
      searchInput.style.background = "rgba(255,255,255,0.1)";
      searchInput.style.color = "#fff";
    } catch (err) {
      console.error("❌ Fatal error:", err);
      const errorP = document.createElement("p");
      errorP.className = "error";
      errorP.textContent = "Something went wrong. Please try again.";
      form.insertAdjacentElement("afterend", errorP);
    }
  };

  // ---------- events ----------
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const songTitle = searchInput.value.trim();
    if (!songTitle) return;
    submitSearch(songTitle);
  });

  // initial render
  renderRecent();

  // auto-load from shared link: ?song=...
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("song");
  if (fromUrl) {
    searchInput.value = fromUrl;
    submitSearch(fromUrl);
  }
});
