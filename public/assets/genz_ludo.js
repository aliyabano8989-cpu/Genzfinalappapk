(function () {
  "use strict";

  const PALETTE = {
    blue:   { key: "blue",   label: "Blue",   hex: "#1D70F5", dark: "#0D3D9B", light: "#93C5FD", yard: "#1565D8", ring: "#0A2D74" },
    red:    { key: "red",    label: "Red",    hex: "#E52B2B", dark: "#991111", light: "#FCA5A5", yard: "#D92323", ring: "#7C0B0B" },
    green:  { key: "green",  label: "Green",  hex: "#16A34A", dark: "#0D6A2E", light: "#86EFAC", yard: "#139A44", ring: "#094A20" },
    yellow: { key: "yellow", label: "Yellow", hex: "#F2C200", dark: "#A87B00", light: "#FEF08A", yard: "#E6B800", ring: "#785700" },
    purple: { key: "purple", label: "Purple", hex: "#8B5CF6", dark: "#5B21B6", light: "#DDD6FE", yard: "#7C3AED", ring: "#3B0764" },
    orange: { key: "orange", label: "Orange", hex: "#F97316", dark: "#B44507", light: "#FED7AA", yard: "#EA580C", ring: "#7C2D12" }
  };

  // Classic 4-Quadrant (15x15) clockwise 52-cell outer loop
  const OUTER_4P = [
    [6,13],[6,12],[6,11],[6,10],[6,9],
    [5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
    [0,7],[0,6],
    [1,6],[2,6],[3,6],[4,6],[5,6],
    [6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
    [7,0],[8,0],
    [8,1],[8,2],[8,3],[8,4],[8,5],
    [9,6],[10,6],[11,6],[12,6],[13,6],[14,6],
    [14,7],[14,8],
    [13,8],[12,8],[11,8],[10,8],[9,8],
    [8,9],[8,10],[8,11],[8,12],[8,13],[8,14],
    [7,14],[6,14]
  ];
  const SAFE_4P = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const STAR_4P = new Set([8, 21, 34, 47]);

  // 4-arm seat mapping (BL=0, TL=1, TR=2, BR=3)
  const ARM_4P_HOME = [
    [[7,13],[7,12],[7,11],[7,10],[7,9]],
    [[1,7],[2,7],[3,7],[4,7],[5,7]],
    [[7,1],[7,2],[7,3],[7,4],[7,5]],
    [[13,7],[12,7],[11,7],[10,7],[9,7]]
  ];
  const ARM_4P_YARD_BOX = [
    { x: 0, y: 9 }, // BL
    { x: 0, y: 0 }, // TL
    { x: 9, y: 0 }, // TR
    { x: 9, y: 9 }  // BR
  ];
  const ARM_4P_YARDS = [
    [[1.9,10.9],[4.1,10.9],[1.9,13.1],[4.1,13.1]],
    [[1.9,1.9],[4.1,1.9],[1.9,4.1],[4.1,4.1]],
    [[10.9,1.9],[13.1,1.9],[10.9,4.1],[13.1,4.1]],
    [[10.9,10.9],[13.1,10.9],[10.9,13.1],[13.1,13.1]]
  ];
  const ARM_4P_START = [0, 13, 26, 39];
  const ARM_4P_COLORS = ["blue", "red", "green", "yellow"];

  // Synthesized authentic board-game sound effects (respects global mute)
  let sfxCtx = null;
  function getSfxCtx() {
    try {
      if (!sfxCtx) sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (sfxCtx && sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
    } catch (e) {}
    return sfxCtx;
  }

  function isMuted() {
    try {
      if (window.__genzAppState && window.__genzAppState.muted) return true;
      const raw = localStorage.getItem("genzgame_arcade_portal_v2");
      if (raw) {
        const parsed = JSON.parse(raw);
        return Boolean(parsed && parsed.muted);
      }
    } catch (e) {}
    return false;
  }

  function playTone(freq, dur, type, vol, slideTo) {
    if (isMuted()) return;
    const ac = getSfxCtx();
    if (!ac) return;
    try {
      const t = ac.currentTime;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) {}
  }

  function sfxDiceRoll() {
    if (isMuted()) return;
    for (let i = 0; i < 6; i++) {
      setTimeout(() => playTone(260 + Math.random() * 240, 0.04, "square", 0.035, 140), i * 52);
    }
  }
  function sfxStep() { playTone(520, 0.065, "sine", 0.07, 680); }
  function sfxCapture() {
    playTone(320, 0.14, "sawtooth", 0.07, 90);
    setTimeout(() => playTone(620, 0.16, "triangle", 0.06, 860), 90);
  }
  function sfxHome() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.16, "triangle", 0.07), i * 75));
  }
  function sfxWin() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.22, "triangle", 0.085), i * 105));
  }
  function sfxClick() { playTone(460, 0.05, "triangle", 0.05, 580); }

  function injectStyles() {
    if (document.getElementById("genzLudoStyles")) return;
    const style = document.createElement("style");
    style.id = "genzLudoStyles";
    style.textContent = `
      .gl-root {
        position: absolute;
        inset: 0;
        z-index: 45;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: 'Plus Jakarta Sans', 'Trebuchet MS', sans-serif;
        color: #FFFFFF;
        user-select: none;
        -webkit-user-select: none;
        background-color: #104293;
        background-image:
          radial-gradient(circle at 50% 25%, rgba(56, 134, 240, 0.38), rgba(7, 34, 82, 0.92)),
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg transform='rotate(-22 60 60)' fill='none' stroke='%2360A5FA' stroke-opacity='0.14' stroke-width='2'%3E%3Crect x='14' y='14' width='40' height='40' rx='6'/%3E%3Ccircle cx='26' cy='26' r='3' fill='%2360A5FA' fill-opacity='0.14'/%3E%3Ccircle cx='42' cy='26' r='3' fill='%2360A5FA' fill-opacity='0.14'/%3E%3Ccircle cx='26' cy='42' r='3' fill='%2360A5FA' fill-opacity='0.14'/%3E%3Ccircle cx='42' cy='42' r='3' fill='%2360A5FA' fill-opacity='0.14'/%3E%3Crect x='66' y='66' width='40' height='40' rx='6'/%3E%3Cpath d='M86 76l2.4 5 5.4.7-3.9 3.8.9 5.5-4.8-2.6-4.8 2.6.9-5.5-3.9-3.8 5.4-.7z' fill='%2360A5FA' fill-opacity='0.12'/%3E%3Cpath d='M22 86h28M36 72v28'/%3E%3C/g%3E%3C/svg%3E");
      }
      .gl-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px 6px;
        flex-shrink: 0;
        z-index: 4;
      }
      .gl-icon-btn {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 2px solid #F3C447;
        background: linear-gradient(180deg, #1E5EC2, #0C3680);
        color: #FEF08A;
        font-weight: 800;
        font-size: 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
      }
      .gl-icon-btn:active { transform: scale(0.94); }
      .gl-logo-mini {
        font-weight: 900;
        font-size: 0.96rem;
        letter-spacing: 0.08em;
        color: #FEF08A;
        text-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .gl-lobby {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 4px 14px 20px;
        gap: 14px;
      }
      .gl-hero-logo {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-top: 2px;
      }
      .gl-crown-title {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        position: relative;
        padding-top: 22px;
      }
      .gl-crown-svg {
        position: absolute;
        top: -6px;
        left: -10px;
        transform: rotate(-18deg);
        filter: drop-shadow(0 3px 6px rgba(0,0,0,0.45));
      }
      .gl-letter-ball {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: radial-gradient(circle at 30% 25%, #FFFFFF, #DCE5F2);
        border: 2.5px solid #F3C447;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 900;
        font-size: 1.35rem;
        box-shadow: 0 4px 10px rgba(0,0,0,0.38);
      }
      .gl-ludo-word {
        font-size: 1.55rem;
        font-weight: 900;
        letter-spacing: 0.14em;
        color: #FDE047;
        text-shadow: 0 3px 0 #78350F, 0 5px 14px rgba(0,0,0,0.48);
        margin-top: 2px;
      }
      .gl-mode-grid {
        width: 100%;
        max-width: 360px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .gl-mode-card {
        border: 2.5px solid #F3C447;
        border-radius: 16px;
        background: linear-gradient(180deg, #1E63C4 0%, #0A3175 100%);
        padding: 18px 10px 14px;
        color: #FFFFFF;
        text-align: center;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        box-shadow: 0 6px 0 #072357, 0 10px 22px rgba(0,0,0,0.38);
        transition: transform 0.12s ease;
      }
      .gl-mode-card:active { transform: translateY(2px); }
      .gl-mode-card .gl-mode-label {
        font-weight: 900;
        font-size: 0.92rem;
        letter-spacing: 0.04em;
        color: #FEF08A;
      }
      .gl-mode-card .gl-mode-sub {
        font-size: 0.72rem;
        color: #DBEAFE;
        font-weight: 600;
      }
      .gl-panel {
        width: 100%;
        max-width: 370px;
        background: linear-gradient(180deg, rgba(16, 63, 143, 0.95), rgba(8, 36, 92, 0.98));
        border: 2px solid #F3C447;
        border-radius: 18px;
        padding: 14px 14px 16px;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
      }
      .gl-section-title {
        text-align: center;
        font-weight: 900;
        font-size: 0.94rem;
        letter-spacing: 0.08em;
        color: #FDE047;
        margin: 0 0 10px;
        text-shadow: 0 2px 4px rgba(0,0,0,0.45);
      }
      .gl-token-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-bottom: 14px;
      }
      .gl-token-opt {
        border: 2px solid rgba(255,255,255,0.22);
        border-radius: 12px;
        background: rgba(8, 34, 82, 0.75);
        padding: 9px 6px;
        color: #E2E8F0;
        font-size: 0.74rem;
        font-weight: 800;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        cursor: pointer;
      }
      .gl-token-opt.active {
        border-color: #FDE047;
        background: rgba(29, 99, 204, 0.9);
        color: #FEF08A;
        box-shadow: 0 0 0 2px rgba(243, 196, 71, 0.35);
      }
      .gl-style-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
        margin-bottom: 14px;
      }
      .gl-style-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        padding: 11px 14px;
        border-radius: 14px;
        border: 2px solid rgba(255,255,255,0.25);
        background: linear-gradient(180deg, #1754B3, #0D3A85);
        color: #FFFFFF;
        cursor: pointer;
        text-align: left;
      }
      .gl-style-btn.active {
        border-color: #FDE047;
        background: linear-gradient(180deg, #2563EB, #1449A8);
        box-shadow: 0 0 14px rgba(253, 224, 71, 0.28);
      }
      .gl-style-btn.quick.active {
        background: linear-gradient(180deg, #22C55E, #15803D);
        border-color: #FDE047;
      }
      .gl-radio-dot {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2.5px solid #F3C447;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 900;
        font-size: 13px;
        color: #111318;
        flex-shrink: 0;
        background: rgba(0,0,0,0.25);
      }
      .gl-style-btn.active .gl-radio-dot { background: #FDE047; }
      .gl-count-row {
        display: flex;
        justify-content: center;
        gap: 7px;
        margin: 10px 0 14px;
        flex-wrap: wrap;
      }
      .gl-count-pill {
        min-width: 48px;
        padding: 8px 10px;
        border-radius: 999px;
        border: 2px solid rgba(243, 196, 71, 0.5);
        background: #0C3273;
        color: #FEF9C3;
        font-weight: 900;
        font-size: 0.84rem;
        cursor: pointer;
      }
      .gl-count-pill.active {
        background: linear-gradient(180deg, #FDE047, #D9A01E);
        border-color: #FFFBEB;
        color: #111827;
        box-shadow: 0 0 12px rgba(253, 224, 71, 0.45);
      }
      .gl-color-preset-row {
        display: flex;
        gap: 8px;
        margin-bottom: 10px;
      }
      .gl-preset-btn {
        flex: 1;
        padding: 8px 8px;
        border-radius: 12px;
        border: 2px solid rgba(255,255,255,0.22);
        background: rgba(10, 40, 96, 0.8);
        color: #FFFFFF;
        font-size: 0.74rem;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .gl-preset-btn.active {
        border-color: #4ADE80;
        background: rgba(29, 100, 210, 0.9);
      }
      .gl-player-list {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-bottom: 12px;
      }
      .gl-player-row {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(6, 26, 68, 0.65);
        border: 1.5px solid rgba(255,255,255,0.16);
        border-radius: 11px;
        padding: 6px 8px;
      }
      .gl-color-swatch {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid #FFFFFF;
        flex-shrink: 0;
        cursor: pointer;
      }
      .gl-name-input {
        flex: 1;
        min-width: 0;
        background: #FFFFFF;
        color: #111827;
        border: 1.5px solid #CBD5E1;
        border-radius: 8px;
        padding: 6px 8px;
        font-size: 0.82rem;
        font-weight: 700;
        outline: none;
      }
      .gl-bot-toggle {
        padding: 5px 8px;
        border-radius: 8px;
        border: 1.5px solid rgba(243, 196, 71, 0.5);
        background: #13449B;
        color: #FEF08A;
        font-size: 0.68rem;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
      }
      .gl-bot-toggle.is-bot {
        background: #334155;
        color: #E2E8F0;
        border-color: rgba(255,255,255,0.28);
      }
      .gl-cta-btn {
        width: 100%;
        padding: 12px 14px;
        border-radius: 14px;
        border: 2.5px solid #FDE047;
        background: linear-gradient(180deg, #1E6BE0 0%, #0D3C91 100%);
        color: #FFFFFF;
        font-weight: 900;
        font-size: 0.96rem;
        letter-spacing: 0.05em;
        cursor: pointer;
        box-shadow: 0 5px 0 #072255, 0 8px 18px rgba(0,0,0,0.35);
      }
      .gl-cta-btn.gold {
        background: linear-gradient(180deg, #FDE047 0%, #D99B16 100%);
        border-color: #FFFBEB;
        color: #111827;
        box-shadow: 0 5px 0 #854D0E, 0 8px 18px rgba(0,0,0,0.35);
      }
      .gl-cta-btn:active { transform: translateY(2px); }
      .gl-cta-stack {
        display: flex;
        flex-direction: column;
        gap: 9px;
        width: 100%;
      }
      /* Game Screen */
      .gl-play-wrap {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 4px 6px 12px;
        gap: 8px;
        min-height: 0;
        position: relative;
      }
      .gl-dice-bar {
        width: 100%;
        max-width: 440px;
        height: 84px;
        min-height: 84px;
        max-height: 84px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-shrink: 0;
        flex-wrap: nowrap;
        box-sizing: border-box;
        overflow: visible;
      }
      .gl-seat-card {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        height: 68px;
        min-height: 68px;
        max-height: 68px;
        box-sizing: border-box;
        border-radius: 12px;
        border: 2px solid rgba(243, 196, 71, 0.52);
        background: linear-gradient(180deg, #1754B5, #0B3478);
        min-width: 0;
        flex: 1;
        max-width: 196px;
        opacity: 0.5;
        transition: opacity 0.2s, border-color 0.2s, box-shadow 0.2s;
        position: relative;
      }
      .gl-seat-card.active {
        opacity: 1;
        border-color: #FDE047;
        box-shadow: 0 0 16px rgba(253, 224, 71, 0.55);
      }
      .gl-seat-card.finished {
        border-color: #4ADE80;
      }
      .gl-seat-card.finished:not(.active) {
        opacity: 0.5;
      }
      .gl-seat-meta {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .gl-seat-name {
        font-size: 0.7rem;
        font-weight: 800;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: #FFFFFF;
      }
      .gl-seat-sub {
        font-size: 0.62rem;
        font-weight: 700;
        color: #BFDBFE;
      }
      .gl-dice-btn {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        border: 2px solid #F3C447;
        background: linear-gradient(145deg, #FFFFFF, #DCE5F2);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
        flex-shrink: 0;
        box-shadow: 0 3px 8px rgba(0,0,0,0.4);
        position: relative;
      }
      .gl-dice-btn.rolling {
        animation: glDiceSpin 0.42s linear infinite;
      }
      .gl-dice-btn:disabled { cursor: default; }
      @keyframes glDiceSpin {
        0% { transform: rotate(0deg) scale(1); }
        25% { transform: rotate(18deg) scale(1.08); }
        50% { transform: rotate(-16deg) scale(0.96); }
        75% { transform: rotate(14deg) scale(1.05); }
        100% { transform: rotate(0deg) scale(1); }
      }
      .gl-board-frame {
        position: relative;
        width: 100%;
        max-width: 420px;
        aspect-ratio: 1 / 1;
        border-radius: 12px;
        overflow: hidden;
        border: 3px solid #F3C447;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
        background: #FFFFFF;
        flex-shrink: 0;
      }
      .gl-board-canvas {
        width: 100%;
        height: 100%;
        display: block;
        cursor: pointer;
        touch-action: manipulation;
      }
      .gl-turn-arrow {
        position: absolute;
        top: -9px;
        right: -5px;
        font-size: 13px;
        color: #FDE047;
        text-shadow: 0 1px 4px #000;
        animation: glArrowBounce 0.65s ease-in-out infinite alternate;
      }
      @keyframes glArrowBounce {
        from { transform: translateY(0); }
        to { transform: translateY(-4px); }
      }
      .gl-status-pill {
        height: 30px;
        min-height: 30px;
        max-height: 30px;
        box-sizing: border-box;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.78rem;
        font-weight: 800;
        color: #FEF9C3;
        background: rgba(8, 32, 82, 0.88);
        border: 1.5px solid rgba(243, 196, 71, 0.45);
        padding: 0 12px;
        border-radius: 999px;
        text-align: center;
        width: 92%;
        max-width: 420px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .gl-win-overlay {
        position: absolute;
        inset: 0;
        z-index: 20;
        background: rgba(5, 22, 58, 0.86);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      .gl-win-card {
        width: 100%;
        max-width: 320px;
        border-radius: 20px;
        border: 2.5px solid #FDE047;
        background: linear-gradient(180deg, #1A5AB8, #092E6D);
        padding: 22px 18px;
        text-align: center;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
      }
      .gl-rank-row {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(0,0,0,0.28);
        border-radius: 10px;
        padding: 7px 10px;
        margin-bottom: 6px;
        font-weight: 800;
        font-size: 0.85rem;
      }
    `;
    document.head.appendChild(style);
  }

  function tokenSvg(colorKey, styleKind, size) {
    const c = PALETTE[colorKey] || PALETTE.blue;
    const s = size || 28;
    if (styleKind === "disc") {
      return `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="${c.hex}" stroke="#FFFFFF" stroke-width="2.6"/><circle cx="16" cy="16" r="9" fill="${c.dark}"/><path d="M16 9l2.1 4.4 4.9.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.9-.7z" fill="#FEF08A"/></svg>`;
    }
    if (styleKind === "crown") {
      return `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="${c.hex}" stroke="#FEF08A" stroke-width="2.4"/><path d="M8 22L6.5 11l5.5 4.5L16 8l4 7.5 5.5-4.5L24 22z" fill="#FDE047" stroke="#78350F" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    }
    // Classic teardrop pin matching attached screenshots
    return `<svg width="${s}" height="${s}" viewBox="0 0 32 36"><path d="M16 33C16 33 4 21.5 4 13a12 12 0 1 1 24 0c0 8.5-12 20-12 20z" fill="#FFFFFF" stroke="${c.dark}" stroke-width="2.4"/><circle cx="16" cy="13" r="6.8" fill="${c.hex}" stroke="${c.dark}" stroke-width="1.4"/><circle cx="13.5" cy="10.5" r="2.1" fill="#FFFFFF" opacity="0.65"/></svg>`;
  }

  function diceFaceSvg(val) {
    const pips = {
      1: [[50,50]],
      2: [[28,28],[72,72]],
      3: [[28,28],[50,50],[72,72]],
      4: [[28,28],[72,28],[28,72],[72,72]],
      5: [[28,28],[72,28],[50,50],[28,72],[72,72]],
      6: [[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]
    }[val] || [[50,50]];
    const color = val === 1 ? "#DC2626" : "#111827";
    return `<svg width="34" height="34" viewBox="0 0 100 100">${pips.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="${val===1?13:10.5}" fill="${color}"/>`).join("")}</svg>`;
  }

  function drawStar(ctx, cx, cy, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke(); }
    ctx.restore();
  }

  function drawArrow(ctx, cx, cy, dirX, dirY, size, color) {
    const ang = Math.atan2(dirY, dirX);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.22);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, 0);
    ctx.lineTo(size * 0.45, 0);
    ctx.moveTo(size * 0.1, -size * 0.42);
    ctx.lineTo(size * 0.5, 0);
    ctx.lineTo(size * 0.1, size * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlossyToken(ctx, x, y, r, colorKey, styleKind, highlight, count) {
    const c = PALETTE[colorKey] || PALETTE.blue;
    ctx.save();
    ctx.translate(x, y);

    if (highlight) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = "rgba(253, 224, 71, 0.28)";
      ctx.fill();
    }

    // Drop shadow
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.52, r * 0.72, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    if (styleKind === "disc") {
      ctx.fillStyle = c.hex;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
      drawStar(ctx, 0, 0, r * 0.48, "#FEF08A", null);
    } else if (styleKind === "crown") {
      ctx.fillStyle = c.hex;
      ctx.strokeStyle = "#FEF08A";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FDE047";
      ctx.strokeStyle = "#78350F";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.38);
      ctx.lineTo(-r * 0.6, -r * 0.32);
      ctx.lineTo(-r * 0.22, 0);
      ctx.lineTo(0, -r * 0.54);
      ctx.lineTo(r * 0.22, 0);
      ctx.lineTo(r * 0.6, -r * 0.32);
      ctx.lineTo(r * 0.52, r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Classic 3D teardrop pin matching screenshots
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.arc(0, r * 0.24, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      const h = r * 1.48;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.34);
      ctx.quadraticCurveTo(-r * 1.02, -r * 0.52, -r * 0.88, -h * 0.62);
      ctx.arc(0, -h * 0.62, r * 0.88, Math.PI, 0, false);
      ctx.quadraticCurveTo(r * 1.02, -r * 0.52, 0, r * 0.34);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-r * 0.6, -h, r * 0.6, r * 0.3);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(0.55, "#F1F5F9");
      grad.addColorStop(1, "#CBD5E1");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = c.ring;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -h * 0.62, r * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = c.hex;
      ctx.fill();
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-r * 0.18, -h * 0.76, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.fill();
    }

    if (count && count > 1) {
      ctx.fillStyle = "#111827";
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(r * 0.65, -r * 0.65, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FEF08A";
      ctx.font = `900 ${Math.round(r * 0.68)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(count), r * 0.65, -r * 0.64);
    }
    ctx.restore();
  }

  // Geometry builder for 6-arm hexagonal classic Ludo board (5P / 6P)
  function buildHexGeometry(size) {
    const cx = size / 2;
    const cy = size / 2;
    const cell = size * 0.056;
    const R0 = size * 0.135;
    const arms = [];
    const outer = [];
    const starSet = new Set();
    const safeSet = new Set();

    for (let i = 0; i < 6; i++) {
      // Arm 0 at bottom (90 deg), going clockwise (+60 deg each step)
      const ang = ((90 + i * 60) * Math.PI) / 180;
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      // Clockwise tangent vector
      const tx = -Math.sin(ang);
      const ty = Math.cos(ang);

      const pos = (rIdx, lane) => {
        const dist = R0 + rIdx * cell;
        return [cx + ux * dist + tx * lane * cell, cy + uy * dist + ty * lane * cell];
      };

      // 11 outer cells per arm (total 66)
      for (let r = 0; r <= 4; r++) outer.push({ pt: pos(r, -1), arm: i, r, lane: -1, ang });
      outer.push({ pt: pos(4, 0), arm: i, r: 4, lane: 0, ang, isTurnTip: true });
      for (let r = 4; r >= 0; r--) outer.push({ pt: pos(r, 1), arm: i, r, lane: 1, ang });

      const startIdx = i * 11 + 7;
      const starIdx = i * 11 + 2;
      safeSet.add(startIdx);
      safeSet.add(starIdx);
      starSet.add(starIdx);

      const home = [pos(3, 0), pos(2, 0), pos(1, 0), pos(0, 0)];
      // Home yard sits between arm i and arm i+1 (clockwise)
      const yardAng = ((90 + i * 60 + 30) * Math.PI) / 180;
      const yDist = size * 0.375;
      const yx = cx + Math.cos(yardAng) * yDist;
      const yy = cy + Math.sin(yardAng) * yDist;
      const ySpread = size * 0.044;
      const pads = [
        [yx - ySpread, yy - ySpread],
        [yx + ySpread, yy - ySpread],
        [yx - ySpread, yy + ySpread],
        [yx + ySpread, yy + ySpread]
      ];
      arms.push({ i, ang, ux, uy, tx, ty, startIdx, starIdx, home, yardCenter: [yx, yy], pads });
    }
    return { cx, cy, cell, R0, arms, outer, safeSet, starSet };
  }

  window.createGenzLudoGame = function createGenzLudoGame(api) {
    injectStyles();
    const stage = document.getElementById("canvasStage");
    if (!stage) return { update() {}, draw() {}, destroy() {} };

    const root = document.createElement("div");
    root.className = "gl-root";
    stage.appendChild(root);

    // State
    let screen = "mode"; // "mode" | "style" | "players" | "play"
    let mode = "computer"; // "computer" | "pass"
    let gameStyle = "classic"; // "classic" | "team" | "quick"
    let tokenStyle = "pin"; // "pin" | "disc" | "crown"
    let playerCount = 4;
    let preset2P = 1; // 0: Blue/Green, 1: Red/Yellow
    let oneTokenOut = false;

    const defaultNames = [
      (window.__genzAppState && window.__genzAppState.profileName) || "Player 1",
      "Player 2",
      "Player 3",
      "Player 4",
      "Player 5",
      "Player 6"
    ];
    let configPlayers = [];

    // Active game state
    let match = null;
    let boardCanvas = null;
    let boardCtx = null;
    let hexGeom = null;
    let pulsePhase = 0;
    let aiTimer = null;
    let moveTimer = null;
    let rollTimer = null;
    let destroyed = false;

    // Custom GENZ LUDO audio controller (read-only refs to attached lobby music + existing game clips)
    const AUDIO_REFS = window.__genzLudoAudioRefs || {
      lobbyMusic: "/assets/aistudio/ludo_king_high_b758e889.mp3",
      hitMacharMiss: "/assets/aistudio/gun_c69626c2.mp3",
      angryShooterHit: "/assets/aistudio/herooo_252af5af.mp3"
    };
    const LOBBY_VOL = 0.52;
    const DIALOGUE_VOL = 0.92;
    const HOME_DIALOGUE_START_SEC = 1.0;
    const HOME_DIALOGUE_DURATION_MS = 2500;

    let lobbyMusicEl = null;
    let lobbyFadeInterval = null;
    let missAudioEl = null;
    let homeAudioEl = null;
    let homeStopTimer = null;
    let homeFadeInterval = null;
    let dialogueUnlocked = false;

    try {
      lobbyMusicEl = new Audio(AUDIO_REFS.lobbyMusic);
      lobbyMusicEl.loop = true;
      lobbyMusicEl.preload = "auto";
      lobbyMusicEl.volume = LOBBY_VOL;
    } catch (e) {}

    try {
      missAudioEl = new Audio(AUDIO_REFS.hitMacharMiss);
      missAudioEl.preload = "auto";
      missAudioEl.volume = DIALOGUE_VOL;
    } catch (e) {}

    try {
      homeAudioEl = new Audio(AUDIO_REFS.angryShooterHit);
      homeAudioEl.preload = "auto";
      homeAudioEl.volume = DIALOGUE_VOL;
    } catch (e) {}

    function clearLobbyFade() {
      if (lobbyFadeInterval) { clearInterval(lobbyFadeInterval); lobbyFadeInterval = null; }
    }

    function clearHomeTimers() {
      if (homeStopTimer) { clearTimeout(homeStopTimer); homeStopTimer = null; }
      if (homeFadeInterval) { clearInterval(homeFadeInterval); homeFadeInterval = null; }
    }

    function stopLobbyMusic(fadeMs) {
      clearLobbyFade();
      if (!lobbyMusicEl) return;
      const ms = typeof fadeMs === "number" ? fadeMs : 420;
      if (ms <= 0 || lobbyMusicEl.paused) {
        try {
          lobbyMusicEl.pause();
          lobbyMusicEl.currentTime = 0;
          lobbyMusicEl.volume = LOBBY_VOL;
        } catch (e) {}
        return;
      }
      const startVol = lobbyMusicEl.volume || LOBBY_VOL;
      const stepMs = 30;
      const steps = Math.max(1, Math.round(ms / stepMs));
      let count = 0;
      lobbyFadeInterval = setInterval(() => {
        count++;
        if (!lobbyMusicEl || count >= steps) {
          clearLobbyFade();
          try {
            lobbyMusicEl.pause();
            lobbyMusicEl.currentTime = 0;
            lobbyMusicEl.volume = LOBBY_VOL;
          } catch (e) {}
          return;
        }
        try {
          lobbyMusicEl.volume = Math.max(0, startVol * (1 - count / steps));
        } catch (e) {}
      }, stepMs);
    }

    function startLobbyMusic() {
      if (destroyed || screen === "play" || isMuted() || !lobbyMusicEl) return;
      clearLobbyFade();
      try {
        lobbyMusicEl.loop = true;
        lobbyMusicEl.muted = false;
        lobbyMusicEl.volume = LOBBY_VOL;
        if (lobbyMusicEl.paused) {
          const p = lobbyMusicEl.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch (e) {}
    }

    function stopDialogueAudios() {
      clearHomeTimers();
      if (missAudioEl) {
        try {
          missAudioEl.pause();
          missAudioEl.currentTime = 0;
          missAudioEl.volume = DIALOGUE_VOL;
        } catch (e) {}
      }
      if (homeAudioEl) {
        try {
          homeAudioEl.ontimeupdate = null;
          homeAudioEl.pause();
          homeAudioEl.currentTime = HOME_DIALOGUE_START_SEC;
          homeAudioEl.volume = DIALOGUE_VOL;
        } catch (e) {}
      }
    }

    function silentUnlockDialogue(clip, resetSec) {
      if (!clip || !clip.paused) return;
      try {
        clip.muted = true;
        const p = clip.play();
        const done = () => {
          try {
            clip.pause();
            clip.currentTime = resetSec;
            clip.muted = false;
          } catch (e) {}
        };
        if (p && typeof p.then === "function") p.then(done).catch(() => { clip.muted = false; });
        else done();
      } catch (e) { clip.muted = false; }
    }

    function onFirstGestureUnlock() {
      if (destroyed) return;
      getSfxCtx();
      if (screen !== "play" && !isMuted()) startLobbyMusic();
      if (!dialogueUnlocked && !isMuted()) {
        dialogueUnlocked = true;
        silentUnlockDialogue(missAudioEl, 0);
        silentUnlockDialogue(homeAudioEl, HOME_DIALOGUE_START_SEC);
      }
    }
    root.addEventListener("pointerdown", onFirstGestureUnlock, { passive: true });
    root.addEventListener("click", onFirstGestureUnlock, { passive: true });

    // Token Captured ("Goti Katna") — exact Hit Machar missed-shot/fail audio
    function playCaptureDialogue() {
      if (destroyed || isMuted()) return;
      if (!missAudioEl) { sfxCapture(); return; }
      try {
        missAudioEl.muted = false;
        missAudioEl.loop = false;
        missAudioEl.volume = DIALOGUE_VOL;
        missAudioEl.currentTime = 0;
        const p = missAudioEl.play();
        if (p && typeof p.catch === "function") p.catch(() => sfxCapture());
      } catch (e) { sfxCapture(); }
    }

    // Token Reaches Home Goal ("Goti Pakna") — exact Angry Shooter hit/win audio strictly capped at 2.5s
    function playHomeDialogue() {
      if (destroyed || isMuted()) return;
      if (!homeAudioEl) { sfxHome(); return; }
      clearHomeTimers();
      const endSec = HOME_DIALOGUE_START_SEC + HOME_DIALOGUE_DURATION_MS / 1000;
      const stopNow = () => {
        clearHomeTimers();
        if (!homeAudioEl) return;
        try {
          homeAudioEl.ontimeupdate = null;
          homeAudioEl.pause();
          homeAudioEl.currentTime = HOME_DIALOGUE_START_SEC;
          homeAudioEl.volume = DIALOGUE_VOL;
        } catch (e) {}
      };
      try {
        homeAudioEl.ontimeupdate = () => {
          if (homeAudioEl.currentTime >= endSec) stopNow();
        };
        homeAudioEl.muted = false;
        homeAudioEl.loop = false;
        homeAudioEl.volume = DIALOGUE_VOL;
        homeAudioEl.currentTime = HOME_DIALOGUE_START_SEC;
        const p = homeAudioEl.play();
        if (p && typeof p.catch === "function") p.catch(() => { stopNow(); sfxHome(); });

        // Smooth 300ms fade-out at 2200ms and strict hard stop at 2500ms
        const fadeStartMs = HOME_DIALOGUE_DURATION_MS - 300;
        homeStopTimer = setTimeout(() => {
          if (!homeAudioEl || destroyed) { stopNow(); return; }
          let step = 0;
          const totalSteps = 10;
          homeFadeInterval = setInterval(() => {
            step++;
            if (!homeAudioEl || step >= totalSteps) {
              stopNow();
              return;
            }
            try { homeAudioEl.volume = Math.max(0, DIALOGUE_VOL * (1 - step / totalSteps)); } catch (e) {}
          }, 30);
        }, fadeStartMs);
      } catch (e) {
        stopNow();
        sfxHome();
      }
    }

    function buildDefaultConfig() {
      let colors;
      if (playerCount === 2) {
        colors = preset2P === 0 ? ["blue", "green"] : ["red", "yellow"];
      } else if (playerCount === 3) {
        colors = ["blue", "red", "green"];
      } else if (playerCount === 4) {
        colors = ["blue", "red", "green", "yellow"];
      } else if (playerCount === 5) {
        colors = ["blue", "red", "purple", "green", "orange"];
      } else {
        colors = ["blue", "red", "purple", "green", "orange", "yellow"];
      }
      configPlayers = colors.map((col, idx) => ({
        name: mode === "computer" && idx > 0 ? `CPU ${idx}` : (defaultNames[idx] || `Player ${idx + 1}`),
        color: col,
        isBot: mode === "computer" && idx > 0
      }));
    }

    function clearTimers() {
      if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
      if (moveTimer) { clearTimeout(moveTimer); moveTimer = null; }
      if (rollTimer) { clearTimeout(rollTimer); rollTimer = null; }
    }

    function exitToPortal() {
      clearTimers();
      sfxClick();
      const closeBtn = document.getElementById("overlayCloseBtn");
      if (closeBtn) closeBtn.click();
    }

    function renderTopBar(backFn, titleText) {
      return `
        <div class="gl-topbar">
          <button class="gl-icon-btn" type="button" id="glBackBtn" aria-label="Back">←</button>
          <div class="gl-logo-mini">
            <svg width="20" height="16" viewBox="0 0 28 22" fill="none"><path d="M2 18L0 4l7.5 6L14 1l6.5 9L28 4l-2 14z" fill="#FDE047" stroke="#78350F" stroke-width="1.8" stroke-linejoin="round"/></svg>
            <span>${titleText || "GENZ LUDO"}</span>
          </div>
          <button class="gl-icon-btn" type="button" id="glMuteBtn" aria-label="Sound">${isMuted() ? "🔇" : "🔊"}</button>
        </div>
      `;
    }

    function bindTopBar(backFn) {
      const b = root.querySelector("#glBackBtn");
      if (b) b.onclick = backFn;
      const m = root.querySelector("#glMuteBtn");
      if (m) m.onclick = () => {
        const overlayMute = document.getElementById("overlayMuteBtn");
        if (overlayMute) overlayMute.click();
        const mutedNow = isMuted();
        m.textContent = mutedNow ? "🔇" : "🔊";
        if (mutedNow) {
          stopLobbyMusic(0);
          stopDialogueAudios();
        } else if (screen !== "play") {
          startLobbyMusic();
        }
      };
    }

    function renderLobby() {
      clearTimers();
      stopDialogueAudios();
      match = null;
      startLobbyMusic();
      if (screen === "mode") {
        root.innerHTML = `
          ${renderTopBar(exitToPortal, "GENZ LUDO")}
          <div class="gl-lobby" style="justify-content:center;gap:18px;">
            <div class="gl-hero-logo">
              <div style="width:146px;height:146px;border-radius:22px;overflow:hidden;border:3px solid #F3C447;box-shadow:0 12px 28px rgba(0,0,0,0.52);background:#0C3680;">
                <img src="/assets/aistudio/IMG_e323a579-720c-49e8-b013-8e60ab1dd885_c9e93e26.jpg" alt="GENZ LUDO" style="width:100%;height:100%;object-fit:cover;display:block;" />
              </div>
              <div class="gl-ludo-word" style="margin-top:8px;">GENZ LUDO</div>
            </div>

            <div class="gl-mode-grid">
              <button class="gl-mode-card" type="button" id="glBtnComputer">
                <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                  <rect x="10" y="6" width="28" height="36" rx="5" fill="#FDE047" stroke="#78350F" stroke-width="2.6"/>
                  <rect x="14" y="11" width="20" height="22" rx="3" fill="#0B3478"/>
                  <text x="24" y="26" text-anchor="middle" fill="#FEF08A" font-weight="900" font-size="11" font-family="sans-serif">VS</text>
                  <circle cx="24" cy="37" r="2.2" fill="#78350F"/>
                </svg>
                <span class="gl-mode-label">VS COMPUTER</span>
                <span class="gl-mode-sub">Smart AI Bot</span>
              </button>
              <button class="gl-mode-card" type="button" id="glBtnPass">
                <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
                  <circle cx="14" cy="14" r="6" fill="#FDE047"/>
                  <path d="M5 34c0-6 4-11 9-11h3v11H5z" fill="#FDE047"/>
                  <circle cx="34" cy="14" r="6" fill="#FDE047"/>
                  <path d="M43 34c0-6-4-11-9-11h-3v11h12z" fill="#FDE047"/>
                  <rect x="18" y="26" width="12" height="9" rx="2" fill="#FFFFFF" stroke="#78350F" stroke-width="1.8"/>
                </svg>
                <span class="gl-mode-label">PASS N PLAY</span>
                <span class="gl-mode-sub">2P to 6P Local</span>
              </button>
            </div>
            <div style="font-size:0.74rem;color:#BFDBFE;text-align:center;max-width:300px;line-height:1.4;">
              Classic 4-quadrant &amp; 6-player board support • Star safe-zones • Extra turn on 6 or capture
            </div>
          </div>
        `;
        bindTopBar(exitToPortal);
        root.querySelector("#glBtnComputer").onclick = () => {
          sfxClick(); mode = "computer"; playerCount = 4; buildDefaultConfig(); screen = "style"; renderLobby();
        };
        root.querySelector("#glBtnPass").onclick = () => {
          sfxClick(); mode = "pass"; playerCount = 2; buildDefaultConfig(); screen = "style"; renderLobby();
        };
        return;
      }

      if (screen === "style") {
        root.innerHTML = `
          ${renderTopBar(() => { sfxClick(); screen = "mode"; renderLobby(); }, mode === "computer" ? "VS COMPUTER" : "PASS N PLAY")}
          <div class="gl-lobby">
            <div class="gl-panel">
              <div class="gl-section-title">SELECT TOKEN</div>
              <div class="gl-token-row">
                ${[["pin", "Classic Pin"], ["disc", "Star Disc"], ["crown", "Crown Pawn"]].map(([k, lbl]) => `
                  <button class="gl-token-opt ${tokenStyle === k ? "active" : ""}" type="button" data-token="${k}">
                    ${tokenSvg("blue", k, 32)}
                    <span>${lbl}</span>
                  </button>
                `).join("")}
              </div>

              <div class="gl-section-title">SELECT GAME</div>
              <div class="gl-style-list">
                <button class="gl-style-btn ${gameStyle === "classic" ? "active" : ""}" type="button" data-style="classic">
                  <span class="gl-radio-dot">${gameStyle === "classic" ? "✓" : ""}</span>
                  <div>
                    <div style="font-weight:900;font-size:0.95rem;">Classic</div>
                    <div style="font-size:0.72rem;color:#DBEAFE;">Race all 4 tokens home to win</div>
                  </div>
                </button>
                <button class="gl-style-btn ${gameStyle === "team" ? "active" : ""}" type="button" data-style="team">
                  <span class="gl-radio-dot">${gameStyle === "team" ? "✓" : ""}</span>
                  <div>
                    <div style="font-weight:900;font-size:0.95rem;">Team Up (2v2)</div>
                    <div style="font-size:0.72rem;color:#DBEAFE;">Blue &amp; Green vs Red &amp; Yellow</div>
                  </div>
                </button>
                <button class="gl-style-btn quick ${gameStyle === "quick" ? "active" : ""}" type="button" data-style="quick">
                  <span class="gl-radio-dot">${gameStyle === "quick" ? "✓" : ""}</span>
                  <div>
                    <div style="font-weight:900;font-size:0.95rem;">QUICK</div>
                    <div style="font-size:0.72rem;color:#E2E8F0;">First to bring 1 token home wins!</div>
                  </div>
                </button>
              </div>
              <button class="gl-cta-btn" type="button" id="glStyleNextBtn">Next</button>
            </div>
          </div>
        `;
        bindTopBar(() => { sfxClick(); screen = "mode"; renderLobby(); });
        root.querySelectorAll("[data-token]").forEach((btn) => {
          btn.onclick = () => { sfxClick(); tokenStyle = btn.dataset.token; renderLobby(); };
        });
        root.querySelectorAll("[data-style]").forEach((btn) => {
          btn.onclick = () => {
            sfxClick();
            gameStyle = btn.dataset.style;
            if (gameStyle === "team") playerCount = 4;
            buildDefaultConfig();
            renderLobby();
          };
        });
        root.querySelector("#glStyleNextBtn").onclick = () => {
          sfxClick();
          if (gameStyle === "team" && playerCount !== 4) playerCount = 4;
          buildDefaultConfig();
          screen = "players";
          renderLobby();
        };
        return;
      }

      if (screen === "players") {
        const allowCounts = gameStyle === "team" ? [4] : [2, 3, 4, 5, 6];
        root.innerHTML = `
          ${renderTopBar(() => { sfxClick(); screen = "style"; renderLobby(); }, "SETUP PLAYERS")}
          <div class="gl-lobby">
            <div class="gl-panel">
              <div class="gl-section-title">CHOOSE COLOR &amp; NAME</div>
              ${playerCount === 2 ? `
                <div class="gl-color-preset-row">
                  <button class="gl-preset-btn ${preset2P === 0 ? "active" : ""}" type="button" data-preset="0">
                    ${tokenSvg("blue", tokenStyle, 20)} ${tokenSvg("green", tokenStyle, 20)} <span>Blue / Green</span>
                  </button>
                  <button class="gl-preset-btn ${preset2P === 1 ? "active" : ""}" type="button" data-preset="1">
                    ${tokenSvg("red", tokenStyle, 20)} ${tokenSvg("yellow", tokenStyle, 20)} <span>Red / Yellow</span>
                  </button>
                </div>
              ` : ""}

              <div class="gl-player-list">
                ${configPlayers.map((p, idx) => `
                  <div class="gl-player-row">
                    <span class="gl-color-swatch" style="background:${PALETTE[p.color].hex};" data-color-idx="${idx}" title="Change color"></span>
                    <input class="gl-name-input" type="text" maxlength="14" value="${p.name.replace(/"/g, "&quot;")}" data-name-idx="${idx}" />
                    ${idx > 0 ? `<button class="gl-bot-toggle ${p.isBot ? "is-bot" : ""}" type="button" data-bot-idx="${idx}">${p.isBot ? "🤖 AI" : "👤 P" + (idx + 1)}</button>` : `<span class="gl-bot-toggle" style="cursor:default;">YOU</span>`}
                  </div>
                `).join("")}
              </div>

              <div class="gl-count-row">
                ${allowCounts.map((c) => `<button class="gl-count-pill ${playerCount === c ? "active" : ""}" type="button" data-pcount="${c}">${c}P</button>`).join("")}
              </div>

              <div class="gl-cta-stack">
                <button class="gl-cta-btn gold" type="button" id="glPlayNormalBtn">PLAY</button>
                <button class="gl-cta-btn" type="button" id="glPlayOneOutBtn">PLAY — One Token Out</button>
              </div>
            </div>
          </div>
        `;
        bindTopBar(() => { sfxClick(); screen = "style"; renderLobby(); });
        root.querySelectorAll("[data-preset]").forEach((btn) => {
          btn.onclick = () => { sfxClick(); preset2P = Number(btn.dataset.preset); buildDefaultConfig(); renderLobby(); };
        });
        root.querySelectorAll("[data-pcount]").forEach((btn) => {
          btn.onclick = () => { sfxClick(); playerCount = Number(btn.dataset.pcount); buildDefaultConfig(); renderLobby(); };
        });
        root.querySelectorAll("[data-name-idx]").forEach((inp) => {
          inp.oninput = () => {
            const idx = Number(inp.dataset.nameIdx);
            if (configPlayers[idx]) configPlayers[idx].name = inp.value.trim().slice(0, 14) || `Player ${idx + 1}`;
          };
        });
        root.querySelectorAll("[data-bot-idx]").forEach((btn) => {
          btn.onclick = () => {
            sfxClick();
            const idx = Number(btn.dataset.botIdx);
            if (configPlayers[idx]) configPlayers[idx].isBot = !configPlayers[idx].isBot;
            renderLobby();
          };
        });
        root.querySelectorAll("[data-color-idx]").forEach((sw) => {
          sw.onclick = () => {
            const allKeys = ["blue", "red", "green", "yellow", "purple", "orange"];
            const idx = Number(sw.dataset.colorIdx);
            const used = new Set(configPlayers.map((pl, i) => (i === idx ? null : pl.color)));
            let nextIdx = (allKeys.indexOf(configPlayers[idx].color) + 1) % allKeys.length;
            for (let t = 0; t < allKeys.length; t++) {
              if (!used.has(allKeys[nextIdx])) { configPlayers[idx].color = allKeys[nextIdx]; break; }
              nextIdx = (nextIdx + 1) % allKeys.length;
            }
            sfxClick();
            renderLobby();
          };
        });
        root.querySelector("#glPlayNormalBtn").onclick = () => { sfxClick(); oneTokenOut = false; startMatch(); };
        root.querySelector("#glPlayOneOutBtn").onclick = () => { sfxClick(); oneTokenOut = true; startMatch(); };
      }
    }

    function startMatch() {
      clearTimers();
      stopLobbyMusic(420);
      stopDialogueAudios();
      const isHex = configPlayers.length > 4;
      const outerLen = isHex ? 66 : 52;
      const finishStep = isHex ? 69 : 56;
      const homeEntryStep = isHex ? 64 : 50; // outer steps walked before turning into home col

      // Map players to board arms cleanly
      const seatArms4 = configPlayers.length === 2
        ? [0, 2]
        : configPlayers.length === 3
          ? [0, 1, 2]
          : [0, 1, 2, 3];

      const players = configPlayers.map((cp, idx) => {
        const arm = isHex ? idx : seatArms4[idx];
        const startOuter = isHex ? arm * 11 + 7 : ARM_4P_START[arm];
        const team = gameStyle === "team" && !isHex ? (arm === 0 || arm === 2 ? 0 : 1) : idx;
        return {
          idx,
          arm,
          name: cp.name || `Player ${idx + 1}`,
          color: cp.color,
          isBot: Boolean(cp.isBot),
          team,
          startOuter,
          tokens: [oneTokenOut ? 0 : -1, -1, -1, -1],
          finishedRank: 0
        };
      });

      match = {
        isHex,
        outerLen,
        homeEntryStep,
        finishStep,
        tokensToWin: gameStyle === "quick" ? 1 : 4,
        players,
        turnIdx: 0,
        phase: "roll", // "roll" | "rolling" | "move" | "moving" | "won"
        diceVal: 1,
        consecutiveSixes: 0,
        validTokens: [],
        winners: [],
        statusText: `${players[0].name}'s turn — Tap Dice!`,
        score: 0,
        captures: 0
      };

      screen = "play";
      renderPlayScreen();
      if (players[0].isBot) scheduleAiRoll();
    }

    function getOuterIdxForToken(player, step) {
      if (step < 0 || step > match.homeEntryStep) return -1;
      return (player.startOuter + step) % match.outerLen;
    }

    function getValidTokens(player, roll) {
      const valid = [];
      for (let t = 0; t < 4; t++) {
        const st = player.tokens[t];
        if (st === match.finishStep) continue;
        if (st === -1) {
          if (roll === 6) valid.push(t);
        } else if (st + roll <= match.finishStep) {
          valid.push(t);
        }
      }
      return valid;
    }

    function renderSeatHtml(p, isTurn) {
      const done = p.tokens.filter((t) => t === match.finishStep).length;
      const canRoll = isTurn && match.phase === "roll" && !p.isBot;
      const showDice = isTurn || match.phase === "won";
      return `
        <div class="gl-seat-card ${isTurn ? "active" : ""} ${p.finishedRank ? "finished" : ""}" data-seat="${p.idx}">
          ${tokenSvg(p.color, tokenStyle, 24)}
          <div class="gl-seat-meta">
            <div class="gl-seat-name">${p.name}</div>
            <div class="gl-seat-sub" data-seat-sub="${p.idx}">${p.finishedRank ? `#${p.finishedRank} Done` : `${done}/4 Home${p.isBot ? " • AI" : ""}`}</div>
          </div>
          <button class="gl-dice-btn ${isTurn && match.phase === "rolling" ? "rolling" : ""}" type="button" data-dice="${p.idx}" ${canRoll ? "" : "disabled"} style="opacity:${showDice ? 1 : 0.45};">
            <span class="gl-dice-face" data-dice-face="${p.idx}" style="display:flex;align-items:center;justify-content:center;">${diceFaceSvg(isTurn ? match.diceVal : 1)}</span>
            <span class="gl-turn-arrow" data-turn-arrow="${p.idx}" style="visibility:${canRoll ? "visible" : "hidden"};">▼</span>
          </button>
        </div>
      `;
    }

    function renderPlayScreen() {
      const topSeats = [];
      const bottomSeats = [];
      match.players.forEach((p, idx) => {
        if (idx === 0 || (match.players.length >= 4 && idx === 3) || (match.players.length >= 5 && idx === 5)) {
          bottomSeats.push(p);
        } else {
          topSeats.push(p);
        }
      });

      root.innerHTML = `
        ${renderTopBar(() => { clearTimers(); sfxClick(); screen = "mode"; renderLobby(); }, `${gameStyle === "team" ? "TEAM UP" : gameStyle === "quick" ? "QUICK" : "CLASSIC"} LUDO`)}
        <div class="gl-play-wrap">
          <div class="gl-dice-bar" id="glTopDiceBar">
            ${topSeats.map((p) => renderSeatHtml(p, p.idx === match.turnIdx)).join("")}
          </div>
          <div class="gl-board-frame">
            <canvas class="gl-board-canvas" id="glBoardCanvas"></canvas>
          </div>
          <div class="gl-dice-bar" id="glBottomDiceBar">
            ${bottomSeats.map((p) => renderSeatHtml(p, p.idx === match.turnIdx)).join("")}
          </div>
          <div class="gl-status-pill" id="glStatusPill">${match.statusText}</div>
        </div>
      `;
      bindTopBar(() => { clearTimers(); sfxClick(); screen = "mode"; renderLobby(); });

      boardCanvas = root.querySelector("#glBoardCanvas");
      if (boardCanvas) {
        boardCtx = boardCanvas.getContext("2d");
        const rect = boardCanvas.parentElement.getBoundingClientRect();
        const dim = Math.max(260, Math.round(rect.width));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        boardCanvas.width = dim * dpr;
        boardCanvas.height = dim * dpr;
        boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        boardCanvas._logicalSize = dim;
        if (match.isHex) hexGeom = buildHexGeometry(dim);
        boardCanvas.onclick = onBoardClick;
      }
      bindDiceButtons();
      drawBoard();
    }

    function updateDiceBars() {
      const pill = root.querySelector("#glStatusPill");
      if (pill && match) pill.textContent = match.statusText || "\u00A0";
      if (!match) return;
      match.players.forEach((p) => {
        const isTurn = p.idx === match.turnIdx;
        const canRoll = isTurn && match.phase === "roll" && !p.isBot;
        const showDice = isTurn || match.phase === "won";
        const done = p.tokens.filter((t) => t === match.finishStep).length;

        const card = root.querySelector(`[data-seat="${p.idx}"]`);
        if (card) {
          card.classList.toggle("active", isTurn);
          card.classList.toggle("finished", Boolean(p.finishedRank));
        }
        const sub = root.querySelector(`[data-seat-sub="${p.idx}"]`);
        if (sub) {
          sub.textContent = p.finishedRank ? `#${p.finishedRank} Done` : `${done}/4 Home${p.isBot ? " • AI" : ""}`;
        }
        const btn = root.querySelector(`[data-dice="${p.idx}"]`);
        if (btn) {
          btn.disabled = !canRoll;
          btn.style.opacity = showDice ? "1" : "0.45";
          btn.classList.toggle("rolling", isTurn && match.phase === "rolling");
        }
        const face = root.querySelector(`[data-dice-face="${p.idx}"]`);
        if (face) {
          face.innerHTML = diceFaceSvg(isTurn ? match.diceVal : 1);
        }
        const arrow = root.querySelector(`[data-turn-arrow="${p.idx}"]`);
        if (arrow) {
          arrow.style.visibility = canRoll ? "visible" : "hidden";
        }
      });
    }

    function bindDiceButtons() {
      root.querySelectorAll("[data-dice]").forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.dice);
          if (!match || match.phase !== "roll" || idx !== match.turnIdx) return;
          if (match.players[idx].isBot) return;
          rollDice();
        };
      });
    }

    function rollDice() {
      if (!match || match.phase !== "roll" || destroyed) return;
      match.phase = "rolling";
      sfxDiceRoll();
      updateDiceBars();

      let ticks = 0;
      const finalVal = 1 + Math.floor(Math.random() * 6);
      const stepAnim = () => {
        if (!match || destroyed) return;
        ticks++;
        if (ticks < 8) {
          match.diceVal = 1 + Math.floor(Math.random() * 6);
          const faceEl = root.querySelector(`[data-dice-face="${match.turnIdx}"]`);
          if (faceEl) faceEl.innerHTML = diceFaceSvg(match.diceVal);
          rollTimer = setTimeout(stepAnim, 55);
        } else {
          match.diceVal = finalVal;
          const p = match.players[match.turnIdx];
          if (finalVal === 6) match.consecutiveSixes++;
          else match.consecutiveSixes = 0;

          if (match.consecutiveSixes >= 3) {
            match.consecutiveSixes = 0;
            match.statusText = `${p.name} rolled three 6s! Turn passed.`;
            updateDiceBars();
            aiTimer = setTimeout(() => advanceTurn(false), 900);
            return;
          }

          const valid = getValidTokens(p, finalVal);
          match.validTokens = valid;
          if (valid.length === 0) {
            match.statusText = `${p.name} rolled ${finalVal} — No move`;
            updateDiceBars();
            aiTimer = setTimeout(() => advanceTurn(finalVal === 6), 850);
            return;
          }

          match.phase = "move";
          match.statusText = `${p.name} rolled ${finalVal}! ${valid.length > 1 ? "Tap a glowing token" : "Moving..."}`;
          updateDiceBars();
          drawBoard();

          if (p.isBot) {
            aiTimer = setTimeout(() => executeTokenMove(pickSmartAiToken(p, finalVal, valid)), 480);
          } else if (valid.length === 1) {
            aiTimer = setTimeout(() => executeTokenMove(valid[0]), 400);
          }
        }
      };
      stepAnim();
    }

    function pickSmartAiToken(p, roll, valid) {
      let bestTok = valid[0];
      let bestScore = -999;
      const safeSet = match.isHex ? hexGeom.safeSet : SAFE_4P;
      valid.forEach((tIdx) => {
        const cur = p.tokens[tIdx];
        const next = cur === -1 ? 0 : cur + roll;
        let sc = next * 1.1;
        if (next === match.finishStep) sc += 500;
        if (cur === -1 && roll === 6) sc += 140;
        const nextOuter = getOuterIdxForToken(p, next);
        if (nextOuter >= 0) {
          if (safeSet.has(nextOuter)) sc += 65;
          // Check capture opportunity
          match.players.forEach((opp) => {
            if (opp.idx === p.idx || opp.team === p.team) return;
            opp.tokens.forEach((ost) => {
              if (ost >= 0 && ost <= match.homeEntryStep && getOuterIdxForToken(opp, ost) === nextOuter && !safeSet.has(nextOuter)) {
                sc += 320;
              }
            });
          });
        }
        // Moving into home column is very safe
        if (next > match.homeEntryStep && cur <= match.homeEntryStep) sc += 110;
        if (sc > bestScore) { bestScore = sc; bestTok = tIdx; }
      });
      return bestTok;
    }

    function executeTokenMove(tIdx) {
      if (!match || match.phase !== "move" || destroyed) return;
      const p = match.players[match.turnIdx];
      const cur = p.tokens[tIdx];
      const target = cur === -1 ? 0 : cur + match.diceVal;
      match.phase = "moving";
      match.validTokens = [];

      const stepOnce = () => {
        if (!match || destroyed) return;
        if (p.tokens[tIdx] === -1) {
          p.tokens[tIdx] = 0;
        } else {
          p.tokens[tIdx] += 1;
        }
        sfxStep();
        drawBoard();
        if (p.tokens[tIdx] < target) {
          moveTimer = setTimeout(stepOnce, 130);
        } else {
          finishTokenMove(p, tIdx);
        }
      };
      stepOnce();
    }

    function finishTokenMove(p, tIdx) {
      const st = p.tokens[tIdx];
      const safeSet = match.isHex ? hexGeom.safeSet : SAFE_4P;
      let bonusTurn = match.diceVal === 6;
      let note = "";

      if (st === match.finishStep) {
        playHomeDialogue();
        bonusTurn = true;
        match.score += 100;
        if (api && api.setCounter) api.setCounter(match.score);
        note = `${p.name} reached HOME!`;
      } else if (st >= 0 && st <= match.homeEntryStep) {
        const outerIdx = getOuterIdxForToken(p, st);
        if (!safeSet.has(outerIdx)) {
          let captured = false;
          match.players.forEach((opp) => {
            if (opp.idx === p.idx || opp.team === p.team) return;
            opp.tokens.forEach((ost, oi) => {
              if (ost >= 0 && ost <= match.homeEntryStep && getOuterIdxForToken(opp, ost) === outerIdx) {
                opp.tokens[oi] = -1;
                captured = true;
                match.captures++;
                match.score += 50;
              }
            });
          });
          if (captured) {
            playCaptureDialogue();
            bonusTurn = true;
            if (api && api.setCounter) api.setCounter(match.score);
            note = `${p.name} CAPTURED a token! Bonus roll!`;
          }
        }
      }

      // Check player finish
      const finishedCount = p.tokens.filter((v) => v === match.finishStep).length;
      if (finishedCount >= match.tokensToWin && !p.finishedRank) {
        p.finishedRank = match.winners.length + 1;
        match.winners.push(p);
      }

      // Check Team Up win
      if (gameStyle === "team" && !match.isHex) {
        const teamDone = [0, 1].find((tm) =>
          match.players.filter((pl) => pl.team === tm).every((pl) => pl.tokens.every((v) => v === match.finishStep))
        );
        if (teamDone !== undefined) {
          showVictoryScreen(`Team ${teamDone === 0 ? "Blue & Green" : "Red & Yellow"} Wins!`);
          return;
        }
      }

      // Check Quick / Classic win
      const stillPlaying = match.players.filter((pl) => !pl.finishedRank);
      if (gameStyle === "quick" && match.winners.length >= 1) {
        showVictoryScreen(`${match.winners[0].name} Wins Quick Match!`);
        return;
      }
      if (stillPlaying.length <= 1) {
        if (stillPlaying.length === 1) {
          stillPlaying[0].finishedRank = match.winners.length + 1;
          match.winners.push(stillPlaying[0]);
        }
        showVictoryScreen(`${match.winners[0].name} Wins!`);
        return;
      }

      if (note) match.statusText = note;
      else match.statusText = bonusTurn ? `${p.name} gets an extra turn!` : "";
      updateDiceBars();
      drawBoard();
      aiTimer = setTimeout(() => advanceTurn(bonusTurn && !p.finishedRank), 420);
    }

    function advanceTurn(keepTurn) {
      if (!match || match.phase === "won" || destroyed) return;
      if (!keepTurn) {
        match.consecutiveSixes = 0;
        let next = (match.turnIdx + 1) % match.players.length;
        for (let tries = 0; tries < match.players.length; tries++) {
          if (!match.players[next].finishedRank) break;
          next = (next + 1) % match.players.length;
        }
        match.turnIdx = next;
      }
      match.phase = "roll";
      match.validTokens = [];
      const curP = match.players[match.turnIdx];
      match.statusText = `${curP.name}'s turn — ${curP.isBot ? "AI rolling..." : "Tap Dice!"}`;
      updateDiceBars();
      drawBoard();
      if (curP.isBot) scheduleAiRoll();
    }

    function scheduleAiRoll() {
      aiTimer = setTimeout(() => {
        if (match && match.phase === "roll" && match.players[match.turnIdx].isBot) rollDice();
      }, 650);
    }

    function showVictoryScreen(headline) {
      clearTimers();
      match.phase = "won";
      sfxWin();
      const wrap = root.querySelector(".gl-play-wrap");
      if (!wrap) return;
      const winEl = document.createElement("div");
      winEl.className = "gl-win-overlay";
      const rows = match.winners.length ? match.winners : match.players;
      const firstWinner = rows[0];
      const humanWon = Boolean(firstWinner && !firstWinner.isBot) ||
        (gameStyle === "team" && headline.indexOf("Blue & Green") >= 0);
      const bonusHandle = (humanWon && typeof window.__genzAwardLudoWinBonus === "function")
        ? window.__genzAwardLudoWinBonus()
        : null;

      winEl.innerHTML = `
        <div class="gl-win-card">
          <svg width="58" height="44" viewBox="0 0 46 36" fill="none" style="margin-bottom:6px;">
            <path d="M4 28L1 6l12 10L23 2l10 14L45 6l-3 22z" fill="#FDE047" stroke="#78350F" stroke-width="2.2" stroke-linejoin="round"/>
            <rect x="4" y="28" width="38" height="6" rx="2.5" fill="#F59E0B" stroke="#78350F" stroke-width="2"/>
          </svg>
          <div style="font-size:1.3rem;font-weight:900;color:#FDE047;margin-bottom:8px;">${headline}</div>
          ${bonusHandle ? `
            <div id="glWinBonusBadge" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(16,185,129,0.2);border:1.5px solid #4ADE80;color:#BBF7D0;font-weight:800;font-size:0.8rem;margin-bottom:10px;">
              🪙 +15 Ad Coins Won!
            </div>
          ` : ""}
          <div style="margin-bottom:14px;">
            ${rows.map((p, i) => `
              <div class="gl-rank-row">
                <span style="color:#FDE047;min-width:26px;">#${i + 1}</span>
                ${tokenSvg(p.color, tokenStyle, 22)}
                <span style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.name}</span>
              </div>
            `).join("")}
          </div>
          <div class="gl-cta-stack">
            ${bonusHandle ? `<button class="gl-cta-btn" type="button" id="glWinDoubleBtn" style="background:linear-gradient(180deg,#10B981 0%,#059669 100%);border-color:#A7F3D0;color:#052216;">🎬 2X COINS (Watch Ad → +30)</button>` : ""}
            <button class="gl-cta-btn gold" type="button" id="glWinAgainBtn">PLAY AGAIN</button>
            <button class="gl-cta-btn" type="button" id="glWinLobbyBtn">LOBBY</button>
            <button class="gl-cta-btn" type="button" id="glWinExitBtn" style="background:#0F172A;border-color:#64748B;">EXIT</button>
          </div>
        </div>
      `;
      wrap.appendChild(winEl);
      const dblBtn = winEl.querySelector("#glWinDoubleBtn");
      if (dblBtn && bonusHandle) {
        dblBtn.onclick = () => {
          bonusHandle.doubleWithAd(() => {
            const badge = winEl.querySelector("#glWinBonusBadge");
            if (badge) badge.textContent = "🪙 +30 Ad Coins Won!";
            dblBtn.style.display = "none";
          });
        };
      }
      winEl.querySelector("#glWinAgainBtn").onclick = () => { sfxClick(); startMatch(); };
      winEl.querySelector("#glWinLobbyBtn").onclick = () => { sfxClick(); screen = "mode"; renderLobby(); };
      winEl.querySelector("#glWinExitBtn").onclick = exitToPortal;
    }

    function getTokenScreenPos(player, tIdx, dim) {
      const st = player.tokens[tIdx];
      if (!match.isHex) {
        const cs = dim / 15;
        if (st === -1) {
          const [gx, gy] = ARM_4P_YARDS[player.arm][tIdx];
          return [gx * cs, gy * cs];
        }
        if (st <= match.homeEntryStep) {
          const oi = (player.startOuter + st) % 52;
          const [gx, gy] = OUTER_4P[oi];
          return [(gx + 0.5) * cs, (gy + 0.5) * cs];
        }
        if (st < match.finishStep) {
          const hIdx = st - match.homeEntryStep - 1;
          const [gx, gy] = ARM_4P_HOME[player.arm][hIdx];
          return [(gx + 0.5) * cs, (gy + 0.5) * cs];
        }
        // Center triangle slot
        const offsets = [[0, 1.05], [-1.05, 0], [0, -1.05], [1.05, 0]];
        const [ox, oy] = offsets[player.arm];
        return [(7.5 + ox * 0.65) * cs, (7.5 + oy * 0.65) * cs];
      }
      // Hexagonal 6-arm board
      const g = hexGeom;
      const arm = g.arms[player.arm];
      if (st === -1) return arm.pads[tIdx];
      if (st <= match.homeEntryStep) {
        const oi = (player.startOuter + st) % 66;
        return g.outer[oi].pt;
      }
      if (st < match.finishStep) {
        const hIdx = st - match.homeEntryStep - 1;
        return arm.home[hIdx];
      }
      return [g.cx + arm.ux * g.cell * 0.9, g.cy + arm.uy * g.cell * 0.9];
    }

    function onBoardClick(e) {
      if (!match || match.phase !== "move" || !boardCanvas) return;
      const p = match.players[match.turnIdx];
      if (p.isBot) return;
      const rect = boardCanvas.getBoundingClientRect();
      const dim = boardCanvas._logicalSize || rect.width;
      const x = ((e.clientX - rect.left) / rect.width) * dim;
      const y = ((e.clientY - rect.top) / rect.height) * dim;

      let chosen = -1;
      let bestDist = dim * 0.085;
      match.validTokens.forEach((tIdx) => {
        const [tx, ty] = getTokenScreenPos(p, tIdx, dim);
        const d = Math.hypot(x - tx, y - ty + dim * 0.015);
        if (d < bestDist) {
          bestDist = d;
          chosen = tIdx;
        }
      });
      if (chosen >= 0) executeTokenMove(chosen);
    }

    function drawBoard4P(ctx, dim) {
      const cs = dim / 15;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, dim, dim);

      // Map color for each arm
      const armColor = ARM_4P_COLORS.slice();
      match.players.forEach((p) => { armColor[p.arm] = p.color; });

      // Yards
      for (let a = 0; a < 4; a++) {
        const c = PALETTE[armColor[a]];
        const box = ARM_4P_YARD_BOX[a];
        ctx.fillStyle = c.yard;
        ctx.fillRect(box.x * cs, box.y * cs, 6 * cs, 6 * cs);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect((box.x + 1) * cs, (box.y + 1) * cs, 4 * cs, 4 * cs);
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 1;
        ctx.strokeRect((box.x + 1) * cs, (box.y + 1) * cs, 4 * cs, 4 * cs);

        ARM_4P_YARDS[a].forEach(([px, py]) => {
          ctx.fillStyle = c.hex;
          ctx.beginPath();
          ctx.arc(px * cs, py * cs, cs * 0.56, 0, Math.PI * 2);
          ctx.fill();
        });

        // Home stretch column
        ARM_4P_HOME[a].forEach(([gx, gy]) => {
          ctx.fillStyle = c.hex;
          ctx.fillRect(gx * cs, gy * cs, cs, cs);
        });
        // Start cell
        const [sx, sy] = OUTER_4P[ARM_4P_START[a]];
        ctx.fillStyle = c.hex;
        ctx.fillRect(sx * cs, sy * cs, cs, cs);
      }

      // Grid lines on outer track & home columns
      ctx.strokeStyle = "#64748B";
      ctx.lineWidth = Math.max(0.8, cs * 0.045);
      OUTER_4P.forEach(([gx, gy], idx) => {
        ctx.strokeRect(gx * cs, gy * cs, cs, cs);
        if (STAR_4P.has(idx)) {
          drawStar(ctx, (gx + 0.5) * cs, (gy + 0.5) * cs, cs * 0.36, null, "#64748B");
        }
      });
      ARM_4P_HOME.forEach((col) => col.forEach(([gx, gy]) => ctx.strokeRect(gx * cs, gy * cs, cs, cs)));

      // Entrance arrows on the 4 middle tip cells
      const tips = [
        [7, 14, 0, -1, armColor[0]],
        [0, 7, 1, 0, armColor[1]],
        [7, 0, 0, 1, armColor[2]],
        [14, 7, -1, 0, armColor[3]]
      ];
      tips.forEach(([gx, gy, dx, dy, ck]) => {
        drawArrow(ctx, (gx + 0.5) * cs, (gy + 0.5) * cs, dx, dy, cs * 0.55, PALETTE[ck].dark);
      });

      // Center 4 Victory Triangles
      const cx = 7.5 * cs, cy = 7.5 * cs;
      const tris = [
        [[6*cs,9*cs],[9*cs,9*cs], armColor[0]], // Bottom (Blue)
        [[6*cs,6*cs],[6*cs,9*cs], armColor[1]], // Left (Red)
        [[6*cs,6*cs],[9*cs,6*cs], armColor[2]], // Top (Green)
        [[9*cs,6*cs],[9*cs,9*cs], armColor[3]]  // Right (Yellow)
      ];
      tris.forEach(([p1, p2, ck]) => {
        ctx.fillStyle = PALETTE[ck].hex;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Player labels on yard borders
      match.players.forEach((p) => {
        const box = ARM_4P_YARD_BOX[p.arm];
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `900 ${Math.round(cs * 0.44)}px 'Plus Jakarta Sans', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lx = (box.x + 3) * cs;
        const ly = p.arm === 0 || p.arm === 3 ? (box.y + 5.5) * cs : (box.y + 0.5) * cs;
        ctx.fillText(p.name, lx, ly);
      });
    }

    function drawBoardHex(ctx, dim) {
      const g = hexGeom;
      ctx.fillStyle = "#0F2F6B";
      ctx.fillRect(0, 0, dim, dim);

      // Soft royal outer ring
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, dim * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = "#16418E";
      ctx.fill();
      ctx.strokeStyle = "#F3C447";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Yard circles between arms
      g.arms.forEach((arm, i) => {
        const pl = match.players[i];
        const ck = pl ? pl.color : "blue";
        const c = PALETTE[ck];
        const [yx, yy] = arm.yardCenter;
        ctx.fillStyle = pl ? c.yard : "rgba(255,255,255,0.14)";
        ctx.beginPath();
        ctx.arc(yx, yy, dim * 0.088, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (pl) {
          arm.pads.forEach(([px, py]) => {
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(px, py, g.cell * 0.52, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      });

      // Outer 66 tiles
      const half = g.cell * 0.48;
      g.outer.forEach((tile, idx) => {
        const [tx, ty] = tile.pt;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(tile.ang);
        const startOwner = g.arms.findIndex((a) => a.startIdx === idx);
        const isStart = startOwner >= 0 && match.players[startOwner];
        ctx.fillStyle = isStart ? PALETTE[match.players[startOwner].color].hex : "#FFFFFF";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1;
        ctx.fillRect(-half, -half, half * 2, half * 2);
        ctx.strokeRect(-half, -half, half * 2, half * 2);
        if (g.starSet.has(idx)) {
          drawStar(ctx, 0, 0, half * 0.65, null, "#64748B");
        }
        if (tile.isTurnTip && match.players[tile.arm]) {
          drawArrow(ctx, 0, 0, -1, 0, half * 0.9, PALETTE[match.players[tile.arm].color].dark);
        }
        ctx.restore();
      });

      // 6 Home columns
      g.arms.forEach((arm, i) => {
        const pl = match.players[i];
        const col = pl ? PALETTE[pl.color].hex : "#94A3B8";
        arm.home.forEach(([hx, hy]) => {
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(arm.ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = "#1E293B";
          ctx.lineWidth = 1;
          ctx.fillRect(-half, -half, half * 2, half * 2);
          ctx.strokeRect(-half, -half, half * 2, half * 2);
          ctx.restore();
        });
      });

      // Center Victory Hexagon (6 colored slices)
      const hR = g.R0 - g.cell * 0.55;
      for (let i = 0; i < 6; i++) {
        const pl = match.players[i];
        const a1 = ((90 + i * 60 - 30) * Math.PI) / 180;
        const a2 = ((90 + i * 60 + 30) * Math.PI) / 180;
        ctx.fillStyle = pl ? PALETTE[pl.color].hex : "#334155";
        ctx.beginPath();
        ctx.moveTo(g.cx, g.cy);
        ctx.lineTo(g.cx + Math.cos(a1) * hR, g.cy + Math.sin(a1) * hR);
        ctx.lineTo(g.cx + Math.cos(a2) * hR, g.cy + Math.sin(a2) * hR);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function drawBoard() {
      if (!boardCtx || !boardCanvas || !match) return;
      const dim = boardCanvas._logicalSize || 320;
      if (match.isHex) drawBoardHex(boardCtx, dim);
      else drawBoard4P(boardCtx, dim);

      // Group tokens occupying the same board cell for neat stacking
      const groups = new Map();
      const baseR = match.isHex ? dim * 0.026 : dim / 15 * 0.34;
      match.players.forEach((p) => {
        p.tokens.forEach((st, tIdx) => {
          const [tx, ty] = getTokenScreenPos(p, tIdx, dim);
          const key = `${Math.round(tx / 4)}_${Math.round(ty / 4)}`;
          if (!groups.has(key)) groups.set(key, []);
          const hl = match.phase === "move" && p.idx === match.turnIdx && !p.isBot && match.validTokens.includes(tIdx);
          groups.get(key).push({ p, tIdx, tx, ty, hl });
        });
      });

      const pulseScale = 1 + Math.sin(pulsePhase * 7) * 0.08;
      // Draw non-highlighted cells/piles first, then highlighted on top
      const pilesNormal = [];
      const pilesHl = [];
      groups.forEach((items) => {
        const hlItem = items.find((it) => it.hl);
        const rep = hlItem || items[items.length - 1];
        const pile = {
          p: rep.p,
          x: rep.tx,
          y: rep.ty,
          hl: Boolean(hlItem),
          cnt: items.length > 1 ? items.length : 0
        };
        if (pile.hl) pilesHl.push(pile);
        else pilesNormal.push(pile);
      });

      pilesNormal.forEach((d) => drawGlossyToken(boardCtx, d.x, d.y, baseR, d.p.color, tokenStyle, false, d.cnt));
      pilesHl.forEach((d) => drawGlossyToken(boardCtx, d.x, d.y, baseR * pulseScale, d.p.color, tokenStyle, true, d.cnt));
    }

    renderLobby();

    return {
      update(dt) {
        pulsePhase += dt;
      },
      draw() {
        if (screen === "play" && match && match.phase === "move") drawBoard();
      },
      onMute() {
        stopLobbyMusic(0);
        stopDialogueAudios();
        const m = root.querySelector("#glMuteBtn");
        if (m) m.textContent = "🔇";
      },
      onUnmute() {
        const m = root.querySelector("#glMuteBtn");
        if (m) m.textContent = "🔊";
        if (screen !== "play") startLobbyMusic();
      },
      destroy() {
        destroyed = true;
        clearTimers();
        stopLobbyMusic(0);
        stopDialogueAudios();
        root.removeEventListener("pointerdown", onFirstGestureUnlock);
        root.removeEventListener("click", onFirstGestureUnlock);
        if (root && root.parentNode) root.parentNode.removeChild(root);
      }
    };
  };
})();
