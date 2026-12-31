/* Original cartoon drawing for NEET. No real people and no copied logos. */
(function (global) {
  const Art = {};

  Art.CHARS = [
    {
      id: "pip", name: "Pip", title: "Blanket Philosopher",
      blurb: "Wakes up, checks the fictional chart and goes straight back to bed.",
      perk: "Cosy Pulse",
      perkText: "Calms the current mess. Warmth returns, noise drops and one threat fades.",
      unlock: "Ready from the first nap",
      skin: "#d3d3d3", blush: "#a9a9a9", hair: "#2c2c2c", hair2: "#4a4a4a",
      hoodie: "#ebebeb", hoodie2: "#c8c8c8", accent: "#39FF14", eyes: "#1a1a1a", shoes: "#3a3a3a",
    },
    {
      id: "rin", name: "Rin", title: "Chart Goblin",
      blurb: "Watches candles for sport and treats a green hour like a public holiday.",
      perk: "Chart Read",
      perkText: "Slows the rush for a moment and makes the next few choices clearer.",
      unlock: "Clear Monday or gather 60 NEET",
      skin: "#c9c9c9", blush: "#9d9d9d", hair: "#121212", hair2: "#39FF14",
      hoodie: "#1c1c1c", hoodie2: "#333333", accent: "#39FF14", eyes: "#111111", shoes: "#0e0e0e",
    },
    {
      id: "biscuit", name: "Biscuit", title: "Fridge Cryptid",
      blurb: "A snack powered legend who believes noodles are a stablecoin.",
      perk: "Snack Power",
      perkText: "Freezes rising trouble for a beat and gives a burst of snack courage.",
      unlock: "Clear Tuesday or gather 110 NEET",
      skin: "#cfcfcf", blush: "#a4a4a4", hair: "#4a4a4a", hair2: "#6a6a6a",
      hoodie: "#9a9a9a", hoodie2: "#6d6d6d", accent: "#39FF14", eyes: "#1a1a1a", shoes: "#3e3e3e",
    },
    {
      id: "juno", name: "Juno", title: "Takeaway Poet",
      blurb: "Barely moves all day until the doorbell invents a new personality.",
      perk: "Slipper Dash",
      perkText: "A quick burst of speed and a short moment where trouble cannot land.",
      unlock: "Clear Wednesday or gather 170 NEET",
      skin: "#bcbcbc", blush: "#949494", hair: "#161616", hair2: "#2e2e2e",
      hoodie: "#3a3a3a", hoodie2: "#242424", accent: "#39FF14", eyes: "#111111", shoes: "#d8d8d8",
    },
    {
      id: "moss", name: "Moss", title: "Interview Ghost",
      blurb: "Politely agrees with everyone and then vanishes before the handshake.",
      perk: "Soft No",
      perkText: "Lowers pressure and buys a longer quiet window to slip away.",
      unlock: "Clear Thursday or gather 230 NEET",
      skin: "#e0e0e0", blush: "#b3b3b3", hair: "#cfcfcf", hair2: "#f2f2f2",
      hoodie: "#f3f3f3", hoodie2: "#d0d0d0", accent: "#2E7D32", eyes: "#222222", shoes: "#5a5a5a",
    },
    {
      id: "kite", name: "Kite", title: "Rug Survivor",
      blurb: "Lived through every dip and still refuses to sit up straight.",
      perk: "Diamond Hands",
      perkText: "Once each round, a disaster becomes a shrug and the nap continues.",
      unlock: "Finish the week story",
      skin: "#c9c9c9", blush: "#9f9f9f", hair: "#292929", hair2: "#39FF14",
      hoodie: "#222222", hoodie2: "#3c3c3c", accent: "#39FF14", eyes: "#0f0f0f", shoes: "#4a4a4a",
    },
  ];

  Art.charById = function (id) {
    return Art.CHARS.find((c) => c.id === id) || Art.CHARS[0];
  };

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  Art.roundRect = rr;

  Art.fillRound = function (ctx, x, y, w, h, r, fill) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  Art.strokeRound = function (ctx, x, y, w, h, r, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw || 2;
    ctx.stroke();
  };

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }
  Art.ellipse = ellipse;

  Art.grad = function (ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  };

  Art.radial = function (ctx, x, y, r, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  };

  function shadeBlob(ctx, x, y, rx, ry, base, shade) {
    ellipse(ctx, x, y, rx, ry, base);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ellipse(ctx, x + rx * 0.28, y + ry * 0.28, rx * 0.9, ry * 0.85, shade);
    ellipse(ctx, x - rx * 0.28, y - ry * 0.32, rx * 0.35, ry * 0.22, "rgba(255,255,255,0.28)");
    ctx.restore();
  }

  let grain;
  Art.grain = function (ctx, w, h, alpha) {
    if (!grain) {
      grain = document.createElement("canvas");
      grain.width = 96;
      grain.height = 96;
      const g = grain.getContext("2d");
      const img = g.createImageData(96, 96);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 150 + Math.random() * 70;
        img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 36;
      }
      g.putImageData(img, 0, 0);
    }
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.07 : alpha;
    ctx.fillStyle = ctx.createPattern(grain, "repeat");
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  Art.vignette = function (ctx, w, h, color) {
    const g = ctx.createRadialGradient(w / 2, h * 0.42, h * 0.18, w / 2, h / 2, h * 0.78);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, color || "rgba(8,8,8,0.38)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };

  Art.wordmark = function (ctx, text, x, y, size) {
    ctx.save();
    ctx.font = "900 " + size + "px 'Arial Black', Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = Math.max(6, size * 0.12);
    ctx.strokeStyle = "#131313";
    ctx.strokeText(text, x + 2, y + 3);
    ctx.fillStyle = "#1c1c1c";
    ctx.fillText(text, x + 3, y + 4);
    const face = ctx.createLinearGradient(0, y - size * 0.55, 0, y + size * 0.5);
    face.addColorStop(0, "#d8d8d8");
    face.addColorStop(0.42, "#9a9a9a");
    face.addColorStop(0.58, "#6d6d6d");
    face.addColorStop(1, "#bcbcbc");
    ctx.fillStyle = face;
    ctx.fillText(text, x, y);
    ctx.lineWidth = Math.max(1.5, size * 0.025);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.strokeText(text, x - 0.6, y - 0.8);
    ctx.restore();
  };

  Art.coin = function (ctx, x, y, r, t) {
    const s = Math.abs(Math.cos((t || 0) * 2.1)) * 0.28 + 0.72;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, 1);
    ellipse(ctx, 1.2, 2, r, r, "rgba(0,0,0,0.35)");
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#f3f3f3");
    g.addColorStop(0.45, "#b0b0b0");
    g.addColorStop(1, "#5a5a5a");
    ellipse(ctx, 0, 0, r, r, g);
    ctx.strokeStyle = "#39FF14";
    ctx.lineWidth = Math.max(1.4, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1a1a1a";
    ctx.font = "700 " + Math.max(6, r * (r >= 13 ? 0.42 : 0.9)) + "px 'Space Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(r >= 13 ? "NEET" : "N", 0, 0.5);
    ctx.restore();
  };

  function drawHairBack(ctx, ch) {
    ctx.fillStyle = ch.hair;
    if (ch.id === "pip") {
      ellipse(ctx, 0, -16, 30, 26, ch.hair);
      ellipse(ctx, -18, -4, 12, 16, ch.hair);
      ellipse(ctx, 18, -2, 12, 15, ch.hair);
    } else if (ch.id === "rin") {
      ellipse(ctx, 0, -14, 28, 24, ch.hair);
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.quadraticCurveTo(-34, 16, -16, 22);
      ctx.quadraticCurveTo(-12, 6, -18, -8);
      ctx.fill();
    } else if (ch.id === "biscuit") {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * 0.95 + (i / 9) * Math.PI * 1.15;
        ellipse(ctx, Math.cos(a) * 24, -14 + Math.sin(a) * 18, 12, 12, i % 2 ? ch.hair : ch.hair2);
      }
    } else if (ch.id === "juno") {
      ellipse(ctx, 0, -14, 27, 23, ch.hair);
      ellipse(ctx, 2, -36, 13, 13, ch.hair);
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(-30, 28, -12, 34);
      ctx.quadraticCurveTo(-8, 12, -14, 0);
      ctx.fill();
    } else if (ch.id === "moss") {
      ellipse(ctx, 0, -16, 29, 25, ch.hair);
      ellipse(ctx, -20, 2, 11, 20, ch.hair);
      ellipse(ctx, 20, 4, 11, 18, ch.hair);
    } else {
      ellipse(ctx, 0, -14, 27, 23, ch.hair);
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.lineTo(-32, -42);
      ctx.lineTo(-8, -24);
      ctx.lineTo(2, -48);
      ctx.lineTo(12, -24);
      ctx.lineTo(30, -40);
      ctx.lineTo(20, -12);
      ctx.fill();
    }
  }

  function drawHairFront(ctx, ch, t) {
    const sway = Math.sin(t * 2.4) * 1.2;
    if (ch.id === "pip") {
      ellipse(ctx, -8, -28, 12, 10, ch.hair);
      ellipse(ctx, 8 + sway, -34, 11, 13, ch.hair2);
      ellipse(ctx, 2, -26, 16, 8, ch.hair);
    } else if (ch.id === "rin") {
      ctx.fillStyle = ch.hair;
      ctx.beginPath();
      ctx.moveTo(-24, -18);
      ctx.quadraticCurveTo(-6, -34, 16, -22);
      ctx.quadraticCurveTo(4, -16, -10, -14);
      ctx.fill();
      ctx.fillStyle = ch.hair2;
      ctx.beginPath();
      ctx.moveTo(6, -30);
      ctx.quadraticCurveTo(24, -20, 18, -4);
      ctx.quadraticCurveTo(12, -14, 8, -24);
      ctx.fill();
    } else if (ch.id === "biscuit") {
      ellipse(ctx, -10, -26, 12, 9, ch.hair2);
      ellipse(ctx, 10, -28, 11, 10, ch.hair);
    } else if (ch.id === "juno") {
      ellipse(ctx, -6, -26, 16, 8, ch.hair);
      ellipse(ctx, 12, -32, 7, 7, ch.hair2);
    } else if (ch.id === "moss") {
      ellipse(ctx, -8, -28, 14, 10, ch.hair2);
      ellipse(ctx, 10, -26, 12, 8, ch.hair);
    } else {
      ctx.fillStyle = ch.hair2;
      ellipse(ctx, 14, -28, 6, 8);
    }
  }

  function drawFace(ctx, ch, expr, blink, look) {
    ellipse(ctx, -24, 2, 5, 7, ch.skin);
    ellipse(ctx, 24, 2, 5, 7, ch.skin);
    shadeBlob(ctx, 0, 0, 26, 28, ch.skin, "rgba(118,118,118,0.2)");
    ellipse(ctx, -13, 10, 7, 4, ch.blush);
    ellipse(ctx, 13, 10, 7, 4, ch.blush);
    ellipse(ctx, 0, 6, 2.2, 1.6, "rgba(131,131,131,0.35)");

    const sleepy = ch.id === "moss" || expr === "sleep" || expr === "bliss";
    const eyeH = blink ? 1.1 : sleepy ? 4.6 : expr === "panic" ? 7.4 : 6.8;
    [-10, 10].forEach((ex) => {
      ellipse(ctx, ex, -1, 7.2, blink ? 1.5 : 8.2, "#fafafa");
      if (!blink) {
        const iris = ctx.createRadialGradient(ex + look - 1, -2, 0.4, ex + look, 0.4, 4.2);
        iris.addColorStop(0, "#f5f5f5");
        iris.addColorStop(0.35, ch.eyes);
        iris.addColorStop(1, "#0e0e0e");
        ellipse(ctx, ex + look, 0.3, 3.8, eyeH, iris);
        ellipse(ctx, ex + look - 1.3, -2.4, 1.7, 1.9, "#ffffff");
        ellipse(ctx, ex + look + 1.5, 1.8, 0.8, 0.8, "rgba(255,255,255,0.75)");
        ctx.strokeStyle = "rgba(42,42,42,0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ex, -1, 7.1, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      } else {
        ctx.strokeStyle = ch.eyes;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex - 6, -1);
        ctx.quadraticCurveTo(ex, 2, ex + 6, -1);
        ctx.stroke();
      }
    });

    ctx.strokeStyle = ch.id === "rin" || ch.id === "kite" ? ch.hair : "#4a4a4a";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (expr === "panic") {
      ctx.moveTo(-15, -11); ctx.lineTo(-5, -7);
      ctx.moveTo(15, -11); ctx.lineTo(5, -7);
    } else if (expr === "smug") {
      ctx.moveTo(-15, -9); ctx.quadraticCurveTo(-9, -13, -4, -8);
      ctx.moveTo(5, -10); ctx.quadraticCurveTo(10, -12, 15, -8);
    } else {
      ctx.moveTo(-15, -8); ctx.quadraticCurveTo(-9, -12, -4, -8);
      ctx.moveTo(4, -8); ctx.quadraticCurveTo(9, -12, 15, -8);
    }
    ctx.stroke();

    if (expr === "panic") {
      ellipse(ctx, 0, 13, 4.2, 5.2, "#797979");
    } else if (expr === "sleep") {
      ctx.strokeStyle = "#848484";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.quadraticCurveTo(0, 15, 6, 12);
      ctx.stroke();
    } else if (expr === "cheer" || expr === "smug" || expr === "bliss") {
      ctx.fillStyle = "#757575";
      ctx.beginPath();
      ctx.moveTo(-8, 11);
      ctx.quadraticCurveTo(0, 20, 8, 11);
      ctx.quadraticCurveTo(0, 15, -8, 11);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-3, 12, 6, 2);
    } else {
      ctx.strokeStyle = "#848484";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.quadraticCurveTo(0, 17, 6, 12);
      ctx.stroke();
    }

    if (ch.id === "kite") {
      Art.fillRound(ctx, -19, -7, 16, 11, 4, "rgba(14,14,14,0.92)");
      Art.fillRound(ctx, 3, -7, 16, 11, 4, "rgba(14,14,14,0.92)");
      ctx.fillStyle = "#202020";
      ctx.fillRect(-3, -3, 6, 2.4);
      ctx.fillStyle = "rgba(216,216,216,0.45)";
      ctx.fillRect(-16, -5, 7, 3);
    }
    if (ch.id === "rin") {
      ctx.fillStyle = ch.accent;
      ellipse(ctx, 20, 4, 2.2, 3.2);
    }
    if (ch.id === "biscuit") {
      ellipse(ctx, 15, 15, 2.4, 1.6, "#8f8f8f");
    }
  }

  Art.drawChar = function (ctx, id, x, y, scale, pose, t, opts) {
    const ch = Art.charById(id);
    const o = opts || {};
    const blink = o.blink || (Math.sin(t * 1.7 + id.length * 1.3) > 0.965);
    const bob = pose === "sleep" ? Math.sin(t * 1.5) * 1.2 : Math.sin(t * 3.1) * 2.4;
    const expr = o.expr || (pose === "sleep" ? "sleep" : "idle");
    const squash = o.squash || 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale * (1 + squash * 0.08), scale * (1 - squash * 0.1));
    if (ch.id === "biscuit") ctx.scale(1.12, 0.94);
    if (ch.id === "juno") ctx.scale(0.94, 1.1);
    if (ch.id === "rin") ctx.scale(0.96, 1.04);
    if (ch.id === "kite") ctx.scale(1.04, 1.02);
    if (o.flip) ctx.scale(-1, 1);
    if (pose === "run") ctx.rotate(-0.1);
    if (pose === "sneak") {
      ctx.translate(0, 8);
      ctx.scale(1.02, 0.84);
    }

    ellipse(ctx, 0, 62, 26, 7, "rgba(13,13,13,0.22)");

    const swing = pose === "run" ? Math.sin(t * 13) * 10 : Math.sin(t * 2) * 1.4;
    ctx.fillStyle = ch.id === "moss" ? "#484848" : ch.id === "juno" ? "#404040" : "#373737";
    rr(ctx, -17, 36, 13, 24, 6); ctx.fill();
    rr(ctx, 4, 36, 13, 24, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(-15, 40, 3, 14);
    shadeBlob(ctx, -11, 60 + swing * 0.15, 10, 5.5, ch.shoes, "rgba(0,0,0,0.18)");
    shadeBlob(ctx, 12, 60 - swing * 0.15, 10, 5.5, ch.shoes, "rgba(0,0,0,0.18)");
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ellipse(ctx, -13, 58 + swing * 0.15, 3, 1.4);
    ellipse(ctx, 10, 58 - swing * 0.15, 3, 1.4);

    ctx.fillStyle = ch.hoodie2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 18, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = ch.hoodie;
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 9, 0, Math.PI, 0);
    ctx.fill();

    const body = Art.grad(ctx, -20, 8, 20, 50, [[0, ch.hoodie], [0.55, ch.hoodie], [1, ch.hoodie2]]);
    rr(ctx, -24, 12, 48, 36, 15);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    rr(ctx, -17, 15, 16, 7, 4);
    ctx.fill();
    ctx.strokeStyle = "rgba(28,28,28,0.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, 28);
    ctx.quadraticCurveTo(0, 34, 10, 28);
    ctx.stroke();
    ctx.fillStyle = ch.hoodie2;
    rr(ctx, -10, 30, 20, 8, 3);
    ctx.fill();

    if (ch.id === "moss") {
      ctx.fillStyle = "#fafafa";
      ctx.beginPath();
      ctx.moveTo(-8, 12); ctx.lineTo(0, 20); ctx.lineTo(8, 12); ctx.fill();
      ctx.fillStyle = ch.accent;
      ctx.beginPath();
      ctx.moveTo(0, 18); ctx.lineTo(-3.5, 34); ctx.lineTo(0, 38); ctx.lineTo(3.5, 34); ctx.fill();
    } else {
      Art.fillRound(ctx, -9, 24, 18, 10, 4, ch.accent);
    }
    if (ch.id === "juno") {
      ctx.strokeStyle = ch.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 16); ctx.lineTo(16, 28);
      ctx.stroke();
    }
    if (ch.id === "kite") {
      Art.fillRound(ctx, 8, 28, 8, 6, 2, "#939393");
    }

    const arm = pose === "cheer" ? -22 : pose === "phone" ? -4 : pose === "run" ? Math.sin(t * 13) * 8 : Math.sin(t * 3.2) * 2.5;
    ctx.fillStyle = ch.hoodie2;
    rr(ctx, -34, 16 + arm * 0.12, 14, 24, 7); ctx.fill();
    rr(ctx, 20, 16 - arm * 0.12, 14, 24, 7); ctx.fill();
    ctx.fillStyle = ch.hoodie;
    rr(ctx, -33, 32 + arm * 0.12, 12, 6, 3); ctx.fill();
    rr(ctx, 21, 32 - arm * 0.12, 12, 6, 3); ctx.fill();
    shadeBlob(ctx, -26, 42 + arm * 0.18, 6.4, 6.4, ch.skin, "rgba(108,108,108,0.15)");
    shadeBlob(ctx, 27, 42 - arm * 0.18, 6.4, 6.4, ch.skin, "rgba(108,108,108,0.15)");

    if (pose === "phone") {
      Art.fillRound(ctx, -34, 20, 18, 30, 4, "#161616");
      Art.fillRound(ctx, -32, 23, 14, 22, 3, "#bcbcbc");
      ctx.fillStyle = "#9a9a9a";
      ctx.fillRect(-30, 26, 10, 3);
    }
    if (o.coin || pose === "phone") Art.coin(ctx, 28, 34, 8.5, t);

    ctx.save();
    ctx.translate(0, -12);
    ctx.scale(0.9, 0.9);
    drawHairBack(ctx, ch);
    ellipse(ctx, 0, 16, 8, 6, ch.skin);
    drawFace(ctx, ch, expr, blink, o.look || 0);
    drawHairFront(ctx, ch, t);
    if (ch.id === "rin") {
      ctx.strokeStyle = "#39FF14";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, 28, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      Art.fillRound(ctx, -30, -6, 8, 14, 3, "#39FF14");
      Art.fillRound(ctx, 22, -6, 8, 14, 3, "#39FF14");
    }
    if (ch.id === "moss") {
      ctx.strokeStyle = "#636363";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-9, -1, 8, 0, Math.PI * 2);
      ctx.arc(9, -1, 8, 0, Math.PI * 2);
      ctx.moveTo(-1, -1);
      ctx.lineTo(1, -1);
      ctx.stroke();
    }
    ctx.restore();
    if (ch.id === "biscuit") {
      Art.fillRound(ctx, 16, 28, 16, 18, 3, "#f4f4f4");
      ctx.fillStyle = "#8e8e8e";
      ctx.fillRect(16, 34, 16, 4);
      ctx.strokeStyle = "#c2c2c2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 28);
      ctx.quadraticCurveTo(24, 18, 28, 28);
      ctx.stroke();
    }
    if (ch.id === "juno") {
      ctx.fillStyle = "#d1d1d1";
      ctx.beginPath();
      ctx.moveTo(-18, 14);
      ctx.lineTo(18, 30);
      ctx.lineTo(14, 34);
      ctx.lineTo(-20, 18);
      ctx.fill();
    }
    if (ch.id === "pip") {
      ctx.fillStyle = "#787878";
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.quadraticCurveTo(0, 24, 18, 12);
      ctx.quadraticCurveTo(8, 30, 0, 26);
      ctx.quadraticCurveTo(-10, 32, -18, 12);
      ctx.fill();
      ctx.fillStyle = "#626262";
      ctx.fillRect(-3, 22, 6, 12);
    }
    if (expr === "cheer") {
      ctx.fillStyle = "rgba(219,219,219,0.9)";
      ctx.font = "700 12px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", -28, -8);
      ctx.fillText("+", 30, -4);
    }
    ctx.restore();
  };

  Art.drawSleeper = function (ctx, id, x, y, scale, t, blanket, expr) {
    const ch = Art.charById(id);
    const breath = Math.sin(t * 1.7);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ellipse(ctx, 0, 62, 128, 16, "rgba(36,36,36,0.22)");
    const wood = Art.grad(ctx, 0, -92, 0, -58, [[0, "#787878"], [1, "#4b4b4b"]]);
    rr(ctx, -128, -92, 256, 36, 8);
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.strokeStyle = "rgba(226,226,226,0.18)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-110 + i * 48, -86);
      ctx.quadraticCurveTo(-96 + i * 48, -74, -110 + i * 48, -62);
      ctx.stroke();
    }
    ctx.fillStyle = "#929292";
    rr(ctx, -136, -64, 16, 118, 4); ctx.fill();
    rr(ctx, 120, -64, 16, 118, 4); ctx.fill();

    const sheet = Art.grad(ctx, 0, -56, 0, 48, [[0, "#f9f9f9"], [1, "#dbdbdb"]]);
    rr(ctx, -124, -58, 248, 108, 18);
    ctx.fillStyle = sheet;
    ctx.fill();
    ellipse(ctx, -70, -34, 38, 18, "#fdfdfd");
    ellipse(ctx, -28, -36, 34, 16, "#efefef");
    ctx.fillStyle = "rgba(148,148,148,0.18)";
    ellipse(ctx, -48, -28, 40, 8);

    ctx.save();
    ctx.translate(-58, -52 + breath * 1.4);
    ctx.scale(1.28, 1.28);
    drawHairBack(ctx, ch);
    drawFace(ctx, ch, expr || "sleep", expr === "bliss" ? false : Math.sin(t * 0.7) > 0.15, expr === "bliss" ? 1.4 : 0);
    drawHairFront(ctx, ch, t);
    if (ch.id === "kite") {
      ctx.fillStyle = "rgba(16,16,16,0.35)";
    }
    ctx.restore();

    ctx.fillStyle = ch.hoodie;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.quadraticCurveTo(8, -18, 28, -4);
    ctx.lineTo(22, 10);
    ctx.quadraticCurveTo(0, 4, -16, 8);
    ctx.fill();

    const col = blanket || "#292929";
    const duvet = Art.grad(ctx, -80, -20, 80, 50, [[0, col], [1, shadeHex(col)]]);
    ctx.fillStyle = duvet;
    ctx.beginPath();
    ctx.moveTo(-128, -18);
    ctx.quadraticCurveTo(-36, -48 + breath * 3, 52, -22);
    ctx.quadraticCurveTo(124, -2, 130, 34);
    ctx.quadraticCurveTo(10, 68 + breath * 2, -130, 36);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    for (let i = -3; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-120, i * 16);
      ctx.lineTo(130, i * 16 + 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-120, i * 16 + 18);
      ctx.lineTo(130, i * 16);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(-86, -2);
    ctx.quadraticCurveTo(-8, -18, 54, 0);
    ctx.quadraticCurveTo(-10, 12, -86, -2);
    ctx.fill();
    ctx.fillStyle = "rgba(28,28,28,0.18)";
    ctx.beginPath();
    ctx.moveTo(-108, 22);
    ctx.quadraticCurveTo(0, 48, 108, 20);
    ctx.quadraticCurveTo(0, 34, -108, 22);
    ctx.fill();

    shadeBlob(ctx, 42, -8, 10, 8, ch.skin, "rgba(108,108,108,0.16)");
    ctx.fillStyle = ch.skin;
    ellipse(ctx, 50, -4, 4, 3);
    Art.coin(ctx, 66, -18 + breath, 14, t);
    ctx.restore();
  };

  function shadeHex(hex) {
    if (hex === "#1f3d24") return "#122416";
    if (hex === "#6a6a6a") return "#3d3d3d";
    return "#131313";
  }

  Art.drawMum = function (ctx, x, y, scale, t, mood) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const bob = Math.sin(t * 3) * 1.2;
    ctx.translate(0, bob);
    ellipse(ctx, 0, 58, 24, 7, "rgba(0,0,0,0.18)");
    ctx.fillStyle = "#3e3e3e";
    rr(ctx, -16, 32, 12, 22, 5); ctx.fill();
    rr(ctx, 4, 32, 12, 22, 5); ctx.fill();
    ctx.fillStyle = "#e2e2e2";
    rr(ctx, -18, 52, 15, 8, 3); ctx.fill();
    rr(ctx, 3, 52, 15, 8, 3); ctx.fill();
    const dress = Art.grad(ctx, 0, 8, 0, 44, [[0, "#767676"], [1, "#525252"]]);
    rr(ctx, -24, 10, 48, 36, 12);
    ctx.fillStyle = dress;
    ctx.fill();
    ctx.fillStyle = "#e7e7e7";
    rr(ctx, -10, 14, 20, 22, 6); ctx.fill();
    ctx.fillStyle = "#d7d7d7";
    rr(ctx, -32, 14, 12, 22, 6); ctx.fill();
    rr(ctx, 20, 14, 12, 22, 6); ctx.fill();
    shadeBlob(ctx, 0, -8, 21, 23, "#d9d9d9", "rgba(125,125,125,0.16)");
    ctx.fillStyle = "#525252";
    ellipse(ctx, 0, -18, 21, 15);
    ellipse(ctx, 0, -30, 10, 10);
    ellipse(ctx, -18, -10, 6, 8, "#525252");
    ellipse(ctx, 18, -10, 6, 8, "#525252");
    ctx.fillStyle = "#f9f9f9";
    ellipse(ctx, -8, -8, 4.2, mood === "alert" ? 5 : 3.6);
    ellipse(ctx, 8, -8, 4.2, mood === "alert" ? 5 : 3.6);
    ellipse(ctx, -7, -8, 2.1, mood === "alert" ? 3 : 2.2, "#2e2e2e");
    ellipse(ctx, 9, -8, 2.1, mood === "alert" ? 3 : 2.2, "#2e2e2e");
    ctx.strokeStyle = "#848484";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.quadraticCurveTo(0, mood === "alert" ? 2 : 10, 6, 6);
    ctx.stroke();
    if (mood === "alert") {
      ctx.fillStyle = "#f3f3f3";
      ctx.font = "700 16px Fredoka, sans-serif";
      ctx.fillText("!", 18, -26);
    }
    ctx.restore();
  };

  Art.drawInterviewer = function (ctx, x, y, scale, t, watching) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(0, Math.sin(t * 2.4) * 1.1);
    ellipse(ctx, 0, 56, 24, 6, "rgba(0,0,0,0.16)");
    ctx.fillStyle = "#393939";
    rr(ctx, -15, 32, 11, 20, 4); ctx.fill();
    rr(ctx, 4, 32, 11, 20, 4); ctx.fill();
    ctx.fillStyle = "#252525";
    rr(ctx, -17, 50, 14, 7, 3); ctx.fill();
    rr(ctx, 3, 50, 14, 7, 3); ctx.fill();
    rr(ctx, -24, 8, 48, 34, 10);
    ctx.fillStyle = Art.grad(ctx, 0, 8, 0, 42, [[0, "#6d6d6d"], [1, "#4f4f4f"]]);
    ctx.fill();
    ctx.fillStyle = "#f2f2f2";
    ctx.beginPath();
    ctx.moveTo(-8, 8); ctx.lineTo(0, 20); ctx.lineTo(8, 8); ctx.fill();
    ctx.fillStyle = "#787878";
    ctx.fillRect(-2, 18, 4, 18);
    ctx.fillStyle = "#cacaca";
    rr(ctx, -32, 14, 12, 20, 6); ctx.fill();
    rr(ctx, 20, 14, 12, 20, 6); ctx.fill();
    shadeBlob(ctx, 0, -10, 21, 23, "#cacaca", "rgba(112,112,112,0.16)");
    ctx.fillStyle = "#323232";
    ellipse(ctx, 0, -20, 21, 13);
    ellipse(ctx, -16, -8, 6, 8, "#323232");
    ellipse(ctx, 16, -8, 6, 8, "#323232");
    ctx.fillStyle = "#f9f9f9";
    ellipse(ctx, -8, -6, 4, watching ? 4.6 : 3.2);
    ellipse(ctx, 8, -6, 4, watching ? 4.6 : 3.2);
    ellipse(ctx, -7, -6, 2.1, watching ? 2.8 : 1.8, "#252525");
    ellipse(ctx, 9, watching ? -6 : -4, 2.1, watching ? 2.8 : 1.8, "#252525");
    ctx.strokeStyle = "#323232";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-13, -10, 10, 8);
    ctx.strokeRect(3, -10, 10, 8);
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(3, -6);
    ctx.stroke();
    ctx.strokeStyle = "#666666";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 6);
    ctx.quadraticCurveTo(0, watching ? 3 : 10, 5, 6);
    ctx.stroke();
    if (!watching) {
      Art.fillRound(ctx, 18, 18, 16, 22, 2, "#efefef");
      ctx.fillStyle = "#b5b5b5";
      ctx.fillRect(21, 24, 10, 2);
      ctx.fillRect(21, 30, 8, 2);
    }
    ctx.restore();
  };

  Art.drawAlarm = function (ctx, a, t) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.sin(t * 16 + a.x * 0.05) * 0.14);
    ellipse(ctx, 0, 20, 16, 5, "rgba(0,0,0,0.18)");
    const body = a.kind === "gold" ? "#c2c2c2" : a.kind === "rug" ? "#676767" : "#818181";
    shadeBlob(ctx, 0, 0, 20, 20, body, "rgba(38,38,38,0.18)");
    ellipse(ctx, 0, 1, 14, 14, "#f9f9f9");
    ctx.strokeStyle = "#2e2e2e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 1); ctx.lineTo(0, -7);
    ctx.moveTo(0, 1); ctx.lineTo(7, 4);
    ctx.stroke();
    ellipse(ctx, -5, -2, 2.1, 2.6, "#2e2e2e");
    ellipse(ctx, 5, -2, 2.1, 2.6, "#2e2e2e");
    shadeBlob(ctx, -13, -15, 6, 5, a.kind === "gold" ? "#8b8b8b" : "#636363", "rgba(0,0,0,0.1)");
    shadeBlob(ctx, 13, -15, 6, 5, a.kind === "gold" ? "#8b8b8b" : "#636363", "rgba(0,0,0,0.1)");
    ctx.fillStyle = "#373737";
    rr(ctx, -11, 16, 7, 8, 2); ctx.fill();
    rr(ctx, 4, 16, 7, 8, 2); ctx.fill();
    ctx.strokeStyle = "#2e2e2e";
    ctx.beginPath();
    ctx.moveTo(-9, -8); ctx.lineTo(-3, -5);
    ctx.moveTo(9, -8); ctx.lineTo(3, -5);
    ctx.stroke();
    if (a.kind === "rug") {
      ctx.fillStyle = "#dfdfdf";
      ctx.font = "700 9px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("RUG", 0, 8);
    }
    ctx.restore();
  };

  function dust(ctx, w, h, t, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 14; i++) {
      const px = 20 + ((i * 53 + t * 14) % (w - 30));
      const py = 90 + ((i * 79 + t * 10) % (h * 0.55));
      ellipse(ctx, px, py, 1.5, 1.5);
    }
  }

  Art.mondayRoom = function (ctx, w, h, t) {
    ctx.fillStyle = Art.grad(ctx, 0, 0, 0, h, [[0, "#dadada"], [0.48, "#bdbdbd"], [1, "#8b8b8b"]]);
    ctx.fillRect(0, 0, w, h);

    const wall = Art.grad(ctx, 0, 0, 0, 540, [[0, "#e9e9e9"], [1, "#cacaca"]]);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, 540);
    ctx.strokeStyle = "rgba(139,139,139,0.13)";
    ctx.lineWidth = 1;
    for (let y = 18; y < 520; y += 28) {
      for (let x = (y / 28) % 2 ? 14 : 0; x < w; x += 28) {
        ctx.strokeRect(x, y, 18, 18);
      }
    }

    ctx.fillStyle = "#878787";
    ctx.fillRect(0, 528, w, h - 528);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? "#969696" : "#7e7e7e";
      ctx.fillRect(0, 536 + i * 22, w, 20);
      ctx.fillStyle = "rgba(49,49,49,0.12)";
      ctx.fillRect(0, 554 + i * 22, w, 2);
    }
    ctx.fillStyle = "#616161";
    ctx.fillRect(0, 520, w, 12);
    ctx.fillStyle = "#acacac";
    ctx.fillRect(0, 518, w, 3);

    for (let i = 0; i < 9; i++) {
      const x = 18 + i * 42;
      const y = 86 + Math.sin(t * 2 + i) * 2;
      ctx.strokeStyle = "rgba(59,59,59,0.35)";
      ctx.beginPath();
      ctx.moveTo(x, 78);
      ctx.lineTo(x + 18, y);
      ctx.stroke();
      ellipse(ctx, x + 18, y + 4, 4.5, 4.5, i % 2 ? "#b1b1b1" : "#dfdfdf");
      ctx.fillStyle = "rgba(228,228,228,0.25)";
      ellipse(ctx, x + 18, y + 4, 9, 9);
    }

    const wx = 208, wy = 188;
    ctx.fillStyle = "#f9f9f9";
    rr(ctx, wx - 10, wy - 10, 168, 186, 8); ctx.fill();
    ctx.fillStyle = Art.grad(ctx, wx, wy, wx, wy + 164, [[0, "#ababab"], [0.55, "#cccccc"], [1, "#dadada"]]);
    ctx.fillRect(wx, wy, 148, 164);
    ctx.fillStyle = "#ababab";
    ctx.fillRect(wx + 8, wy + 108, 28, 56);
    ctx.fillRect(wx + 42, wy + 88, 22, 76);
    ctx.fillRect(wx + 72, wy + 118, 34, 46);
    ctx.fillRect(wx + 112, wy + 98, 24, 66);
    ellipse(ctx, wx + 112, wy + 36, 22, 22, "#dfdfdf");
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ellipse(ctx, wx + 48, wy + 52, 26, 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, 148, 164);
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      const rx = wx + ((i * 19 + t * 40) % 148);
      const ry = wy + ((i * 37 + t * 90) % 164);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 12);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = "#f7f7f7";
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, 148, 164);
    ctx.beginPath();
    ctx.moveTo(wx + 74, wy);
    ctx.lineTo(wx + 74, wy + 164);
    ctx.moveTo(wx, wy + 82);
    ctx.lineTo(wx + 148, wy + 82);
    ctx.stroke();

    ctx.fillStyle = "#afafaf";
    ctx.beginPath();
    ctx.moveTo(wx - 22, wy - 12);
    ctx.quadraticCurveTo(wx + 8, wy + 70, wx - 16, wy + 176);
    ctx.lineTo(wx - 42, wy + 176);
    ctx.quadraticCurveTo(wx - 18, wy + 70, wx - 36, wy - 12);
    ctx.fill();
    ctx.fillStyle = "#949494";
    ctx.fillRect(wx - 28, wy - 16, 196, 10);

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#eeeeee";
    ctx.beginPath();
    ctx.moveTo(wx + 8, wy + 164);
    ctx.lineTo(wx + 140, wy + 164);
    ctx.lineTo(70, h);
    ctx.lineTo(8, h);
    ctx.fill();
    ctx.restore();

    Art.fillRound(ctx, 18, 196, 86, 70, 6, "#f9f9f9");
    ctx.fillStyle = "#d5d5d5";
    ctx.fillRect(18, 196, 86, 8);
    Art.coin(ctx, 61, 228, 16, t);
    ctx.fillStyle = "#656565";
    ctx.font = "700 12px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NEET", 61, 256);

    Art.fillRound(ctx, 16, 280, 92, 78, 6, "#282828");
    ctx.fillStyle = "#171717";
    ctx.fillRect(24, 290, 76, 50);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(28, 294, 68, 42);
    ctx.strokeStyle = "#39FF14";
    ctx.lineWidth = 2;
    ctx.beginPath();
    let cx = 32, cy = 326;
    ctx.moveTo(cx, cy);
    for (let i = 0; i < 7; i++) {
      cx += 9;
      cy += Math.sin(t * 1.6 + i) * 5 - 1.2;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.fillStyle = "#353535";
    ctx.fillRect(52, 358, 18, 8);
    Art.fillRound(ctx, 40, 366, 44, 8, 2, "#202020");
    ctx.fillStyle = "#171717";
    rr(ctx, 112, 348, 54, 16, 3); ctx.fill();
    ctx.fillStyle = "#353535";
    for (let i = 0; i < 6; i++) ctx.fillRect(116 + i * 8, 352, 5, 6);
    ctx.strokeStyle = "#272727";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 332, 12, Math.PI, 0);
    ctx.stroke();

    Art.fillRound(ctx, 248, 300, 118, 46, 5, "#f5f5f5");
    ctx.fillStyle = "#898989";
    ctx.fillRect(258, 312, 70, 6);
    ctx.fillStyle = "#919191";
    ctx.fillRect(258, 324, 48, 6);
    ctx.fillStyle = "#656565";
    ctx.font = "700 10px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GM NEETS", 307, 338);

    Art.fillRound(ctx, 20, 372, 78, 52, 5, "#f5f5f5");
    ctx.fillStyle = "#919191";
    ctx.fillRect(30, 386, 56, 7);
    ctx.fillStyle = "#898989";
    ctx.fillRect(30, 400, 40, 7);
    ctx.fillStyle = "#656565";
    ctx.font = "700 10px Nunito, sans-serif";
    ctx.fillText("NO WORK", 59, 416);

    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.moveTo(322, 418);
    ctx.quadraticCurveTo(300, 390, 312, 368);
    ctx.quadraticCurveTo(322, 388, 322, 418);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(322, 418);
    ctx.quadraticCurveTo(348, 386, 338, 364);
    ctx.quadraticCurveTo(326, 390, 322, 418);
    ctx.fill();
    ctx.fillStyle = "#2E7D32";
    ellipse(ctx, 322, 372, 10, 16);
    Art.fillRound(ctx, 306, 414, 32, 22, 4, "#8b8b8b");
    ctx.fillStyle = "#757575";
    ctx.fillRect(306, 414, 32, 5);

    ctx.fillStyle = "rgba(75,75,75,0.18)";
    ctx.beginPath();
    ctx.ellipse(196, 700, 150, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    Art.fillRound(ctx, 300, 455, 62, 48, 10, "#e5e5e5");
    ctx.fillStyle = "#d2d2d2";
    ellipse(ctx, 318, 458, 16, 8, "#cdcdcd");
    ellipse(ctx, 338, 462, 14, 7, "#e4e4e4");

    Art.fillRound(ctx, 22, 468, 92, 16, 4, "#9c9c9c");
    ctx.fillStyle = "#616161";
    ctx.fillRect(28, 484, 8, 28);
    ctx.fillRect(96, 484, 8, 28);
    Art.fillRound(ctx, 34, 430, 24, 40, 6, "#f2f2f2");
    ellipse(ctx, 46, 430, 13, 5, "#8f8f8f");
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(42 + i * 5, 424);
      ctx.quadraticCurveTo(46 + i * 5, 412 - Math.sin(t * 3 + i) * 3, 40 + i * 5, 402);
      ctx.stroke();
    }
    ctx.fillStyle = "#c3c3c3";
    rr(ctx, 68, 448, 28, 16, 3); ctx.fill();
    ctx.fillStyle = "#848484";
    ctx.fillRect(68, 452, 28, 4);
    ctx.fillStyle = "#d9d9d9";
    rr(ctx, 108, 500, 22, 12, 3); ctx.fill();
    ctx.fillStyle = "#919191";
    ctx.fillRect(150, 508, 18, 10);

    dust(ctx, w, h, t, "rgba(236,236,236,0.5)");
  };

  Art.tuesdayHouse = function (ctx, w, h, layout, t, light) {
    ctx.fillStyle = "#212121";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2e2e2e";
    ctx.fillRect(0, 78, w, h - 78);
    ctx.fillStyle = "#2f2f2f";
    ctx.fillRect(0, 78, w, 72);
    ctx.fillStyle = "#adadad";
    Art.fillRound(ctx, 168, 92, 70, 46, 4, "#272727");
    ellipse(ctx, 214, 108, 10, 10, "#eeeeee");
    ctx.fillStyle = "rgba(205,205,205,0.18)";
    ctx.beginPath();
    ctx.moveTo(176, 138);
    ctx.lineTo(230, 138);
    ctx.lineTo(280, 250);
    ctx.lineTo(120, 250);
    ctx.fill();

    ctx.fillStyle = "#393939";
    ctx.fillRect(18, 150, w - 36, h - 250);
    for (let y = 160; y < h - 110; y += 26) {
      ctx.fillStyle = ((y / 26) | 0) % 2 ? "#3e3e3e" : "#353535";
      ctx.fillRect(18, y, w - 36, 24);
      ctx.strokeStyle = "rgba(217,217,217,0.1)";
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(w - 18, y);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(60,60,60,0.35)";
    ctx.beginPath();
    ctx.ellipse(196, 430, 92, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    Art.fillRound(ctx, 28, 168, 86, 108, 6, "#434343");
    Art.fillRound(ctx, 36, 176, 70, 92, 4, "#5c5c5c");
    ctx.fillStyle = "#c2c2c2";
    ellipse(ctx, 92, 224, 4, 4);
    ctx.fillStyle = "rgba(213,213,213,0.28)";
    ctx.fillRect(36, 268, 70, 8);
    ctx.fillStyle = "#c6c6c6";
    ctx.font = "700 11px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Mum", 71, 214);

    Art.fillRound(ctx, 146, 286, 100, 58, 10, "#5f5f5f");
    Art.fillRound(ctx, 154, 274, 38, 22, 8, "#747474");
    Art.fillRound(ctx, 198, 274, 38, 22, 8, "#747474");
    Art.fillRound(ctx, 36, 430, 58, 92, 6, "#585858");
    ctx.fillStyle = "#7c7c7c";
    ctx.fillRect(44, 448, 42, 4);
    ctx.fillRect(44, 478, 42, 4);
    ctx.fillStyle = "#c2c2c2";
    ellipse(ctx, 65, 462, 3, 3);
    ellipse(ctx, 65, 492, 3, 3);

    Art.fillRound(ctx, 250, 300, 70, 36, 4, "#515151");
    ctx.fillStyle = "#bababa";
    ctx.fillRect(258, 308, 54, 6);
    Art.fillRound(ctx, 268, 292, 22, 16, 4, "#d1d1d1");
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(276, 290);
    ctx.quadraticCurveTo(280, 278 - Math.sin(t * 3) * 3, 274, 268);
    ctx.stroke();

    const fx = w - 124;
    Art.fillRound(ctx, fx, 168, 92, 128, 8, "#f2f2f2");
    ctx.fillStyle = "#dcdcdc";
    ctx.fillRect(fx + 8, 176, 76, 8);
    ctx.fillStyle = "#bababa";
    ctx.fillRect(fx + 78, 220, 6, 28);
    ctx.fillStyle = Art.radial(ctx, fx + 46, 230, 80, [[0, "rgba(214,214,214,0.5)"], [1, "rgba(214,214,214,0)"]]);
    ctx.fillRect(fx - 30, 140, 150, 180);
    ctx.fillStyle = "#c2c2c2";
    ctx.fillRect(fx + 16, 206, 18, 26);
    ctx.fillStyle = "#787878";
    ctx.fillRect(fx + 40, 214, 20, 18);
    ctx.fillStyle = "#39FF14";
    ctx.fillRect(fx + 22, 248, 42, 8);
    Art.coin(ctx, fx + 28, 196, 7, t);
    ctx.fillStyle = "#efefef";
    ctx.fillRect(fx + 48, 196, 16, 12);

    (layout.creaks || []).forEach((c) => {
      Art.fillRound(ctx, c.x, c.y, c.w, c.h, 4, "rgba(204,204,204,0.28)");
      ctx.strokeStyle = "rgba(222,222,222,0.45)";
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    });

    if (layout.cat) {
      const cat = layout.cat;
      ctx.fillStyle = "#d2d2d2";
      ellipse(ctx, cat.x, cat.y, 18, 12);
      ellipse(ctx, cat.x + 15, cat.y - 6, 10, 9);
      ctx.fillStyle = "#b8b8b8";
      ellipse(ctx, cat.x - 4, cat.y, 4, 8);
      ctx.fillStyle = "#d2d2d2";
      ctx.beginPath();
      ctx.moveTo(cat.x + 8, cat.y - 10);
      ctx.lineTo(cat.x + 10, cat.y - 18);
      ctx.lineTo(cat.x + 14, cat.y - 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cat.x + 16, cat.y - 12);
      ctx.lineTo(cat.x + 20, cat.y - 20);
      ctx.lineTo(cat.x + 22, cat.y - 10);
      ctx.fill();
      ellipse(ctx, cat.x + 13, cat.y - 6, 1.6, 1.8, "#2d2d2d");
      ellipse(ctx, cat.x + 18, cat.y - 6, 1.6, 1.8, "#2d2d2d");
      ctx.strokeStyle = "#d2d2d2";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cat.x - 12, cat.y);
      ctx.quadraticCurveTo(cat.x - 22, cat.y - 10 + Math.sin(t * 4) * 3, cat.x - 16, cat.y + 4);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(188,188,188,0.12)";
    ellipse(ctx, 300, 120, 50, 16);

    if (!Art._dark) Art._dark = document.createElement("canvas");
    if (Art._dark.width !== w || Art._dark.height !== h) {
      Art._dark.width = w;
      Art._dark.height = h;
    }
    const dctx = Art._dark.getContext("2d");
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, w, h);
    dctx.fillStyle = "rgba(14,14,14,0.16)";
    dctx.fillRect(0, 0, w, h);
    dctx.globalCompositeOperation = "destination-out";
    const hole = dctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    hole.addColorStop(0, "rgba(0,0,0,1)");
    hole.addColorStop(0.62, "rgba(0,0,0,0.75)");
    hole.addColorStop(1, "rgba(0,0,0,0)");
    dctx.fillStyle = hole;
    dctx.beginPath();
    dctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    dctx.fill();
    dctx.globalCompositeOperation = "source-over";
    ctx.drawImage(Art._dark, 0, 0);

    ctx.fillStyle = Art.radial(ctx, light.x, light.y, light.r, [[0, "rgba(232,232,232,0.16)"], [1, "rgba(223,223,223,0)"]]);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = Art.radial(ctx, fx + 40, 220, 90, [[0, "rgba(211,211,211,0.2)"], [1, "rgba(211,211,211,0)"]]);
    ctx.fillRect(fx - 40, 140, 160, 180);
  };

  Art.wednesdayRoom = function (ctx, w, h, t) {
    ctx.fillStyle = Art.grad(ctx, 0, 0, 0, h, [[0, "#111111"], [1, "#1f1f1f"]]);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(0, 78, w, h - 78);
    ctx.strokeStyle = "rgba(206,206,206,0.06)";
    for (let x = 8; x < w; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 78);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    Art.fillRound(ctx, 18, 108, 70, 36, 4, "#e9e9e9");
    ctx.fillStyle = "#7d7d7d";
    ctx.fillRect(24, 114, 58, 16);
    ctx.fillStyle = "#2c2c2c";
    ctx.font = "700 9px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NO WORK", 53, 126);
    Art.fillRound(ctx, 300, 108, 72, 36, 4, "#262626");
    ctx.fillStyle = "#39FF14";
    ctx.fillRect(310, 124, 10, 12);
    ctx.fillRect(324, 116, 10, 20);
    ctx.fillRect(338, 120, 10, 16);
    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.moveTo(356, 142);
    ctx.quadraticCurveTo(348, 128, 354, 118);
    ctx.quadraticCurveTo(364, 130, 356, 142);
    ctx.fill();
    ctx.fillStyle = "#2c2c2c";
    rr(ctx, 8, 612, 168, 86, 18); ctx.fill();
    ctx.fillStyle = "#7b7b7b";
    rr(ctx, 18, 628, 70, 28, 10); ctx.fill();
    ctx.fillStyle = "#686868";
    rr(ctx, 22, 648, 140, 38, 14); ctx.fill();
    ctx.fillStyle = "#c2c2c2";
    rr(ctx, 268, 636, 32, 18, 3); ctx.fill();
    ctx.fillStyle = "#919191";
    ctx.fillRect(308, 648, 26, 14);
    ctx.fillStyle = "#efefef";
    ctx.fillRect(344, 658, 18, 10);
    ellipse(ctx, 60, 180, 90, 50, "rgba(141,141,141,0.16)");
    ellipse(ctx, 330, 520, 120, 80, "rgba(170,170,170,0.14)");
    for (let i = 0; i < 9; i++) {
      const x = 22 + i * 42;
      const y = 92 + Math.sin(t * 2 + i) * 3;
      ellipse(ctx, x, y, 5, 5, i % 2 ? "#b1b1b1" : "#bbbbbb");
      ctx.fillStyle = "rgba(206,206,206,0.18)";
      ellipse(ctx, x, y, 11, 11);
    }

    ctx.fillStyle = Art.radial(ctx, w / 2, 380, 220, [[0, "rgba(170,170,170,0.22)"], [1, "rgba(170,170,170,0)"]]);
    ctx.fillRect(0, 120, w, 520);

    Art.fillRound(ctx, 36, 150, w - 72, 470, 34, "#090909");
    Art.fillRound(ctx, 46, 160, w - 92, 450, 28, "#171717");
    ctx.fillStyle = Art.grad(ctx, 0, 170, 0, 600, [[0, "#383838"], [1, "#1e1e1e"]]);
    rr(ctx, 52, 168, w - 104, 434, 24);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    rr(ctx, 60, 176, 80, 18, 8); ctx.fill();

    for (let i = 0; i < 8; i++) {
      const x = 74 + i * 28;
      const up = Math.sin(t * 1.3 + i) > 0;
      const bh = 16 + Math.abs(Math.sin(t + i)) * 22;
      ctx.fillStyle = up ? "#39FF14" : "#a3a3a3";
      ctx.fillRect(x, 236 - bh, 8, bh);
      ctx.fillRect(x + 3, 236 - bh - 6, 2, bh + 12);
    }
    ctx.fillStyle = "#39FF14";
    ctx.font = "700 12px Nunito, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("NEET chart", 74, 196);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(70, 250, 250, 1);
    for (let i = 0; i < 4; i++) {
      Art.fillRound(ctx, 78 + i * 58, 548, 42, 42, 10, i % 2 ? "#3d3d3d" : "#323232");
    }
    ellipse(ctx, w / 2, 586, 16, 4, "#2b2b2b");
    ctx.fillStyle = "rgba(188,188,188,0.18)";
    ellipse(ctx, w / 2, 400, 150, 180);
  };

  Art.thursdayHall = function (ctx, w, h, t) {
    ctx.fillStyle = Art.grad(ctx, 0, 0, 0, h, [[0, "#d9d9d9"], [0.55, "#b6b6b6"], [1, "#818181"]]);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = Art.grad(ctx, 0, 78, 0, 508, [[0, "#e9e9e9"], [1, "#cccccc"]]);
    ctx.fillRect(0, 78, w, 430);
    ctx.strokeStyle = "rgba(126,126,126,0.08)";
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 78);
      ctx.lineTo(x, 508);
      ctx.stroke();
    }
    ctx.fillStyle = "#9c9c9c";
    ctx.fillRect(0, 508, w, h - 508);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? "#a9a9a9" : "#959595";
      ctx.fillRect(0, 516 + i * 26, w, 24);
      ctx.strokeStyle = "rgba(59,59,59,0.18)";
      ctx.beginPath();
      ctx.moveTo(0, 516 + i * 26);
      ctx.lineTo(w, 516 + i * 26);
      ctx.stroke();
    }
    ctx.fillStyle = "#7e7e7e";
    ctx.fillRect(0, 500, w, 10);
    ctx.fillStyle = "#bebebe";
    ctx.fillRect(0, 492, w, 8);

    Art.fillRound(ctx, 22, 118, 92, 118, 6, "#4e4e4e");
    ctx.fillStyle = Art.grad(ctx, 0, 128, 0, 220, [[0, "#bfbfbf"], [1, "#949494"]]);
    ctx.fillRect(32, 128, 72, 96);
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(32, 196, 72, 28);
    ellipse(ctx, 86, 148, 12, 12, "#dfdfdf");
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++) {
      const rx = 38 + i * 10;
      const ry = 136 + ((t * 40 + i * 17) % 80);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 10);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e2e2e2";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 118, 92, 118);

    Art.fillRound(ctx, 132, 128, 64, 52, 3, "#f8f8f8");
    ctx.strokeStyle = "#a7a7a7";
    ctx.lineWidth = 3;
    ctx.strokeRect(132, 128, 64, 52);
    ctx.fillStyle = "#919191";
    ctx.fillRect(142, 146, 44, 7);
    ctx.fillStyle = "#999999";
    ctx.fillRect(142, 158, 30, 7);

    Art.fillRound(ctx, 208, 122, 58, 70, 3, "#f5f5f5");
    ctx.strokeStyle = "#a7a7a7";
    ctx.strokeRect(208, 122, 58, 70);
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(218, 160, 38, 20);
    ellipse(ctx, 228, 148, 8, 8, "#dfdfdf");

    Art.fillRound(ctx, 150, 300, 120, 18, 4, "#656565");
    ctx.fillStyle = "#efefef";
    ctx.fillRect(162, 286, 22, 16);
    ctx.fillStyle = "#919191";
    ctx.fillRect(190, 290, 18, 12);
    Art.coin(ctx, 228, 294, 7, t);
    ctx.fillStyle = "#d1d1d1";
    for (let i = 0; i < 6; i++) ctx.fillRect(156 + i * 16, 330, 10, 36);
    ctx.fillStyle = "#c1c1c1";
    ctx.fillRect(150, 328, 108, 6);
    ctx.fillRect(150, 364, 108, 6);

    ctx.strokeStyle = "#4e4e4e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(148, 210);
    ctx.lineTo(148, 250);
    ctx.stroke();
    ctx.fillStyle = "#848484";
    ctx.beginPath();
    ctx.moveTo(136, 248);
    ctx.lineTo(160, 248);
    ctx.lineTo(154, 292);
    ctx.lineTo(142, 292);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#636363";
    ctx.fillRect(168, 246, 18, 40);

    Art.fillRound(ctx, 28, 418, 78, 90, 8, "#e5e5e5");
    ctx.fillStyle = "#cacaca";
    ellipse(ctx, 67, 418, 30, 11);
    ctx.fillStyle = "#b5b5b5";
    ellipse(ctx, 58, 414, 10, 6);
    ellipse(ctx, 76, 416, 12, 7);

    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.moveTo(118, 488);
    ctx.quadraticCurveTo(104, 450, 116, 430);
    ctx.quadraticCurveTo(128, 454, 118, 488);
    ctx.fill();
    Art.fillRound(ctx, 108, 484, 22, 16, 3, "#656565");

    for (let i = 0; i < 8; i++) {
      const x = 24 + i * 44;
      const y = 96 + Math.sin(t * 2.2 + i) * 2;
      ellipse(ctx, x, y, 4, 4, i % 2 ? "#d5d5d5" : "#b3b3b3");
      ctx.fillStyle = "rgba(213,213,213,0.16)";
      ellipse(ctx, x, y, 10, 10);
    }

    Art.fillRound(ctx, 248, 468, 86, 18, 4, "#555555");
    ctx.fillStyle = "#a7a7a7";
    ctx.font = "700 8px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("WELCOME", 291, 478);

    ctx.fillStyle = "rgba(222,222,222,0.2)";
    ctx.beginPath();
    ctx.moveTo(w, 90);
    ctx.lineTo(w, h);
    ctx.lineTo(160, h);
    ctx.fill();
    ctx.fillStyle = Art.radial(ctx, 70, 180, 90, [[0, "rgba(232,232,232,0.28)"], [1, "rgba(232,232,232,0)"]]);
    ctx.fillRect(0, 90, 160, 200);
    dust(ctx, w, h, t, "rgba(232,232,232,0.38)");
  };

  Art.fridayOffice = function (ctx, w, h, t) {
    ctx.fillStyle = "#bcbcbc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = Art.grad(ctx, 0, 78, 0, 508, [[0, "#f1f1f1"], [1, "#dcdcdc"]]);
    ctx.fillRect(0, 78, w, 430);
    ctx.strokeStyle = "rgba(102,102,102,0.06)";
    for (let y = 90; y < 500; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#7d7d7d";
    ctx.fillRect(0, 508, w, h - 508);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? "#898989" : "#797979";
      ctx.fillRect(0, 516 + i * 28, w, 26);
    }
    ctx.fillStyle = "#b9b9b9";
    ctx.fillRect(0, 500, w, 10);

    Art.fillRound(ctx, 24, 108, 120, 100, 6, "#f4f4f4");
    ctx.fillStyle = Art.grad(ctx, 0, 116, 0, 200, [[0, "#c4c4c4"], [1, "#e8e8e8"]]);
    ctx.fillRect(32, 116, 104, 84);
    ellipse(ctx, 110, 140, 14, 14, "#e6e6e6");
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(32, 176, 104, 24);
    ctx.strokeStyle = "#fafafa";
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 108, 120, 100);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.fillRect(32, 122 + i * 15, 104, 5);
    }
    ctx.fillStyle = "rgba(239,239,239,0.22)";
    ctx.beginPath();
    ctx.moveTo(40, 208);
    ctx.lineTo(140, 208);
    ctx.lineTo(210, 500);
    ctx.lineTo(20, 500);
    ctx.fill();

    Art.fillRound(ctx, 168, 112, 108, 72, 4, "#f9f9f9");
    ctx.strokeStyle = "#b5b5b5";
    ctx.lineWidth = 3;
    ctx.strokeRect(168, 112, 108, 72);
    ctx.fillStyle = "#2E7D32";
    ctx.font = "700 11px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BE ON TIME", 222, 140);
    ctx.fillStyle = "#787878";
    ctx.fillText("OR ELSE", 222, 158);

    ellipse(ctx, 330, 128, 22, 22, "#f1f1f1");
    ctx.strokeStyle = "#4a4a4a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(330, 128, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(330, 128);
    ctx.lineTo(330, 116);
    ctx.moveTo(330, 128);
    ctx.lineTo(340, 132);
    ctx.stroke();

    Art.fillRound(ctx, 292, 168, 70, 52, 4, "#f1f1f1");
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(304, 184, 46, 6);
    ctx.fillStyle = "#787878";
    ctx.fillRect(304, 198, 30, 6);

    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.moveTo(322, 278);
    ctx.quadraticCurveTo(300, 248, 314, 228);
    ctx.quadraticCurveTo(328, 250, 322, 278);
    ctx.fill();
    ctx.fillStyle = "#2E7D32";
    ctx.beginPath();
    ctx.moveTo(322, 270);
    ctx.quadraticCurveTo(338, 242, 328, 226);
    ctx.quadraticCurveTo(318, 246, 322, 270);
    ctx.fill();
    Art.fillRound(ctx, 308, 274, 28, 18, 4, "#656565");

    Art.fillRound(ctx, 300, 300, 62, 90, 4, "#d1d1d1");
    ctx.fillStyle = "#bdbdbd";
    ctx.fillRect(308, 312, 46, 8);
    ctx.fillRect(308, 336, 46, 8);
    ctx.fillRect(308, 360, 46, 8);
    ellipse(ctx, 348, 340, 3, 3, "#7c7c7c");

    Art.fillRound(ctx, 86, 470, 54, 18, 6, "#4a4a4a");
    Art.fillRound(ctx, 92, 430, 42, 44, 8, "#5b5b5b");
    ctx.fillStyle = "#757575";
    ctx.fillRect(100, 418, 8, 16);
    Art.fillRound(ctx, 40, 430, w - 80, 26, 6, "#535353");
    Art.fillRound(ctx, 48, 418, w - 96, 16, 4, "#6a6a6a");
    ctx.fillStyle = "rgba(232,232,232,0.12)";
    ctx.fillRect(52, 420, w - 110, 6);
    Art.fillRound(ctx, 58, 392, 64, 28, 3, "#f2f2f2");
    ctx.fillStyle = "#c5c5c5";
    ctx.fillRect(66, 400, 40, 3);
    ctx.fillRect(66, 408, 28, 3);
    Art.fillRound(ctx, 132, 396, 18, 22, 3, "#e1e1e1");
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 394);
    ctx.quadraticCurveTo(146, 382 - Math.sin(t * 3) * 3, 138, 372);
    ctx.stroke();
    Art.fillRound(ctx, 168, 400, 36, 18, 2, "#efefef");
    ctx.fillStyle = "#787878";
    ctx.fillRect(174, 406, 24, 3);

    ellipse(ctx, 90, 100, 40, 12, "rgba(255,255,255,0.2)");
    dust(ctx, w, 500, t, "rgba(255,255,255,0.28)");
  };

  Art.drawDoor = function (ctx, x, y, open) {
    ctx.fillStyle = "rgba(24,24,24,0.22)";
    ctx.fillRect(x + 6, y + 148, 78, 10);
    Art.fillRound(ctx, x - 4, y - 6, 86, 158, 6, "#333333");
    Art.fillRound(ctx, x, y, 78, 150, 6, "#484848");
    Art.fillRound(ctx, x + 8, y + 8, 62, 134, 4, open ? "#e8e8e8" : "#656565");
    if (open) {
      ctx.fillStyle = Art.radial(ctx, x + 39, y + 70, 70, [[0, "rgba(229,229,229,0.7)"], [1, "rgba(207,207,207,0)"]]);
      ctx.fillRect(x - 10, y - 10, 100, 170);
      Art.fillRound(ctx, x + 8, y + 8, 62, 134, 4, "#e8e8e8");
    } else {
      ctx.fillStyle = "#555555";
      ctx.fillRect(x + 16, y + 20, 46, 40);
      ctx.fillRect(x + 16, y + 70, 46, 50);
      ctx.fillStyle = "rgba(223,223,223,0.12)";
      ctx.fillRect(x + 18, y + 22, 18, 36);
    }
    ellipse(ctx, x + 58, y + 78, 4.5, 4.5, "#c2c2c2");
    ctx.fillStyle = "#b3b3b3";
    ctx.fillRect(x + 54, y + 76, 8, 3);
  };

  Art.drawBag = function (ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5) * 2);
    ctx.fillStyle = "rgba(24,24,24,0.2)";
    ellipse(ctx, 0, 30, 18, 5);
    Art.fillRound(ctx, -18, -6, 36, 32, 5, "#f1f1f1");
    ctx.fillStyle = "#787878";
    ctx.fillRect(-18, 6, 36, 8);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-14, -2, 10, 24);
    ctx.strokeStyle = "#b7b7b7";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.quadraticCurveTo(0, -22, 9, -6);
    ctx.stroke();
    ctx.fillStyle = "#656565";
    ctx.font = "700 8px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("YUM", 0, 24);
    ctx.restore();
  };

  Art.panel = function (ctx, x, y, w, h, fill) {
    ctx.save();
    ctx.shadowColor = "rgba(12,12,12,0.28)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    Art.fillRound(ctx, x, y, w, h, 14, fill || "rgba(12,12,12,0.9)");
    ctx.restore();
    Art.strokeRound(ctx, x, y, w, h, 14, "rgba(255,255,255,0.12)", 1.5);
  };

  Art.button = function (ctx, b, hover) {
    ctx.save();
    ctx.shadowColor = "rgba(12,12,12,0.28)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    const fill = b.fill || (hover ? "#2E7D32" : "#2E7D32");
    Art.fillRound(ctx, b.x, b.y, b.w, b.h, b.r || 16, fill);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    rr(ctx, b.x + 8, b.y + 5, b.w - 16, Math.max(8, b.h * 0.32), 8);
    ctx.fill();
    ctx.fillStyle = b.color || "#f9f9f9";
    ctx.font = b.font || "700 18px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  };

  Art.text = function (ctx, str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  };

  Art.wrap = function (ctx, str, x, y, maxW, lineH, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "center";
    ctx.textBaseline = "top";
    const words = String(str).split(" ");
    let line = "";
    let yy = y;
    words.forEach((word) => {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = word;
        yy += lineH;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
    return yy + lineH;
  };

  Art.star = function (ctx, x, y, r, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const b = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(b) * r * 0.45, Math.sin(b) * r * 0.45);
    }
    ctx.closePath();
    ctx.fillStyle = filled ? "#d0d0d0" : "rgba(255,255,255,0.2)";
    ctx.fill();
    ctx.restore();
  };

  Art.RARITY = {
    Common: { color: "#c8c8c8", glow: "rgba(200,200,200,0.35)", frame: "#8a8a8a" },
    Rare: { color: "#39FF14", glow: "rgba(57,255,20,0.4)", frame: "#2E7D32" },
    Epic: { color: "#e8ffe0", glow: "rgba(57,255,20,0.55)", frame: "#39FF14" },
    Legendary: { color: "#f4fff0", glow: "rgba(180,255,140,0.7)", frame: "#d8ffd0" },
    Holder: { color: "#39FF14", glow: "rgba(57,255,20,0.5)", frame: "#b7ff9a" },
  };

  Art.drawAura = function (ctx, x, y, scale, t, kind) {
    if (!kind) return;
    ctx.save();
    const pulse = 0.72 + Math.sin(t * 3.2) * 0.12;
    const r = 46 * scale * pulse;
    const g = ctx.createRadialGradient(x, y + 8 * scale, 8, x, y + 8 * scale, r);
    if (kind === "legend") {
      g.addColorStop(0, "rgba(220,255,200,0.38)");
      g.addColorStop(0.55, "rgba(57,255,20,0.16)");
      g.addColorStop(1, "rgba(57,255,20,0)");
    } else {
      g.addColorStop(0, "rgba(57,255,20,0.28)");
      g.addColorStop(1, "rgba(57,255,20,0)");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + 10 * scale, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = kind === "legend" ? "rgba(230,255,210,0.7)" : "rgba(57,255,20,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 58 * scale, 28 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  Art.drawSkinFx = function (ctx, x, y, scale, t, skin) {
    if (!skin || skin === "none") return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (skin === "greenglow" || skin === "bagholder") {
      ctx.strokeStyle = "rgba(57,255,20," + (0.45 + Math.sin(t * 4) * 0.2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 18, 34, 46, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (skin === "holochart" || skin === "legendnap" || skin === "diamondvault") {
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 5; i++) {
        const yy = -20 + ((t * 40 + i * 16) % 80);
        ctx.fillStyle = i % 2 ? "#39FF14" : "#f2f2f2";
        ctx.fillRect(-28, yy, 56, 2);
      }
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = skin === "legendnap" || skin === "diamondvault" ? "#eaffea" : "#39FF14";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 8, 40 + Math.sin(t * 5) * 2, t, t + Math.PI * 1.4);
      ctx.stroke();
    }
    if (skin === "legendnap" || skin === "diamondvault") {
      ctx.fillStyle = "#39FF14";
      for (let i = 0; i < 6; i++) {
        const a = t * 1.8 + i;
        ctx.globalAlpha = 0.55 + Math.sin(t * 6 + i) * 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 36, 10 + Math.sin(a * 1.3) * 28, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  Art.holderBadge = function (ctx, x, y, t, label) {
    const w = 168;
    const h = 28;
    ctx.save();
    const shine = (Math.sin(t * 3) + 1) * 0.5;
    Art.fillRound(ctx, x - w / 2, y - h / 2, w, h, 8, "#102010");
    ctx.strokeStyle = "#39FF14";
    ctx.lineWidth = 2;
    rr(ctx, x - w / 2, y - h / 2, w, h, 8);
    ctx.stroke();
    ctx.fillStyle = "rgba(57,255,20," + (0.12 + shine * 0.18) + ")";
    ctx.fillRect(x - w / 2 + 8 + shine * 90, y - h / 2 + 3, 18, h - 6);
    Art.text(ctx, label || "Verified NEET Holder", x, y, "700 11px Nunito, sans-serif", "#d8ffd0", "center");
    ctx.restore();
  };

  Art.rarityFrame = function (ctx, x, y, w, h, rarity, t) {
    const r = Art.RARITY[rarity] || Art.RARITY.Common;
    ctx.save();
    ctx.shadowColor = r.glow;
    ctx.shadowBlur = 16;
    Art.fillRound(ctx, x, y, w, h, 16, "rgba(12,12,12,0.94)");
    ctx.shadowBlur = 0;
    ctx.strokeStyle = r.frame;
    ctx.lineWidth = rarity === "Legendary" ? 3 : 2;
    rr(ctx, x, y, w, h, 16);
    ctx.stroke();
    const sweep = ((t * 80) % (w + 40)) - 20;
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = r.color;
    ctx.fillRect(x + sweep, y + 8, 16, h - 16);
    ctx.globalAlpha = 1;
    ctx.restore();
    return r;
  };

  global.Art = Art;
})(window);
