const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.author = 'Ichraq Elhantati';
pres.title = '3SMS - Smart Supply Storage Monitoring System';

const TOTAL = 17;

// ── Color Palette (matching the HTML design) ─────────────────────────
const C = {
  bg:       "FFFFFF",
  bgLight:  "F1F5F9",
  bgDot:    "F8FAFC",
  blue:     "2563EB",
  blueLt:   "EFF6FF",
  blueM:    "BFDBFE",
  green:    "059669",
  greenLt:  "ECFDF5",
  greenM:   "A7F3D0",
  purple:   "7C3AED",
  purpleLt: "F5F3FF",
  purpleM:  "DDD6FE",
  teal:     "0891B2",
  tealLt:   "ECFEFF",
  tealM:    "A5F3FC",
  yellow:   "D97706",
  yellowLt: "FFFBEB",
  red:      "DC2626",
  redLt:    "FEF2F2",
  dark:     "1E293B",
  mid:      "475569",
  muted:    "94A3B8",
  border:   "E2E8F0",
  white:    "FFFFFF",
};

const SH = pres.shapes;
const SCDIR = "C:\\Users\\LENOVO\\Desktop\\proj\\docs\\screenshots";
const OUT   = "C:\\Users\\LENOVO\\Desktop\\proj\\docs\\3SMS_Presentation.pptx";

function sc(name) { return path.join(SCDIR, name); }

function mkSh() {
  return { type: "outer", blur: 10, offset: 2, angle: 135, color: "CBD5E1", opacity: 0.45 };
}

function trans(s, type = "fade") { s.transition = { type }; }

// ── Background with floating circles ────────────────────────────────
function addBg(s, circles = true) {
  s.background = { color: C.bg };
  if (circles) {
    s.addShape(SH.OVAL, { x: 6.5, y: -1.5, w: 5.5, h: 5.5, fill: { color: C.blueLt }, line: { color: C.blueLt } });
    s.addShape(SH.OVAL, { x: -1.2, y: 3.8,  w: 3.5, h: 3.5, fill: { color: C.blueLt }, line: { color: C.blueLt } });
    s.addShape(SH.OVAL, { x: 7.8,  y: 2.6,  w: 2.2, h: 2.2, fill: { color: C.blueLt }, line: { color: C.blueLt } });
  }
}

// ── Header (every slide) ─────────────────────────────────────────────
function addHeader(s) {
  s.addShape(SH.RECTANGLE, { x: 0, y: 0, w: 10, h: 0.74, fill: { color: C.bg }, line: { color: C.border, width: 0.75 } });
  // Blue logo square
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.38, y: 0.11, w: 0.52, h: 0.52, fill: { color: C.blue }, line: { color: C.blue }, rectRadius: 0.12 });
  s.addText("3", { x: 0.38, y: 0.11, w: 0.52, h: 0.52, fontSize: 18, color: C.white, bold: true, align: "center", valign: "middle", fontFace: "Calibri" });
  // Name
  s.addText("3SMS", { x: 0.98, y: 0.13, w: 1.2, h: 0.25, fontSize: 11, color: C.dark, bold: true, fontFace: "Calibri" });
  s.addText("Smart Supply Storage", { x: 0.98, y: 0.38, w: 2.2, h: 0.2, fontSize: 8, color: C.muted, fontFace: "Calibri" });
  // Status pill
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 7.1, y: 0.18, w: 2.5, h: 0.38, fill: { color: C.bgLight }, line: { color: C.border, width: 0.5 }, rectRadius: 0.19 });
  s.addShape(SH.OVAL, { x: 7.32, y: 0.3, w: 0.15, h: 0.15, fill: { color: C.green }, line: { color: C.green } });
  s.addText("Système en ligne", { x: 7.54, y: 0.24, w: 1.9, h: 0.26, fontSize: 9, color: C.mid, fontFace: "Calibri" });
}

// ── Footer (every slide) ─────────────────────────────────────────────
function addFooter(s, slideNum) {
  s.addShape(SH.RECTANGLE, { x: 0, y: 5.22, w: 10, h: 0.405, fill: { color: C.bgLight }, line: { color: C.border, width: 0.5 } });
  // User
  s.addShape(SH.OVAL, { x: 0.35, y: 5.3, w: 0.26, h: 0.26, fill: { color: C.border }, line: { color: C.border } });
  s.addText("👤", { x: 0.35, y: 5.29, w: 0.26, h: 0.26, fontSize: 7.5, align: "center" });
  s.addText("Présenté par: ", { x: 0.67, y: 5.31, w: 1.0, h: 0.21, fontSize: 8, color: C.muted, fontFace: "Calibri" });
  s.addText("Ichraq Elhantati", { x: 1.64, y: 5.31, w: 1.4, h: 0.21, fontSize: 8, color: C.dark, bold: true, fontFace: "Calibri" });
  // Calendar
  s.addShape(SH.OVAL, { x: 3.2, y: 5.3, w: 0.26, h: 0.26, fill: { color: C.border }, line: { color: C.border } });
  s.addText("📅", { x: 3.2, y: 5.29, w: 0.26, h: 0.26, fontSize: 7.5, align: "center" });
  s.addText("2026", { x: 3.53, y: 5.31, w: 0.5, h: 0.21, fontSize: 8, color: C.dark, bold: true, fontFace: "Calibri" });
  // Page number
  s.addText("Page " + slideNum + " / " + TOTAL, { x: 5.4, y: 5.31, w: 1.2, h: 0.21, fontSize: 8, color: C.muted, bold: true, fontFace: "Calibri" });
  // Progress track
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 6.7, y: 5.38, w: 3.0, h: 0.09, fill: { color: C.border }, line: { color: C.border }, rectRadius: 0.045 });
  const fw = Math.max(0.04, (slideNum / TOTAL) * 3.0);
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 6.7, y: 5.38, w: fw, h: 0.09, fill: { color: C.blue }, line: { color: C.blue }, rectRadius: 0.045 });
}

// ── Slide Title helper ───────────────────────────────────────────────
function addTitle(s, title, accentColor = C.blue) {
  // Chip badge left of title
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y: 0.82, w: 0.08, h: 0.5, fill: { color: accentColor }, line: { color: accentColor }, rectRadius: 0.04 });
  s.addText(title, { x: 0.6, y: 0.84, w: 9.0, h: 0.52, fontSize: 26, color: C.dark, bold: true, fontFace: "Calibri" });
}

// ── Card helper ──────────────────────────────────────────────────────
function card(s, x, y, w, h, bg = C.white, borderColor = C.border) {
  s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: bg }, line: { color: borderColor, width: 0.75 }, rectRadius: 0.15, shadow: mkSh() });
}

// ── Badge helper ─────────────────────────────────────────────────────
function badge(s, x, y, text, col, bg, border) {
  const w = Math.max(1.1, text.length * 0.09 + 0.5);
  s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w, h: 0.32, fill: { color: bg }, line: { color: border, width: 0.5 }, rectRadius: 0.16 });
  s.addText(text, { x, y: y + 0.02, w, h: 0.28, fontSize: 10, color: col, bold: true, align: "center", fontFace: "Calibri" });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 1 — TITLE HERO
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, true);
  addHeader(s);
  addFooter(s, 1);

  // ── Left hero ───────────────────────────────────────────────────────
  // "Système IoT" chip
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y: 1.1, w: 1.5, h: 0.32, fill: { color: C.blueLt }, line: { color: C.blueM, width: 0.75 }, rectRadius: 0.16 });
  s.addText("⚙  Système IoT", { x: 0.4, y: 1.12, w: 1.5, h: 0.28, fontSize: 10, color: C.blue, bold: true, align: "center", fontFace: "Calibri" });

  // Title
  s.addText("3SMS", { x: 0.4, y: 1.55, w: 5.0, h: 0.95, fontSize: 64, color: C.blue, bold: true, fontFace: "Calibri" });
  s.addText("Smart Supply Storage\nMonitoring System", {
    x: 0.4, y: 2.48, w: 5.2, h: 0.78, fontSize: 21, color: C.mid, bold: false, fontFace: "Calibri"
  });

  // Description
  s.addText("Système de monitoring intelligent pour le secteur automobile.\nGestion automatisée des stocks avec capteurs IoT et intelligence artificielle.", {
    x: 0.4, y: 3.3, w: 5.1, h: 0.65, fontSize: 11.5, color: C.muted, fontFace: "Calibri"
  });

  // Feature badges
  badge(s, 0.4, 4.05, "📶  3x ESP32", C.blue, C.blueLt, C.blueM);
  badge(s, 1.65, 4.05, "🗄  Supabase", C.green, C.greenLt, C.greenM);
  badge(s, 2.95, 4.05, "🧠  Gemini AI", C.purple, C.purpleLt, C.purpleM);

  // Stats row
  const stats = [{ v: "3", l: "Stocks surveillées" }, { v: "10s", l: "Rafraîchissement" }, { v: "24/7", l: "Monitoring" }];
  stats.forEach((st, i) => {
    s.addText(st.v, { x: 0.4 + i * 1.65, y: 4.55, w: 1.5, h: 0.42, fontSize: 28, color: C.dark, bold: true, fontFace: "Calibri" });
    s.addText(st.l.toUpperCase(), { x: 0.4 + i * 1.65, y: 4.98, w: 1.55, h: 0.2, fontSize: 8, color: C.muted, fontFace: "Calibri" });
  });

  // ── Right dashboard card ─────────────────────────────────────────────
  card(s, 5.55, 0.85, 4.1, 4.05);

  // Mac buttons
  s.addShape(SH.OVAL, { x: 5.82, y: 1.12, w: 0.18, h: 0.18, fill: { color: "F87171" }, line: { color: "F87171" } });
  s.addShape(SH.OVAL, { x: 6.08, y: 1.12, w: 0.18, h: 0.18, fill: { color: "FBBF24" }, line: { color: "FBBF24" } });
  s.addShape(SH.OVAL, { x: 6.34, y: 1.12, w: 0.18, h: 0.18, fill: { color: "34D399" }, line: { color: "34D399" } });
  s.addText("Dashboard", { x: 7.3, y: 1.09, w: 2.0, h: 0.25, fontSize: 9, color: C.muted, align: "right", fontFace: "Calibri" });

  // Chart area
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 5.72, y: 1.45, w: 3.75, h: 1.55, fill: { color: C.bgLight }, line: { color: C.border }, rectRadius: 0.1 });
  const bars = [0.55, 0.82, 0.42, 0.95, 0.72];
  const barW = 0.38;
  const barMaxH = 1.15;
  bars.forEach((h, i) => {
    const bh = h * barMaxH;
    s.addShape(SH.ROUNDED_RECTANGLE, { x: 5.95 + i * 0.65, y: 2.88 - bh, w: barW, h: bh, fill: { color: C.blue }, line: { color: C.blue }, rectRadius: 0.05 });
  });

  // Status row inside card
  s.addShape(SH.OVAL, { x: 5.82, y: 3.18, w: 0.16, h: 0.16, fill: { color: C.green }, line: { color: C.green } });
  s.addText("En ligne", { x: 6.05, y: 3.14, w: 1.2, h: 0.24, fontSize: 9.5, color: C.dark, bold: true, fontFace: "Calibri" });
  s.addText("15:42:23", { x: 8.0, y: 3.14, w: 1.4, h: 0.24, fontSize: 9.5, color: C.muted, fontFace: "Consolas", align: "right" });

  // Progress section
  s.addShape(SH.RECTANGLE, { x: 5.72, y: 3.52, w: 3.75, h: 0.01, fill: { color: C.border }, line: { color: C.border } });
  s.addText("Capacité de Stock", { x: 5.82, y: 3.6, w: 2.0, h: 0.25, fontSize: 10, color: C.dark, bold: true, fontFace: "Calibri" });
  s.addText("75%", { x: 8.3, y: 3.56, w: 1.0, h: 0.3, fontSize: 16, color: C.blue, bold: true, align: "right", fontFace: "Calibri" });
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 5.82, y: 3.95, w: 3.55, h: 0.12, fill: { color: C.border }, line: { color: C.border }, rectRadius: 0.06 });
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 5.82, y: 3.95, w: 2.66, h: 0.12, fill: { color: C.blue }, line: { color: C.blue }, rectRadius: 0.06 });

  // Floating mini card — temperature
  card(s, 7.95, 0.52, 1.85, 0.6, C.white, C.blueLt);
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 8.05, y: 0.6, w: 0.4, h: 0.4, fill: { color: C.blueLt }, line: { color: C.blueLt }, rectRadius: 0.1 });
  s.addText("🌡", { x: 8.05, y: 0.6, w: 0.4, h: 0.4, fontSize: 13, align: "center" });
  s.addText("24°C", { x: 8.52, y: 0.62, w: 1.15, h: 0.2, fontSize: 10, color: C.dark, bold: true, fontFace: "Calibri" });
  s.addText("Température", { x: 8.52, y: 0.82, w: 1.15, h: 0.2, fontSize: 8, color: C.muted, fontFace: "Calibri" });

  // Floating mini card — AI
  card(s, 5.05, 4.52, 1.85, 0.6, C.white, C.purpleLt);
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 5.15, y: 4.6, w: 0.4, h: 0.4, fill: { color: C.purpleLt }, line: { color: C.purpleLt }, rectRadius: 0.1 });
  s.addText("🧠", { x: 5.15, y: 4.6, w: 0.4, h: 0.4, fontSize: 13, align: "center" });
  s.addText("AI Active", { x: 5.62, y: 4.62, w: 1.15, h: 0.2, fontSize: 10, color: C.dark, bold: true, fontFace: "Calibri" });
  s.addText("Gemini 1.5 Pro", { x: 5.62, y: 4.82, w: 1.2, h: 0.2, fontSize: 8, color: C.muted, fontFace: "Calibri" });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 2 — PROBLÉMATIQUE
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "push");
  addBg(s, false);
  addHeader(s); addFooter(s, 2);
  addTitle(s, "Problématique", C.red);

  const items = [
    { txt: "Gestion manuelle des stocks → erreurs et ruptures fréquentes", col: C.red, bg: C.redLt },
    { txt: "Aucune surveillance environnementale (température, humidité)", col: C.red, bg: C.redLt },
    { txt: "Réapprovisionnement tardif → pertes financières importantes", col: C.red, bg: C.redLt },
    { txt: "Aucune visibilité en temps réel sur l'entrepôt", col: C.red, bg: C.redLt },
    { txt: "Communication manuelle avec les fournisseurs", col: C.red, bg: C.redLt },
  ];

  items.forEach((it, i) => {
    const y = 1.5 + i * 0.65;
    card(s, 0.4, y, 9.2, 0.54, it.bg, it.col);
    s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y, w: 0.46, h: 0.54, fill: { color: it.col }, line: { color: it.col }, rectRadius: 0.08 });
    s.addText("✕", { x: 0.4, y: y + 0.08, w: 0.46, h: 0.38, fontSize: 14, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(it.txt, { x: 0.98, y: y + 0.1, w: 8.45, h: 0.36, fontSize: 12.5, color: C.dark, fontFace: "Calibri" });
  });

  // Conclusion box
  card(s, 0.4, 4.78, 9.2, 0.36, C.blueLt, C.blue);
  s.addText("→  Besoin d'un système intelligent et automatisé", {
    x: 0.4, y: 4.81, w: 9.2, h: 0.3, fontSize: 13, color: C.blue, bold: true, align: "center", fontFace: "Calibri"
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 3 — SOLUTION
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, false);
  addHeader(s); addFooter(s, 3);
  addTitle(s, "Notre Solution — 3SMS", C.green);

  const cols = [
    { hdr: "Hardware & Dashboard", hcol: C.blue, items: [
      { icon: "🌡", t: "Capteurs IoT ESP32", d: "Température, humidité, pression" },
      { icon: "📦", t: "Stocks automobiles", d: "Gestion intelligente par seuils" },
      { icon: "📊", t: "Dashboard temps réel", d: "7 pages — SPA JavaScript" },
    ]},
    { hdr: "Intelligence & Alertes", hcol: C.green, items: [
      { icon: "🤖", t: "Gemini AI", d: "Analyse et recommandations auto" },
      { icon: "📡", t: "Multi-boards WiFi", d: "3 Stocks de l'entrepôt" },
      { icon: "🔔", t: "Alertes automatiques", d: "Slack, Gmail, Google Docs" },
    ]},
  ];

  cols.forEach((col, ci) => {
    const cx = 0.4 + ci * 4.85;
    // Column header
    s.addShape(SH.ROUNDED_RECTANGLE, { x: cx, y: 1.5, w: 4.4, h: 0.38, fill: { color: col.hcol }, line: { color: col.hcol }, rectRadius: 0.1 });
    s.addText(col.hdr, { x: cx, y: 1.52, w: 4.4, h: 0.34, fontSize: 12.5, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    // Items
    col.items.forEach((it, ii) => {
      const iy = 2.02 + ii * 1.05;
      const bg = col.hcol === C.blue ? C.blueLt : C.greenLt;
      const border = col.hcol === C.blue ? C.blueM : C.greenM;
      card(s, cx, iy, 4.4, 0.9, bg, border);
      s.addShape(SH.ROUNDED_RECTANGLE, { x: cx + 0.12, y: iy + 0.12, w: 0.5, h: 0.5, fill: { color: col.hcol }, line: { color: col.hcol }, rectRadius: 0.1 });
      s.addText(it.icon, { x: cx + 0.12, y: iy + 0.12, w: 0.5, h: 0.5, fontSize: 15, align: "center" });
      s.addText(it.t, { x: cx + 0.73, y: iy + 0.1, w: 3.55, h: 0.32, fontSize: 12.5, color: col.hcol, bold: true, fontFace: "Calibri" });
      s.addText(it.d, { x: cx + 0.73, y: iy + 0.46, w: 3.55, h: 0.3, fontSize: 11, color: C.mid, fontFace: "Calibri" });
    });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 4 — ARCHITECTURE
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "push");
  addBg(s, false);
  addHeader(s); addFooter(s, 4);
  addTitle(s, "Architecture du Système", C.teal);

  // Top row: 3 boxes
  const topBoxes = [
    { label: "3 ESP32 Boards", sub: "DHT22 + BMP280", col: C.green, bg: C.greenLt, border: C.greenM, x: 0.4 },
    { label: "Supabase Cloud", sub: "PostgreSQL DB", col: C.blue, bg: C.blueLt, border: C.blueM, x: 3.9 },
    { label: "Dashboard Admin", sub: "SPA JavaScript", col: C.teal, bg: C.tealLt, border: C.tealM, x: 7.4 },
  ];
  topBoxes.forEach(b => {
    card(s, b.x, 1.05, 2.15, 0.82, b.bg, b.border);
    s.addText(b.label, { x: b.x, y: 1.12, w: 2.15, h: 0.32, fontSize: 12, color: b.col, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(b.sub, { x: b.x, y: 1.46, w: 2.15, h: 0.26, fontSize: 10, color: C.muted, align: "center", fontFace: "Calibri" });
  });
  s.addText("→ WiFi →", { x: 2.58, y: 1.26, w: 1.28, h: 0.4, fontSize: 12, color: C.muted, align: "center" });
  s.addText("→ API →", { x: 6.08, y: 1.26, w: 1.28, h: 0.4, fontSize: 12, color: C.muted, align: "center" });

  // Middle: Fusion AI
  card(s, 3.9, 2.45, 2.15, 0.78, C.yellowLt, C.yellow);
  s.addText("Fusion AI Workflow", { x: 3.9, y: 2.52, w: 2.15, h: 0.3, fontSize: 11.5, color: C.yellow, bold: true, align: "center", fontFace: "Calibri" });
  s.addText("Gemini AI + Scheduler", { x: 3.9, y: 2.84, w: 2.15, h: 0.28, fontSize: 9.5, color: C.muted, align: "center", fontFace: "Calibri" });

  // Arrow vertical
  s.addText("↕", { x: 4.8, y: 1.88, w: 0.36, h: 0.55, fontSize: 20, color: C.muted, align: "center" });
  s.addText("↙    ↓    ↘", { x: 3.5, y: 3.26, w: 3.0, h: 0.4, fontSize: 18, color: C.muted, align: "center" });

  // Bottom: notifications
  const notifs = [
    { label: "📢 Slack", col: C.green, bg: C.greenLt, border: C.greenM, x: 0.8 },
    { label: "✉  Gmail", col: C.blue, bg: C.blueLt, border: C.blueM, x: 3.9 },
    { label: "📄 Google Docs", col: C.purple, bg: C.purpleLt, border: C.purpleM, x: 7.0 },
  ];
  notifs.forEach(n => {
    card(s, n.x, 3.72, 2.15, 0.6, n.bg, n.border);
    s.addText(n.label, { x: n.x, y: 3.84, w: 2.15, h: 0.35, fontSize: 12, color: n.col, bold: true, align: "center", fontFace: "Calibri" });
  });

  // Tech footer
  card(s, 0.4, 4.52, 9.2, 0.58, C.bgLight, C.border);
  s.addText("Stack :  ESP32 + DHT22 + BMP280   |   Supabase PostgreSQL   |   JavaScript SPA   |   Fusion AI + Gemini", {
    x: 0.4, y: 4.64, w: 9.2, h: 0.34, fontSize: 10.5, color: C.mid, align: "center", italic: true, fontFace: "Calibri"
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 5 — BASE DE DONNÉES
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, false);
  addHeader(s); addFooter(s, 5);
  addTitle(s, "Structure Base de Données — Supabase", C.blue);

  const tables = [
    { icon: "📋", name: "stocks", col: C.blue, bg: C.blueLt, bdr: C.blueM, desc: "id · nom_piece · quantite · seuil_alerte · seuil_critique · statut (OK / ALERTE / CRITIQUE)" },
    { icon: "📡", name: "mesures_iot", col: C.teal, bg: C.tealLt, bdr: C.tealM, desc: "id · temperature · humidite · pression · board_id · created_at" },
    { icon: "🖥", name: "boards", col: C.green, bg: C.greenLt, bdr: C.greenM, desc: "id · nom · ssid · ip_address · rssi · statut (online / offline)" },
    { icon: "🛒", name: "commandes", col: C.yellow, bg: C.yellowLt, bdr: "FCD34D", desc: "id · stock_id · quantite · fournisseur · statut (en attente / livree)" },
    { icon: "🚨", name: "alertes", col: C.red, bg: C.redLt, bdr: "FCA5A5", desc: "id · message · niveau (info / warning / critical) · traitee" },
  ];

  tables.forEach((t, i) => {
    const y = 1.5 + i * 0.73;
    card(s, 0.4, y, 9.2, 0.62, t.bg, t.bdr);
    // Left color badge
    s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y, w: 2.1, h: 0.62, fill: { color: t.col }, line: { color: t.col }, rectRadius: 0.1 });
    s.addText(t.icon + "  " + t.name, { x: 0.42, y: y + 0.1, w: 2.06, h: 0.42, fontSize: 12.5, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(t.desc, { x: 2.62, y: y + 0.14, w: 6.8, h: 0.34, fontSize: 11, color: C.dark, fontFace: "Calibri" });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SCREENSHOT SLIDE TEMPLATE
// ════════════════════════════════════════════════════════════════════════
function screenshotSlide(num, title, imgName, caption, accentCol, transType) {
  const s = pres.addSlide(); trans(s, transType);
  addBg(s, false);
  addHeader(s); addFooter(s, num);
  addTitle(s, title, accentCol);

  const imgPath = sc(imgName);
  // Outer card frame
  card(s, 0.4, 1.5, 9.2, 3.55, C.white, C.border);
  if (fs.existsSync(imgPath)) {
    s.addImage({ path: imgPath, x: 0.55, y: 1.62, w: 8.9, h: 3.3, shadow: mkSh() });
  } else {
    s.addText("[ " + imgName + " ]", { x: 0.55, y: 1.62, w: 8.9, h: 3.3, fontSize: 18, color: C.muted, align: "center", valign: "middle" });
  }
  // Caption pill
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 1.5, y: 5.02, w: 7.0, h: 0.28, fill: { color: C.bgLight }, line: { color: C.border, width: 0.5 }, rectRadius: 0.14 });
  s.addText(caption, { x: 1.5, y: 5.04, w: 7.0, h: 0.24, fontSize: 9.5, color: C.muted, align: "center", italic: true, fontFace: "Calibri" });
}

screenshotSlide(6,  "Dashboard Admin — Page Principale",        "dashboard.png",  "Vue en temps réel : KPIs, graphique IoT, alertes actives",                          C.blue,   "push");
screenshotSlide(7,  "Authentification Sécurisée",               "login.png",      "Accès sécurisé via Supabase Auth — email + mot de passe",                           C.green,  "fade");
screenshotSlide(8,  "Gestion des Stocks Pièces Automobiles",    "stocks.png",     "Statut automatique : OK ✅ / ALERTE ⚠ / CRITIQUE 🚨 selon les seuils configurés",    C.blue,   "push");
screenshotSlide(9,  "Monitoring Capteurs IoT — 3 Boards",       "iot.png",        "Graphique temps réel : température et humidité des 3 Stocks de l'entrepôt",           C.teal,   "fade");
screenshotSlide(10, "Gestion des Boards ESP32",                 "boards.png",     "État en ligne/hors ligne, SSID WiFi, adresse IP et force du signal RSSI",            C.green,  "push");
screenshotSlide(11, "Gestion des Commandes Fournisseurs",       "commandes.png",  "Suivi complet : En attente → Validée → Livrée",                                      C.yellow, "fade");
screenshotSlide(12, "Système d'Alertes",                        "alertes.png",    "Alertes IoT et stocks avec niveaux : Info / Warning / Critical",                      C.red,    "push");

// ════════════════════════════════════════════════════════════════════════
// SLIDE 13 — FIRMWARE ESP32
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, false);
  addHeader(s); addFooter(s, 13);
  addTitle(s, "Firmware ESP32 — Multi-Board WiFiManager", C.teal);

  // Code snippet card
  card(s, 0.4, 1.5, 4.25, 0.68, "1E293B", "334155");
  s.addText("#define BOARD_ID  1   // → changer : 1, 2 ou 3", {
    x: 0.55, y: 1.58, w: 3.95, h: 0.52, fontSize: 10.5, color: "22D3EE", fontFace: "Consolas"
  });

  const steps = [
    { n: "1", icon: "🔌", t: "Branchement", d: "Board crée hotspot « SmartStock-Board-1 »" },
    { n: "2", icon: "📱", t: "Connexion téléphone", d: "Se connecter au hotspot créé par le board" },
    { n: "3", icon: "🌐", t: "Page de config", d: "Entrer SSID WiFi + mot de passe entreprise" },
    { n: "4", icon: "💾", t: "Sauvegarde flash", d: "Credentials mémorisés dans la mémoire flash" },
    { n: "5", icon: "✅", t: "Auto-reconnexion", d: "Reconnexion automatique à chaque démarrage" },
    { n: "6", icon: "📤", t: "Envoi données", d: "Données envoyées toutes les 10s à Supabase" },
  ];

  const cols2 = [[0, 1, 2], [3, 4, 5]];
  cols2.forEach((idxs, ci) => {
    idxs.forEach((idx, ri) => {
      const st = steps[idx];
      const x = ci === 0 ? 0.4 : 5.25;
      const y = 2.32 + ri * 0.95;
      card(s, x, y, 4.45, 0.8, C.white, C.border);
      s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w: 0.52, h: 0.8, fill: { color: C.teal }, line: { color: C.teal }, rectRadius: 0.1 });
      s.addText(st.n, { x: x + 0.01, y: y + 0.2, w: 0.5, h: 0.4, fontSize: 16, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
      s.addText(st.icon + "  " + st.t, { x: x + 0.62, y: y + 0.06, w: 3.72, h: 0.3, fontSize: 12, color: C.dark, bold: true, fontFace: "Calibri" });
      s.addText(st.d, { x: x + 0.62, y: y + 0.4, w: 3.72, h: 0.3, fontSize: 10.5, color: C.muted, fontFace: "Calibri" });
    });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 14 — FUSION AI WORKFLOW
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "push");
  addBg(s, false);
  addHeader(s); addFooter(s, 14);
  addTitle(s, "Workflow Automatisé — Fusion AI (ProjetSem6)", C.yellow);

  // Flow steps top row
  const flow = [
    { label: "Manual\nTrigger", col: C.teal, bg: C.tealLt, bdr: C.tealM, x: 0.3 },
    { label: "Postgres\nSELECT stocks", col: C.blue, bg: C.blueLt, bdr: C.blueM, x: 2.65 },
    { label: "Agent\nGemini AI", col: C.yellow, bg: C.yellowLt, bdr: "FCD34D", x: 5.0 },
    { label: "Filtre\nCRITIQUE/ALERTE", col: C.red, bg: C.redLt, bdr: "FCA5A5", x: 7.35 },
  ];
  flow.forEach(f => {
    card(s, f.x, 1.05, 2.0, 0.82, f.bg, f.bdr);
    s.addText(f.label, { x: f.x + 0.05, y: 1.1, w: 1.9, h: 0.72, fontSize: 12, color: f.col, bold: true, align: "center", fontFace: "Calibri" });
  });
  [2.33, 4.68, 7.03].forEach(x => {
    s.addText("→", { x, y: 1.25, w: 0.3, h: 0.42, fontSize: 20, color: C.muted, align: "center" });
  });

  // Arrow down + dispatch label
  s.addText("↓  Dispatch automatique", { x: 3.0, y: 1.95, w: 4.0, h: 0.38, fontSize: 12, color: C.muted, italic: true, align: "center", fontFace: "Calibri" });

  // Destination cards
  const dests = [
    { label: "📢 Slack", sub: "Notification équipe", col: C.green, bg: C.greenLt, bdr: C.greenM, x: 0.8 },
    { label: "✉  Gmail", sub: "Alerte fournisseur", col: C.blue, bg: C.blueLt, bdr: C.blueM, x: 3.9 },
    { label: "📄 Google Docs", sub: "Rapport généré", col: C.purple, bg: C.purpleLt, bdr: C.purpleM, x: 7.0 },
  ];
  dests.forEach(d => {
    card(s, d.x, 2.45, 2.15, 0.9, d.bg, d.bdr);
    s.addText(d.label, { x: d.x + 0.1, y: 2.52, w: 1.95, h: 0.34, fontSize: 13, color: d.col, bold: true, fontFace: "Calibri" });
    s.addText(d.sub, { x: d.x + 0.1, y: 2.9, w: 1.95, h: 0.3, fontSize: 10, color: C.muted, fontFace: "Calibri" });
  });

  // Details card
  card(s, 0.4, 3.55, 9.2, 1.45, C.bgLight, C.border);
  s.addText("ℹ  Détails du Workflow", { x: 0.65, y: 3.65, w: 4.0, h: 0.3, fontSize: 12, color: C.blue, bold: true, fontFace: "Calibri" });
  const details = [
    "Graph ID: e644d029-8a08-4ffc-a26a-199f2013c96d",
    "14 nœuds connectés à Supabase SmartStock",
    "Gemini AI analyse les stocks et génère des recommandations",
    "Envoi automatique aux équipes et fournisseurs",
  ];
  details.forEach((d, i) => {
    s.addText("•  " + d, { x: 0.65, y: 4.0 + i * 0.26, w: 8.7, h: 0.23, fontSize: 10.5, color: C.dark, fontFace: "Calibri" });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 15 — DEMO FLOW
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, false);
  addHeader(s); addFooter(s, 15);
  addTitle(s, "Flux de Démonstration — Comment Tester", C.green);

  const steps = [
    { n: "1", icon: "🔌", t: "Brancher les 3 ESP32", d: "Configurer WiFi via hotspot", col: C.green, bg: C.greenLt, bdr: C.greenM },
    { n: "2", icon: "📊", t: "Ouvrir le dashboard", d: "Vérifier Boards WiFi (3x online ✅)", col: C.blue, bg: C.blueLt, bdr: C.blueM },
    { n: "3", icon: "🌡", t: "Données IoT en temps réel", d: "Voir température et humidité arriver", col: C.teal, bg: C.tealLt, bdr: C.tealM },
    { n: "4", icon: "⚠", t: "Simuler une alerte", d: "Changer les seuils dans Paramètres", col: C.yellow, bg: C.yellowLt, bdr: "FCD34D" },
    { n: "5", icon: "🤖", t: "Lancer Fusion AI", d: "Vérifier Slack / Gmail / Google Docs", col: C.purple, bg: C.purpleLt, bdr: C.purpleM },
    { n: "6", icon: "🛒", t: "Créer une commande", d: "Voir le statut évoluer vers Livré", col: C.green, bg: C.greenLt, bdr: C.greenM },
  ];

  steps.forEach((st, i) => {
    const ci = i < 3 ? 0 : 1;
    const ri = i < 3 ? i : i - 3;
    const x = ci === 0 ? 0.4 : 5.25;
    const y = 1.52 + ri * 1.22;
    card(s, x, y, 4.45, 1.05, st.bg, st.bdr);
    s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w: 0.62, h: 1.05, fill: { color: st.col }, line: { color: st.col }, rectRadius: 0.1 });
    s.addText(st.n, { x: x + 0.01, y: y + 0.3, w: 0.6, h: 0.45, fontSize: 20, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(st.icon + "  " + st.t, { x: x + 0.76, y: y + 0.1, w: 3.58, h: 0.34, fontSize: 13, color: st.col, bold: true, fontFace: "Calibri" });
    s.addText(st.d, { x: x + 0.76, y: y + 0.52, w: 3.58, h: 0.4, fontSize: 11, color: C.mid, fontFace: "Calibri" });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 16 — STACK TECHNOLOGIQUE
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "push");
  addBg(s, false);
  addHeader(s); addFooter(s, 16);
  addTitle(s, "Stack Technologique", C.teal);

  const techs = [
    { n: "ESP32 + DHT22\n+ BMP280", d: "Capteurs IoT", col: C.green, bg: C.greenLt, bdr: C.greenM },
    { n: "WiFiManager", d: "Config WiFi sans code", col: C.teal, bg: C.tealLt, bdr: C.tealM },
    { n: "Supabase\nPostgreSQL", d: "Base de données cloud", col: C.blue, bg: C.blueLt, bdr: C.blueM },
    { n: "JavaScript\nVanilla SPA", d: "Dashboard admin", col: C.yellow, bg: C.yellowLt, bdr: "FCD34D" },
    { n: "Chart.js", d: "Graphiques temps réel", col: C.teal, bg: C.tealLt, bdr: C.tealM },
    { n: "Fusion AI\n+ Gemini", d: "Intelligence artificielle", col: C.purple, bg: C.purpleLt, bdr: C.purpleM },
    { n: "PlatformIO", d: "Compilation firmware", col: C.green, bg: C.greenLt, bdr: C.greenM },
    { n: "Slack + Gmail\n+ Google Docs", d: "Notifications", col: C.red, bg: C.redLt, bdr: "FCA5A5" },
  ];

  techs.forEach((t, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 0.25 + col * 2.42;
    const y = 1.5 + row * 1.82;
    card(s, x, y, 2.2, 1.62, t.bg, t.bdr);
    s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w: 2.2, h: 0.42, fill: { color: t.col }, line: { color: t.col }, rectRadius: 0.1 });
    s.addText(t.n, { x: x + 0.05, y: y + 0.06, w: 2.1, h: 0.3, fontSize: 10, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(t.d, { x: x + 0.05, y: y + 0.58, w: 2.1, h: 0.88, fontSize: 11.5, color: t.col, bold: true, align: "center", fontFace: "Calibri" });
  });
}

// ════════════════════════════════════════════════════════════════════════
// SLIDE 17 — CONCLUSION
// ════════════════════════════════════════════════════════════════════════
{
  const s = pres.addSlide(); trans(s, "fade");
  addBg(s, true);
  addHeader(s); addFooter(s, 17);
  addTitle(s, "Conclusion", C.green);

  const checks = [
    { t: "Système complet de monitoring intelligent", col: C.green, bg: C.greenLt, bdr: C.greenM },
    { t: "3 ESP32 avec WiFi flexible (aucun credential hardcodé)", col: C.blue, bg: C.blueLt, bdr: C.blueM },
    { t: "Dashboard temps réel avec 7 pages fonctionnelles", col: C.teal, bg: C.tealLt, bdr: C.tealM },
    { t: "Base de données structurée — 5 tables Supabase", col: C.blue, bg: C.blueLt, bdr: C.blueM },
    { t: "Intelligence artificielle intégrée — Gemini AI", col: C.purple, bg: C.purpleLt, bdr: C.purpleM },
    { t: "Alertes automatiques multi-canaux : Slack, Gmail, Google Docs", col: C.green, bg: C.greenLt, bdr: C.greenM },
  ];

  checks.forEach((c, i) => {
    const y = 1.52 + i * 0.61;
    card(s, 0.4, y, 9.2, 0.5, c.bg, c.bdr);
    s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y, w: 0.5, h: 0.5, fill: { color: c.col }, line: { color: c.col }, rectRadius: 0.1 });
    s.addText("✔", { x: 0.4, y: y + 0.08, w: 0.5, h: 0.34, fontSize: 14, color: C.white, bold: true, align: "center", fontFace: "Calibri" });
    s.addText(c.t, { x: 1.02, y: y + 0.1, w: 8.42, h: 0.32, fontSize: 12.5, color: C.dark, fontFace: "Calibri" });
  });

  // Final tagline
  s.addShape(SH.ROUNDED_RECTANGLE, { x: 0.4, y: 5.2, w: 9.2, h: 0.0, fill: { color: C.blue }, line: { color: C.blue }, rectRadius: 0.1 });
  card(s, 0.8, 4.98, 8.4, 0.32, C.blue, C.blue);
  s.addText("3SMS — L'avenir du stockage automobile intelligent 🚗", {
    x: 0.8, y: 4.99, w: 8.4, h: 0.3, fontSize: 13, color: C.white, bold: true, align: "center", fontFace: "Calibri"
  });
}

// ── GENERATE ─────────────────────────────────────────────────────────
pres.writeFile({ fileName: OUT }).then(() => {
  const size = fs.statSync(OUT).size;
  console.log("✅ Présentation générée avec succès !");
  console.log("📁 Fichier :", OUT);
  console.log("📦 Taille  :", (size / 1024).toFixed(0), "KB");
  console.log("🖼  Slides  :", TOTAL);
}).catch(err => {
  console.error("❌ Erreur :", err.message);
  process.exit(1);
});
