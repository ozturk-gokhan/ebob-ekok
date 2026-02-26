"use client";

import { useEffect, useRef } from "react";

export default function Home() {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // ── Math ──────────────────────────────────────────────
    function gcd(a: number, b: number): number {
      return b === 0 ? a : gcd(b, a % b);
    }
    function lcm(a: number, b: number): number {
      return (a / gcd(a, b)) * b;
    }
    function gcd3(a: number, b: number, c: number): number {
      return gcd(gcd(a, b), c);
    }
    function lcm3(a: number, b: number, c: number): number {
      return lcm(lcm(a, b), c);
    }

    const COLS = ["#ff6b6b", "#ffd93d", "#6bcb77"];
    let R = [4, 6, 9],
      EKOK = 0,
      EBOB = 0;
    let currentTab = "ekok";

    function getR(): number[] {
      return [0, 1, 2].map((i) =>
        Math.max(
          1,
          Math.min(
            100,
            parseInt(
              (document.getElementById("r" + i) as HTMLInputElement).value
            ) || 1
          )
        )
      );
    }

    function switchTab(t: string) {
      currentTab = t;
      document
        .getElementById("secEkok")!
        .classList.toggle("active", t === "ekok");
      document
        .getElementById("secEbob")!
        .classList.toggle("active", t === "ebob");
      document.getElementById("tabEkok")!.className =
        "tab" + (t === "ekok" ? " active-ekok" : "");
      document.getElementById("tabEbob")!.className =
        "tab" + (t === "ebob" ? " active-ebob" : "");
    }

    function startSim() {
      R = getR();
      EKOK = lcm3(R[0], R[1], R[2]);
      EBOB = gcd3(R[0], R[1], R[2]);
      if (currentTab === "ekok") ekStart();
      else ebStart();
    }

    // Expose to onclick handlers
    (window as unknown as Record<string, unknown>).switchTab = switchTab;
    (window as unknown as Record<string, unknown>).startSim = startSim;

    // ═══════════════════════════════════════════════════════
    // EKOK
    // ═══════════════════════════════════════════════════════
    const ekCv = document.getElementById("ekCanvas") as HTMLCanvasElement;
    const ekCtx = ekCv.getContext("2d")!;
    const EKW = 900,
      EKH = 400;
    let ekAng = [0, 0, 0],
      ekAngTot = [0, 0, 0],
      ekTurs = [0, 0, 0],
      ekTarget = [0, 0, 0];
    let ekPlaying = false,
      ekRafId: number | null = null,
      ekLastTs: number | null = null,
      ekSpeedV = 1,
      ekDone = false;
    const EK_BELT = 3.0;

    function ekStart() {
      ekTarget = R.map((r) => EKOK / r);
      ekAng = [0, 0, 0];
      ekAngTot = [0, 0, 0];
      ekTurs = [0, 0, 0];
      ekDone = false;
      ekLastTs = null;
      document.getElementById("ekVal")!.textContent = String(EKOK);
      document.getElementById("ekEbob")!.textContent = String(EBOB);
      document.getElementById("ekProg")!.style.display = "block";
      document.getElementById("ekExp")!.style.display = "block";
      for (let i = 0; i < 3; i++) {
        document.getElementById("ekPr" + i)!.textContent = String(R[i]);
        (document.getElementById("ekPf" + i) as HTMLElement).style.width = "0%";
        document.getElementById(
          "ekPi" + i
        )!.textContent = `0 / ${ekTarget[i]}`;
      }
      ekUpdateBadges();
      ekUpdateKalan();
      ekBuildExp();
      ekClearLog();
      ekLog("info", `r=[${R.join(", ")}] → EKOK=${EKOK}`);
      ekLog(
        "info",
        `Hedef: A=${ekTarget[0]} tur, B=${ekTarget[1]} tur, C=${ekTarget[2]} tur`
      );
      if (ekRafId) cancelAnimationFrame(ekRafId);
      ekPlaying = true;
      document.getElementById("ekBtnP")!.textContent = "⏸ Duraklat";
      ekRafId = requestAnimationFrame(ekLoop);
    }
    function ekLoop(ts: number) {
      if (!ekPlaying) return;
      if (!ekLastTs) ekLastTs = ts;
      const dt = Math.min((ts - ekLastTs) / 1000, 0.05);
      ekLastTs = ts;
      const v = EK_BELT * ekSpeedV;
      for (let i = 0; i < 3; i++) {
        const need = ekTarget[i] * 2 * Math.PI;
        if (ekAngTot[i] >= need) continue;
        const step = Math.min((v / R[i]) * dt, need - ekAngTot[i]);
        ekAngTot[i] += step;
        ekAng[i] = (ekAng[i] + step) % (2 * Math.PI);
        const nt = Math.floor(ekAngTot[i] / (2 * Math.PI));
        if (nt > ekTurs[i]) {
          ekTurs[i] = nt;
          ekLog(
            "tur",
            `Çark ${"ABC"[i]} (r=${R[i]}) → ${nt} / ${ekTarget[i]} tur`
          );
        }
      }
      const done = ekAngTot.every(
        (a, i) => a >= ekTarget[i] * 2 * Math.PI - 0.0001
      );
      if (done && !ekDone) {
        ekDone = true;
        ekAng = [0, 0, 0];
        ekTurs = ekTarget.slice();
        ekUpdateAllUI();
        ekDraw();
        ekLog(
          "ekok",
          `🌟 EKOK=${EKOK}! A:${ekTarget[0]}, B:${ekTarget[1]}, C:${ekTarget[2]} tur — hepsi tam tamamlandı!`
        );
        celebrate("ekok");
        ekPlaying = false;
        document.getElementById("ekBtnP")!.textContent = "✔ Tamamlandı";
        return;
      }
      ekUpdateAllUI();
      ekDraw();
      ekRafId = requestAnimationFrame(ekLoop);
    }
    function ekUpdateAllUI() {
      for (let i = 0; i < 3; i++) {
        const pct = Math.min(
          100,
          (ekAngTot[i] / (ekTarget[i] * 2 * Math.PI)) * 100
        );
        (document.getElementById("ekPf" + i) as HTMLElement).style.width =
          pct + "%";
        document.getElementById(
          "ekPi" + i
        )!.textContent = `${ekTurs[i]} / ${ekTarget[i]}`;
      }
      ekUpdateBadges();
      ekUpdateKalan();
    }
    function ekUpdateBadges() {
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById("ekTb" + i)!;
        el.textContent = `${"ABC"[i]} (r=${R[i]}): ${ekTurs[i]} / ${ekTarget[i]} tur`;
        if (ekTurs[i] >= ekTarget[i]) el.classList.add("done");
        else el.classList.remove("done");
      }
    }
    function ekUpdateKalan() {
      const mx = ekDone
        ? 0
        : Math.max(...R.map((_, i) => Math.max(0, ekTarget[i] - ekTurs[i])));
      document.getElementById("ekKalan")!.textContent = ekDone ? "✔ 0" : String(mx);
    }
    function ekToggle() {
      if (ekDone) return;
      ekPlaying = !ekPlaying;
      document.getElementById("ekBtnP")!.textContent = ekPlaying
        ? "⏸ Duraklat"
        : "▶ Devam";
      if (ekPlaying) {
        ekLastTs = null;
        ekRafId = requestAnimationFrame(ekLoop);
      }
    }
    function ekReset() {
      ekPlaying = false;
      ekDone = false;
      if (ekRafId) cancelAnimationFrame(ekRafId);
      ekAng = [0, 0, 0];
      ekAngTot = [0, 0, 0];
      ekTurs = [0, 0, 0];
      for (let i = 0; i < 3; i++) {
        (document.getElementById("ekPf" + i) as HTMLElement).style.width = "0%";
        document.getElementById(
          "ekPi" + i
        )!.textContent = `0/${ekTarget[i] || "?"}`;
      }
      ekUpdateBadges();
      ekUpdateKalan();
      document.getElementById("ekBtnP")!.textContent = "⏸ Duraklat";
      ekDraw();
      ekClearLog();
      ekLog("info", "Sıfırlandı.");
    }
    function ekSpeed() {
      ekSpeedV = parseFloat(
        (document.getElementById("ekSpd") as HTMLInputElement).value
      );
      document.getElementById("ekSpdLbl")!.textContent =
        ekSpeedV.toFixed(2) + "×";
    }
    function ekDraw() {
      ekCtx.clearRect(0, 0, EKW, EKH);
      drawGrid(ekCtx, EKW, EKH);
      if (!EKOK) {
        drawPlaceholder(ekCtx, EKW, EKH);
        return;
      }
      const maxR = Math.max(...R),
        PX = Math.min((EKH * 0.36) / maxR, 16),
        CY = EKH / 2;
      const zW = EKW / 3,
        cx = [zW * 0.5, zW * 1.5, zW * 2.5];
      for (let i = 0; i < 2; i++)
        drawBelt(
          ekCtx,
          cx[i],
          CY,
          R[i] * PX,
          cx[i + 1],
          CY,
          R[i + 1] * PX
        );
      for (let i = 0; i < 3; i++)
        drawGear(
          ekCtx,
          cx[i],
          CY,
          R[i] * PX,
          ekAng[i],
          COLS[i],
          R[i],
          "ABC"[i]
        );
    }
    function ekBuildExp() {
      const [r0, r1, r2] = R,
        e = EKOK,
        [t0, t1, t2] = ekTarget;
      document.getElementById(
        "ekExpP"
      )!.innerHTML = `Çark A her <b style="color:var(--c0)">${r0}</b>, B her <b style="color:var(--c1)">${r1}</b>, C her <b style="color:var(--c2)">${r2}</b> birimde tam tur tamamlar. Hepsinin <b>aynı anda</b> başlangıca dönmesi için gereken en küçük ortak mesafe = <b style="color:var(--c1)">${e}</b> birim.`;
      document.getElementById(
        "ekExpF"
      )!.textContent = `EKOK(${r0},${r1},${r2}) = ${e}\nA: ${e}÷${r0} = ${t0} tur\nB: ${e}÷${r1} = ${t1} tur\nC: ${e}÷${r2} = ${t2} tur`;
    }
    let ekLogN = 0;
    function ekClearLog() {
      ekLogN = 0;
      document.getElementById("logEkok")!.innerHTML = "";
    }
    function ekLog(t: string, m: string) {
      if (ekLogN > 400) return;
      ekLogN++;
      const d = document.createElement("div");
      d.className = "logitem " + t;
      d.textContent = m;
      const l = document.getElementById("logEkok")!;
      l.insertBefore(d, l.firstChild);
      while (l.children.length > 80) l.removeChild(l.lastChild!);
    }

    // Expose EKOK controls
    (window as unknown as Record<string, unknown>).ekToggle = ekToggle;
    (window as unknown as Record<string, unknown>).ekReset = ekReset;
    (window as unknown as Record<string, unknown>).ekSpeed = ekSpeed;

    // ═══════════════════════════════════════════════════════
    // EBOB — CETVEL ANALOJİSİ
    // ═══════════════════════════════════════════════════════
    const ebCv = document.getElementById("rulerCanvas") as HTMLCanvasElement;
    const ebCtx = ebCv.getContext("2d")!;
    const EBW = 860,
      EBH = 260;

    let ebPlaying = false,
      ebRafId: number | null = null,
      ebLastTs: number | null = null,
      ebSpeedV = 1;
    let ebCandidates: number[] = [];
    let ebTargetVal = 0;
    let ebMaxVal = 0;
    let ebDone = false;
    let ebAnimProgress = 0;
    const EB_STEP_DUR = 1.2;

    function ebStart() {
      document.getElementById("ebVal")!.textContent = "...";
      document.getElementById("ebEkok")!.textContent = String(EKOK);
      ebCandidates = [];
      ebTargetVal = 1;
      ebMaxVal = Math.min(...R);
      ebDone = false;
      ebLastTs = null;
      ebAnimProgress = 0;
      (document.getElementById("ebExpBox") as HTMLElement).style.display =
        "none";
      document.getElementById("ebBtnP")!.textContent = "⏸ Duraklat";
      ebClearLog();
      ebLog("info", `r=[${R.join(", ")}] → EBOB bulunuyor...`);
      ebLog("info", `1'den ${ebMaxVal}'e kadar test edilecek.`);
      ebUpdateStepUI(1, false);
      if (ebRafId) cancelAnimationFrame(ebRafId);
      ebPlaying = true;
      ebRafId = requestAnimationFrame(ebLoop);
    }

    function ebLoop(ts: number) {
      if (!ebPlaying) return;
      if (!ebLastTs) ebLastTs = ts;
      const dt = Math.min((ts - ebLastTs) / 1000, 0.05);
      ebLastTs = ts;

      ebAnimProgress += (dt * ebSpeedV) / EB_STEP_DUR;

      if (ebAnimProgress >= 1) {
        ebAnimProgress = 1;
        ebDrawRuler(ebTargetVal, 1);
        const divides = R.every((r) => r % ebTargetVal === 0);
        if (divides) {
          ebCandidates.push(ebTargetVal);
          ebLog(
            "ebob",
            `✔ ${ebTargetVal} → ${R.map((r, i) => `${"ABC"[i]}(${r})÷${ebTargetVal}=${r / ebTargetVal}`).join(", ")} — TAM BÖLÜNÜR!`
          );
        } else {
          ebLog(
            "tur",
            `✗ ${ebTargetVal} → tam bölünmüyor: ${R.map((r, i) =>
              r % ebTargetVal !== 0
                ? `${"ABC"[i]}(${r})÷${ebTargetVal}=${(r / ebTargetVal).toFixed(2)}`
                : ""
            )
              .filter(Boolean)
              .join(", ")}`
          );
        }
        ebUpdateStepUI(ebTargetVal, divides);

        if (ebTargetVal >= ebMaxVal) {
          ebDone = true;
          ebPlaying = false;
          const ebobResult = Math.max(...ebCandidates);
          document.getElementById("ebVal")!.textContent = String(ebobResult);
          document.getElementById("ebCurrent")!.textContent = "✔ Bulundu!";
          document.getElementById("ebBtnP")!.textContent = "✔ Tamamlandı";
          ebBuildExp(ebobResult);
          ebLog("ebob", `🏆 EBOB = ${ebobResult} (en büyük ortak bölen)`);
          celebrate("ebob");
          ebDrawRuler(ebobResult, 1, true);
          return;
        }
        ebTargetVal++;
        ebAnimProgress = 0;
        document.getElementById("ebCurrent")!.textContent = String(ebTargetVal);
      } else {
        ebDrawRuler(ebTargetVal, ebAnimProgress);
      }

      ebRafId = requestAnimationFrame(ebLoop);
    }

    function ebUpdateStepUI(val: number, divides: boolean | null) {
      document.getElementById("ebStepNum")!.textContent = String(val);
      document.getElementById("ebCurrent")!.textContent = String(val);
      const allDiv = R.every((r) => r % val === 0);
      document.getElementById("ebStepLabel")!.textContent = allDiv
        ? `✔ ${val} tüm yarıçapları tam böler — EBOB adayı!`
        : `${val} tüm yarıçapları tam bölemiyor`;
      void divides;
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById("chk" + i)!;
        const rem = R[i] % val;
        if (rem === 0) {
          el.className = "check-badge ok";
          el.textContent = `${"ABC"[i]}(${R[i]}) ÷ ${val} = ${R[i] / val} ✔`;
        } else {
          el.className = "check-badge no";
          el.textContent = `${"ABC"[i]}(${R[i]}) ÷ ${val} = kalan ${rem} ✗`;
        }
      }
    }

    function ebDrawRuler(
      candidate: number,
      progress: number,
      highlight = false
    ) {
      ebCtx.clearRect(0, 0, EBW, EBH);
      drawGrid(ebCtx, EBW, EBH);

      const MARGIN = 60;
      const maxR = Math.max(...R);
      const PX = (EBW - MARGIN * 2) / maxR;
      const BAR_H = 26;
      const startY = 30;

      for (let i = 0; i < 3; i++) {
        const bw = R[i] * PX;
        const by = startY + i * (BAR_H + 14);
        const bx = MARGIN;

        ebCtx.fillStyle = "rgba(255,255,255,.04)";
        ebCtx.beginPath();
        ebCtx.roundRect(bx, by, maxR * PX, BAR_H, 5);
        ebCtx.fill();

        ebCtx.fillStyle = COLS[i] + "cc";
        ebCtx.beginPath();
        ebCtx.roundRect(bx, by, bw, BAR_H, 5);
        ebCtx.fill();

        if (candidate > 0) {
          const step = candidate * PX;
          let x = bx;
          let seg = 0;
          while (x <= bx + bw + 1) {
            if (seg > 0) {
              ebCtx.strokeStyle = "rgba(0,0,0,.35)";
              ebCtx.lineWidth = 2;
              ebCtx.beginPath();
              ebCtx.moveTo(x, by + 2);
              ebCtx.lineTo(x, by + BAR_H - 2);
              ebCtx.stroke();
            }
            x += step;
            seg++;
          }
        }

        ebCtx.font = "bold 13px Nunito,sans-serif";
        ebCtx.fillStyle = COLS[i];
        ebCtx.textAlign = "right";
        ebCtx.fillText(`${"ABC"[i]}=${R[i]}`, bx - 6, by + BAR_H / 2 + 5);

        if (candidate > 0 && R[i] % candidate !== 0) {
          ebCtx.fillStyle = "rgba(255,107,107,.12)";
          ebCtx.beginPath();
          ebCtx.roundRect(bx, by, bw, BAR_H, 5);
          ebCtx.fill();
        }
      }

      const rulerY = startY + 3 * (BAR_H + 14) + 8;
      const rulerH = 36;
      const rulerW = candidate * PX;
      const maxW = maxR * PX;

      ebCtx.fillStyle = "rgba(255,255,255,.03)";
      ebCtx.beginPath();
      ebCtx.roundRect(MARGIN, rulerY, maxW, rulerH, 6);
      ebCtx.fill();

      const displayW = rulerW * Math.min(progress * 1.2, 1);
      const col = highlight
        ? "#ffd93d"
        : R.every((r) => r % candidate === 0)
          ? "#6bcb77"
          : "#b39dff";
      const grad = ebCtx.createLinearGradient(
        MARGIN,
        0,
        MARGIN + displayW,
        0
      );
      grad.addColorStop(0, col + "ee");
      grad.addColorStop(1, col + "88");
      ebCtx.fillStyle = grad;
      ebCtx.beginPath();
      ebCtx.roundRect(MARGIN, rulerY, displayW, rulerH, 6);
      ebCtx.fill();
      ebCtx.strokeStyle = col;
      ebCtx.lineWidth = 2;
      ebCtx.beginPath();
      ebCtx.roundRect(MARGIN, rulerY, displayW, rulerH, 6);
      ebCtx.stroke();

      if (displayW > 40) {
        ebCtx.font = "bold 13px Space Mono,monospace";
        ebCtx.fillStyle = col === "#ffd93d" ? "#1a1828" : "#fff";
        ebCtx.textAlign = "center";
        ebCtx.fillText(
          `cetvel = ${candidate}`,
          MARGIN + displayW / 2,
          rulerY + rulerH / 2 + 5
        );
      }

      ebCtx.font = "700 12px Nunito,sans-serif";
      ebCtx.fillStyle = col;
      ebCtx.textAlign = "right";
      ebCtx.fillText("Cetvel", MARGIN - 6, rulerY + rulerH / 2 + 5);

      if (progress >= 1 && candidate > 0) {
        for (let i = 0; i < 3; i++) {
          const by = startY + i * (BAR_H + 14);
          const bw = R[i] * PX;
          const fits = Math.floor(R[i] / candidate);
          const divides = R[i] % candidate === 0;
          ebCtx.font = "bold 12px Space Mono,monospace";
          ebCtx.fillStyle = divides ? "#6bcb77" : "#ff6b6b";
          ebCtx.textAlign = "left";
          ebCtx.fillText(
            divides ? `${fits}× tam sığar ✔` : `tam sığmıyor ✗`,
            MARGIN + bw + 8,
            by + BAR_H / 2 + 5
          );
        }
      }

      if (ebCandidates.length > 0) {
        const legendY = rulerY + rulerH + 20;
        ebCtx.font = "700 11px Nunito,sans-serif";
        ebCtx.fillStyle = "#a7a5c0";
        ebCtx.textAlign = "left";
        ebCtx.fillText("Geçerli bölenler: ", MARGIN, legendY);
        let lx = MARGIN + 120;
        for (const c of ebCandidates) {
          const isLast = c === Math.max(...ebCandidates) && ebDone;
          ebCtx.fillStyle = isLast ? "#ffd93d" : "#6bcb77";
          ebCtx.font = isLast
            ? "bold 13px Space Mono,monospace"
            : "700 11px Space Mono,monospace";
          ebCtx.fillText(isLast ? `★${c}★` : String(c), lx, legendY);
          lx += isLast ? 40 : 24;
        }
      }
    }

    function ebBuildExp(ebob: number) {
      (document.getElementById("ebExpBox") as HTMLElement).style.display =
        "block";
      document.getElementById("ebExpP")!.innerHTML =
        `<b style="color:var(--master)">${ebob}</b>, <b style="color:var(--c0)">${R[0]}</b>'i, <b style="color:var(--c1)">${R[1]}</b>'i ve <b style="color:var(--c2)">${R[2]}</b>'i tam bölen <b>en büyük</b> sayıdır. ` +
        `Yani bu "cetvel" her üç çubuğu da artıksız ölçer. Daha büyük bir cetvel en az birini artıklı bırakır.`;
      document.getElementById(
        "ebExpF"
      )!.textContent = `EBOB(${R[0]},${R[1]},${R[2]}) = ${ebob}\n${R[0]} ÷ ${ebob} = ${R[0] / ebob} (tam)\n${R[1]} ÷ ${ebob} = ${R[1] / ebob} (tam)\n${R[2]} ÷ ${ebob} = ${R[2] / ebob} (tam)`;
    }

    function ebToggle() {
      if (ebDone) return;
      ebPlaying = !ebPlaying;
      document.getElementById("ebBtnP")!.textContent = ebPlaying
        ? "⏸ Duraklat"
        : "▶ Devam";
      if (ebPlaying) {
        ebLastTs = null;
        ebRafId = requestAnimationFrame(ebLoop);
      }
    }
    function ebReset() {
      ebPlaying = false;
      ebDone = false;
      if (ebRafId) cancelAnimationFrame(ebRafId);
      ebCandidates = [];
      ebTargetVal = 1;
      ebAnimProgress = 0;
      document.getElementById("ebBtnP")!.textContent = "⏸ Duraklat";
      document.getElementById("ebVal")!.textContent = "...";
      document.getElementById("ebCurrent")!.textContent = "—";
      document.getElementById("ebStepNum")!.textContent = "—";
      document.getElementById("ebStepLabel")!.textContent =
        "Başlatmak için ▶ Başlat'a tıklayın";
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById("chk" + i)!;
        el.className = "check-badge wait";
        el.textContent = `${"ABC"[i]} (r=?) ÷ ? = ?`;
      }
      (document.getElementById("ebExpBox") as HTMLElement).style.display =
        "none";
      ebCtx.clearRect(0, 0, EBW, EBH);
      drawGrid(ebCtx, EBW, EBH);
      ebClearLog();
      ebLog("info", "Sıfırlandı.");
    }
    function ebSpeed() {
      ebSpeedV = parseFloat(
        (document.getElementById("ebSpd") as HTMLInputElement).value
      );
      document.getElementById("ebSpdLbl")!.textContent =
        ebSpeedV.toFixed(2) + "×";
    }
    let ebLogN = 0;
    function ebClearLog() {
      ebLogN = 0;
      document.getElementById("logEbob")!.innerHTML = "";
    }
    function ebLog(t: string, m: string) {
      if (ebLogN > 400) return;
      ebLogN++;
      const d = document.createElement("div");
      d.className = "logitem " + t;
      d.textContent = m;
      const l = document.getElementById("logEbob")!;
      l.insertBefore(d, l.firstChild);
      while (l.children.length > 80) l.removeChild(l.lastChild!);
    }

    // Expose EBOB controls
    (window as unknown as Record<string, unknown>).ebToggle = ebToggle;
    (window as unknown as Record<string, unknown>).ebReset = ebReset;
    (window as unknown as Record<string, unknown>).ebSpeed = ebSpeed;

    // ═══════════════════════════════════════════════════════
    // SHARED DRAW HELPERS
    // ═══════════════════════════════════════════════════════
    function drawGrid(c: CanvasRenderingContext2D, w: number, h: number) {
      c.save();
      c.strokeStyle = "rgba(255,255,255,0.025)";
      c.lineWidth = 1;
      for (let x = 0; x < w; x += 50) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y < h; y += 50) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      c.restore();
    }
    function drawPlaceholder(
      c: CanvasRenderingContext2D,
      w: number,
      h: number
    ) {
      c.save();
      c.fillStyle = "rgba(255,255,255,0.04)";
      c.font = "700 15px Nunito";
      c.textAlign = "center";
      c.fillText("Yarıçapları girin ve ▶ Başlat", w / 2, h / 2);
      c.restore();
    }
    function drawBelt(
      c: CanvasRenderingContext2D,
      x1: number,
      y1: number,
      r1: number,
      x2: number,
      y2: number,
      r2: number
    ) {
      c.save();
      c.strokeStyle = "rgba(255,255,255,0.06)";
      c.lineWidth = 2;
      c.setLineDash([8, 8]);
      c.beginPath();
      c.moveTo(x1, y1 - r1);
      c.lineTo(x2, y2 - r2);
      c.stroke();
      c.beginPath();
      c.moveTo(x1, y1 + r1);
      c.lineTo(x2, y2 + r2);
      c.stroke();
      c.restore();
    }
    function drawGear(
      c: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      ang: number,
      color: string,
      r: number,
      label: string
    ) {
      const teeth = Math.max(8, r * 2),
        toothH = Math.max(5, radius * 0.14),
        tA = (2 * Math.PI) / teeth;
      c.save();
      c.translate(cx, cy);
      c.rotate(ang);
      const grd = c.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.35);
      grd.addColorStop(0, color + "15");
      grd.addColorStop(1, "transparent");
      c.beginPath();
      c.arc(0, 0, radius * 1.4, 0, Math.PI * 2);
      c.fillStyle = grd;
      c.fill();
      c.beginPath();
      for (let t = 0; t < teeth; t++) {
        const a = t * tA,
          h = tA * 0.3;
        c.lineTo(
          Math.cos(a - h * 1.7) * (radius - toothH * 0.35),
          Math.sin(a - h * 1.7) * (radius - toothH * 0.35)
        );
        c.lineTo(Math.cos(a - h) * radius, Math.sin(a - h) * radius);
        c.lineTo(
          Math.cos(a - h * 0.3) * (radius + toothH),
          Math.sin(a - h * 0.3) * (radius + toothH)
        );
        c.lineTo(
          Math.cos(a + h * 0.3) * (radius + toothH),
          Math.sin(a + h * 0.3) * (radius + toothH)
        );
        c.lineTo(Math.cos(a + h) * radius, Math.sin(a + h) * radius);
        c.lineTo(
          Math.cos(a + h * 1.7) * (radius - toothH * 0.35),
          Math.sin(a + h * 1.7) * (radius - toothH * 0.35)
        );
      }
      c.closePath();
      const fill = c.createRadialGradient(
        -radius * 0.2,
        -radius * 0.2,
        0,
        0,
        0,
        radius + toothH
      );
      fill.addColorStop(0, color + "de");
      fill.addColorStop(1, color + "60");
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 1.8;
      c.stroke();
      c.beginPath();
      c.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
      c.fillStyle = "#0f0e17";
      c.fill();
      c.strokeStyle = color + "44";
      c.lineWidth = 1.5;
      c.stroke();
      const nS = Math.min(8, Math.max(3, r));
      for (let s = 0; s < nS; s++) {
        const sa = (s / nS) * Math.PI * 2;
        c.beginPath();
        c.moveTo(Math.cos(sa) * radius * 0.12, Math.sin(sa) * radius * 0.12);
        c.lineTo(Math.cos(sa) * radius * 0.48, Math.sin(sa) * radius * 0.48);
        c.strokeStyle = color + "80";
        c.lineWidth = Math.max(2, radius * 0.07);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, 0, Math.max(3, radius * 0.1), 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.restore();
      const ly = cy + radius + toothH + 20;
      c.save();
      c.textAlign = "center";
      c.font = `700 ${Math.max(10, Math.min(14, radius * 0.22))}px Nunito,sans-serif`;
      c.fillStyle = color;
      c.fillText(`r = ${r}`, cx, ly);
      c.font = "600 10px Nunito,sans-serif";
      c.fillStyle = "rgba(255,255,255,.27)";
      c.fillText(`Çark ${label}`, cx, ly + 13);
      c.restore();
    }

    // ── Celebrate ─────────────────────────────────────────
    let cTimer: ReturnType<typeof setTimeout> | null = null;
    function celebrate(mode: string) {
      const box = document.getElementById("celebBox")!;
      box.className = mode === "ekok" ? "ek" : "eb";
      if (mode === "ekok") {
        document.getElementById("cEmoji")!.textContent = "🌟";
        document.getElementById("cText")!.textContent = `EKOK = ${EKOK}!`;
        document.getElementById(
          "cSub"
        )!.textContent = `A:${ekTarget[0]} · B:${ekTarget[1]} · C:${ekTarget[2]} tur`;
      } else {
        document.getElementById("cEmoji")!.textContent = "📏";
        document.getElementById("cText")!.textContent = `EBOB = ${EBOB}!`;
        document.getElementById(
          "cSub"
        )!.textContent = `${R[0]}, ${R[1]}, ${R[2]}'i tam bölen en büyük cetvel`;
      }
      const ov = document.getElementById("celeb")!;
      ov.classList.add("show");
      confetti(mode);
      if (cTimer) clearTimeout(cTimer);
      cTimer = setTimeout(() => ov.classList.remove("show"), 3500);
    }
    function confetti(mode: string) {
      const cs =
        mode === "ekok"
          ? ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff"]
          : ["#b39dff", "#ffd93d", "#4d96ff", "#6bcb77"];
      for (let i = 0; i < 55; i++) {
        const d = document.createElement("div");
        d.className = "confetti-p";
        d.style.cssText = `left:${Math.random() * 100}vw;top:-10px;background:${cs[(Math.random() * cs.length) | 0]};animation-duration:${1.8 + Math.random() * 2.5}s;animation-delay:${Math.random() * 0.7}s;transform:rotate(${Math.random() * 360}deg) scale(${0.5 + Math.random() * 0.8})`;
        document.body.appendChild(d);
        setTimeout(() => d.remove(), 6000);
      }
    }

    // ── Boot ─────────────────────────────────────────────
    ekDraw();
    ebCtx.clearRect(0, 0, EBW, EBH);
    drawGrid(ebCtx, EBW, EBH);
  }, []);

  return (
    <>
      <header>
        <h1>⚙️ EKOK &amp; EBOB — Dişli Çarklar</h1>
        <p>Çarklar döner, matematiği keşfederiz</p>
      </header>
      <div className="wrap">
        {/* TABS */}
        <div className="tabs">
          <button
            className="tab active-ekok"
            id="tabEkok"
            onClick={() =>
              (
                window as unknown as Record<string, (t: string) => void>
              ).switchTab("ekok")
            }
          >
            ⚙️ EKOK — En Küçük Ortak Kat
          </button>
          <button
            className="tab"
            id="tabEbob"
            onClick={() =>
              (
                window as unknown as Record<string, (t: string) => void>
              ).switchTab("ebob")
            }
          >
            📏 EBOB — En Büyük Ortak Bölen
          </button>
        </div>

        {/* SHARED INPUT */}
        <div className="input-row">
          <div className="ginput">
            <label>
              Çark A<b>Yarıçap r₁</b>
            </label>
            <input id="r0" type="number" defaultValue={4} min={1} max={100} />
          </div>
          <div className="ginput">
            <label>
              Çark B<b>Yarıçap r₂</b>
            </label>
            <input id="r1" type="number" defaultValue={6} min={1} max={100} />
          </div>
          <div className="ginput">
            <label>
              Çark C<b>Yarıçap r₃</b>
            </label>
            <input id="r2" type="number" defaultValue={9} min={1} max={100} />
          </div>
          <button
            className="btn-start"
            onClick={() =>
              (window as unknown as Record<string, () => void>).startSim()
            }
          >
            ▶ Başlat
          </button>
        </div>

        {/* ═══ EKOK ═══ */}
        <div className="sec active" id="secEkok">
          <div className="stats-row">
            <div className="scard ek">
              <div className="lbl">EKOK(r₁,r₂,r₃)</div>
              <div className="val" id="ekVal">
                —
              </div>
            </div>
            <div className="scard eb">
              <div className="lbl">EBOB(r₁,r₂,r₃)</div>
              <div className="val" id="ekEbob">
                —
              </div>
            </div>
            <div className="scard kl">
              <div className="lbl">En Çok Kalan (tur)</div>
              <div className="val" id="ekKalan">
                —
              </div>
            </div>
          </div>
          <div className="tur-row">
            <div className="tbadge g0" id="ekTb0">
              A: — / — tur
            </div>
            <div className="tbadge g1" id="ekTb1">
              B: — / — tur
            </div>
            <div className="tbadge g2" id="ekTb2">
              C: — / — tur
            </div>
          </div>
          <div className="canvas-wrap">
            <canvas id="ekCanvas" width={900} height={400}></canvas>
            <div className="controls">
              <button
                className="btn-ctrl"
                id="ekBtnP"
                onClick={() =>
                  (window as unknown as Record<string, () => void>).ekToggle()
                }
              >
                ⏸ Duraklat
              </button>
              <button
                className="btn-ctrl"
                onClick={() =>
                  (window as unknown as Record<string, () => void>).ekReset()
                }
              >
                ↺ Sıfırla
              </button>
              <div className="speed-wrap">
                🐢
                <input
                  type="range"
                  id="ekSpd"
                  min={0.1}
                  max={3}
                  step={0.05}
                  defaultValue={1}
                  onInput={() =>
                    (window as unknown as Record<string, () => void>).ekSpeed()
                  }
                />
                🐇 <span id="ekSpdLbl">1.0×</span>
              </div>
            </div>
          </div>
          <div className="progress-section" id="ekProg" style={{ display: "none" }}>
            <div className="prog-label">İlerleme (tur)</div>
            <div className="prog-row">
              <div className="prog-name" style={{ color: "var(--c0)" }}>
                A (r=<span id="ekPr0">?</span>)
              </div>
              <div className="prog-track">
                <div
                  className="prog-fill"
                  id="ekPf0"
                  style={{ background: "var(--c0)" }}
                ></div>
              </div>
              <div className="prog-info" id="ekPi0" style={{ color: "var(--c0)" }}>
                —
              </div>
            </div>
            <div className="prog-row">
              <div className="prog-name" style={{ color: "var(--c1)" }}>
                B (r=<span id="ekPr1">?</span>)
              </div>
              <div className="prog-track">
                <div
                  className="prog-fill"
                  id="ekPf1"
                  style={{ background: "var(--c1)" }}
                ></div>
              </div>
              <div className="prog-info" id="ekPi1" style={{ color: "var(--c1)" }}>
                —
              </div>
            </div>
            <div className="prog-row">
              <div className="prog-name" style={{ color: "var(--c2)" }}>
                C (r=<span id="ekPr2">?</span>)
              </div>
              <div className="prog-track">
                <div
                  className="prog-fill"
                  id="ekPf2"
                  style={{ background: "var(--c2)" }}
                ></div>
              </div>
              <div className="prog-info" id="ekPi2" style={{ color: "var(--c2)" }}>
                —
              </div>
            </div>
          </div>
          <div className="explanation" id="ekExp" style={{ display: "none" }}>
            <h2 style={{ color: "var(--c1)" }}>📐 EKOK Nedir?</h2>
            <div className="exp-block">
              <h3 style={{ color: "var(--c1)" }}>Tanım</h3>
              <p id="ekExpP"></p>
              <div className="formula" id="ekExpF"></div>
            </div>
            <div className="exp-block">
              <h3 style={{ color: "var(--c2)" }}>Neden aynı anda buluşurlar?</h3>
              <p>
                Tüm çarklar aynı belt hızını paylaşır. Büyük çark yavaş, küçük
                çark hızlı döner. Hepsi tam tur sayılarına <b>aynı anda</b>{" "}
                ulaşır — çünkü her birinin hedef turu EKOK&apos;un o yarıçapa
                bölümüdür.
              </p>
            </div>
          </div>
          <div className="log-section">
            <h2>📋 Olay Günlüğü</h2>
            <div className="logbox" id="logEkok">
              <div className="logitem info">
                Yarıçapları girin ve ▶ Başlat&apos;a tıklayın.
              </div>
            </div>
          </div>
        </div>

        {/* ═══ EBOB ═══ */}
        <div className="sec" id="secEbob">
          <div className="stats-row">
            <div className="scard eb">
              <div className="lbl">EBOB(r₁,r₂,r₃)</div>
              <div className="val" id="ebVal">
                —
              </div>
            </div>
            <div className="scard ek">
              <div className="lbl">EKOK(r₁,r₂,r₃)</div>
              <div className="val" id="ebEkok">
                —
              </div>
            </div>
            <div className="scard kl">
              <div className="lbl">Şu an denenen</div>
              <div className="val" id="ebCurrent">
                —
              </div>
            </div>
          </div>

          {/* Ruler visual */}
          <div className="ebob-result-box">
            <h2>📏 Cetvel Analojisi — Hepsini tam bölen en uzun cetvel hangisi?</h2>

            <div className="ruler-canvas-wrap">
              <canvas id="rulerCanvas" width={860} height={260}></canvas>
            </div>

            <div className="ebob-step-info">
              <div className="step-num" id="ebStepNum">
                —
              </div>
              <div className="step-label" id="ebStepLabel">
                Başlatmak için ▶ Başlat&apos;a tıklayın
              </div>
              <div className="step-check">
                <div className="check-badge wait" id="chk0">
                  A (r=?) ÷ ? = ?
                </div>
                <div className="check-badge wait" id="chk1">
                  B (r=?) ÷ ? = ?
                </div>
                <div className="check-badge wait" id="chk2">
                  C (r=?) ÷ ? = ?
                </div>
              </div>
            </div>

            <div className="ebob-controls">
              <button
                className="btn-ctrl"
                id="ebBtnP"
                onClick={() =>
                  (window as unknown as Record<string, () => void>).ebToggle()
                }
              >
                ⏸ Duraklat
              </button>
              <button
                className="btn-ctrl"
                onClick={() =>
                  (window as unknown as Record<string, () => void>).ebReset()
                }
              >
                ↺ Sıfırla
              </button>
              <div className="speed-wrap">
                🐢
                <input
                  type="range"
                  id="ebSpd"
                  min={0.1}
                  max={3}
                  step={0.05}
                  defaultValue={1}
                  onInput={() =>
                    (window as unknown as Record<string, () => void>).ebSpeed()
                  }
                />
                🐇 <span id="ebSpdLbl">1.0×</span>
              </div>
            </div>

            <div className="ebob-exp-block" id="ebExpBox" style={{ display: "none" }}>
              <h3>Sonuç</h3>
              <p id="ebExpP"></p>
              <div className="formula" id="ebExpF"></div>
            </div>
          </div>

          <div className="log-section">
            <h2>📋 Olay Günlüğü</h2>
            <div className="logbox" id="logEbob">
              <div className="logitem info">
                Yarıçapları girin ve ▶ Başlat&apos;a tıklayın.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="celeb">
        <div id="celebBox" className="ek">
          <div className="big" id="cEmoji">
            🌟
          </div>
          <p id="cText">—</p>
          <small id="cSub">—</small>
        </div>
      </div>
    </>
  );
}
