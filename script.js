document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("menuBtn");
  const navList = document.getElementById("navList");

  if (menuBtn && navList) {
    menuBtn.addEventListener("click", () => {
      const open = navList.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    navList.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navList.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  fetch("data.json")
    .then((res) => {
      if (!res.ok) throw new Error("Gagal memuat data.json");
      return res.json();
    })
    .then((data) => {
      renderProfile(data.profile);
      renderSkills(data.skills);
      renderExperiences(data.experiences);
      setupWaModal(data.profile.whatsappNumber, data.whatsappOptions);
    })
    .catch((err) => {
      console.error(err);
      const fb = document.getElementById("waFeedback");
      if (fb) fb.textContent = "Jalankan lewat server lokal atau GitHub Pages agar data.json termuat.";
    });
});

function renderProfile(profile) {
  if (!profile) return;
  const summary = document.getElementById("heroSummary");
  if (summary && profile.summary) summary.textContent = profile.summary;

  const photo = document.getElementById("profilePhoto");
  if (photo && profile.photoPath) photo.src = profile.photoPath;
}

function renderSkills(skills = []) {
  const grid = document.getElementById("skillsGrid");
  if (!grid) return;
  grid.innerHTML = skills
    .map(
      (grp) => `
      <article class="skill-card">
        <h3>${escapeHtml(grp.group)}</h3>
        <div class="chip-wrap">
          ${(grp.items || []).map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join("")}
        </div>
      </article>
    `
    )
    .join("");
}

function renderExperiences(experiences = []) {
  const list = document.getElementById("experienceList");
  if (!list) return;
  list.innerHTML = experiences
    .map(
      (exp) => `
      <article class="exp-card">
        <div class="exp-top">
          <h3>${escapeHtml(exp.role)}</h3>
          <span class="exp-period">${escapeHtml(exp.period)}</span>
        </div>
        <div class="exp-company">${escapeHtml(exp.company)}</div>
        ${exp.badge ? `<div class="exp-badge">${escapeHtml(exp.badge)}</div>` : ""}
        <ul class="exp-bullets">
          ${(exp.highlights || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
        </ul>
      </article>
    `
    )
    .join("");
}

function setupWaModal(waNumber, options = []) {
  const modal = document.getElementById("waModal");
  const closeBtn = document.getElementById("closeWaModal");
  const openTriggers = document.querySelectorAll("[data-open-wa]");
  const optionList = document.getElementById("waOptionList");
  const tabs = document.querySelectorAll(".wa-tab");
  const senderInput = document.getElementById("waSender");
  const labelInput = document.getElementById("waSelectedLabel");
  const msgInput = document.getElementById("waMessageInput");
  const form = document.getElementById("waForm");
  const copyBtn = document.getElementById("copyMsgBtn");
  const feedback = document.getElementById("waFeedback");

  if (!modal || !optionList || !labelInput || !msgInput || !form) return;

  let activeFilter = "ALL";
  let selectedId = options[0]?.id ?? 1;

  function openModal() {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    renderOptions();
    const current = options.find((o) => o.id === selectedId) || options[0];
    if (current) chooseOption(current, false);
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (feedback) feedback.textContent = "";
  }

  openTriggers.forEach((el) => el.addEventListener("click", openModal));
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  function filteredList() {
    if (activeFilter === "HRD") {
      return options.filter((o) => o.audience.toLowerCase().includes("hrd"));
    }
    if (activeFilter === "KONSULTASI") {
      return options.filter((o) => o.audience.toLowerCase().includes("konsultasi"));
    }
    return options;
  }

  function chooseOption(opt, focusMsg = true) {
    selectedId = opt.id;
    labelInput.value = `Opsi #${opt.id} • ${opt.audience} — ${opt.label}`;
    msgInput.value = opt.templateMessage || "";
    if (feedback) feedback.textContent = "";

    optionList.querySelectorAll(".wa-opt-item").forEach((btn) => {
      btn.classList.toggle("selected", Number(btn.dataset.id) === opt.id);
    });

    if (focusMsg) msgInput.focus();
  }

  function renderOptions() {
    const items = filteredList();
    optionList.innerHTML = items
      .map((opt) => {
        const isHrd = opt.audience.toLowerCase().includes("hrd");
        const badgeCls = isHrd ? "hrd" : "konsultasi";
        const isSel = opt.id === selectedId;
        return `
          <button type="button" class="wa-opt-item ${isSel ? "selected" : ""}" data-id="${opt.id}">
            <div class="wa-opt-meta">
              <span class="wa-opt-num">OPSI ${opt.id}</span>
              <span class="wa-opt-badge ${badgeCls}">${escapeHtml(opt.audience)}</span>
            </div>
            <div class="wa-opt-title">${escapeHtml(opt.label)}</div>
          </button>
        `;
      })
      .join("");

    optionList.querySelectorAll(".wa-opt-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        const found = options.find((o) => o.id === id);
        if (found) chooseOption(found, true);
      });
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeFilter = tab.dataset.filter || "ALL";
      const list = filteredList();
      if (list.length && !list.some((o) => o.id === selectedId)) {
        selectedId = list[0].id;
      }
      renderOptions();
      const active = options.find((o) => o.id === selectedId);
      if (active) chooseOption(active, false);
    });
  });

  function buildMessage() {
    const text = msgInput.value.trim();
    const sender = senderInput ? senderInput.value.trim() : "";
    if (!text) return "";
    if (sender && !text.toLowerCase().includes(sender.toLowerCase())) {
      return `${text}

— Dari: ${sender}`;
    }
    return text;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const finalMsg = buildMessage();
    if (!finalMsg) {
      if (feedback) feedback.textContent = "Pilih opsi pertanyaan atau tulis pesan terlebih dahulu.";
      return;
    }
    const cleanPhone = (waNumber || "6285655566092").replace(/\D/g, "");
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(finalMsg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    if (feedback) feedback.textContent = "Membuka WhatsApp...";
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const finalMsg = buildMessage();
      if (!finalMsg) {
        if (feedback) feedback.textContent = "Tidak ada teks pesan untuk disalin.";
        return;
      }
      try {
        await navigator.clipboard.writeText(finalMsg);
        if (feedback) feedback.textContent = "Pesan disalin ke clipboard.";
      } catch {
        msgInput.select();
        document.execCommand("copy");
        if (feedback) feedback.textContent = "Pesan disalin.";
      }
    });
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
