(() => {
  "use strict";

  const IGG = (window.__IGGhost = window.__IGGhost || {});

  IGG.CSS = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; }

    .igg-root {
      --bg: #0f1017;
      --bg-elev: #171924;
      --bg-soft: #212435;
      --bg-hover: rgba(255, 255, 255, 0.055);
      --border: rgba(255, 255, 255, 0.09);
      --border-strong: rgba(255, 255, 255, 0.18);
      --text: #f3f4f9;
      --muted: #949bb3;
      --accent: #c084fc;
      --accent-2: #f472b6;
      --accent-soft: rgba(192, 132, 252, 0.15);
      --accent-border: rgba(192, 132, 252, 0.45);
      --gradient: linear-gradient(135deg, #fa7e1e 0%, #d62976 38%, #962fbf 72%, #4f5bd5 100%);
      --green: #22c55e;
      --green-soft: rgba(34, 197, 94, 0.14);
      --amber: #f59e0b;
      --amber-soft: rgba(245, 158, 11, 0.14);
      --red: #ef4444;
      --red-dark: #c82333;
      --red-soft: rgba(239, 68, 68, 0.14);
      --blue: #38bdf8;
      --blue-soft: rgba(56, 189, 248, 0.14);
      --shadow: 0 24px 64px rgba(0, 0, 0, 0.54), 0 4px 16px rgba(0, 0, 0, 0.32);
      --backdrop: rgba(8, 9, 14, 0.64);

      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2147483647;
      color: var(--text);
      color-scheme: dark;
      font: 13.5px/1.45 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .igg-root[data-theme="light"] {
      --bg: #f6f7fb;
      --bg-elev: #ffffff;
      --bg-soft: #eef0f7;
      --bg-hover: rgba(16, 18, 30, 0.045);
      --border: rgba(16, 18, 30, 0.09);
      --border-strong: rgba(16, 18, 30, 0.18);
      --text: #12141e;
      --muted: #5f667c;
      --accent: #9333ea;
      --accent-2: #d62976;
      --accent-soft: rgba(147, 51, 234, 0.10);
      --accent-border: rgba(147, 51, 234, 0.38);
      --green: #16a34a;
      --green-soft: rgba(22, 163, 74, 0.12);
      --amber: #d97706;
      --amber-soft: rgba(217, 119, 6, 0.12);
      --red: #dc2626;
      --red-dark: #b91c1c;
      --red-soft: rgba(220, 38, 38, 0.11);
      --blue: #0284c7;
      --blue-soft: rgba(2, 132, 199, 0.12);
      --shadow: 0 20px 56px rgba(15, 23, 42, 0.18), 0 4px 14px rgba(15, 23, 42, 0.08);
      --backdrop: rgba(15, 23, 42, 0.36);
      color-scheme: light;
    }

    .igg-root > * { pointer-events: auto; }
    button, input, select, textarea, a { font: inherit; color: inherit; }
    a { text-decoration: none; }
    button { cursor: pointer; }
    [hidden] { display: none !important; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    .igg-scroll {
      scrollbar-width: thin;
      scrollbar-color: var(--border-strong) transparent;
    }
    .igg-scroll::-webkit-scrollbar { width: 7px; height: 7px; }
    .igg-scroll::-webkit-scrollbar-track { background: transparent; }
    .igg-scroll::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 999px; }

    /* Minimized Pill */
    .igg-pill {
      position: fixed;
      right: 18px;
      bottom: 18px;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      height: 40px;
      padding: 0 15px 0 12px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-elev);
      color: var(--text);
      box-shadow: var(--shadow);
      font-size: 12.5px;
      font-weight: 600;
      transition: transform 0.15s ease, border-color 0.15s ease;
      animation: igg-in 0.2s ease-out;
    }
    .igg-pill:hover { transform: translateY(-2px); border-color: var(--accent-border); }
    .igg-pill-dot {
      width: 10px; height: 10px; border-radius: 50%; background: var(--gradient); flex-shrink: 0;
    }
    .igg-pill-dot.is-active { animation: igg-pulse 1.3s ease-in-out infinite; }
    .igg-pill-dot.is-error { background: var(--red); }

    .igg-backdrop {
      position: fixed; inset: 0; background: var(--backdrop); backdrop-filter: blur(4px);
      animation: igg-fade 0.18s ease-out;
    }

    /* Main Panel */
    .igg-panel {
      position: fixed;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      border: 1px solid var(--border);
      box-shadow: var(--shadow);
      overflow: hidden;
      animation: igg-in 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .igg-panel.is-drawer {
      top: 14px; right: 14px; bottom: 14px;
      width: 468px; max-width: calc(100vw - 24px); border-radius: 16px;
    }
    .igg-panel.is-wide {
      top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 840px; max-width: calc(100vw - 28px); height: min(88vh, 800px);
      border-radius: 18px;
      animation: igg-pop-center 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    @keyframes igg-in {
      from { opacity: 0; transform: translateY(10px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes igg-pop-center {
      from { opacity: 0; transform: translate(-50%, -48%) scale(0.975); }
      to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    }
    @keyframes igg-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes igg-pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.85); }
    }

    /* Header */
    .igg-header {
      flex-shrink: 0;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 13px 14px 13px 16px;
      background: var(--bg-elev);
      border-bottom: 1px solid var(--border);
    }
    .igg-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .igg-logo {
      width: 31px; height: 31px; border-radius: 9px; background: var(--gradient);
      display: grid; place-items: center; color: #fff; flex-shrink: 0;
      box-shadow: 0 4px 14px rgba(150, 47, 191, 0.36);
    }
    .igg-brand-text { min-width: 0; }
    .igg-brand-row { display: flex; align-items: center; gap: 7px; }
    .igg-brand-text strong { font-size: 14px; font-weight: 700; letter-spacing: -0.015em; }
    .igg-brand-sub {
      display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .igg-signature {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: var(--muted);
      opacity: 0.65;
      padding: 0 5px;
      border-radius: 4px;
      background: var(--bg-soft);
      flex-shrink: 0;
    }

    .igg-safety-pill {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
      background: var(--green-soft); color: var(--green); white-space: nowrap;
    }
    .igg-safety-pill.is-wait { background: var(--amber-soft); color: var(--amber); }
    .igg-safety-pill.is-blocked { background: var(--red-soft); color: var(--red); }
    .igg-safety-pill.is-hybrid { background: var(--blue-soft); color: var(--blue); }
    .igg-safety-pill.is-readonly { background: var(--accent-soft); color: var(--accent); }
    .igg-safety-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

    /* Target Account Switcher (v2.0) */
    .igg-target-bar {
      flex-shrink: 0;
      padding: 10px 14px;
      background: var(--bg-elev);
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .igg-mode-switch {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 3px;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .igg-mode-btn {
      border: none;
      border-radius: 7px;
      padding: 6px 8px;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
      transition: all 0.14s;
    }
    .igg-mode-btn:hover { color: var(--text); }
    .igg-mode-btn.is-active {
      background: var(--bg-soft);
      color: var(--text);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
    }
    .igg-target-input-row {
      display: flex;
      gap: 6px;
    }
    .igg-target-input {
      flex: 1;
      height: 34px;
      padding: 0 11px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 12.5px;
    }
    .igg-target-input:focus { border-color: var(--accent); outline: none; }
    .igg-detected-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 9px;
      background: var(--accent-soft);
      border: 1px solid var(--accent-border);
      font-size: 12px;
    }
    .igg-detected-banner strong { color: var(--text); font-weight: 600; }
    .igg-target-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .igg-target-card-left {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .igg-target-card-meta { min-width: 0; }
    .igg-target-card-meta strong {
      display: block;
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .igg-target-card-meta span {
      display: block;
      font-size: 11px;
      color: var(--muted);
    }

    .igg-header-actions { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }
    .igg-icon-btn {
      width: 30px; height: 30px; display: inline-grid; place-items: center;
      border: 1px solid transparent; border-radius: 8px; background: transparent;
      color: var(--muted); font-size: 11px; font-weight: 700;
      transition: background 0.14s, color 0.14s;
    }
    .igg-icon-btn:hover { background: var(--bg-soft); color: var(--text); }

    .igg-body {
      flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden;
    }

    /* Buttons */
    .igg-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      border: 1px solid var(--border); background: var(--bg-elev); color: var(--text);
      padding: 8px 14px; border-radius: 10px; font-size: 12.5px; font-weight: 600;
      transition: background 0.14s, border-color 0.14s, transform 0.06s, opacity 0.14s;
      white-space: nowrap;
    }
    .igg-btn:hover:not(:disabled) { background: var(--bg-soft); border-color: var(--border-strong); }
    .igg-btn:active:not(:disabled) { transform: scale(0.98); }
    .igg-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .igg-btn-primary {
      background: var(--gradient); border-color: transparent; color: #fff;
      box-shadow: 0 6px 20px rgba(150, 47, 191, 0.32);
    }
    .igg-btn-primary:hover:not(:disabled) { background: var(--gradient); opacity: 0.93; border-color: transparent; }
    .igg-btn-danger { background: var(--red); border-color: var(--red); color: #fff; }
    .igg-btn-danger:hover:not(:disabled) { background: var(--red-dark); border-color: var(--red-dark); }
    .igg-btn-ghost { background: transparent; border-color: transparent; color: var(--muted); }
    .igg-btn-ghost:hover:not(:disabled) { background: var(--bg-soft); color: var(--text); border-color: transparent; }
    .igg-btn-sm { padding: 6px 10px; font-size: 12px; border-radius: 8px; }
    .igg-btn-xs { padding: 4px 8px; font-size: 11.5px; border-radius: 7px; }
    .igg-btn-lg { padding: 11px 20px; font-size: 13.5px; border-radius: 11px; }

    /* Welcome / Empty Setup */
    .igg-hero {
      flex: 1 1 auto; overflow-y: auto; padding: 26px 22px;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; gap: 12px;
    }
    .igg-hero-icon {
      width: 68px; height: 68px; border-radius: 22px;
      background: var(--accent-soft); border: 1px solid var(--accent-border);
      color: var(--accent); display: grid; place-items: center; margin-bottom: 4px;
    }
    .igg-hero-icon.is-error {
      background: var(--red-soft); border-color: rgba(239, 68, 68, 0.35); color: var(--red);
    }
    .igg-hero h2 { margin: 0; font-size: 19px; font-weight: 700; letter-spacing: -0.02em; }
    .igg-hero p { margin: 0; color: var(--muted); font-size: 13px; max-width: 400px; line-height: 1.55; }
    .igg-hero-actions {
      width: 100%; max-width: 340px; display: flex; flex-direction: column; gap: 9px; margin-top: 8px;
    }

    /* Post Picker Workspace */
    .igg-picker-wrap {
      flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden;
    }
    .igg-picker-top {
      flex-shrink: 0; padding: 12px 14px 8px; display: flex; flex-direction: column; gap: 8px;
      border-bottom: 1px solid var(--border); background: var(--bg-elev);
    }
    .igg-picker-head {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .igg-picker-head h3 { margin: 0; font-size: 14px; font-weight: 700; }
    .igg-quick-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

    .igg-post-scroll {
      flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px 14px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .igg-post-grid {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px;
    }
    .igg-panel.is-wide .igg-post-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 11px;
    }
    .igg-post-card {
      position: relative; aspect-ratio: 1 / 1; border-radius: 12px; overflow: hidden;
      border: 2px solid var(--border); background: var(--bg-soft); cursor: pointer;
      transition: transform 0.12s ease, border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .igg-post-card:hover { transform: translateY(-2px); border-color: var(--border-strong); }
    .igg-post-card.is-selected {
      border-color: var(--accent);
      box-shadow: 0 0 0 2px var(--accent-soft);
    }
    .igg-post-img {
      width: 100%; height: 100%; object-fit: cover; display: block;
    }
    .igg-post-placeholder {
      width: 100%; height: 100%; display: grid; place-items: center; color: var(--muted); font-size: 11px;
    }
    .igg-post-top-badges {
      position: absolute; top: 6px; left: 6px; right: 6px;
      display: flex; align-items: flex-start; justify-content: space-between; gap: 4px;
      pointer-events: none;
    }
    .igg-post-badge {
      padding: 2px 6px; border-radius: 6px; font-size: 9.5px; font-weight: 700;
      background: rgba(12, 13, 20, 0.78); color: #fff; backdrop-filter: blur(4px);
    }
    .igg-post-badge.is-pin { background: rgba(245, 158, 11, 0.88); color: #111; }
    .igg-post-check {
      width: 22px; height: 22px; border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.85); background: rgba(12, 13, 20, 0.55);
      display: grid; place-items: center; color: #fff; flex-shrink: 0;
    }
    .igg-post-card.is-selected .igg-post-check {
      background: var(--gradient); border-color: #fff;
    }
    .igg-post-overlay {
      position: absolute; left: 0; right: 0; bottom: 0;
      padding: 18px 7px 6px;
      background: linear-gradient(180deg, transparent, rgba(0, 0, 0, 0.84));
      color: #fff; font-size: 10.5px; font-weight: 600;
      display: flex; align-items: center; justify-content: space-between; gap: 4px;
    }
    .igg-post-metrics { display: flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; }

    /* Options Box inside Setup */
    .igg-options-box {
      display: flex; flex-direction: column; gap: 9px;
      padding: 11px 12px; border-radius: 12px;
      background: var(--bg-elev); border: 1px solid var(--border);
    }
    .igg-toggle-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer;
    }
    .igg-toggle-text strong { display: block; font-size: 12.5px; font-weight: 600; }
    .igg-toggle-text span { display: block; font-size: 11px; color: var(--muted); }
    .igg-switch {
      width: 38px; height: 22px; border-radius: 999px; background: var(--bg-soft);
      border: 1px solid var(--border-strong); position: relative; flex-shrink: 0;
      transition: background 0.16s, border-color 0.16s;
    }
    .igg-switch::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
      border-radius: 50%; background: var(--muted); transition: transform 0.16s, background 0.16s;
    }
    .igg-switch.is-on { background: var(--accent-soft); border-color: var(--accent); }
    .igg-switch.is-on::after { transform: translateX(16px); background: var(--accent); }

    .igg-hybrid-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding-top: 8px; border-top: 1px solid var(--border); flex-wrap: wrap;
    }
    .igg-hybrid-info { min-width: 0; flex: 1; }
    .igg-hybrid-info strong { display: block; font-size: 12px; font-weight: 600; }
    .igg-hybrid-info span { display: block; font-size: 11px; color: var(--muted); }

    /* Notices */
    .igg-notice {
      margin: 10px 14px 0; padding: 10px 12px; border-radius: 11px;
      border: 1px solid rgba(245, 158, 11, 0.38); background: var(--amber-soft);
      font-size: 12px; display: flex; flex-direction: column; gap: 5px;
    }
    .igg-notice.is-info { border-color: rgba(56, 189, 248, 0.36); background: var(--blue-soft); }
    .igg-notice.is-danger { border-color: rgba(239, 68, 68, 0.40); background: var(--red-soft); }
    .igg-notice strong { font-weight: 600; color: var(--text); }
    .igg-notice p { margin: 0; color: var(--muted); line-height: 1.45; }
    .igg-notice-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
    .igg-detail-code {
      font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--muted); word-break: break-word; user-select: all;
      padding: 6px 8px; border-radius: 7px; background: var(--bg-elev);
      border: 1px solid var(--border); max-width: 390px;
    }

    /* 3-Step Pipeline Progress */
    .igg-progress-wrap {
      flex-shrink: 0; padding: 16px; display: flex; flex-direction: column; gap: 12px;
      background: var(--bg-elev); border-bottom: 1px solid var(--border);
    }
    .igg-stepper-3 {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px;
    }
    .igg-step {
      display: flex; align-items: center; gap: 7px; padding: 7px 9px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--bg); font-size: 11.5px; color: var(--muted);
    }
    .igg-step.is-active {
      border-color: var(--accent-border); background: var(--accent-soft); color: var(--text); font-weight: 600;
    }
    .igg-step.is-done {
      border-color: rgba(34, 197, 94, 0.35); background: var(--green-soft); color: var(--green); font-weight: 600;
    }
    .igg-step.is-skipped { opacity: 0.45; }
    .igg-step-num {
      width: 19px; height: 19px; border-radius: 50%; background: var(--bg-soft);
      display: grid; place-items: center; font-size: 10.5px; font-weight: 700; flex-shrink: 0;
    }
    .igg-step.is-active .igg-step-num { background: var(--accent); color: #fff; }
    .igg-step.is-done .igg-step-num { background: var(--green); color: #fff; }

    .igg-progress-head h3 { margin: 0; font-size: 14.5px; font-weight: 700; }
    .igg-progress-head p { margin: 3px 0 0; font-size: 12px; color: var(--muted); min-height: 1em; }
    .igg-bar { height: 8px; border-radius: 999px; background: var(--bg-soft); overflow: hidden; }
    .igg-bar > span {
      display: block; height: 100%; background: var(--gradient); border-radius: 999px; transition: width 0.3s ease;
    }
    .igg-bar.is-indeterminate > span {
      width: 32% !important; animation: igg-slide 1.5s ease-in-out infinite;
    }
    @keyframes igg-slide {
      from { transform: translateX(-110%); }
      to { transform: translateX(350%); }
    }
    .igg-progress-meta {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 12px; font-variant-numeric: tabular-nums;
    }
    .igg-countdown { font-weight: 600; color: var(--amber); }
    .igg-scan-subbox {
      margin: 14px; padding: 14px; border-radius: 12px;
      background: var(--bg-elev); border: 1px solid var(--border);
      text-align: center; font-size: 13px; color: var(--muted);
    }
    .igg-scan-subbox strong { color: var(--text); }

    /* KPI Strip */
    .igg-kpis {
      flex-shrink: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
      padding: 12px 14px 10px;
    }
    .igg-kpi {
      background: var(--bg-elev); border: 1px solid var(--border); border-radius: 11px;
      padding: 9px 10px; display: flex; flex-direction: column; gap: 2px; min-width: 0;
    }
    .igg-kpi-label {
      font-size: 10.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .igg-kpi-val {
      font-size: 16.5px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: -0.02em;
      display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap;
    }
    .igg-kpi-val.is-ghost { color: var(--accent-2); }
    .igg-kpi-val.is-low { color: var(--amber); }
    .igg-kpi-val.is-active { color: var(--green); }
    .igg-kpi-sub { font-size: 10.5px; font-weight: 600; color: var(--muted); }
    .igg-kpi-badge {
      font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 999px;
      background: var(--accent-soft); color: var(--accent);
    }

    /* Tabs */
    .igg-tabs {
      flex-shrink: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
      margin: 0 14px; padding: 4px; background: var(--bg-elev);
      border: 1px solid var(--border); border-radius: 11px;
    }
    .igg-tab {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      padding: 7px 4px; border: none; border-radius: 8px; background: transparent;
      color: var(--muted); font-size: 11.5px; font-weight: 600; transition: all 0.14s; white-space: nowrap;
    }
    .igg-tab:hover { color: var(--text); }
    .igg-tab.is-active {
      background: var(--bg-soft); color: var(--text); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
    }
    .igg-tab-count {
      font-size: 10.5px; padding: 1px 5px; border-radius: 999px; background: var(--bg-hover);
      font-variant-numeric: tabular-nums;
    }
    .igg-tab.is-active .igg-tab-count { background: var(--accent-soft); color: var(--accent); }

    /* Controls */
    .igg-controls {
      flex-shrink: 0; padding: 10px 14px 8px; display: flex; flex-direction: column; gap: 8px;
    }
    .igg-search-bar { display: flex; gap: 8px; }
    .igg-search-wrap { flex: 1; position: relative; display: flex; align-items: center; }
    .igg-search-icon {
      position: absolute; left: 11px; color: var(--muted); pointer-events: none; display: grid; place-items: center;
    }
    .igg-search {
      width: 100%; height: 36px; padding: 0 10px 0 34px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--bg-elev); color: var(--text); font-size: 12.5px;
    }
    .igg-search:focus { border-color: var(--accent); outline: none; }
    .igg-select {
      height: 36px; padding: 0 10px; border-radius: 10px; border: 1px solid var(--border);
      background: var(--bg-elev); color: var(--text); font-size: 12px; font-weight: 500; cursor: pointer;
    }
    .igg-select:focus { border-color: var(--accent); outline: none; }

    .igg-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .igg-chip {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px;
      border: 1px solid var(--border); background: transparent; color: var(--muted);
      font-size: 11.5px; font-weight: 500; transition: all 0.14s;
    }
    .igg-chip:hover { border-color: var(--border-strong); color: var(--text); }
    .igg-chip.is-on {
      background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent); font-weight: 600;
    }
    .igg-chip.is-protect {
      border-color: rgba(34, 197, 94, 0.35); color: var(--green);
    }
    .igg-chip.is-protect.is-on {
      background: var(--green-soft); border-color: rgba(34, 197, 94, 0.55); color: var(--green); font-weight: 600;
    }

    .igg-quota-pill {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 600;
      background: var(--green-soft); color: var(--green); font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .igg-quota-pill.is-warn { background: var(--amber-soft); color: var(--amber); }
    .igg-quota-pill.is-over { background: var(--red-soft); color: var(--red); }

    .igg-cal-strip {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
      padding-top: 8px; border-top: 1px solid var(--border);
    }
    .igg-cal-badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
      background: var(--bg-soft); color: var(--muted);
    }
    .igg-cal-badge.is-ready { background: var(--green-soft); color: var(--green); }
    .igg-cal-badge.is-needed { background: var(--amber-soft); color: var(--amber); }

    .igg-batch-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 0 14px 8px; flex-wrap: wrap;
    }
    .igg-batch-left { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }

    .igg-dropdown { position: relative; }
    .igg-menu {
      position: absolute; right: 0; top: calc(100% + 5px); min-width: 178px;
      background: var(--bg-elev); border: 1px solid var(--border-strong); border-radius: 11px;
      padding: 5px; box-shadow: var(--shadow); z-index: 25; display: flex; flex-direction: column; gap: 2px;
    }
    .igg-menu button {
      width: 100%; text-align: left; padding: 7px 10px; border: none; border-radius: 7px;
      background: transparent; color: var(--text); font-size: 12px; font-weight: 500;
    }
    .igg-menu button:hover { background: var(--bg-soft); }

    /* List & User Cards */
    .igg-list {
      flex: 1 1 auto; min-height: 120px; overflow-y: auto; overscroll-behavior: contain;
      border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
      padding: 6px 10px; display: flex; flex-direction: column; gap: 4px;
    }
    .igg-panel.is-wide .igg-list {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-content: start;
      gap: 8px; padding: 10px 14px;
    }
    .igg-list-empty {
      grid-column: 1 / -1; padding: 40px 20px; text-align: center; color: var(--muted); font-size: 13px;
    }

    .igg-row {
      display: grid; grid-template-columns: 18px 38px minmax(0, 1fr) auto;
      align-items: center; gap: 10px; padding: 8px 10px; border-radius: 11px;
      border: 1px solid transparent; cursor: pointer; transition: background 0.12s, border-color 0.12s;
    }
    .igg-row.is-no-check { grid-template-columns: 38px minmax(0, 1fr) auto; cursor: default; }
    .igg-panel.is-wide .igg-row { background: var(--bg-elev); border-color: var(--border); }
    .igg-row:hover { background: var(--bg-hover); }
    .igg-row.is-selected { background: var(--accent-soft); border-color: var(--accent-border); }
    .igg-row-check { width: 16px; height: 16px; accent-color: var(--accent); cursor: pointer; margin: 0; }

    .igg-avatar-wrap {
      position: relative; width: 38px; height: 38px; border-radius: 50%; overflow: hidden;
      flex-shrink: 0; display: grid; place-items: center; font-weight: 700; font-size: 14px; color: #fff;
    }
    .igg-avatar-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

    .igg-row-info { min-width: 0; }
    .igg-row-top { display: flex; align-items: center; gap: 5px; min-width: 0; }
    .igg-username {
      font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .igg-username:hover { color: var(--accent); text-decoration: underline; }
    .igg-row-meta {
      display: flex; align-items: center; gap: 6px; margin-top: 2px; min-width: 0;
    }
    .igg-fullname {
      font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    .igg-score {
      display: inline-flex; align-items: center; gap: 4px; padding: 1px 6px; border-radius: 999px;
      font-size: 10px; font-weight: 700; flex-shrink: 0; font-variant-numeric: tabular-nums;
    }
    .igg-score.is-ghost { background: var(--red-soft); color: var(--accent-2); }
    .igg-score.is-low { background: var(--amber-soft); color: var(--amber); }
    .igg-score.is-active { background: var(--green-soft); color: var(--green); }

    .igg-tag {
      display: inline-flex; align-items: center; gap: 3px; padding: 1px 6px; border-radius: 999px;
      font-size: 10px; font-weight: 700; flex-shrink: 0; background: var(--bg-soft); color: var(--muted);
    }
    .igg-tag.is-verified { background: var(--blue-soft); color: var(--blue); }
    .igg-tag.is-new { background: var(--accent-soft); color: var(--accent); }
    .igg-tag.is-green { background: var(--green-soft); color: var(--green); }
    .igg-tag.is-red { background: var(--red-soft); color: var(--red); }

    .igg-row-actions { display: flex; align-items: center; gap: 3px; }
    .igg-row-btn {
      height: 28px; padding: 0 8px; border-radius: 7px; border: 1px solid transparent;
      background: transparent; color: var(--muted); font-size: 11px; font-weight: 600;
      display: inline-flex; align-items: center; justify-content: center; gap: 4px;
    }
    .igg-row-btn:hover { background: var(--bg-soft); color: var(--text); }

    /* Sticky Action Bar */
    .igg-actionbar {
      flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 11px 14px; background: var(--bg-elev); border-top: 1px solid var(--border);
    }
    .igg-actionbar-left, .igg-actionbar-right { display: flex; align-items: center; gap: 8px; }
    .igg-muted { color: var(--muted); font-size: 12px; }

    /* Activity Log */
    .igg-log-section {
      flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; padding: 12px 14px; gap: 8px;
    }
    .igg-log-title {
      font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted);
    }
    .igg-log-list { flex: 1 1 auto; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
    .igg-log-item {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 8px 11px; border-radius: 10px; background: var(--bg-elev); border: 1px solid var(--border);
      font-size: 12.5px;
    }
    .igg-log-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .igg-log-reason {
      font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; max-width: 220px;
    }

    /* Modals */
    .igg-modal-overlay {
      position: fixed; inset: 0; background: var(--backdrop); backdrop-filter: blur(4px);
      display: grid; place-items: center; padding: 18px; z-index: 60; animation: igg-fade 0.15s ease-out;
    }
    .igg-modal {
      width: 100%; max-width: 460px; background: var(--bg-elev); border: 1px solid var(--border-strong);
      border-radius: 16px; padding: 20px; box-shadow: var(--shadow);
      display: flex; flex-direction: column; gap: 12px; max-height: 88vh; overflow-y: auto;
    }
    .igg-modal h3 { margin: 0; font-size: 16.5px; font-weight: 700; }
    .igg-modal p { margin: 0; font-size: 12.5px; color: var(--muted); line-height: 1.5; }
    .igg-modal-actions {
      display: flex; justify-content: flex-end; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap;
    }
    .igg-modal-actions .is-push-left { margin-right: auto; }

    .igg-preset-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .igg-preset-btn {
      padding: 8px 6px; border-radius: 9px; border: 1px solid var(--border);
      background: var(--bg); color: var(--muted); font-size: 11.5px; font-weight: 600; text-align: center;
    }
    .igg-preset-btn.is-active {
      border-color: var(--accent-border); background: var(--accent-soft); color: var(--accent);
    }
    .igg-form { display: grid; gap: 8px; }
    .igg-field {
      display: grid; grid-template-columns: 1fr 115px; align-items: center; gap: 10px;
      font-size: 12px; color: var(--muted);
    }
    .igg-field input {
      height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border);
      background: var(--bg); color: var(--text); font-variant-numeric: tabular-nums;
    }
    .igg-field input:focus { border-color: var(--accent); outline: none; }
    .igg-textarea {
      width: 100%; padding: 10px 12px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--bg); color: var(--text);
      font: 12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; resize: vertical;
    }
    .igg-textarea:focus { border-color: var(--accent); outline: none; }

    /* Toast */
    .igg-toast {
      position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
      padding: 10px 18px; border-radius: 999px; background: var(--bg-elev);
      border: 1px solid var(--border-strong); color: var(--text); font-size: 12.5px; font-weight: 600;
      box-shadow: var(--shadow); z-index: 100; pointer-events: none; animation: igg-in 0.18s ease-out;
    }

    @media (max-width: 640px) {
      .igg-panel.is-drawer, .igg-panel.is-wide {
        top: 8px; right: 8px; bottom: 8px; left: 8px;
        width: auto; height: auto; transform: none; border-radius: 14px;
      }
      .igg-panel.is-wide .igg-list { grid-template-columns: 1fr; }
      .igg-kpis { grid-template-columns: repeat(2, 1fr); }
      .igg-post-grid, .igg-panel.is-wide .igg-post-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `;
})();
