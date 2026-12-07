/* College Event Management - script.js
   No backend, everything is saved in the browser (localStorage). */
(() => {
  "use strict";

  const EV_KEY = "ce_events_v1";
  const REG_KEY = "ce_regs_v1";
  const ADMIN_PIN = "1234"; // demo only - see README
  const $ = (id) => document.getElementById(id);

  /* ---------- storage ---------- */
  const load = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; }
    catch { return fallback; }
  };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const isoOffset = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  // sample data so the page is not empty on first load
  const seedEvents = () => [
    { id: uid(), title: "Ignite 2026 - Technical Symposium", category: "Technical", date: isoOffset(6), start: "09:00", end: "16:30", venue: "Main Auditorium", capacity: 200, organizer: "IT Department", description: "Paper presentation, project expo and technical quiz. Teams of up to 2 members." },
    { id: uid(), title: "Java Full Stack Workshop", category: "Workshop", date: isoOffset(3), start: "10:00", end: "13:00", venue: "Computer Lab 2", capacity: 40, organizer: "IT Department", description: "Hands-on session on Java, Spring Boot and REST APIs. Bring your own laptop." },
    { id: uid(), title: "Resume and Aptitude Training", category: "Seminar", date: isoOffset(3), start: "11:30", end: "13:30", venue: "Computer Lab 2", capacity: 60, organizer: "Placement Cell", description: "Resume building tips and aptitude practice for final year students." },
    { id: uid(), title: "Cloud Computing Guest Lecture", category: "Seminar", date: isoOffset(5), start: "14:00", end: "15:30", venue: "Seminar Hall", capacity: 80, organizer: "CSE Department", description: "Basics of cloud platforms and career options, followed by a Q&A session." },
    { id: uid(), title: "Inter-Department Cricket", category: "Sports", date: isoOffset(9), start: "08:30", end: "15:00", venue: "College Ground", capacity: 120, organizer: "Physical Education Dept", description: "Knockout matches, 8 overs per side. Department teams only." },
    { id: uid(), title: "Annual Day Cultural Programme", category: "Cultural", date: isoOffset(12), start: "16:00", end: "20:30", venue: "Open Air Theatre", capacity: 300, organizer: "Cultural Committee", description: "Dance, music and drama performances by students." }
  ];

  let events = load(EV_KEY, null);
  if (!events) { events = seedEvents(); save(EV_KEY, events); }
  let regs = load(REG_KEY, []);
  let isAdmin = sessionStorage.getItem("ce_admin") === "1";
  let activeEventId = null;

  /* ---------- helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const fmtTime = (t) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const regCount = (id) => regs.filter((r) => r.eventId === id).length;
  const seatsLeft = (e) => Math.max(0, e.capacity - regCount(e.id));
  const isPast = (e) => e.date < todayISO();

  function toast(msg, isErr = false) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.className = "toast"), 2600);
  }

  /* ---------- tabs ---------- */
  function showTab(name) {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === name));
  }
  $("nav").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (b) showTab(b.dataset.tab);
  });

  /* ---------- stats ---------- */
  function renderStats() {
    const upcoming = events.filter((e) => !isPast(e)).length;
    $("stats").innerHTML = `
      <div class="stat"><strong>${events.length}</strong>events</div>
      <div class="stat"><strong>${upcoming}</strong>upcoming</div>
      <div class="stat"><strong>${regs.length}</strong>registrations</div>`;
  }

  /* ---------- events list ---------- */
  function fillCategories() {
    const cats = ["All", ...new Set(events.map((e) => e.category))];
    const cur = $("categoryFilter").value || "All";
    $("categoryFilter").innerHTML = cats.map((c) => `<option value="${esc(c)}">${c === "All" ? "All Categories" : esc(c)}</option>`).join("");
    $("categoryFilter").value = cats.includes(cur) ? cur : "All";
  }

  function renderEvents() {
    const q = $("search").value.trim().toLowerCase();
    const cat = $("categoryFilter").value;
    const sort = $("sortBy").value;

    let list = events.filter((e) =>
      (cat === "All" || e.category === cat) &&
      [e.title, e.venue, e.organizer, e.description].some((f) => f.toLowerCase().includes(q))
    );
    list.sort((a, b) =>
      sort === "seats" ? seatsLeft(b) - seatsLeft(a)
      : sort === "title" ? a.title.localeCompare(b.title)
      : (a.date + a.start).localeCompare(b.date + b.start)
    );

    if (!list.length) { $("eventGrid").innerHTML = `<div class="empty">No events found.</div>`; return; }

    $("eventGrid").innerHTML = list.map((e) => {
      const used = regCount(e.id);
      const pct = Math.min(100, Math.round((used / e.capacity) * 100));
      const full = seatsLeft(e) === 0;
      const past = isPast(e);
      return `
      <article class="card event-card">
        <span class="badge ${esc(e.category)}">${esc(e.category)}</span>
        <h3>${esc(e.title)}</h3>
        <p>${esc(e.description)}</p>
        <div class="meta">
          <span><b>Date:</b> ${fmtDate(e.date)}</span>
          <span><b>Time:</b> ${fmtTime(e.start)} - ${fmtTime(e.end)}</span>
          <span><b>Venue:</b> ${esc(e.venue)}</span>
          <span><b>By:</b> ${esc(e.organizer)}</span>
        </div>
        <div class="bar ${full ? "full" : ""}"><i style="width:${pct}%"></i></div>
        <small class="muted">${full ? "Seats full" : `${seatsLeft(e)} of ${e.capacity} seats left`}</small>
        <button class="btn" data-reg="${e.id}" ${full || past ? "disabled" : ""}>${past ? "Event over" : full ? "Seats full" : "Register"}</button>
      </article>`;
    }).join("");
  }

  /* ---------- schedule (with clash detection) ---------- */
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const overlaps = (a, b) => a.id !== b.id && a.date === b.date && a.venue.toLowerCase() === b.venue.toLowerCase() &&
    toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);

  function renderSchedule() {
    if (!events.length) { $("timeline").innerHTML = `<div class="empty">No events scheduled.</div>`; return; }
    const byDate = {};
    [...events].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
      .forEach((e) => (byDate[e.date] ||= []).push(e));

    $("timeline").innerHTML = Object.entries(byDate).map(([date, list]) => `
      <div class="day">
        <h3>${fmtDate(date)}${date === todayISO() ? " · Today" : ""}</h3>
        ${list.map((e) => {
          const clash = events.find((o) => overlaps(e, o));
          return `<div class="slot">
            <div class="time">${fmtTime(e.start)} - ${fmtTime(e.end)}</div>
            <div><strong>${esc(e.title)}</strong><br><small class="muted">${esc(e.venue)} | ${esc(e.category)}</small></div>
            ${clash ? `<div class="clash">Warning: venue clash with "${esc(clash.title)}"</div>` : ""}
          </div>`;
        }).join("")}
      </div>`).join("");
  }

  /* ---------- registration ---------- */
  function openModal(id) {
    const e = events.find((x) => x.id === id);
    if (!e) return;
    activeEventId = id;
    $("modalTitle").textContent = "Register: " + e.title;
    $("modalSub").textContent = `${fmtDate(e.date)} · ${fmtTime(e.start)} · ${e.venue} · ${seatsLeft(e)} seats left`;
    $("regForm").reset();
    $("formError").textContent = "";
    $("modal").hidden = false;
    $("rName").focus();
  }
  const closeModal = () => { $("modal").hidden = true; activeEventId = null; };

  $("eventGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-reg]");
    if (b) openModal(b.dataset.reg);
  });
  $("closeModal").addEventListener("click", closeModal);
  $("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal").hidden) closeModal(); });

  $("regForm").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const ev_ = events.find((x) => x.id === activeEventId);
    const data = {
      name: $("rName").value.trim(),
      roll: $("rRoll").value.trim().toUpperCase(),
      email: $("rEmail").value.trim().toLowerCase(),
      phone: $("rPhone").value.trim(),
      dept: $("rDept").value,
      year: $("rYear").value
    };
    const err = (m) => ($("formError").textContent = m);

    if (!ev_) return err("Event not found.");
    if (data.name.length < 3) return err("Enter your full name.");
    if (!data.roll) return err("Roll number is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return err("Enter a valid email.");
    if (!/^[0-9]{10}$/.test(data.phone)) return err("Phone must be exactly 10 digits.");
    if (!data.dept || !data.year) return err("Select department and year.");
    if (seatsLeft(ev_) === 0) return err("Sorry, this event is full.");
    if (regs.some((r) => r.eventId === ev_.id && (r.email === data.email || r.roll === data.roll)))
      return err("You are already registered for this event.");

    regs.push({ id: uid(), eventId: ev_.id, ...data, at: new Date().toISOString() });
    save(REG_KEY, regs);
    closeModal();
    refreshAll();
    toast("Registered for " + ev_.title);
  });

  /* ---------- my registrations ---------- */
  $("lookupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("lookupEmail").value.trim().toLowerCase();
    const mine = regs.filter((r) => r.email === email);
    $("myList").innerHTML = mine.length ? mine.map((r) => {
      const ev = events.find((x) => x.id === r.eventId);
      if (!ev) return "";
      return `<div class="row">
        <div><strong>${esc(ev.title)}</strong><br><small class="muted">${fmtDate(ev.date)} · ${fmtTime(ev.start)} · ${esc(ev.venue)}</small></div>
        <button class="btn danger sm" data-cancel="${r.id}">Cancel</button></div>`;
    }).join("") : `<div class="empty">No registrations found for this email.</div>`;
  });
  $("myList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cancel]");
    if (!b || !confirm("Cancel this registration?")) return;
    regs = regs.filter((r) => r.id !== b.dataset.cancel);
    save(REG_KEY, regs);
    refreshAll();
    $("lookupForm").requestSubmit();
    toast("Registration cancelled");
  });

  /* ---------- admin ---------- */
  function syncAdminUI() {
    $("adminLogin").hidden = isAdmin;
    $("adminPanel").hidden = !isAdmin;
  }
  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("pin").value === ADMIN_PIN) {
      isAdmin = true; sessionStorage.setItem("ce_admin", "1");
      $("pin").value = ""; syncAdminUI(); renderAdmin(); toast("Welcome, admin");
    } else toast("Wrong PIN", true);
  });
  $("logoutBtn").addEventListener("click", () => {
    isAdmin = false; sessionStorage.removeItem("ce_admin"); syncAdminUI();
  });

  function resetEventForm() {
    $("eventForm").reset(); $("eventId").value = "";
    $("saveBtn").textContent = "Publish Event"; $("cancelEdit").hidden = true;
  }
  $("cancelEdit").addEventListener("click", resetEventForm);

  $("eventForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const ev = {
      id: $("eventId").value || uid(),
      title: $("title").value.trim(),
      category: $("category").value,
      date: $("date").value,
      start: $("start").value,
      end: $("end").value,
      venue: $("venue").value.trim(),
      capacity: parseInt($("capacity").value, 10),
      organizer: $("organizer").value.trim(),
      description: $("description").value.trim()
    };
    if (toMin(ev.end) <= toMin(ev.start)) return toast("End time must be after start time", true);
    const used = regCount(ev.id);
    if (ev.capacity < used) return toast(`Capacity cannot be below current registrations (${used})`, true);

    const clash = events.find((o) => overlaps(ev, o));
    const idx = events.findIndex((x) => x.id === ev.id);
    if (idx >= 0) events[idx] = ev; else events.push(ev);
    save(EV_KEY, events);
    resetEventForm();
    refreshAll();
    toast(clash ? `Saved, but venue clashes with "${clash.title}"` : idx >= 0 ? "Event updated" : "Event published", !!clash);
  });

  function renderAdmin() {
    if (!isAdmin) return;
    $("adminEvents").innerHTML = events.length ? events.map((e) => `
      <div class="row">
        <div><strong>${esc(e.title)}</strong> <span class="badge ${esc(e.category)}">${esc(e.category)}</span>
          <br><small class="muted">${fmtDate(e.date)} · ${esc(e.venue)} · ${regCount(e.id)}/${e.capacity} registered</small></div>
        <div class="acts">
          <button class="btn ghost sm" data-edit="${e.id}">Edit</button>
          <button class="btn danger sm" data-del="${e.id}">Delete</button>
        </div>
      </div>`).join("") : `<div class="empty">No events yet.</div>`;

    $("regTable").innerHTML = regs.length ? regs.map((r) => {
      const ev = events.find((x) => x.id === r.eventId);
      return `<tr><td>${esc(r.name)}</td><td>${esc(r.roll)}</td><td>${esc(r.email)}</td>
        <td>${esc(r.dept)} / ${esc(r.year)}</td><td>${ev ? esc(ev.title) : "—"}</td>
        <td><button class="btn danger sm" data-rm="${r.id}">Remove</button></td></tr>`;
    }).join("") : `<tr><td colspan="6" class="muted">No registrations yet.</td></tr>`;
  }

  $("adminEvents").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");
    if (ed) {
      const ev = events.find((x) => x.id === ed.dataset.edit);
      if (!ev) return;
      $("eventId").value = ev.id;
      ["title", "category", "date", "start", "end", "venue", "capacity", "organizer", "description"].forEach((f) => ($(f).value = ev[f]));
      $("saveBtn").textContent = "Update Event"; $("cancelEdit").hidden = false;
      $("eventForm").scrollIntoView({ behavior: "smooth" });
    }
    if (del && confirm("Delete this event and its registrations?")) {
      events = events.filter((x) => x.id !== del.dataset.del);
      regs = regs.filter((r) => r.eventId !== del.dataset.del);
      save(EV_KEY, events); save(REG_KEY, regs);
      refreshAll(); toast("Event deleted");
    }
  });
  $("regTable").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    regs = regs.filter((r) => r.id !== b.dataset.rm);
    save(REG_KEY, regs); refreshAll();
  });

  /* ---------- CSV export ---------- */
  $("exportBtn").addEventListener("click", () => {
    if (!regs.length) return toast("No registrations to export", true);
    const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Name", "Roll No", "Email", "Phone", "Department", "Year", "Event", "Registered At"]];
    regs.forEach((r) => {
      const ev = events.find((x) => x.id === r.eventId);
      rows.push([r.name, r.roll, r.email, r.phone, r.dept, r.year, ev ? ev.title : "", r.at]);
    });
    const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "registrations.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---------- init ---------- */
  function refreshAll() {
    fillCategories(); renderStats(); renderEvents(); renderSchedule(); renderAdmin();
  }
  ["search", "categoryFilter", "sortBy"].forEach((id) => $(id).addEventListener("input", renderEvents));
  $("year").textContent = new Date().getFullYear();
  syncAdminUI();
  refreshAll();
})();
