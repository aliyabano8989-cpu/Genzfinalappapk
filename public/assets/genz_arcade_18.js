/* =========================================================================
   GENZGAME 18-GAME ARCADE ENGINE PACK (500+ SEEDED LEVELS EACH)
   Mounts customImgs.newHeroFace via drawHeroFaceHead(), reuses exact
   Hit Machar miss / Angry Shooter win / Sheru win dialogue audios.
   ========================================================================= */
(function (global) {
  "use strict";

  const MAX_LEVEL = 550;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

  function roundRectFill(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }

  function drawSkyParallax(ctx, W, H, top, mid, bot, scroll, theme) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Sun/Moon glow
    const sunX = W * 0.78;
    const sunY = H * 0.2;
    const rg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 92);
    rg.addColorStop(0, theme === "night" ? "rgba(254,240,138,0.85)" : "rgba(255,251,235,0.92)");
    rg.addColorStop(0.45, theme === "night" ? "rgba(250,204,21,0.22)" : "rgba(253,224,71,0.28)");
    rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
    ctx.fill();

    // Stars for night/sunset
    if (theme === "night" || theme === "neon") {
      ctx.fillStyle = "rgba(255,255,255,0.68)";
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 73 + 19) % Math.max(1, W));
        const sy = 56 + ((i * 41) % Math.max(1, Math.floor(H * 0.35)));
        ctx.fillRect(sx, sy, (i % 3 === 0 ? 2.5 : 1.5), (i % 3 === 0 ? 2.5 : 1.5));
      }
    }

    // Parallax mountain/city silhouettes
    const baseColor = theme === "night" ? "#0B1120" : theme === "lava" ? "#3B0A0A" : theme === "neon" ? "#1E1B4B" : "rgba(15,23,42,0.18)";
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const step = 64;
    for (let x = -step; x <= W + step; x += step) {
      const idx = Math.floor((x + scroll * 0.15) / step);
      const mh = 68 + Math.abs(Math.sin(idx * 1.7 + 0.4)) * 78;
      ctx.lineTo(x - ((scroll * 0.15) % step), H * 0.72 - mh);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }

  function drawHeroBody(ctx, x, y, scale, rot, opts) {
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (o.shadow) {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 20 * scale, 16 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Coat / shirt
    roundRectFill(ctx, -11 * scale, -6 * scale, 22 * scale, 24 * scale, 7 * scale, o.body || "#1E293B", "#FACC15", 2);
    // Legs
    const legSwing = o.stride || 0;
    ctx.strokeStyle = o.leg || "#0F172A";
    ctx.lineWidth = 6 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5 * scale, 16 * scale);
    ctx.lineTo((-7 + legSwing) * scale, 30 * scale);
    ctx.moveTo(5 * scale, 16 * scale);
    ctx.lineTo((7 - legSwing) * scale, 30 * scale);
    ctx.stroke();
    // Arms
    ctx.strokeStyle = o.arm || "#F8FAFC";
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(-11 * scale, -1 * scale);
    ctx.lineTo(-19 * scale, (o.armY != null ? o.armY : 10) * scale);
    ctx.moveTo(11 * scale, -1 * scale);
    ctx.lineTo(19 * scale, (o.armY != null ? o.armY : 8) * scale);
    ctx.stroke();
    // Mounted hero face cutout
    global.drawHeroFaceHead(ctx, 0, -19 * scale, 16 * scale, 0, o.ring || "#FACC15");
    ctx.restore();
  }

  function drawEnemyHead(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || "#DC2626";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Angry eyes & thick mustache (ACP rival style)
    ctx.fillStyle = "#F8FAFC";
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.14, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.14, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0F172A";
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.14, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.14, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.42);
    ctx.lineTo(-r * 0.12, -r * 0.28);
    ctx.moveTo(r * 0.52, -r * 0.42);
    ctx.lineTo(r * 0.12, -r * 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.32);
    ctx.quadraticCurveTo(0, r * 0.1, r * 0.45, r * 0.32);
    ctx.stroke();
    ctx.restore();
  }

  // Reusable shell with 550 seeded levels, particles, popups, HUD & win/fail modals
  function makeArcadeEngine(api, gameId, config) {
    const winAudioType = config.winAudio || "angry"; // "angry" | "sheru"
    const title = config.title;
    const hint = config.hint || "";
    const goalLabel = config.goalLabel || "SCORE";

    let lvl = global.getNewGameLevel(gameId);
    let unlocked = global.getNewGameUnlocked ? global.getNewGameUnlocked(gameId) : lvl;
    let earnedStars = 0;
    let modalLock = 0;
    let mode = "play"; // "play" | "win" | "fail"
    let score = 0;
    let progress = 0;
    let progressMax = 100;
    let elapsed = 0;
    let shake = 0;
    let rng = global.mulberry32((lvl * 2654435761 + gameId.length * 97531) >>> 0);
    let particles = [];
    let popups = [];
    let modalButtons = [];
    let hudButtons = [];
    let state = null;
    let W = 360, H = 640;

    function syncSize() {
      const c = document.getElementById("gameCanvas");
      if (!c) return;
      const rect = c.getBoundingClientRect();
      W = Math.max(280, Math.round(rect.width || global.innerWidth));
      H = Math.max(400, Math.round(rect.height || global.innerHeight));
    }

    function burst(x, y, color, count) {
      for (let i = 0; i < (count || 10); i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 185;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          r: 2.5 + Math.random() * 3.5,
          color: color || "#FACC15"
        });
      }
    }

    function popup(x, y, text, color) {
      popups.push({ x, y, text, color: color || "#FEF08A", life: 0.85 });
    }

    function setProgress(cur, max) {
      progress = clamp(cur, 0, Math.max(1, max));
      progressMax = Math.max(1, max);
    }

    function addScore(n) {
      score = Math.max(0, Math.round(score + n));
      if (api && api.setCounter) api.setCounter(lvl);
    }

    function triggerWin(msg, starsArg) {
      if (mode !== "play") return;
      mode = "win";
      modalLock = 0.28;
      earnedStars = clamp(Math.floor(starsArg != null ? starsArg : 3), 1, 3);
      shake = 6;
      burst(W * 0.5, H * 0.42, "#FFD700", 24);
      burst(W * 0.5, H * 0.42, "#10E87C", 18);
      if (winAudioType === "sheru") global.playNewGameWinSheruAudio();
      else global.playNewGameWinAngryAudio();

      const st = global.__genzGetAppState ? global.__genzGetAppState() : global.appState;
      if (st) {
        st.gamesPlayed = (st.gamesPlayed || 0) + 1;
        const prevBest = (st.highScores && st.highScores[gameId]) || 0;
        const bestVal = Math.max(prevBest, lvl * 100 + score + earnedStars * 50);
        if (st.highScores) st.highScores[gameId] = bestVal;
        if (global.saveState) global.saveState();
      }
      if (global.setNewGameStars) global.setNewGameStars(gameId, lvl, earnedStars);
      const nextLvl = lvl < MAX_LEVEL ? lvl + 1 : MAX_LEVEL;
      unlocked = Math.max(unlocked, nextLvl);
      if (global.setNewGameUnlocked) global.setNewGameUnlocked(gameId, unlocked);
      global.setNewGameLevel(gameId, nextLvl);
      state.endMsg = msg || `Level ${lvl} Cleared!`;
    }

    function triggerFail(msg) {
      if (mode !== "play") return;
      mode = "fail";
      modalLock = 0.28;
      earnedStars = 0;
      shake = 12;
      burst(W * 0.5, H * 0.5, "#EF4444", 18);
      global.playNewGameFailAudio();
      state.endMsg = msg || `Try Again — Level ${lvl}`;
    }

    const helper = {
      get W() { return W; },
      get H() { return H; },
      get lvl() { return lvl; },
      get elapsed() { return elapsed; },
      get rng() { return rng; },
      get score() { return score; },
      get mode() { return mode; },
      setShake(v) { shake = Math.max(shake, v); },
      burst, popup, setProgress, addScore,
      win: triggerWin,
      fail: triggerFail,
      hitBox(px, py, b) { return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h; }
    };

    function startLvl(targetLvl) {
      syncSize();
      lvl = clamp(Math.floor(targetLvl || 1), 1, MAX_LEVEL);
      unlocked = Math.max(unlocked, lvl);
      global.setNewGameLevel(gameId, lvl);
      if (global.setNewGameUnlocked) global.setNewGameUnlocked(gameId, unlocked);
      mode = "play";
      modalLock = 0;
      earnedStars = 0;
      score = 0;
      progress = 0;
      progressMax = 100;
      elapsed = 0;
      shake = 0;
      particles = [];
      popups = [];
      rng = global.mulberry32((lvl * 2654435761 + gameId.charCodeAt(0) * 1315423911 + gameId.length * 97531) >>> 0);
      state = config.init(helper) || {};
      if (api && api.setCounter) api.setCounter(lvl);
    }

    const canvas = document.getElementById("gameCanvas");
    const getPt = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    function handleButtons(pt, list) {
      for (let i = 0; i < list.length; i++) {
        if (helper.hitBox(pt.x, pt.y, list[i])) {
          list[i].onClick();
          return true;
        }
      }
      return false;
    }

    const isLive = () => (global.__genzIsActive ? global.__genzIsActive() : true) && !(global.__genzIsPaused ? global.__genzIsPaused() : false);

    function onDown(e) {
      if (!isLive()) return;
      const pt = getPt(e);
      if (mode !== "play") {
        if (modalLock <= 0) handleButtons(pt, modalButtons);
        return;
      }
      if (handleButtons(pt, hudButtons)) return;
      if (config.onDown) config.onDown(state, pt, helper, e);
    }
    function onMove(e) {
      if (!isLive() || mode !== "play") return;
      if (config.onMove) config.onMove(state, getPt(e), helper, e);
    }
    function onUp(e) {
      if (!isLive() || mode !== "play") return;
      if (config.onUp) config.onUp(state, getPt(e), helper, e);
    }
    function onKey(e) {
      if (!isLive()) return;
      if (mode !== "play") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startLvl(mode === "win" && lvl < MAX_LEVEL ? lvl + 1 : lvl);
        }
        return;
      }
      if (config.onKey) config.onKey(state, e, helper);
    }

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);

    function drawHud(ctx) {
      hudButtons = [];
      ctx.save();
      roundRectFill(ctx, 12, 60, W - 24, 48, 14, "rgba(9,13,11,0.82)", "rgba(250,204,21,0.65)", 1.8);

      // Prev / Next quick level buttons
      const prevBtn = { x: 18, y: 69, w: 28, h: 30, onClick: () => startLvl(lvl - 1) };
      const nextBtn = { x: 120, y: 69, w: 28, h: 30, onClick: () => startLvl(lvl + 1) };
      roundRectFill(ctx, prevBtn.x, prevBtn.y, prevBtn.w, prevBtn.h, 8, "rgba(255,255,255,0.1)", null);
      roundRectFill(ctx, nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, 8, "rgba(255,255,255,0.1)", null);
      ctx.fillStyle = "#FACC15";
      ctx.font = "900 13px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◀", prevBtn.x + 14, prevBtn.y + 20);
      ctx.fillText("▶", nextBtn.x + 14, nextBtn.y + 20);
      ctx.fillText(`LVL ${lvl}`, 83, 89);
      hudButtons.push(prevBtn, nextBtn);

      // Progress bar
      const barX = 156;
      const barW = Math.max(60, W - 238);
      roundRectFill(ctx, barX, 78, barW, 12, 6, "rgba(255,255,255,0.14)", null);
      const frac = clamp(progress / Math.max(1, progressMax), 0, 1);
      if (frac > 0.01) {
        const bg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        bg.addColorStop(0, "#22C55E");
        bg.addColorStop(1, "#FACC15");
        roundRectFill(ctx, barX, 78, barW * frac, 12, 6, bg, null);
      }

      // Score right
      ctx.textAlign = "right";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "900 13px 'Trebuchet MS', sans-serif";
      ctx.fillText(`${score}`, W - 22, 83);
      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 8.5px 'Trebuchet MS', sans-serif";
      ctx.fillText(goalLabel, W - 22, 96);

      // Hint pill
      if (hint && elapsed < 3.6 && mode === "play") {
        const alpha = elapsed > 2.8 ? clamp(1 - (elapsed - 2.8) / 0.8, 0, 1) : 1;
        ctx.globalAlpha = alpha;
        roundRectFill(ctx, W * 0.5 - 125, 114, 250, 24, 12, "rgba(9,13,11,0.72)", "rgba(250,204,21,0.38)", 1.2);
        ctx.fillStyle = "#E2E8F0";
        ctx.textAlign = "center";
        ctx.font = "800 11px 'Trebuchet MS', sans-serif";
        ctx.fillText(hint, W * 0.5, 130);
      }
      ctx.restore();
    }

    function drawModal(ctx) {
      modalButtons = [];
      ctx.save();
      ctx.fillStyle = "rgba(2,6,23,0.76)";
      ctx.fillRect(0, 0, W, H);
      const cw = Math.min(312, W - 36);
      const ch = 250;
      const cx = (W - cw) / 2;
      const cy = (H - ch) / 2;
      const isWin = mode === "win";

      roundRectFill(ctx, cx, cy, cw, ch, 22, "#0E1612", isWin ? "#FACC15" : "#EF4444", 3);
      global.drawHeroFaceHead(ctx, W * 0.5, cy + 44, 28, 0, isWin ? "#22C55E" : "#EF4444");

      ctx.textAlign = "center";
      ctx.fillStyle = isWin ? "#4ADE80" : "#F87171";
      ctx.font = "900 21px 'Trebuchet MS', sans-serif";
      ctx.fillText(isWin ? `LEVEL ${lvl} CLEARED!` : "GAME OVER!", W * 0.5, cy + 96);

      ctx.fillStyle = "#CBD5E1";
      ctx.font = "700 12.5px 'Trebuchet MS', sans-serif";
      ctx.fillText(state.endMsg || `${title} · Score ${score}`, W * 0.5, cy + 118);

      const starStr = "★".repeat(earnedStars || 3) + "☆".repeat(Math.max(0, 3 - (earnedStars || 3)));
      ctx.fillStyle = "#FFD700";
      ctx.font = "900 14px 'Trebuchet MS', sans-serif";
      ctx.fillText(isWin ? `${starStr}  SCORE: ${score}` : `BEST TRY · LEVEL ${lvl}/${MAX_LEVEL}`, W * 0.5, cy + 140);

      const priBtn = {
        x: cx + 20, y: cy + 154, w: cw - 40, h: 44,
        onClick: () => startLvl(isWin && lvl < MAX_LEVEL ? lvl + 1 : lvl)
      };
      roundRectFill(ctx, priBtn.x, priBtn.y, priBtn.w, priBtn.h, 12, isWin ? "#FACC15" : "#22C55E", "#052E16", 2);
      ctx.fillStyle = "#090D0B";
      ctx.font = "900 15px 'Trebuchet MS', sans-serif";
      ctx.fillText(isWin ? (lvl < MAX_LEVEL ? `NEXT LEVEL (${lvl + 1}) ▶` : "PLAY AGAIN") : "RETRY LEVEL", W * 0.5, priBtn.y + 28);
      modalButtons.push(priBtn);

      const half = (cw - 50) / 2;
      const reBtn = { x: cx + 20, y: cy + 206, w: half, h: 32, onClick: () => startLvl(lvl) };
      const hmBtn = { x: cx + 30 + half, y: cy + 206, w: half, h: 32, onClick: () => global.closeGameOverlay() };
      roundRectFill(ctx, reBtn.x, reBtn.y, reBtn.w, reBtn.h, 10, "#1E293B", "#22C55E", 1.5);
      roundRectFill(ctx, hmBtn.x, hmBtn.y, hmBtn.w, hmBtn.h, 10, "#1E293B", "#94A3B8", 1.5);
      ctx.fillStyle = "#4ADE80";
      ctx.font = "800 12px 'Trebuchet MS', sans-serif";
      ctx.fillText("REPLAY", reBtn.x + half / 2, reBtn.y + 21);
      ctx.fillStyle = "#F8FAFC";
      ctx.fillText("HOME", hmBtn.x + half / 2, hmBtn.y + 21);
      modalButtons.push(reBtn, hmBtn);
      ctx.restore();
    }

    return {
      onStart() { startLvl(lvl); },
      getStats() { return api && api.getSessionStats ? api.getSessionStats() : { score, coins: 0 }; },
      update(dt) {
        if (!state) startLvl(lvl);
        if (shake > 0) shake = Math.max(0, shake - dt * 28);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
          popups[i].y -= 42 * dt; popups[i].life -= dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }
        if (mode !== "play") {
          if (modalLock > 0) modalLock = Math.max(0, modalLock - dt);
          return;
        }
        elapsed += dt;
        if (config.update) config.update(state, dt, helper);
      },
      draw(ctx) {
        if (!state) startLvl(lvl);
        syncSize();
        ctx.save();
        if (shake > 0.2) {
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }
        config.draw(ctx, state, helper);

        // Particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Floating popups
        for (let i = 0; i < popups.length; i++) {
          const pp = popups[i];
          ctx.globalAlpha = clamp(pp.life * 1.4, 0, 1);
          ctx.font = "900 16px 'Trebuchet MS', sans-serif";
          ctx.textAlign = "center";
          ctx.strokeStyle = "#090D0B"; ctx.lineWidth = 4;
          ctx.strokeText(pp.text, pp.x, pp.y);
          ctx.fillStyle = pp.color;
          ctx.fillText(pp.text, pp.x, pp.y);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        drawHud(ctx);
        if (mode !== "play") drawModal(ctx);
      },
      destroy() {
        canvas.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("keydown", onKey);
      }
    };
  }

  /* =========================================================================
     1. FIGHT KARO (1V1 DOJO BRAWLER — WIN: SHERU DIALOGUE)
     ========================================================================= */
  global.createFightKaroV2 = function (api) {
    return makeArcadeEngine(api, "fightKaro", {
      title: "Fight Karo",
      winAudio: "sheru",
      goalLabel: "K.O.",
      hint: "PUNCH • KICK • BLOCK to KO the Rival!",
      init(h) {
        const diff = Math.min(1, h.lvl / 180);
        const eMax = Math.round(115 + h.lvl * 2.35);
        return {
          pHp: 100, eHp: eMax, eMax,
          pAction: "idle", pTimer: 0, eAction: "idle", eTimer: 0,
          eCd: Math.max(0.42, 1.15 - diff * 0.68),
          eBlocking: false, eBlockCd: 1.8, feintTimer: 0,
          combo: 0, blocking: false, flashP: 0, flashE: 0, btns: [], hue: (h.lvl * 37) % 360
        };
      },
      onDown(s, pt, h) {
        for (const b of s.btns) {
          if (h.hitBox(pt.x, pt.y, b)) {
            if (b.id === "block") { s.blocking = true; s.pAction = "block"; s.pTimer = 0.45; }
            else if (s.pTimer <= 0.08) {
              const dmg = b.id === "kick" ? 19 : 11;
              s.pAction = b.id; s.pTimer = b.id === "kick" ? 0.34 : 0.22; s.blocking = false;
              const rivalBlocks = s.eBlocking || (h.lvl >= 3 && h.rng() < Math.min(0.42, 0.14 + h.lvl * 0.004));
              if (rivalBlocks && b.id === "punch") {
                s.combo = 0; s.eAction = "block"; s.eTimer = 0.22;
                h.popup(h.W * 0.66, h.H * 0.45, "GUARDED!", "#38BDF8");
                h.burst(h.W * 0.60, h.H * 0.56, "#38BDF8", 7);
              } else {
                const eff = rivalBlocks ? Math.round(dmg * 0.55) : dmg + s.combo * 2;
                s.eHp = Math.max(0, s.eHp - eff);
                s.combo += 1; s.flashE = 0.16;
                h.addScore(eff * 3); h.setShake(b.id === "kick" ? 7 : 4);
                h.burst(h.W * 0.66, h.H * 0.56, b.id === "kick" ? "#EF4444" : "#FACC15", 10);
                h.popup(h.W * 0.66, h.H * 0.45, s.combo > 2 ? `COMBO x${s.combo}!` : `-${eff}`, "#FEF08A");
                if (s.eHp <= 0) h.win(`K.O. Victory! Combo x${s.combo}`);
              }
            }
            return;
          }
        }
      },
      onUp(s) { s.blocking = false; },
      onKey(s, e, h) {
        if (e.key === "a" || e.key === "ArrowLeft") this.onDown(s, { x: s.btns[0].x + 5, y: s.btns[0].y + 5 }, h);
        else if (e.key === "d" || e.key === "ArrowRight") this.onDown(s, { x: s.btns[1].x + 5, y: s.btns[1].y + 5 }, h);
        else if (e.key === " ") this.onDown(s, { x: s.btns[2].x + 5, y: s.btns[2].y + 5 }, h);
      },
      update(s, dt, h) {
        if (s.pTimer > 0) s.pTimer = Math.max(0, s.pTimer - dt);
        else if (!s.blocking) s.pAction = "idle";
        if (s.eTimer > 0) s.eTimer = Math.max(0, s.eTimer - dt);
        else { s.eAction = "idle"; s.eBlocking = false; }
        if (s.flashP > 0) s.flashP -= dt;
        if (s.flashE > 0) s.flashE -= dt;
        const enraged = s.eHp < s.eMax * 0.4;
        s.eCd -= dt * (enraged ? 1.38 : 1.0);
        if (s.eCd <= 0) {
          s.eCd = Math.max(0.38, 1.25 - Math.min(0.75, h.lvl * 0.008)) + h.rng() * 0.35;
          if (h.lvl >= 2 && h.rng() < 0.24) {
            s.eBlocking = true; s.eAction = "block"; s.eTimer = 0.48;
          } else {
            s.eAction = "attack"; s.eTimer = 0.26;
            if (s.blocking || s.pAction === "block") {
              h.popup(h.W * 0.34, h.H * 0.46, "BLOCKED!", "#38BDF8");
              h.burst(h.W * 0.45, h.H * 0.56, "#38BDF8", 7);
            } else {
              const ed = Math.round((enraged ? 13 : 10) + Math.min(18, h.lvl * 0.1));
              s.pHp = Math.max(0, s.pHp - ed); s.combo = 0; s.flashP = 0.2;
              h.setShake(8); h.popup(h.W * 0.32, h.H * 0.45, enraged ? `RAGE -${ed}!` : `-${ed}`, "#F87171");
              if (s.pHp <= 0) h.fail(`Knocked out on Level ${h.lvl}!`);
            }
          }
        }
        h.setProgress(s.eMax - s.eHp, s.eMax);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#1E1B4B", "#4C1D95", "#F97316", h.elapsed * 6, "sunset");
        // Pagoda silhouette
        ctx.fillStyle = "#1E1B4B";
        const px = h.W * 0.5, gy = h.H * 0.72;
        roundRectFill(ctx, px - 42, gy - 120, 84, 120, 4, "#312E81", "#FACC15", 1.5);
        roundRectFill(ctx, px - 64, gy - 134, 128, 18, 6, "#991B1B", "#FACC15", 1.5);
        // Floor
        ctx.fillStyle = "#451A03"; ctx.fillRect(0, gy, h.W, h.H - gy);
        ctx.fillStyle = "#D97706"; ctx.fillRect(0, gy, h.W, 8);

        // HP bars
        const bw = (h.W - 56) / 2;
        roundRectFill(ctx, 18, 124, bw, 16, 8, "#0F172A", "#22C55E", 1.5);
        roundRectFill(ctx, 20, 126, (bw - 4) * (s.pHp / 100), 12, 6, "#22C55E");
        roundRectFill(ctx, h.W - 18 - bw, 124, bw, 16, 8, "#0F172A", "#EF4444", 1.5);
        roundRectFill(ctx, h.W - 16 - bw + (bw - 4) * (1 - s.eHp / s.eMax), 126, (bw - 4) * (s.eHp / s.eMax), 12, 6, "#EF4444");

        // Fighters
        const lungeP = s.pAction === "punch" ? 26 : s.pAction === "kick" ? 34 : 0;
        const lungeE = s.eAction === "attack" ? -28 : 0;
        drawHeroBody(ctx, h.W * 0.30 + lungeP, gy - 44, 1.48, s.pAction === "kick" ? -0.14 : 0, {
          shadow: true, body: s.flashP > 0 ? "#EF4444" : "#DC2626", armY: s.blocking ? -12 : 4, ring: "#22C55E"
        });
        ctx.save();
        ctx.translate(h.W * 0.70 + lungeE, gy - 44);
        ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 32, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
        roundRectFill(ctx, -18, -10, 36, 38, 10, s.flashE > 0 ? "#FEF08A" : "#1E293B", "#EF4444", 2);
        ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 8; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-8, 28); ctx.lineTo(-12, 48); ctx.moveTo(8, 28); ctx.lineTo(12, 48); ctx.stroke();
        drawEnemyHead(ctx, 0, -28, 24, "#F3C6A5");
        ctx.restore();

        // Action Buttons
        const by = h.H - 84, gap = 10, cw = (h.W - 36 - gap * 2) / 3;
        s.btns = [
          { id: "punch", x: 18, y: by, w: cw, h: 58, lbl: "PUNCH", bg: "#FACC15", fg: "#111111" },
          { id: "kick", x: 18 + cw + gap, y: by, w: cw, h: 58, lbl: "KICK", bg: "#EF4444", fg: "#FFFFFF" },
          { id: "block", x: 18 + (cw + gap) * 2, y: by, w: cw, h: 58, lbl: "BLOCK", bg: "#38BDF8", fg: "#090D0B" }
        ];
        s.btns.forEach((b) => {
          roundRectFill(ctx, b.x, b.y, b.w, b.h, 14, b.bg, "#090D0B", 2.5);
          ctx.fillStyle = b.fg; ctx.font = "900 15px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
          ctx.fillText(b.lbl, b.x + b.w / 2, b.y + 35);
        });
      }
    });
  };

  /* =========================================================================
     2. GARAM ANDY (TAWA COOKING TIMING — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createGaramAndyV2 = function (api) {
    return makeArcadeEngine(api, "garamAndy", {
      title: "Garam Andy",
      winAudio: "angry",
      goalLabel: "ORDERS",
      hint: "TAP when needle hits the GOLDEN ZONE!",
      init(h) {
        const need = Math.min(15, 4 + Math.floor(h.lvl / 32));
        return {
          need, done: 0, misses: 0, maxMiss: Math.max(2, 3 - Math.floor(h.lvl / 120)),
          needle: 0, dir: 1, speed: 1.15 + Math.min(2.1, h.lvl * 0.011),
          zoneCenter: 0.3 + h.rng() * 0.4, zoneW: Math.max(0.085, 0.24 - h.lvl * 0.0006),
          zoneMove: h.lvl >= 3 ? Math.min(0.24, 0.06 + h.lvl * 0.0012) : 0,
          flipAnim: 0
        };
      },
      onDown(s, pt, h) {
        if (Math.abs(s.needle - s.zoneCenter) <= s.zoneW * 0.52) {
          s.done += 1; s.flipAnim = 0.35;
          s.speed = Math.min(3.5, s.speed * 1.045);
          h.addScore(100); h.burst(h.W * 0.5, h.H * 0.54, "#FACC15", 14);
          h.popup(h.W * 0.5, h.H * 0.4, `ORDER #${s.done} PERFECT!`, "#4ADE80");
          s.zoneCenter = 0.18 + h.rng() * 0.64;
          if (s.done >= s.need) h.win(`Served ${s.need} Hot Orders!`);
        } else {
          s.misses += 1; h.setShake(8);
          h.popup(h.W * 0.5, h.H * 0.42, "BURNT!", "#F87171");
          if (s.misses >= s.maxMiss) h.fail(`Burnt ${s.maxMiss} Orders!`);
        }
      },
      onKey(s, e, h) { if (e.key === " ") this.onDown(s, { x: h.W * 0.5, y: h.H * 0.5 }, h); },
      update(s, dt, h) {
        const surge = h.lvl >= 6 ? 1 + Math.sin(h.elapsed * 3.1) * 0.26 : 1;
        s.needle += s.dir * s.speed * surge * dt;
        if (s.needle >= 1) { s.needle = 1; s.dir = -1; }
        if (s.needle <= 0) { s.needle = 0; s.dir = 1; }
        if (s.zoneMove > 0) {
          s.zoneCenter = clamp(s.zoneCenter + Math.sin(h.elapsed * 2.2) * s.zoneMove * dt, 0.15, 0.85);
        }
        if (s.flipAnim > 0) s.flipAnim = Math.max(0, s.flipAnim - dt);
        h.setProgress(s.done, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#7C2D12", "#EA580C", "#FEF3C7", h.elapsed * 12, "sunset");
        drawHeroBody(ctx, h.W * 0.5, h.H * 0.31, 1.35, 0, { body: "#FFFFFF", ring: "#FACC15" });

        // Sizzling Tawa pan
        const py = h.H * 0.58 - Math.sin(s.flipAnim * Math.PI * 2.8) * 32;
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath(); ctx.ellipse(h.W * 0.5, h.H * 0.61, 118, 34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1E293B"; ctx.strokeStyle = "#F59E0B"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(h.W * 0.5, h.H * 0.57, 114, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Egg / Omelette
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath(); ctx.ellipse(h.W * 0.5, py - 10, 56, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F59E0B";
        ctx.beginPath(); ctx.arc(h.W * 0.5, py - 11, 20, 0, Math.PI * 2); ctx.fill();

        // Timing Gauge
        const gx = 32, gw = h.W - 64, gy = h.H * 0.78;
        roundRectFill(ctx, gx, gy, gw, 30, 15, "#0F172A", "#FACC15", 2.5);
        roundRectFill(ctx, gx + (s.zoneCenter - s.zoneW / 2) * gw, gy + 3, s.zoneW * gw, 24, 10, "#22C55E", "#FEF08A", 1.5);
        const nx = gx + s.needle * gw;
        roundRectFill(ctx, nx - 5, gy - 8, 10, 46, 5, "#FEF08A", "#111111", 2);

        ctx.textAlign = "center"; ctx.fillStyle = "#FFFFFF"; ctx.font = "900 15px 'Trebuchet MS', sans-serif";
        ctx.fillText(`ORDERS ${s.done}/${s.need}   •   MISTAKES ${s.misses}/${s.maxMiss}`, h.W * 0.5, gy - 22);
      }
    });
  };

  /* =========================================================================
     3. FLYING TIGER (TAP TO FLY SPIKE DODGER — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createFlyingTigerGame = function (api) {
    return makeArcadeEngine(api, "flyingTiger", {
      title: "Flying Tiger",
      winAudio: "angry",
      goalLabel: "GATES",
      hint: "TAP to flap wings & fly through gates!",
      init(h) {
        const gates = [];
        const need = Math.min(22, 6 + Math.floor(h.lvl / 24));
        const gapSize = Math.max(114, 184 - h.lvl * 0.22);
        for (let i = 0; i < need; i++) {
          const gy = 175 + h.rng() * (h.H - 360);
          gates.push({
            x: h.W + 130 + i * Math.max(168, 224 - h.lvl * 0.14),
            gy, gap: gapSize,
            move: h.lvl >= 3 ? (h.rng() > 0.5 ? 1 : -1) * (36 + Math.min(72, h.lvl * 0.2)) : 0,
            passed: false
          });
        }
        const windY = h.lvl >= 6 ? (h.rng() < 0.5 ? -1 : 1) * Math.min(110, 28 + h.lvl * 0.35) : 0;
        return { x: h.W * 0.25, y: h.H * 0.48, vy: 0, speed: 175 + Math.min(185, h.lvl * 0.58), windY, gates, passed: 0, need, flap: 0 };
      },
      onDown(s) { s.vy = -345; s.flap = 0.24; },
      onKey(s, e) { if (e.key === " " || e.key === "ArrowUp") { s.vy = -345; s.flap = 0.24; } },
      update(s, dt, h) {
        s.vy += (920 + Math.sin(h.elapsed * 2.5) * s.windY) * dt;
        s.y += s.vy * dt;
        if (s.flap > 0) s.flap -= dt;
        if (s.y < 112 || s.y > h.H - 22) { h.fail("Crashed into the spikes!"); return; }
        for (const g of s.gates) {
          g.x -= s.speed * dt;
          if (g.move) g.gy = clamp(g.gy + Math.sin(h.elapsed * 2.6 + g.x * 0.01) * g.move * dt, 180, h.H - 180);
          if (!g.passed && g.x + 24 < s.x) {
            g.passed = true; s.passed += 1; h.addScore(50);
            h.burst(s.x, s.y, "#FACC15", 6);
            if (s.passed >= s.need) h.win(`Cleared all ${s.need} Sky Gates!`);
          }
          if (Math.abs(g.x - s.x) < 30 && Math.abs(s.y - g.gy) > g.gap * 0.46) {
            h.fail("Hit a Spiked Tower!"); return;
          }
        }
        h.setProgress(s.passed, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#BAE6FD", h.elapsed * s.speed * 0.45, "day");
        for (const g of s.gates) {
          if (g.x < -60 || g.x > h.W + 60) continue;
          const topH = g.gy - g.gap * 0.5;
          const botY = g.gy + g.gap * 0.5;
          roundRectFill(ctx, g.x - 24, 0, 48, Math.max(0, topH), 8, "#1E293B", "#EF4444", 3);
          roundRectFill(ctx, g.x - 24, botY, 48, h.H - botY, 8, "#1E293B", "#EF4444", 3);
          ctx.fillStyle = "#FACC15"; ctx.beginPath(); ctx.arc(g.x, g.gy, 10, 0, Math.PI * 2); ctx.fill();
        }
        // Winged hero
        const wingAng = s.flap > 0 ? -0.55 : Math.sin(h.elapsed * 14) * 0.35;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(clamp(s.vy / 650, -0.45, 0.5));
        ctx.fillStyle = "#B45309"; ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
        ctx.save(); ctx.rotate(wingAng);
        ctx.beginPath(); ctx.ellipse(-18, -8, 26, 11, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.rotate(-wingAng);
        ctx.beginPath(); ctx.ellipse(18, -8, 26, 11, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        global.drawHeroFaceHead(ctx, 0, 0, 20, 0, "#FACC15");
        ctx.restore();
      }
    });
  };

  /* =========================================================================
     4. SNAKE ROVER (CHAIN SMASH BLOCKS — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createSnakeRoverGame = function (api) {
    return makeArcadeEngine(api, "snakeRover", {
      title: "Snake Rover",
      winAudio: "angry",
      goalLabel: "ROWS",
      hint: "DRAG ← → to grab orbs & break low blocks!",
      init(h) {
        const need = Math.min(22, 7 + Math.floor(h.lvl / 24));
        const rows = [];
        for (let r = 0; r < need; r++) {
          const y = -r * Math.max(162, 192 - h.lvl * 0.14) - 120;
          const cols = 4;
          const safeIdx = Math.floor(h.rng() * cols);
          const blocks = [];
          for (let c = 0; c < cols; c++) {
            const val = c === safeIdx ? Math.max(1, Math.floor(1 + h.rng() * 3 + Math.min(3, h.lvl / 90))) : Math.round(6 + h.lvl * 0.14 + h.rng() * 8);
            blocks.push({ col: c, val, dead: false });
          }
          rows.push({ y, blocks, orbCol: Math.floor(h.rng() * cols), orbTaken: h.lvl >= 5 && r % 3 === 2, scored: false });
        }
        return { x: h.W * 0.5, targetX: h.W * 0.5, power: 5 + Math.floor(h.lvl / 65), speed: 148 + Math.min(145, h.lvl * 0.44), rows, cleared: 0, need, tail: [] };
      },
      onDown(s, pt, h) { s.targetX = clamp(pt.x, 30, h.W - 30); },
      onMove(s, pt, h) { s.targetX = clamp(pt.x, 30, h.W - 30); },
      update(s, dt, h) {
        s.x = lerp(s.x, s.targetX, Math.min(1, dt * 14));
        const py = h.H * 0.78;
        s.tail.unshift({ x: s.x, y: py + 18 });
        if (s.tail.length > 16) s.tail.pop();
        for (let i = 0; i < s.tail.length; i++) s.tail[i].y += 140 * dt;

        const cw = (h.W - 24) / 4;
        for (const r of s.rows) {
          r.y += s.speed * dt;
          if (!r.orbTaken && Math.abs(r.y - 78 - py) < 28) {
            const ox = 12 + (r.orbCol + 0.5) * cw;
            if (Math.abs(s.x - ox) < 34) {
              r.orbTaken = true; s.power += 4; h.addScore(40);
              h.popup(ox, r.y - 84, "+4 POWER!", "#4ADE80");
            }
          }
          if (!r.scored && r.y > py - 18 && r.y < py + 32) {
            const ci = clamp(Math.floor((s.x - 12) / cw), 0, 3);
            const blk = r.blocks[ci];
            if (blk && !blk.dead) {
              blk.dead = true; s.power -= blk.val; r.scored = true;
              h.burst(s.x, py - 10, "#22C55E", 12); h.setShake(5);
              if (s.power <= 0) { h.fail("Rover tail ran out of power!"); return; }
              s.cleared += 1; h.addScore(blk.val * 10);
              if (s.cleared >= s.need) h.win(`Smashed ${s.need} Block Walls!`);
            }
          }
        }
        h.setProgress(s.cleared, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0F172A", "#14532D", "#1E293B", h.elapsed * 40, "night");
        const cw = (h.W - 24) / 4;
        for (const r of s.rows) {
          if (r.y < -80 || r.y > h.H + 80) continue;
          if (!r.orbTaken) {
            const ox = 12 + (r.orbCol + 0.5) * cw;
            ctx.fillStyle = "#FACC15"; ctx.beginPath(); ctx.arc(ox, r.y - 78, 13, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#111"; ctx.font = "900 11px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillText("+4", ox, r.y - 74);
          }
          for (const b of r.blocks) {
            if (b.dead) continue;
            const bx = 14 + b.col * cw;
            const col = b.val <= 3 ? "#22C55E" : b.val <= 7 ? "#F59E0B" : "#EF4444";
            roundRectFill(ctx, bx, r.y, cw - 6, 48, 10, col, "#090D0B", 2);
            ctx.fillStyle = "#090D0B"; ctx.font = "900 18px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
            ctx.fillText(String(b.val), bx + (cw - 6) * 0.5, r.y + 30);
          }
        }
        // Snake tail segments
        for (let i = Math.min(s.tail.length - 1, Math.max(2, Math.floor(s.power / 2))); i >= 0; i--) {
          const seg = s.tail[i];
          ctx.fillStyle = i % 2 === 0 ? "#22C55E" : "#15803D";
          ctx.beginPath(); ctx.arc(seg.x, seg.y + i * 5, 11, 0, Math.PI * 2); ctx.fill();
        }
        // Rover chassis + Hero Head
        const py = h.H * 0.78;
        roundRectFill(ctx, s.x - 24, py - 8, 48, 30, 10, "#F59E0B", "#090D0B", 2.5);
        global.drawHeroFaceHead(ctx, s.x, py - 18, 17, 0, "#FACC15");
        ctx.fillStyle = "#090D0B"; ctx.font = "900 12px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(String(s.power), s.x, py + 12);
      }
    });
  };

  /* =========================================================================
     5. ROPE MUNCHER (CUT THE ROPE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createRopeMuncherV2 = function (api) {
    return makeArcadeEngine(api, "ropeMuncher", {
      title: "Rope Muncher",
      winAudio: "angry",
      goalLabel: "FEED",
      hint: "SWIPE or TAP the rope to drop candy into mouth!",
      init(h) {
        const cx = h.W * 0.5;
        if (h.lvl === 4) {
          const ancX = cx;
          const ancY = 158;
          const len = 108;
          return {
            ancX, ancY, len, ang: 0.06, av: 0,
            cut: false, bx: ancX + Math.sin(0.06) * len, by: ancY + Math.cos(0.06) * len, bvx: 0, bvy: 0,
            mx: cx, my: h.H * 0.80,
            mSpeed: 0,
            wind: 0,
            bombX: h.W * 0.14, bombY: h.H * 0.56, bomb2X: -999, bomb2Y: h.H * 0.44,
            bombSpeed: 0,
            graceTimer: 0.65
          };
        }
        const ancX = cx + (h.rng() - 0.5) * 150;
        const ancY = 162;
        const len = 112 + h.rng() * 58;
        const initAng = (h.rng() > 0.5 ? 1 : -1) * (0.72 + h.rng() * 0.38);
        const bombX = cx + (h.rng() > 0.5 ? 74 : -74);
        const bomb2X = h.lvl >= 5 ? cx + (bombX > cx ? -76 : 76) : -999;
        const safeBombY = Math.max(ancY + len + 58, h.H * 0.60);
        return {
          ancX, ancY, len, ang: initAng, av: 0,
          cut: false, bx: ancX + Math.sin(initAng) * len, by: ancY + Math.cos(initAng) * len, bvx: 0, bvy: 0,
          mx: cx + (h.rng() - 0.5) * 130, my: h.H * 0.80,
          mSpeed: h.lvl >= 3 ? Math.min(68, 22 + h.lvl * 0.16) : 0,
          wind: h.lvl >= 4 ? (h.rng() < 0.5 ? -1 : 1) * Math.min(95, 24 + h.lvl * 0.3) : 0,
          bombX, bombY: safeBombY, bomb2X, bomb2Y: Math.max(ancY + len + 42, h.H * 0.48),
          bombSpeed: (h.lvl >= 2 ? 90 + Math.min(140, h.lvl * 0.35) : 0),
          graceTimer: 0.65
        };
      },
      onDown(s, pt, h) {
        if (s.graceTimer > 0.40) return;
        if (!s.cut && pt.y > 95 && pt.y < h.H * 0.65) {
          s.cut = true;
          const tang = s.av * s.len;
          s.bvx = Math.cos(s.ang) * tang * 0.9;
          s.bvy = -Math.sin(s.ang) * tang * 0.4;
          h.burst((s.ancX + s.bx) * 0.5, (s.ancY + s.by) * 0.5, "#FACC15", 8);
        }
      },
      onMove(s, pt, h) {
        if (s.graceTimer > 0.40) return;
        if (!s.cut && pt.y > 140 && pt.y < 360) this.onDown(s, pt, h);
      },
      update(s, dt, h) {
        if (s.graceTimer > 0) s.graceTimer = Math.max(0, s.graceTimer - dt);
        if (!s.cut) {
          s.av += -(9.8 * Math.sin(s.ang)) * (1.35 / (s.len / 110)) * dt * 0.95;
          s.av *= 0.999;
          s.ang += s.av * dt;
          s.bx = s.ancX + Math.sin(s.ang) * s.len;
          s.by = s.ancY + Math.cos(s.ang) * s.len;
        } else {
          s.bvx += s.wind * dt;
          s.bvy += 710 * dt;
          s.bx += s.bvx * dt; s.by += s.bvy * dt;
        }
        if (s.bombSpeed) s.bombX = h.W * 0.5 + Math.sin(h.elapsed * 2.4) * (h.W * 0.31);
        if (s.bomb2X > -100) s.bomb2X = h.W * 0.5 - Math.sin(h.elapsed * 2.8) * (h.W * 0.28);
        if (s.mSpeed) s.mx = h.W * 0.5 + Math.sin(h.elapsed * 1.6) * Math.min(h.W * 0.28, s.mSpeed * 1.8);
        if (s.cut && s.graceTimer <= 0 && (dist(s.bx, s.by, s.bombX, s.bombY) < 34 || (s.bomb2X > -100 && dist(s.bx, s.by, s.bomb2X, s.bomb2Y) < 30))) { h.fail("Candy hit the spike bomb!"); return; }
        if (dist(s.bx, s.by, s.mx, s.my) < 44) { h.addScore(150); h.win("Yum! Sweet Catch!"); return; }
        if (s.by > h.H + 35) { h.fail("Missed the Hero's mouth!"); }
        h.setProgress(s.cut ? 60 : 25, 100);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0EA5E9", "#38BDF8", "#E0F2FE", h.elapsed * 8, "day");
        // Rope
        if (!s.cut) {
          ctx.strokeStyle = "#92400E"; ctx.lineWidth = 5; ctx.setLineDash([7, 4]);
          ctx.beginPath(); ctx.moveTo(s.ancX, s.ancY); ctx.lineTo(s.bx, s.by); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = "#FACC15"; ctx.beginPath(); ctx.arc(s.ancX, s.ancY, 10, 0, Math.PI * 2); ctx.fill();
        // Swirl Candy
        ctx.fillStyle = "#EC4899"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(s.bx, s.by, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Moving Spike Bombs
        ctx.fillStyle = "#0F172A"; ctx.strokeStyle = "#EF4444"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(s.bombX, s.bombY, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#EF4444"; ctx.font = "900 18px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillText("✕", s.bombX, s.bombY + 6);
        if (s.bomb2X > -100) {
          ctx.fillStyle = "#0F172A"; ctx.strokeStyle = "#F97316"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(s.bomb2X, s.bomb2Y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#F97316"; ctx.fillText("✕", s.bomb2X, s.bomb2Y + 6);
        }
        // Hungry Hero target
        ctx.fillStyle = "#22C55E";
        ctx.beginPath(); ctx.arc(s.mx, s.my, 36, 0, Math.PI * 2); ctx.fill();
        global.drawHeroFaceHead(ctx, s.mx, s.my - 26, 22, 0, "#FACC15");
        ctx.fillStyle = "#7F1D1D";
        ctx.beginPath(); ctx.arc(s.mx, s.my + 8, 17, 0, Math.PI); ctx.fill();
      }
    });
  };

  /* =========================================================================
     6. STRETCH GUY (ELASTIC LIMB PUZZLE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createStretchGuyGame = function (api) {
    return makeArcadeEngine(api, "stretchGuy", {
      title: "Stretch Guy",
      winAudio: "angry",
      goalLabel: "CLIMB",
      hint: "DRAG hero body to green pegs, avoid saws!",
      init(h) {
        const saws = [];
        const cnt = Math.min(8, 3 + Math.floor(h.lvl / 38));
        for (let i = 0; i < cnt; i++) {
          saws.push({
            x: 70 + h.rng() * (h.W - 140), y: 210 + i * ((h.H - 360) / Math.max(1, cnt)),
            r: 22,
            vx: (i % 2 === 0 ? 1 : -1) * (88 + Math.min(165, h.lvl * 0.48)),
            vy: h.lvl >= 6 && i % 3 === 0 ? 48 + Math.min(70, h.lvl * 0.16) : 0
          });
        }
        return {
          bx: h.W * 0.5, by: h.H * 0.78, tx: h.W * 0.5, ty: h.H * 0.78, dragging: false,
          goalX: 70 + h.rng() * (h.W - 140), goalY: 165,
          pegs: [
            { x: 52, y: h.H * 0.84 }, { x: h.W - 52, y: h.H * 0.84 },
            { x: 52, y: h.H * 0.52 }, { x: h.W - 52, y: h.H * 0.52 }
          ],
          saws
        };
      },
      onDown(s, pt) { if (dist(pt.x, pt.y, s.bx, s.by) < 55) s.dragging = true; s.tx = pt.x; s.ty = pt.y; },
      onMove(s, pt) { if (s.dragging) { s.tx = pt.x; s.ty = pt.y; } },
      onUp(s) { s.dragging = false; },
      update(s, dt, h) {
        s.bx = lerp(s.bx, clamp(s.tx, 34, h.W - 34), Math.min(1, dt * 11));
        s.by = lerp(s.by, clamp(s.ty, 145, h.H - 42), Math.min(1, dt * 11));
        for (const sw of s.saws) {
          sw.x += sw.vx * dt;
          if (sw.vy) { sw.y += sw.vy * dt; if (sw.y < 190 || sw.y > h.H - 110) sw.vy *= -1; }
          if (sw.x < 36 || sw.x > h.W - 36) sw.vx *= -1;
          if (dist(s.bx, s.by, sw.x, sw.y) < sw.r + 18) { h.fail("Sliced by a Spinning Saw!"); return; }
        }
        const dGoal = dist(s.bx, s.by, s.goalX, s.goalY);
        h.setProgress(Math.max(0, 100 - dGoal / 5), 100);
        if (dGoal < 32) { h.addScore(180); h.win("Reached the Finish Smile!"); }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#2563EB", "#1E3A8A", h.elapsed * 5, "day");
        // Goal
        ctx.fillStyle = "#22C55E"; ctx.strokeStyle = "#FEF08A"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(s.goalX, s.goalY, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#052E16"; ctx.font = "900 12px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillText("GOAL", s.goalX, s.goalY + 4);
        // Elastic limbs to pegs
        ctx.strokeStyle = "#F8FAFC"; ctx.lineWidth = 10; ctx.lineCap = "round";
        for (const pg of s.pegs) {
          ctx.beginPath(); ctx.moveTo(pg.x, pg.y); ctx.lineTo(s.bx, s.by); ctx.stroke();
          ctx.fillStyle = "#38BDF8"; ctx.beginPath(); ctx.arc(pg.x, pg.y, 11, 0, Math.PI * 2); ctx.fill();
        }
        // Saws
        for (const sw of s.saws) {
          ctx.save(); ctx.translate(sw.x, sw.y); ctx.rotate(h.elapsed * 8);
          ctx.fillStyle = "#EF4444"; ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(0, 0, sw.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#FEF08A"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        global.drawHeroFaceHead(ctx, s.bx, s.by, 24, 0, "#FACC15");
      }
    });
  };

  /* =========================================================================
     7. SWING DASH (GRAPPLE PENDULUM — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createSwingDashGame = function (api) {
    return makeArcadeEngine(api, "swingDash", {
      title: "Swing Dash",
      winAudio: "angry",
      goalLabel: "DIST",
      hint: "HOLD to grapple hook, RELEASE to fly forward!",
      init(h) {
        const hooks = [];
        const spikes = [];
        const need = Math.min(11, 3 + Math.floor(h.lvl / 50));
        for (let i = 0; i < need; i++) {
          const hx = 185 + i * 190;
          const hy = 172 + (i % 2) * 38;
          const moveAmp = h.lvl >= 4 && i % 2 === 1 ? Math.min(34, 14 + h.lvl * 0.08) : 0;
          hooks.push({ x: hx, baseX: hx, y: hy, baseY: hy, moveAmp, spd: 1.5 + h.rng() * 1.1, ph: h.rng() * Math.PI * 2 });
          if (h.lvl >= 6 && i > 0 && i < need - 1 && h.rng() < 0.65) {
            spikes.push({ x: hx - 95, y: h.H * 0.48 + (h.rng() - 0.5) * 90, r: 16, rot: 0 });
          }
        }
        const wind = h.lvl >= 8 ? (h.rng() < 0.5 ? -1 : 1) * Math.min(55, 16 + h.lvl * 0.14) : 0;
        return { x: 64, y: h.H * 0.56, vx: 135, vy: 0, camX: 0, hooked: null, hooks, spikes, wind, finishX: hooks[need - 1].baseX + 175 };
      },
      onDown(s) {
        let best = null, bd = 265;
        for (const hk of s.hooks) {
          const d = dist(s.x, s.y, hk.x, hk.y);
          if (hk.x > s.x - 45 && d < bd) { bd = d; best = hk; }
        }
        if (best) s.hooked = { ref: best, x: best.x, y: best.y, r: clamp(bd, 85, 165) };
      },
      onUp(s) {
        if (s.hooked) { s.vx = Math.max(195, s.vx * 1.12); s.vy = Math.min(-180, s.vy - 95); s.hooked = null; }
      },
      onKey(s, e) { if (e.key === " ") this.onDown(s); },
      update(s, dt, h) {
        for (const hk of s.hooks) {
          if (hk.moveAmp > 0) {
            hk.ph += hk.spd * dt;
            hk.y = hk.baseY + Math.sin(hk.ph) * hk.moveAmp;
          }
        }
        for (const sp of s.spikes) sp.rot += 4.2 * dt;
        if (s.hooked) {
          s.hooked.x = s.hooked.ref.x;
          s.hooked.y = s.hooked.ref.y;
          s.vy += 580 * dt;
          s.vx += s.wind * 0.35 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
          const dx = s.x - s.hooked.x, dy = s.y - s.hooked.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > s.hooked.r) {
            const nx = dx / d, ny = dy / d;
            s.x = s.hooked.x + nx * s.hooked.r; s.y = s.hooked.y + ny * s.hooked.r;
            const dot = s.vx * nx + s.vy * ny;
            s.vx -= dot * nx; s.vy -= dot * ny;
            s.vx += 45 * dt;
          }
        } else {
          s.vy += 640 * dt;
          s.vx += s.wind * 0.25 * dt;
          s.x += s.vx * dt; s.y += s.vy * dt;
        }
        for (const sp of s.spikes) {
          if (dist(s.x, s.y, sp.x, sp.y) < sp.r + 14) { h.fail("Sliced by canyon saw!"); return; }
        }
        s.camX = lerp(s.camX, s.x - h.W * 0.28, Math.min(1, dt * 7));
        h.setProgress(s.x, s.finishX);
        if (s.x >= s.finishX) { h.addScore(200); h.win("Checkered Flag Reached!"); return; }
        if (s.y > h.H + 30) { h.fail("Fell into the sky canyon!"); }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#22C55E", s.camX, "day");
        ctx.save(); ctx.translate(-s.camX, 0);
        // Start & finish cliffs
        roundRectFill(ctx, -40, h.H * 0.64, 150, h.H, 10, "#1E293B", "#22C55E", 3);
        roundRectFill(ctx, s.finishX - 24, h.H * 0.60, 220, h.H, 10, "#1E293B", "#FACC15", 3);
        ctx.fillStyle = "#FACC15"; ctx.fillRect(s.finishX + 16, h.H * 0.60 - 70, 6, 70);
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(s.finishX + 22, h.H * 0.60 - 68, 36, 22);
        // Spinning Canyon Spikes
        for (const sp of s.spikes) {
          ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.rot);
          ctx.fillStyle = "#EF4444"; ctx.strokeStyle = "#FEF08A"; ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            const r = k % 2 === 0 ? sp.r + 5 : sp.r * 0.55;
            if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        // Hooks
        for (const hk of s.hooks) {
          ctx.fillStyle = hk.moveAmp > 0 ? "#38BDF8" : "#FACC15"; ctx.strokeStyle = "#090D0B"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(hk.x, hk.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (s.hooked) {
          ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(s.hooked.x, s.hooked.y); ctx.lineTo(s.x, s.y); ctx.stroke();
        }
        drawHeroBody(ctx, s.x, s.y, 0.92, clamp(s.vx / 480, -0.3, 0.35), { body: "#0F172A", ring: "#FACC15" });
        ctx.restore();
        if (Math.abs(s.wind) > 1) {
          ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.font = "900 11px 'Trebuchet MS', sans-serif"; ctx.textAlign = "right";
          ctx.fillText(`WIND ${s.wind > 0 ? "→" : "←"} ${Math.abs(Math.round(s.wind))}`, h.W - 16, 124);
        }
      }
    });
  };

  /* =========================================================================
     8. RACER OF MEMESTAN (STUNT DIRT BIKE — WIN: SHERU DIALOGUE)
     ========================================================================= */
  global.createRacerMemestanGame = function (api) {
    return makeArcadeEngine(api, "racerMemestan", {
      title: "Racer of Memestan",
      winAudio: "sheru",
      goalLabel: "FLAG",
      hint: "Hold GAS (right) • BRAKE/FLIP (left)!",
      init(h) {
        const finishX = 980 + Math.min(2200, h.lvl * 14);
        const hazards = [];
        if (h.lvl >= 3) {
          const count = Math.min(8, 1 + Math.floor(h.lvl / 25));
          for (let i = 0; i < count; i++) {
            hazards.push({ x: 380 + i * Math.max(240, (finishX - 500) / count) + h.rng() * 70, hit: false });
          }
        }
        return {
          x: 60, vx: 0, rot: 0, av: 0, gas: false, brk: false,
          finishX, hazards,
          amp: 36 + Math.min(44, h.lvl * 0.10), freq: 0.0082 + (h.lvl % 5) * 0.0012,
          groundY(wx, H) { return H * 0.68 - Math.sin(wx * this.freq) * this.amp - Math.sin(wx * this.freq * 2.25) * (this.amp * 0.30) - Math.cos(wx * this.freq * 0.6) * (this.amp * 0.16); },
          y: h.H * 0.62, vy: 0, airborne: false, camX: 0, flips: 0
        };
      },
      onDown(s, pt, h) { if (pt.x > h.W * 0.5) s.gas = true; else s.brk = true; },
      onUp(s) { s.gas = false; s.brk = false; },
      onKey(s, e) { if (e.key === "ArrowRight") s.gas = true; if (e.key === "ArrowLeft") s.brk = true; },
      update(s, dt, h) {
        if (s.gas) s.vx += 360 * dt;
        else if (s.brk) s.vx -= 220 * dt;
        else s.vx *= 0.985;
        s.vx = clamp(s.vx, -90, 440 + Math.min(90, h.lvl * 0.25));
        s.x += s.vx * dt;
        const gy = s.groundY(s.x, h.H) - 18;
        const slope = Math.atan2(s.groundY(s.x + 12, h.H) - s.groundY(s.x - 12, h.H), 24);
        if (s.y < gy - 3 || s.vy < 0) {
          s.airborne = true; s.vy += 680 * dt; s.y += s.vy * dt;
          if (s.brk) s.av -= 5.8 * dt;
          if (s.gas) s.av += 4.2 * dt;
          s.rot += s.av * dt;
        } else {
          if (s.airborne && Math.abs(Math.sin(s.rot - slope)) > 0.88) {
            h.fail("Bike Flipped Over!"); return;
          }
          s.airborne = false; s.y = gy; s.vy = 0; s.av *= 0.6;
          s.rot = lerp(s.rot, slope, Math.min(1, dt * 10));
        }
        for (const hz of s.hazards) {
          if (!hz.hit && Math.abs(s.x - hz.x) < 20 && !s.airborne) {
            hz.hit = true;
            s.vy = -275;
            s.vx *= 0.72;
            s.av += (s.vx > 0 ? -4.2 : 3.2);
          }
        }
        s.camX = lerp(s.camX, s.x - h.W * 0.25, Math.min(1, dt * 9));
        h.setProgress(s.x, s.finishX);
        if (s.x >= s.finishX) { h.addScore(250); h.win("Stunt Race Victory!"); }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#4C1D95", "#DB2777", "#F59E0B", s.camX, "sunset");
        ctx.save(); ctx.translate(-s.camX, 0);
        ctx.fillStyle = "#1E1B4B"; ctx.beginPath(); ctx.moveTo(s.camX - 20, h.H);
        for (let wx = s.camX - 20; wx <= s.camX + h.W + 40; wx += 18) ctx.lineTo(wx, s.groundY(wx, h.H));
        ctx.lineTo(s.camX + h.W + 40, h.H); ctx.closePath(); ctx.fill();
        // Seeded Bump/Barricade Hazards
        for (const hz of s.hazards) {
          if (hz.hit) continue;
          const hy = s.groundY(hz.x, h.H);
          roundRectFill(ctx, hz.x - 14, hy - 18, 28, 18, 4, "#EF4444", "#FACC15", 2);
        }
        // Finish Flag
        const fy = s.groundY(s.finishX, h.H);
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(s.finishX, fy - 76, 6, 76);
        ctx.fillStyle = "#22C55E"; ctx.fillRect(s.finishX + 6, fy - 74, 42, 24);
        // Bike + Hero
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.fillStyle = "#090D0B"; ctx.strokeStyle = "#38BDF8"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-20, 12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(22, 12, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        roundRectFill(ctx, -18, -4, 38, 12, 5, "#2563EB", "#FACC15", 1.8);
        global.drawHeroFaceHead(ctx, -2, -26, 16, 0, "#FACC15");
        ctx.restore(); ctx.restore();
        // Touch Pedals
        roundRectFill(ctx, 18, h.H - 80, 108, 52, 14, s.brk ? "#EF4444" : "rgba(15,23,42,0.8)", "#EF4444", 2);
        roundRectFill(ctx, h.W - 126, h.H - 80, 108, 52, 14, s.gas ? "#22C55E" : "rgba(15,23,42,0.8)", "#22C55E", 2);
        ctx.fillStyle = "#FFFFFF"; ctx.font = "900 14px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
        ctx.fillText("BRAKE", 72, h.H - 49); ctx.fillText("GAS", h.W - 72, h.H - 49);
      }
    });
  };

  /* =========================================================================
     9. INKROAD EDGE (DRAW BRIDGE CAR PUZZLE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createInkroadEdgeGame = function (api) {
    return makeArcadeEngine(api, "inkroadEdge", {
      title: "InkRoad Edge",
      winAudio: "angry",
      goalLabel: "FLAG",
      hint: "DRAG across the gap to draw your bridge, then release!",
      init(h) {
        const gapW = Math.min(h.W * 0.50, 118 + h.rng() * 72 + Math.min(44, h.lvl * 0.09));
        const ly = h.H * 0.62;
        const ry = clamp(ly + (h.rng() - 0.5) * 95, h.H * 0.48, h.H * 0.72);
        const lEnd = Math.round((h.W - gapW) * 0.45);
        const hazard = h.lvl >= 6 ? { x: lEnd + gapW * 0.5, y: Math.min(ly, ry) - 24, r: 16 } : null;
        const wind = h.lvl >= 5 ? (h.rng() < 0.5 ? -1 : 1) * Math.min(36, 10 + h.lvl * 0.08) : 0;
        const grav = 420 + Math.min(180, h.lvl * 0.35);
        return { lEnd, rStart: lEnd + gapW, ly, ry, hazard, wind, grav, pts: [], drawing: false, driving: false, cx: 44, cy: ly - 18, vx: 0 };
      },
      onDown(s, pt) { if (!s.driving) { s.pts = [pt]; s.drawing = true; } },
      onMove(s, pt) { if (s.drawing && s.pts.length < 180) { const last = s.pts[s.pts.length - 1]; if (dist(pt.x, pt.y, last.x, last.y) > 8) s.pts.push(pt); } },
      onUp(s) { if (s.drawing) { s.drawing = false; s.driving = true; s.vx = 185; } },
      update(s, dt, h) {
        if (!s.driving) return;
        s.cx += (s.vx + s.wind) * dt;
        let surfY = h.H + 100;
        if (s.cx <= s.lEnd + 6) surfY = s.ly;
        else if (s.cx >= s.rStart - 6) surfY = s.ry;
        else {
          for (let i = 0; i < s.pts.length - 1; i++) {
            const a = s.pts[i], b = s.pts[i + 1];
            const minX = Math.min(a.x, b.x) - 6, maxX = Math.max(a.x, b.x) + 6;
            if (s.cx >= minX && s.cx <= maxX) {
              const t = clamp((s.cx - a.x) / ((b.x - a.x) || 1), 0, 1);
              const py = lerp(a.y, b.y, t);
              if (py < surfY) surfY = py;
            }
          }
        }
        if (surfY < h.H && s.cy <= surfY + 12) s.cy = lerp(s.cy, surfY - 18, Math.min(1, dt * 16));
        else s.cy += s.grav * dt;
        if (s.hazard && dist(s.cx, s.cy, s.hazard.x, s.hazard.y) < s.hazard.r + 18) { h.fail("Crashed into hazard boulder!"); return; }
        h.setProgress(s.cx, s.rStart + 70);
        if (s.cx >= s.rStart + 64 && s.cy < s.ry + 10) { h.addScore(180); h.win("Bridge Held Strong!"); }
        else if (s.cy > h.H + 20) { h.fail("Car plunged into the canyon!"); }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#BAE6FD", h.elapsed * 5, "day");
        roundRectFill(ctx, 0, s.ly, s.lEnd, h.H - s.ly, 8, "#78350F", "#22C55E", 5);
        roundRectFill(ctx, s.rStart, s.ry, h.W - s.rStart, h.H - s.ry, 8, "#78350F", "#22C55E", 5);
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(s.rStart + 58, s.ry - 60, 5, 60);
        ctx.fillStyle = "#22C55E"; ctx.fillRect(s.rStart + 63, s.ry - 58, 30, 18);
        if (s.hazard) {
          ctx.fillStyle = "#DC2626"; ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(s.hazard.x, s.hazard.y, s.hazard.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#FFFFFF"; ctx.font = "900 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("✕", s.hazard.x, s.hazard.y + 5);
        }
        if (Math.abs(s.wind) > 1) {
          ctx.fillStyle = "#0F172A"; ctx.font = "900 11px 'Trebuchet MS', sans-serif"; ctx.textAlign = "right";
          ctx.fillText(`WIND ${s.wind > 0 ? "→" : "←"} ${Math.abs(Math.round(s.wind))}`, h.W - 16, 124);
        }
        if (s.pts.length > 1) {
          ctx.strokeStyle = "#92400E"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.beginPath(); ctx.moveTo(s.pts[0].x, s.pts[0].y);
          for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i].x, s.pts[i].y);
          ctx.stroke();
        }
        roundRectFill(ctx, s.cx - 24, s.cy - 10, 48, 22, 7, "#EF4444", "#090D0B", 2);
        global.drawHeroFaceHead(ctx, s.cx, s.cy - 20, 14, 0, "#FACC15");
        ctx.fillStyle = "#0F172A";
        ctx.beginPath(); ctx.arc(s.cx - 14, s.cy + 14, 7, 0, Math.PI * 2); ctx.arc(s.cx + 14, s.cy + 14, 7, 0, Math.PI * 2); ctx.fill();
      }
    });
  };

  /* =========================================================================
     10. HORSE MASTER (HURDLE STEEPLECHASE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createHorseMasterGame = function (api) {
    return makeArcadeEngine(api, "horseMaster", {
      title: "Horse Master",
      winAudio: "angry",
      goalLabel: "FENCES",
      hint: "TAP to jump over wooden fences & ditches!",
      init(h) {
        const need = Math.min(14, 5 + Math.floor(h.lvl / 40));
        const obs = [];
        let cursorX = h.W + 100;
        for (let i = 0; i < need; i++) {
          const isBird = h.lvl >= 4 && i > 0 && h.rng() < 0.28;
          obs.push({ x: cursorX, h: 36 + (i % 3) * 10, bird: isBird, yOff: isBird ? 86 + h.rng() * 18 : 0, done: false });
          cursorX += Math.max(195, 290 - h.lvl * 0.22) + (h.rng() * 48 - 18);
        }
        return { x: h.W * 0.22, y: 0, vy: 0, speed: 215 + Math.min(165, h.lvl * 0.4), obs, cleared: 0, need };
      },
      onDown(s) { if (s.y <= 3) s.vy = 450; },
      onKey(s, e) { if ((e.key === " " || e.key === "ArrowUp") && s.y <= 3) s.vy = 450; },
      update(s, dt, h) {
        if (s.y > 0 || s.vy > 0) { s.y += s.vy * dt; s.vy -= 1180 * dt; if (s.y < 0) { s.y = 0; s.vy = 0; } }
        for (const o of s.obs) {
          o.x -= s.speed * dt * (o.bird ? 1.15 : 1.0);
          if (!o.done && o.x + 14 < s.x) { o.done = true; s.cleared += 1; h.addScore(60); if (s.cleared >= s.need) h.win(`Jumped ${s.need} Hurdles!`); }
          if (o.bird) {
            if (Math.abs(o.x - s.x) < 20 && Math.abs((s.y + 42) - o.yOff) < 20) { h.fail("Hit a racing crow!"); return; }
          } else {
            if (Math.abs(o.x - s.x) < 22 && s.y < o.h - 4) { h.fail("Clipped a hurdle fence!"); return; }
          }
        }
        h.setProgress(s.cleared, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#22C55E", h.elapsed * s.speed * 0.45, "day");
        const gy = h.H * 0.72;
        ctx.fillStyle = "#78350F"; ctx.fillRect(0, gy, h.W, h.H - gy);
        ctx.fillStyle = "#16A34A"; ctx.fillRect(0, gy, h.W, 14);
        for (const o of s.obs) {
          if (o.x < -30 || o.x > h.W + 30) continue;
          if (o.bird) {
            const by = gy - o.yOff + Math.sin(h.elapsed * 14 + o.x * 0.05) * 6;
            ctx.fillStyle = "#0F172A";
            ctx.beginPath(); ctx.ellipse(o.x, by, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(o.x - 16, by - 4); ctx.lineTo(o.x - 4, by - 10); ctx.moveTo(o.x + 16, by - 4); ctx.lineTo(o.x + 4, by - 10); ctx.stroke();
          } else {
            roundRectFill(ctx, o.x - 10, gy - o.h, 20, o.h, 4, "#92400E", "#FEF08A", 2);
          }
        }
        const hy = gy - s.y - 26;
        roundRectFill(ctx, s.x - 28, hy, 56, 24, 10, "#B45309", "#111", 2);
        ctx.fillStyle = "#78350F"; ctx.fillRect(s.x + 14, hy - 18, 18, 22);
        global.drawHeroFaceHead(ctx, s.x - 4, hy - 22, 16, 0, "#FACC15");
      }
    });
  };

  /* =========================================================================
     11. RICOCHET (BOUNCE BULLET PUZZLE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createRicochetGame = function (api) {
    return makeArcadeEngine(api, "ricochet", {
      title: "Ricochet",
      winAudio: "angry",
      goalLabel: "TARGETS",
      hint: "DRAG to aim, RELEASE to bounce shots off walls!",
      init(h) {
        const targets = [];
        const cnt = Math.min(7, 3 + Math.floor(h.lvl / 55));
        for (let i = 0; i < cnt; i++) {
          targets.push({
            x: h.W * 0.65 + (i % 2) * 38 - 19,
            y: 185 + i * Math.min(68, (h.H - 280) / Math.max(2, cnt)),
            vy: h.lvl >= 4 && i % 2 === 0 ? (42 + Math.min(78, h.lvl * 0.2)) : 0,
            dead: false
          });
        }
        const wall = h.lvl >= 2 ? { x: h.W * 0.45, y: h.H * 0.46, w: 18, h: 112, rot: 0, spin: h.lvl >= 6 ? 1.1 + Math.min(1.4, h.lvl * 0.005) : 0 } : null;
        return { gx: 62, gy: h.H * 0.72, aiming: false, aimX: h.W * 0.6, aimY: h.H * 0.4, bullet: null, ammo: cnt + 1, wall, targets };
      },
      onDown(s, pt) { if (!s.bullet && s.ammo > 0) { s.aiming = true; s.aimX = pt.x; s.aimY = pt.y; } },
      onMove(s, pt) { if (s.aiming) { s.aimX = pt.x; s.aimY = pt.y; } },
      onUp(s) {
        if (s.aiming) {
          s.aiming = false; s.ammo -= 1;
          const dx = s.aimX - s.gx, dy = s.aimY - s.gy, d = Math.hypot(dx, dy) || 1;
          s.bullet = { x: s.gx, y: s.gy, vx: (dx / d) * 650, vy: (dy / d) * 650, bounces: 0 };
        }
      },
      update(s, dt, h) {
        for (const t of s.targets) {
          if (!t.dead && t.vy) { t.y += t.vy * dt; if (t.y < 155 || t.y > h.H - 65) t.vy *= -1; }
        }
        if (s.wall && s.wall.spin) s.wall.rot += s.wall.spin * dt;
        const alive = s.targets.filter((t) => !t.dead).length;
        h.setProgress(s.targets.length - alive, s.targets.length);
        if (s.bullet) {
          s.bullet.x += s.bullet.vx * dt; s.bullet.y += s.bullet.vy * dt;
          if (s.bullet.x < 22 || s.bullet.x > h.W - 22) { s.bullet.vx *= -1; s.bullet.bounces += 1; h.burst(s.bullet.x, s.bullet.y, "#FACC15", 5); }
          if (s.bullet.y < 120 || s.bullet.y > h.H - 22) { s.bullet.vy *= -1; s.bullet.bounces += 1; }
          if (s.wall && Math.abs(s.bullet.x - s.wall.x) < 18 && Math.abs(s.bullet.y - s.wall.y) < s.wall.h * 0.5) {
            s.bullet.vx *= -1; s.bullet.bounces += 1; h.burst(s.bullet.x, s.bullet.y, "#38BDF8", 6);
          }
          for (const t of s.targets) {
            if (!t.dead && dist(s.bullet.x, s.bullet.y, t.x, t.y) < 26) {
              t.dead = true; h.addScore(120); h.burst(t.x, t.y, "#EF4444", 12); h.popup(t.x, t.y - 16, "BOOM!", "#FEF08A");
            }
          }
          if (s.targets.every((t) => t.dead)) { h.win("All Targets Eliminated!"); return; }
          if (s.bullet.bounces >= 7) { s.bullet = null; if (s.ammo <= 0) h.fail("Out of ricochet bullets!"); }
        }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0F172A", "#1E293B", "#0F172A", 0, "night");
        ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 4; ctx.strokeRect(18, 118, h.W - 36, h.H - 136);
        if (s.wall) {
          ctx.save(); ctx.translate(s.wall.x, s.wall.y); ctx.rotate(s.wall.rot);
          roundRectFill(ctx, -s.wall.w * 0.5, -s.wall.h * 0.5, s.wall.w, s.wall.h, 4, "#334155", "#38BDF8", 2.5);
          ctx.restore();
        }
        if (s.aiming) {
          ctx.strokeStyle = "rgba(250,204,21,0.8)"; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(s.gx, s.gy); ctx.lineTo(s.aimX, s.aimY); ctx.stroke(); ctx.setLineDash([]);
        }
        for (const t of s.targets) if (!t.dead) drawEnemyHead(ctx, t.x, t.y, 19, "#DC2626");
        if (s.bullet) { ctx.fillStyle = "#FEF08A"; ctx.beginPath(); ctx.arc(s.bullet.x, s.bullet.y, 7, 0, Math.PI * 2); ctx.fill(); }
        drawHeroBody(ctx, s.gx, s.gy, 1.0, 0, { body: "#1E293B", ring: "#22C55E" });
        ctx.fillStyle = "#FACC15"; ctx.font = "900 13px 'Trebuchet MS', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(`AMMO: ${s.ammo}`, 28, h.H - 34);
      }
    });
  };

  /* =========================================================================
     12. CAUGHT CHOOR (3-LANE CHASE DODGE — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createCaughtChoorGame = function (api) {
    return makeArcadeEngine(api, "caughtChoor", {
      title: "Caught Choor",
      winAudio: "angry",
      goalLabel: "DIST",
      hint: "TAP left/right or swipe to dodge barriers!",
      init(h) {
        const obs = [];
        const waves = Math.min(20, 7 + Math.floor(h.lvl / 28));
        for (let i = 0; i < waves; i++) {
          const y = -i * Math.max(150, 178 - h.lvl * 0.12) - 120;
          const openLane = Math.floor(h.rng() * 3) - 1;
          const lanes = [-1, 0, 1].filter((l) => l !== openLane);
          const doubleWave = h.lvl >= 3 && h.rng() < Math.min(0.65, 0.25 + h.lvl * 0.015);
          const isSlider = !doubleWave && h.lvl >= 4 && h.rng() < 0.35;
          const firstLane = lanes[Math.floor(h.rng() * lanes.length)];
          obs.push({ lane: firstLane, baseLane: firstLane, slide: isSlider, ph: h.rng() * Math.PI * 2, y, done: false });
          if (doubleWave) {
            const secondLane = lanes.find((l) => l !== firstLane);
            obs.push({ lane: secondLane, baseLane: secondLane, slide: false, ph: 0, y, done: false });
          }
        }
        return { lane: 0, lx: 0, obs, speed: 230 + Math.min(185, h.lvl * 0.45), passed: 0, need: obs.length, biome: h.lvl % 3 };
      },
      onDown(s, pt, h) { if (pt.x < h.W * 0.4) s.lane = Math.max(-1, s.lane - 1); else if (pt.x > h.W * 0.6) s.lane = Math.min(1, s.lane + 1); },
      onKey(s, e) { if (e.key === "ArrowLeft") s.lane = Math.max(-1, s.lane - 1); if (e.key === "ArrowRight") s.lane = Math.min(1, s.lane + 1); },
      update(s, dt, h) {
        s.lx = lerp(s.lx, s.lane, Math.min(1, dt * 13));
        const py = h.H * 0.78;
        for (const o of s.obs) {
          o.y += s.speed * dt;
          if (o.slide) {
            o.ph += dt * 2.1;
            o.lane = Math.sin(o.ph) * 0.92;
          }
          if (!o.done && o.y > py + 24) { o.done = true; s.passed += 1; h.addScore(40); if (s.passed >= s.need) h.win("Escaped the Choor Chase!"); }
          if (Math.abs(o.y - py) < 28 && Math.abs(o.lane - s.lx) < 0.45) { h.fail("Caught by the barrier!"); return; }
        }
        h.setProgress(s.passed, s.need);
      },
      draw(ctx, s, h) {
        const bg = s.biome === 0 ? ["#EA580C", "#F59E0B", "#78350F"] : s.biome === 1 ? ["#0284C7", "#BAE6FD", "#E2E8F0"] : ["#166534", "#22C55E", "#14532D"];
        drawSkyParallax(ctx, h.W, h.H, bg[0], bg[1], bg[2], h.elapsed * 60, "day");
        const lw = (h.W - 56) / 3;
        ctx.fillStyle = "#1E293B"; ctx.fillRect(28, 108, h.W - 56, h.H);
        ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(28 + lw, 108); ctx.lineTo(28 + lw, h.H); ctx.moveTo(28 + lw * 2, 108); ctx.lineTo(28 + lw * 2, h.H); ctx.stroke();
        for (const o of s.obs) {
          if (o.y < 100 || o.y > h.H + 40) continue;
          const ox = h.W * 0.5 + o.lane * lw;
          roundRectFill(ctx, ox - 28, o.y - 16, 56, 32, 8, o.slide ? "#7C3AED" : "#EF4444", "#FEF08A", 2);
        }
        const px = h.W * 0.5 + s.lx * lw;
        drawHeroBody(ctx, px, h.H * 0.78, 1.0, 0, { body: "#B45309", stride: Math.sin(h.elapsed * 16) * 8 });
      }
    });
  };

  /* =========================================================================
     13. CATOMODI (HARD BEE PROTECTION — 10s TIMER, MULTI-HIVE, LAVA, SPIKES & MOVING PLATFORM)
     ========================================================================= */
  global.createCatomodiGame = function (api) {
    return makeArcadeEngine(api, "catomodi", {
      title: "Catomodi",
      winAudio: "angry",
      goalLabel: "10s SAFE",
      hint: "DRAW smart anchor dome — survive 10s vs pushing bees!",
      init(h) {
        const hiveCount = h.lvl >= 30 ? 4 : h.lvl >= 12 ? 3 : h.lvl >= 2 ? 2 : 1;
        const hives = [];
        for (let i = 0; i < hiveCount; i++) {
          const frac = hiveCount === 1 ? 0.5 : (0.18 + (i / (hiveCount - 1)) * 0.64);
          hives.push({ x: h.W * frac, y: 148 + (i % 2) * 24 });
        }
        const bees = [];
        const beesPerHive = Math.min(5, 2 + Math.floor(h.lvl / 30));
        const totalBees = Math.min(18, Math.max(4, hiveCount * beesPerHive));
        const maxBeeSpd = 215 + Math.min(165, h.lvl * 0.55);
        for (let i = 0; i < totalBees; i++) {
          const hv = hives[i % hives.length];
          bees.push({
            x: hv.x + (h.rng() - 0.5) * 32,
            y: hv.y + 18,
            vx: (h.rng() - 0.5) * 140,
            vy: 60 + h.rng() * 70,
            heavy: h.lvl >= 4 && i % 4 === 0,
            maxSpd: maxBeeSpd * (i % 4 === 0 && h.lvl >= 4 ? 1.18 : 1.0)
          });
        }
        const hasLava = h.lvl >= 2;
        const spikes = [];
        if (h.lvl >= 4) {
          const sc = h.lvl >= 20 ? 2 : 1;
          for (let i = 0; i < sc; i++) {
            spikes.push({
              x: h.W * (i === 0 ? 0.25 : 0.75),
              y: h.H * (i === 0 ? 0.56 : 0.44),
              r: 17,
              vx: (i === 0 ? 1 : -1) * (72 + Math.min(115, h.lvl * 0.35))
            });
          }
        }
        const maxInk = Math.max(220, 520 - h.lvl * 0.52);
        return {
          pts: [], inkUsed: 0, maxInk,
          drawing: false, released: false,
          survive: 0, target: 10.0,
          baseHx: h.W * 0.5, hx: h.W * 0.5, hy: h.H * 0.70,
          platAmp: h.lvl >= 2 ? Math.min(68, 22 + h.lvl * 0.25) : 0,
          platSpd: 1.35 + Math.min(1.4, h.lvl * 0.012),
          shieldOffX: 0, shieldOffY: 0, shieldStress: 0,
          hives, bees, hasLava, spikes
        };
      },
      onDown(s, pt) {
        if (!s.released) {
          s.pts = [pt]; s.inkUsed = 0; s.drawing = true;
        }
      },
      onMove(s, pt) {
        if (!s.drawing || s.pts.length >= 220) return;
        const last = s.pts[s.pts.length - 1];
        const seg = dist(pt.x, pt.y, last.x, last.y);
        if (seg > 7 && s.inkUsed + seg <= s.maxInk) {
          s.pts.push(pt);
          s.inkUsed += seg;
        }
      },
      onUp(s, pt, h) {
        if (!s.drawing) return;
        s.drawing = false;
        if (s.pts.length < 3) {
          s.pts = []; s.inkUsed = 0;
          h.popup(h.W * 0.5, h.H * 0.52, "Draw a shield dome first!", "#FACC15");
          return;
        }
        s.released = true;
      },
      update(s, dt, h) {
        // Spinning patrol spikes
        for (const sp of s.spikes) {
          sp.x += sp.vx * dt;
          if (sp.x < 34 || sp.x > h.W - 34) sp.vx *= -1;
        }
        if (!s.released) return;

        s.survive += dt;
        h.setProgress(s.survive, s.target);

        // Moving platform underneath the cat hero
        if (s.platAmp > 0) {
          s.hx = s.baseHx + Math.sin(s.survive * s.platSpd) * s.platAmp;
        }
        // Subtle shield gravity drop + recovery damping
        s.shieldOffX *= Math.pow(0.28, dt);
        s.shieldOffY = clamp(s.shieldOffY + 8 * dt, -30, 34);
        s.shieldStress = Math.max(0, s.shieldStress - dt * 2.2);

        // Check hero against spinning spikes & lethal lava
        for (const sp of s.spikes) {
          if (dist(s.hx, s.hy, sp.x, sp.y) < sp.r + 22) { h.fail("Hero hit a spinning spike!"); return; }
        }
        if (s.hasLava && (s.hx < 28 || s.hx > h.W - 28)) { h.fail("Pushed into molten lava!"); return; }

        for (const b of s.bees) {
          const dx = s.hx - b.x, dy = s.hy - b.y, d = Math.hypot(dx, dy) || 1;
          const accel = b.heavy ? 360 : 285;
          b.vx += (dx / d) * accel * dt;
          b.vy += (dy / d) * accel * dt;
          const sp = Math.hypot(b.vx, b.vy);
          if (sp > b.maxSpd) { b.vx = (b.vx / sp) * b.maxSpd; b.vy = (b.vy / sp) * b.maxSpd; }
          b.x += b.vx * dt; b.y += b.vy * dt;

          // Heavier bees shove and stress the drawn ink dome!
          for (let i = 0; i < s.pts.length; i++) {
            const px = s.pts[i].x + s.shieldOffX;
            const py = s.pts[i].y + s.shieldOffY;
            if (dist(b.x, b.y, px, py) < (b.heavy ? 18 : 15)) {
              const push = b.heavy ? 0.55 : 0.22;
              s.shieldOffX = clamp(s.shieldOffX + (b.vx * dt) * push, -26, 26);
              s.shieldOffY = clamp(s.shieldOffY + (b.vy * dt) * push, -22, 24);
              s.shieldStress = Math.min(1, s.shieldStress + (b.heavy ? 0.25 : 0.08));
              b.vx *= -1.08; b.vy *= -1.08;
              b.x += b.vx * dt * 2.2; b.y += b.vy * dt * 2.2;
              break;
            }
          }
          if (dist(b.x, b.y, s.hx, s.hy) < (b.heavy ? 30 : 26)) {
            h.fail("Stung by the bee swarm!");
            return;
          }
        }
        if (s.survive >= s.target) {
          const inkLeftRatio = Math.max(0, 1 - s.inkUsed / Math.max(1, s.maxInk));
          const stars = inkLeftRatio >= 0.35 ? 3 : inkLeftRatio >= 0.14 ? 2 : 1;
          h.addScore(250 + Math.round(inkLeftRatio * 150));
          h.win(`Survived 10s vs ${s.bees.length} Bees!`, stars);
        }
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, s.hasLava ? "#1F1020" : "#0284C7", s.hasLava ? "#4A1525" : "#38BDF8", s.hasLava ? "#7C2D12" : "#22C55E", h.elapsed * 4, s.hasLava ? "lava" : "day");

        // Lethal Lava Pits along bottom & sides
        if (s.hasLava) {
          const ly = h.H - 46;
          const lg = ctx.createLinearGradient(0, ly, 0, h.H);
          lg.addColorStop(0, "#FACC15"); lg.addColorStop(0.28, "#F97316"); lg.addColorStop(1, "#DC2626");
          ctx.fillStyle = lg;
          ctx.fillRect(0, ly, h.W, 46);
          ctx.fillRect(0, 118, 12, h.H);
          ctx.fillRect(h.W - 12, 118, 12, h.H);
        }

        // Multiple Beehives
        for (const hv of s.hives) {
          roundRectFill(ctx, hv.x - 28, hv.y - 20, 56, 38, 18, "#F59E0B", "#78350F", 3);
          ctx.fillStyle = "#451A03";
          ctx.beginPath(); ctx.arc(hv.x, hv.y + 4, 8, 0, Math.PI * 2); ctx.fill();
        }

        // Spinning Saw Spikes
        for (const sp of s.spikes) {
          ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(h.elapsed * 9);
          ctx.fillStyle = "#EF4444"; ctx.strokeStyle = "#FEF08A"; ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            const r = k % 2 === 0 ? sp.r + 5 : sp.r * 0.55;
            if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
            else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }

        // Moving Platform under Hero
        roundRectFill(ctx, s.hx - 48, s.hy + 38, 96, 16, 7, "#334155", "#FFD700", 2.2);

        // Drawn Ink Shield (reacts & vibrates under heavy bee pushes)
        if (s.pts.length > 1) {
          ctx.strokeStyle = s.shieldStress > 0.5 ? "#EF4444" : "#0F172A";
          ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(s.pts[0].x + s.shieldOffX, s.pts[0].y + s.shieldOffY);
          for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i].x + s.shieldOffX, s.pts[i].y + s.shieldOffY);
          ctx.stroke();
        }

        // Cat Hero
        roundRectFill(ctx, s.hx - 24, s.hy + 6, 48, 34, 16, "#F97316", "#111", 2);
        global.drawHeroFaceHead(ctx, s.hx, s.hy, 24, 0, "#FFD700");

        // Angry Bees (normal + heavy armored)
        for (const b of s.bees) {
          ctx.fillStyle = b.heavy ? "#EF4444" : "#FACC15";
          ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.heavy ? 13 : 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.beginPath(); ctx.arc(b.x - 6, b.y - 8, 5, 0, Math.PI * 2); ctx.arc(b.x + 6, b.y - 8, 5, 0, Math.PI * 2); ctx.fill();
        }

        // Ink Budget Bar
        const inkFrac = clamp(1 - s.inkUsed / Math.max(1, s.maxInk), 0, 1);
        roundRectFill(ctx, 26, h.H - 72, h.W - 52, 12, 6, "rgba(15,23,42,0.85)", "rgba(255,215,0,0.55)", 1.5);
        roundRectFill(ctx, 28, h.H - 70, (h.W - 56) * inkFrac, 8, 4, inkFrac < 0.25 ? "#EF4444" : "#FFD700");
        ctx.fillStyle = "#FFF1A8"; ctx.font = "800 10px 'Trebuchet MS', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(`INK ${Math.round(inkFrac * 100)}%`, 30, h.H - 78);

        if (s.released) {
          ctx.fillStyle = "#FFFFFF"; ctx.font = "900 22px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
          ctx.strokeStyle = "#090D0B"; ctx.lineWidth = 5;
          const rem = `${Math.max(0, s.target - s.survive).toFixed(1)}s`;
          ctx.strokeText(rem, h.W * 0.5, 206);
          ctx.fillText(rem, h.W * 0.5, 206);
        }
      }
    });
  };

  /* =========================================================================
     14. PAISHAN: MONEY RUN (ARC CASH TOSS — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createPaishanGame = function (api) {
    return makeArcadeEngine(api, "paishan", {
      title: "Paishan: Money Run",
      winAudio: "angry",
      goalLabel: "CATCH",
      hint: "HOLD to charge toss, RELEASE to throw cash!",
      init(h) {
        return {
          charging: false, power: 0, thrown: false, bx: 78, by: h.H * 0.62, bvx: 0, bvy: 0,
          tx: h.W - 76, baseTy: h.H * (0.50 + h.rng() * 0.16), ty: h.H * 0.54,
          moveAmp: h.lvl >= 3 ? Math.min(58, 18 + h.lvl * 0.22) : 0,
          wind: (h.rng() - 0.5) * Math.min(240, 40 + h.lvl * 1.2),
          need: Math.min(6, 2 + Math.floor(h.lvl / 65)), caught: 0
        };
      },
      onDown(s) { if (!s.thrown) { s.charging = true; s.power = 0.15; } },
      onUp(s) {
        if (s.charging) {
          s.charging = false; s.thrown = true;
          const spd = 250 + s.power * 390;
          s.bvx = spd * 0.66; s.bvy = -spd * 0.85;
        }
      },
      update(s, dt, h) {
        if (s.moveAmp > 0) s.ty = clamp(s.baseTy + Math.sin(h.elapsed * 2.1) * s.moveAmp, h.H * 0.36, h.H * 0.72);
        if (s.charging) s.power = clamp(s.power + dt * 1.08, 0.1, 1);
        if (s.thrown) {
          s.bvx += s.wind * dt; s.bvy += 610 * dt;
          s.bx += s.bvx * dt; s.by += s.bvy * dt;
          if (dist(s.bx, s.by, s.tx, s.ty - 14) < 38) {
            s.caught += 1; h.addScore(150); h.burst(s.tx, s.ty, "#FACC15", 16);
            if (s.caught >= s.need) { h.win("Money Delivered!"); return; }
            s.thrown = false; s.bx = 78; s.by = h.H * 0.62; s.baseTy = h.H * (0.44 + h.rng() * 0.22); s.wind = (h.rng() - 0.5) * Math.min(240, 45 + h.lvl * 1.2);
          } else if (s.by > h.H + 30 || s.bx > h.W + 40) {
            h.fail("Dropped the cash bundle!"); return;
          }
        }
        h.setProgress(s.caught, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#BAE6FD", h.elapsed * 5, "day");
        roundRectFill(ctx, 0, h.H * 0.68, 128, h.H, 10, "#78350F", "#22C55E", 5);
        roundRectFill(ctx, h.W - 128, s.ty + 18, 128, h.H, 10, "#78350F", "#22C55E", 5);
        drawHeroBody(ctx, 72, h.H * 0.68 - 32, 1.0, 0, { body: "#1E293B", ring: "#FACC15" });
        // Receiver
        roundRectFill(ctx, s.tx - 16, s.ty - 20, 32, 38, 10, "#DC2626", "#FFF", 2);
        drawEnemyHead(ctx, s.tx, s.ty - 36, 16, "#F3C6A5");
        // Cash bundle
        roundRectFill(ctx, s.bx - 16, s.by - 10, 32, 20, 4, "#22C55E", "#FEF08A", 2);
        ctx.fillStyle = "#FEF08A"; ctx.font = "900 11px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillText("₹₹", s.bx, s.by + 4);
        // Power bar
        roundRectFill(ctx, 28, h.H - 72, h.W - 56, 20, 10, "#0F172A", "#FACC15", 2);
        roundRectFill(ctx, 30, h.H - 70, (h.W - 60) * s.power, 16, 8, "#22C55E");
      }
    });
  };

  /* =========================================================================
     15. ARCHER ASSAULT (BOW DUEL — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createArcherAssaultGame = function (api) {
    return makeArcadeEngine(api, "archerAssault", {
      title: "Archer Assault",
      winAudio: "angry",
      goalLabel: "HITS",
      hint: "DRAG back to aim bow & release arrow!",
      init(h) {
        return {
          ax: 62, ay: h.H * 0.66, ex: h.W - 68, baseEy: h.H * (0.48 + h.rng() * 0.18), ey: h.H * 0.56,
          baseWallH: 82 + Math.min(138, h.lvl * 0.42), wallH: 90,
          moveE: h.lvl >= 3 ? Math.min(54, 18 + h.lvl * 0.18) : 0,
          aiming: false, px: 0, py: 0, arrow: null, arrows: Math.max(3, 4 + Math.floor(h.lvl / 110)),
          wind: (h.rng() - 0.5) * Math.min(220, 32 + h.lvl * 0.9), hits: 0, need: Math.min(4, 1 + Math.floor(h.lvl / 90))
        };
      },
      onDown(s, pt) { if (!s.arrow && s.arrows > 0) { s.aiming = true; s.px = pt.x; s.py = pt.y; } },
      onMove(s, pt) { if (s.aiming) { s.px = pt.x; s.py = pt.y; } },
      onUp(s) {
        if (s.aiming) {
          s.aiming = false; s.arrows -= 1;
          const dx = clamp(s.ax - s.px + 120, 40, 260), dy = clamp(s.ay - s.py - 80, -280, -40);
          s.arrow = { x: s.ax, y: s.ay - 12, vx: dx * 2.1, vy: dy * 2.1 };
        }
      },
      update(s, dt, h) {
        if (s.moveE > 0) s.ey = clamp(s.baseEy + Math.sin(h.elapsed * 2.2) * s.moveE, h.H * 0.34, h.H * 0.72);
        s.wallH = s.baseWallH + (h.lvl >= 4 ? Math.sin(h.elapsed * 1.9) * 32 : 0);
        if (s.arrow) {
          s.arrow.vx += s.wind * dt; s.arrow.vy += 435 * dt;
          s.arrow.x += s.arrow.vx * dt; s.arrow.y += s.arrow.vy * dt;
          if (Math.abs(s.arrow.x - h.W * 0.5) < 16 && s.arrow.y > h.H * 0.72 - s.wallH) {
            s.arrow = null; h.popup(h.W * 0.5, h.H * 0.5, "BLOCKED!", "#F87171");
          } else if (dist(s.arrow.x, s.arrow.y, s.ex, s.ey - 16) < 30) {
            s.arrow = null; s.hits += 1; h.addScore(180); h.burst(s.ex, s.ey, "#FACC15", 16);
            if (s.hits >= s.need) { h.win("Bullseye! ACP Defeated!"); return; }
          } else if (s.arrow.y > h.H + 30 || s.arrow.x > h.W + 40) {
            s.arrow = null;
          }
          if (!s.arrow && s.arrows <= 0 && s.hits < s.need) h.fail("Out of arrows!");
        }
        h.setProgress(s.hits, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#1D4ED8", "#3B82F6", "#EF4444", h.elapsed * 5, "sunset");
        roundRectFill(ctx, h.W * 0.5 - 12, h.H * 0.72 - s.wallH, 24, s.wallH + 140, 6, "#1E293B", "#FACC15", 2);
        drawHeroBody(ctx, s.ax, s.ay, 1.0, 0, { body: "#F8FAFC", ring: "#FACC15" });
        drawEnemyHead(ctx, s.ex, s.ey - 18, 22, "#F3C6A5");
        roundRectFill(ctx, s.ex - 16, s.ey + 4, 32, 42, 8, "#0F172A", "#EF4444", 2);
        if (s.arrow) {
          ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 4;
          const a = Math.atan2(s.arrow.vy, s.arrow.vx);
          ctx.save(); ctx.translate(s.arrow.x, s.arrow.y); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke(); ctx.restore();
        }
        ctx.fillStyle = "#FEF08A"; ctx.font = "900 13px 'Trebuchet MS', sans-serif"; ctx.textAlign = "left";
        ctx.fillText(`ARROWS: ${s.arrows}  WIND: ${Math.round(s.wind)}`, 22, h.H - 30);
      }
    });
  };

  /* =========================================================================
     16. SAVE LOVE (LANE RESCUE SHOOTER — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createSaveLoveV2 = function (api) {
    return makeArcadeEngine(api, "saveLove", {
      title: "Save Love",
      winAudio: "angry",
      goalLabel: "WAVE",
      hint: "DRAG ← → to blast charging enemies!",
      init(h) {
        const enemies = [];
        const need = Math.min(28, 10 + Math.floor(h.lvl / 18));
        for (let i = 0; i < need; i++) {
          enemies.push({
            x: 52 + h.rng() * (h.W - 104), y: -i * Math.max(82, 112 - h.lvl * 0.14) - 60,
            hp: 1 + Math.floor(h.lvl / 75) + (i === need - 1 && h.lvl >= 3 ? 2 : 0),
            dead: false,
            spd: 98 + Math.min(145, h.lvl * 0.34),
            zig: h.lvl >= 2 ? (h.rng() > 0.5 ? 1 : -1) * Math.min(110, 32 + h.lvl * 0.25) : 0
          });
        }
        return { px: h.W * 0.5, tx: h.W * 0.5, bullets: [], cd: 0, enemies, killed: 0, need };
      },
      onDown(s, pt, h) { s.tx = clamp(pt.x, 36, h.W - 36); },
      onMove(s, pt, h) { s.tx = clamp(pt.x, 36, h.W - 36); },
      update(s, dt, h) {
        s.px = lerp(s.px, s.tx, Math.min(1, dt * 14));
        s.cd -= dt;
        if (s.cd <= 0) { s.cd = 0.17; s.bullets.push({ x: s.px, y: h.H * 0.74, vy: -520 }); }
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i]; b.y += b.vy * dt;
          if (b.y < 100) { s.bullets.splice(i, 1); continue; }
          for (const e of s.enemies) {
            if (!e.dead && dist(b.x, b.y, e.x, e.y) < 28) {
              e.hp -= 1; s.bullets.splice(i, 1);
              if (e.hp <= 0) { e.dead = true; s.killed += 1; h.addScore(50); h.burst(e.x, e.y, "#FACC15", 10); }
              break;
            }
          }
        }
        for (const e of s.enemies) {
          if (e.dead) continue;
          e.y += e.spd * dt;
          if (e.zig) e.x = clamp(e.x + Math.sin(h.elapsed * 3.2 + e.y * 0.02) * e.zig * dt, 36, h.W - 36);
          if (e.y > h.H * 0.78) { h.fail("Enemy reached the couple!"); return; }
        }
        h.setProgress(s.killed, s.need);
        if (s.killed >= s.need) h.win("Love Saved! Squad Cleared!");
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0284C7", "#38BDF8", "#166534", h.elapsed * 40, "day");
        ctx.fillStyle = "#334155"; ctx.fillRect(28, 110, h.W - 56, h.H);
        for (const e of s.enemies) if (!e.dead && e.y > 90) drawEnemyHead(ctx, e.x, e.y, 18, "#DC2626");
        for (const b of s.bullets) { ctx.fillStyle = "#FEF08A"; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
        drawHeroBody(ctx, s.px, h.H * 0.78, 1.0, 0, { body: "#92400E", ring: "#FACC15" });
      }
    });
  };

  /* =========================================================================
     17. MEMES BUBBLE 3D (MATCH-3 BUBBLE SHOOTER — WIN: ANGRY SHOOTER)
     ========================================================================= */
  global.createMemesBubble3DV2 = function (api) {
    const COLORS = ["#EF4444", "#22C55E", "#3B82F6", "#FACC15"];
    return makeArcadeEngine(api, "memesBubble3d", {
      title: "Memes Bubble 3D",
      winAudio: "angry",
      goalLabel: "POP",
      hint: "AIM & RELEASE to pop 3+ matching bubbles!",
      init(h) {
        const palette = h.lvl >= 12 ? ["#EF4444", "#22C55E", "#3B82F6", "#FACC15", "#A855F7"] : COLORS;
        const cols = 7, r = Math.min(24, (h.W - 36) / (cols * 2));
        const bubbles = [];
        const rows = Math.min(7, 4 + Math.floor(h.lvl / 65));
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            bubbles.push({
              x: 22 + col * r * 2 + r + (row % 2 ? r * 0.35 : 0),
              y: 138 + row * r * 1.85,
              r, color: palette[Math.floor(h.rng() * palette.length)], dead: false
            });
          }
        }
        return {
          bubbles, palette, cols, r, shooter: { x: h.W * 0.5, y: h.H * 0.84 },
          curColor: palette[Math.floor(h.rng() * palette.length)],
          dropSpeed: 3.5 + Math.min(12, h.lvl * 0.045),
          shot: null, aiming: false, aimX: h.W * 0.5, aimY: h.H * 0.4,
          need: Math.min(bubbles.length, 11 + Math.floor(h.lvl / 28)), popped: 0
        };
      },
      onDown(s, pt) { if (!s.shot) { s.aiming = true; s.aimX = pt.x; s.aimY = pt.y; } },
      onMove(s, pt) { if (s.aiming) { s.aimX = pt.x; s.aimY = pt.y; } },
      onUp(s) {
        if (s.aiming) {
          s.aiming = false;
          const dx = s.aimX - s.shooter.x, dy = Math.min(-40, s.aimY - s.shooter.y), d = Math.hypot(dx, dy) || 1;
          s.shot = { x: s.shooter.x, y: s.shooter.y, vx: (dx / d) * 620, vy: (dy / d) * 620, color: s.curColor, r: s.r };
          s.curColor = s.palette[Math.floor(Math.random() * s.palette.length)];
        }
      },
      update(s, dt, h) {
        // Descending pressure pushes bubbles closer to danger line
        for (const b of s.bubbles) {
          if (b.dead) continue;
          b.y += s.dropSpeed * dt;
          if (b.y > h.H * 0.74) { h.fail("Bubbles crushed the shooter!"); return; }
        }
        if (s.shot) {
          s.shot.x += s.shot.vx * dt; s.shot.y += s.shot.vy * dt;
          if (s.shot.x < 24 || s.shot.x > h.W - 24) s.shot.vx *= -1;
          let hit = s.shot.y < 130;
          if (!hit) {
            for (const b of s.bubbles) {
              if (!b.dead && dist(s.shot.x, s.shot.y, b.x, b.y) < s.r * 1.9) { hit = true; break; }
            }
          }
          if (hit) {
            const popped = [];
            for (const b of s.bubbles) {
              if (!b.dead && b.color === s.shot.color && dist(s.shot.x, s.shot.y, b.x, b.y) < s.r * 3.6) {
                b.dead = true; popped.push(b);
              }
            }
            if (popped.length > 0) {
              popped.forEach((b) => h.burst(b.x, b.y, b.color, 8));
              s.popped += popped.length; h.addScore(popped.length * 45);
              if (s.popped >= s.need || s.bubbles.every((b) => b.dead)) { h.win(`Popped ${s.popped} Meme Bubbles!`); }
            } else {
              s.bubbles.push({ x: s.shot.x, y: s.shot.y, r: s.r, color: s.shot.color, dead: false });
              if (s.shot.y > h.H * 0.72) h.fail("Bubbles piled too low!");
            }
            s.shot = null;
          }
        }
        h.setProgress(s.popped, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0F172A", "#1E1B4B", "#0F172A", 0, "night");
        for (const b of s.bubbles) {
          if (b.dead) continue;
          const rg = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, b.x, b.y, b.r);
          rg.addColorStop(0, "#FFFFFF"); rg.addColorStop(0.35, b.color); rg.addColorStop(1, "#090D0B");
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2); ctx.fill();
          if (b.color === "#22C55E") global.drawHeroFaceHead(ctx, b.x, b.y, b.r * 0.65, 0, null);
        }
        if (s.aiming) {
          ctx.strokeStyle = "rgba(250,204,21,0.7)"; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(s.shooter.x, s.shooter.y); ctx.lineTo(s.aimX, s.aimY); ctx.stroke(); ctx.setLineDash([]);
        }
        if (s.shot) { ctx.fillStyle = s.shot.color; ctx.beginPath(); ctx.arc(s.shot.x, s.shot.y, s.r, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = s.curColor; ctx.strokeStyle = "#FACC15"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(s.shooter.x, s.shooter.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    });
  };

  /* =========================================================================
     18. BULLET DASH (PAKO VS ACP RUN & GUN — WIN: SHERU DIALOGUE)
     ========================================================================= */
  global.createBulletDashGame = function (api) {
    return makeArcadeEngine(api, "bulletDash", {
      title: "Bullet Dash",
      winAudio: "sheru",
      goalLabel: "K.O.",
      hint: "DRAG to dash & dodge, auto-firing bullets!",
      init(h) {
        const need = Math.min(26, 8 + Math.floor(h.lvl / 22));
        const activeCap = Math.min(5, 3 + Math.floor(h.lvl / 30));
        const enemies = [];
        for (let i = 0; i < need; i++) {
          enemies.push({
            x: 52 + h.rng() * (h.W - 104), y: 155 + (i % 3) * 76,
            hp: 2 + Math.floor(h.lvl / 75), active: i < activeCap, dead: false,
            vx: (h.rng() > 0.5 ? 1 : -1) * (75 + Math.min(145, h.lvl * 0.4)), fireCd: 0.75 + h.rng() * 0.7
          });
        }
        return { px: h.W * 0.5, tx: h.W * 0.5, pBullets: [], eBullets: [], fireCd: 0.1, enemies, killed: 0, need, hp: 100 };
      },
      onDown(s, pt, h) { s.tx = clamp(pt.x, 32, h.W - 32); },
      onMove(s, pt, h) { s.tx = clamp(pt.x, 32, h.W - 32); },
      update(s, dt, h) {
        s.px = lerp(s.px, s.tx, Math.min(1, dt * 14));
        const py = h.H * 0.78;
        s.fireCd -= dt;
        if (s.fireCd <= 0) { s.fireCd = 0.18; s.pBullets.push({ x: s.px, y: py - 24, vy: -520 }); }
        for (let i = s.pBullets.length - 1; i >= 0; i--) {
          const b = s.pBullets[i]; b.y += b.vy * dt;
          if (b.y < 105) { s.pBullets.splice(i, 1); continue; }
          for (const e of s.enemies) {
            if (e.active && !e.dead && dist(b.x, b.y, e.x, e.y) < 26) {
              e.hp -= 1; s.pBullets.splice(i, 1);
              h.burst(b.x, b.y, "#FACC15", 5);
              if (e.hp <= 0) {
                e.dead = true; e.active = false; s.killed += 1; h.addScore(75);
                const nxt = s.enemies.find((x) => !x.active && !x.dead);
                if (nxt) nxt.active = true;
                if (s.killed >= s.need) { h.win("ACP Squad Defeated!"); return; }
              }
              break;
            }
          }
        }
        for (const e of s.enemies) {
          if (!e.active || e.dead) continue;
          e.x += e.vx * dt;
          if (e.x < 36 || e.x > h.W - 36) e.vx *= -1;
          e.fireCd -= dt;
          if (e.fireCd <= 0) {
            e.fireCd = Math.max(0.55, 1.5 - h.lvl * 0.005) + h.rng() * 0.4;
            const bSpd = 260 + Math.min(210, h.lvl * 0.42);
            s.eBullets.push({ x: e.x, y: e.y + 18, vx: 0, vy: bSpd });
            if (h.lvl >= 5) {
              s.eBullets.push({ x: e.x, y: e.y + 18, vx: -68, vy: bSpd * 0.94 });
              s.eBullets.push({ x: e.x, y: e.y + 18, vx: 68, vy: bSpd * 0.94 });
            }
          }
        }
        for (let i = s.eBullets.length - 1; i >= 0; i--) {
          const b = s.eBullets[i]; b.x += (b.vx || 0) * dt; b.y += b.vy * dt;
          if (b.y > h.H + 20 || b.x < 0 || b.x > h.W) { s.eBullets.splice(i, 1); continue; }
          if (dist(b.x, b.y, s.px, py) < 24) {
            s.eBullets.splice(i, 1); s.hp -= 34; h.setShake(9);
            h.popup(s.px, py - 34, "HIT!", "#EF4444");
            if (s.hp <= 0) { h.fail("Outgunned by ACP!"); return; }
          }
        }
        h.setProgress(s.killed, s.need);
      },
      draw(ctx, s, h) {
        drawSkyParallax(ctx, h.W, h.H, "#0F172A", "#1E3A8A", "#7F1D1D", h.elapsed * 30, "neon");
        for (const e of s.enemies) {
          if (!e.active || e.dead) continue;
          roundRectFill(ctx, e.x - 16, e.y + 4, 32, 30, 6, "#0F172A", "#EF4444", 2);
          drawEnemyHead(ctx, e.x, e.y - 10, 18, "#F3C6A5");
        }
        for (const b of s.pBullets) { ctx.fillStyle = "#4ADE80"; ctx.fillRect(b.x - 3, b.y - 10, 6, 14); }
        for (const b of s.eBullets) { ctx.fillStyle = "#EF4444"; ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill(); }
        drawHeroBody(ctx, s.px, h.H * 0.78, 1.0, 0, { body: "#0F172A", ring: "#38BDF8" });
        // HP indicator
        roundRectFill(ctx, 20, h.H - 42, h.W - 40, 12, 6, "#0F172A", "#22C55E", 1.5);
        roundRectFill(ctx, 22, h.H - 40, (h.W - 44) * Math.max(0, s.hp / 100), 8, 4, "#22C55E");
      }
    });
  };
})(window);
