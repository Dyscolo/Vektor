(function (global) {
  "use strict";

  var uidCounter = 0;

  function nextUid(prefix) {
    uidCounter += 1;
    return "vk_" + prefix + "_" + uidCounter;
  }

  function r1(n) {
    return Math.round(n * 10) / 10;
  }

  function escapeXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function getPalette(isDark) {
    var dark = isDark !== false;
    if (dark) {
      return {
        bg: "#0F172A",
        grid: "#1E293B",
        floor: "#334155",
        mutedText: "#94A3B8",
        equipFrame: "#475569",
        equipPad: "#1E293B",
        equipStroke: "#64748B",
        equipPlate: "#334155",
        cable: "#38BDF8",
        cableGhost: "#64748B",
        ghostFill: "#38BDF8",
        ghostStroke: "#94A3B8",
        bodyFill: "#E2E8F0",
        bodySecondaryFill: "#94A3B8",
        bodyStroke: "#38BDF8",
        torsoFill: "#CBD5E1",
        jointFill: "#0F172A",
        jointStroke: "#38BDF8",
        arrow: "#10B981",
        vectorWarn: "#F59E0B",
        leaderLine: "#38BDF8",
        leaderDot: "#10B981",
        pillBg: "#0B1220",
        pillBorder: "#334155",
        pillText: "#F1F5F9",
        musclePrimary: "#10B981",
        muscleSecondary: "#38BDF8",
        muscleBase: "#1E293B",
        muscleStroke: "#334155"
      };
    }
    return {
      bg: "#F8FAFC",
      grid: "#E2E8F0",
      floor: "#CBD5E1",
      mutedText: "#64748B",
      equipFrame: "#94A3B8",
      equipPad: "#E2E8F0",
      equipStroke: "#475569",
      equipPlate: "#CBD5E1",
      cable: "#0284C7",
      cableGhost: "#94A3B8",
      ghostFill: "#38BDF8",
      ghostStroke: "#64748B",
      bodyFill: "#1E293B",
      bodySecondaryFill: "#64748B",
      bodyStroke: "#0284C7",
      torsoFill: "#334155",
      jointFill: "#F8FAFC",
      jointStroke: "#0284C7",
      arrow: "#059669",
      vectorWarn: "#D97706",
      leaderLine: "#0284C7",
      leaderDot: "#059669",
      pillBg: "#FFFFFF",
      pillBorder: "#CBD5E1",
      pillText: "#0F172A",
      musclePrimary: "#059669",
      muscleSecondary: "#0284C7",
      muscleBase: "#E2E8F0",
      muscleStroke: "#CBD5E1"
    };
  }

  /* =========================================================
     MOTOR ANATÓMICO ARTICULADO (drawPose) Y PRIMITIVAS SVG
     ========================================================= */

  /**
   * Construye un segmento anatómico cónico (cápsula con radios rStart y rEnd)
   * para evitar trazos planos tipo "figura de palos".
   */
  function buildCapsulePath(p1, p2, rStart, rEnd) {
    var dx = p2.x - p1.x;
    var dy = p2.y - p1.y;
    var len = Math.hypot(dx, dy);
    if (len < 0.5) {
      return (
        "M " + r1(p1.x - rStart) + " " + r1(p1.y) +
        " A " + r1(rStart) + " " + r1(rStart) + " 0 1 0 " + r1(p1.x + rStart) + " " + r1(p1.y) +
        " A " + r1(rStart) + " " + r1(rStart) + " 0 1 0 " + r1(p1.x - rStart) + " " + r1(p1.y) + " Z"
      );
    }
    var nx = -dy / len;
    var ny = dx / len;

    var a1x = p1.x + nx * rStart;
    var a1y = p1.y + ny * rStart;
    var b1x = p2.x + nx * rEnd;
    var b1y = p2.y + ny * rEnd;
    var b2x = p2.x - nx * rEnd;
    var b2y = p2.y - ny * rEnd;
    var a2x = p1.x - nx * rStart;
    var a2y = p1.y - ny * rStart;

    return (
      "M " + r1(a1x) + " " + r1(a1y) +
      " L " + r1(b1x) + " " + r1(b1y) +
      " A " + r1(rEnd) + " " + r1(rEnd) + " 0 0 1 " + r1(b2x) + " " + r1(b2y) +
      " L " + r1(a2x) + " " + r1(a2y) +
      " A " + r1(rStart) + " " + r1(rStart) + " 0 0 1 " + r1(a1x) + " " + r1(a1y) + " Z"
    );
  }

  function drawSegment(p1, p2, rStart, rEnd, opts) {
    if (!p1 || !p2) return "";
    var d = buildCapsulePath(p1, p2, rStart, rEnd);
    var fill = opts.isGhost ? "none" : opts.fill;
    var stroke = opts.isGhost ? opts.ghostStroke : opts.stroke;
    var sw = opts.isGhost ? 1.35 : opts.strokeWidth || 1.2;
    var dash = opts.isGhost ? ' stroke-dasharray="3.5 2.5"' : "";
    var fillOp = opts.isGhost ? "" : ' fill-opacity="' + (opts.fillOpacity || 0.94) + '"';
    return (
      '<path d="' + d + '" fill="' + fill + '"' + fillOp +
      ' stroke="' + stroke + '" stroke-width="' + sw + '"' + dash +
      ' stroke-linejoin="round" />'
    );
  }

  function drawCurvedTorso(shoulder, spineMid, hip, opts) {
    // Dibuja un torso anatómico segmentado superior + inferior cuando existe curva espinal (ej. Gato-camello)
    return (
      drawSegment(shoulder, spineMid, 7.2, 6.2, opts) +
      drawSegment(spineMid, hip, 6.2, 6.8, opts)
    );
  }

  function drawFrontTorso(shoulder1, shoulder2, hip1, hip2, opts) {
    var fill = opts.isGhost ? "none" : opts.fill;
    var stroke = opts.isGhost ? opts.ghostStroke : opts.stroke;
    var sw = opts.isGhost ? 1.35 : 1.3;
    var dash = opts.isGhost ? ' stroke-dasharray="3.5 2.5"' : "";
    var d =
      "M " + r1(shoulder2.x - 3) + " " + r1(shoulder2.y) +
      " Q " + r1((shoulder1.x + shoulder2.x) / 2) + " " + r1(shoulder1.y - 3) + " " + r1(shoulder1.x + 3) + " " + r1(shoulder1.y) +
      " L " + r1(hip1.x + 1.5) + " " + r1(hip1.y + 3) +
      " Q " + r1((hip1.x + hip2.x) / 2) + " " + r1(hip1.y + 6) + " " + r1(hip2.x - 1.5) + " " + r1(hip2.y + 3) +
      " Z";
    return (
      '<path d="' + d + '" fill="' + fill + '" fill-opacity="' + (opts.isGhost ? 0 : 0.92) +
      '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dash + ' stroke-linejoin="round" />'
    );
  }

  function drawJointNode(pt, radius, pal, isGhost, isSecondary) {
    if (!pt) return "";
    if (isGhost) {
      return (
        '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(radius * 0.85) +
        '" fill="' + pal.bg + '" stroke="' + pal.ghostStroke + '" stroke-width="1.2" />'
      );
    }
    var strokeColor = isSecondary ? pal.bodySecondaryFill : pal.jointStroke;
    return (
      '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(radius) +
      '" fill="' + pal.jointFill + '" stroke="' + strokeColor + '" stroke-width="1.7" />' +
      '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(radius * 0.38) +
      '" fill="' + strokeColor + '" />'
    );
  }

  /**
   * Función auxiliar reutilizable solicitada:
   * Recibe joints = { head, shoulder, elbow, hand, hip, knee, ankle, ...opcionales }
   * y dibuja segmentos anatómicos diferenciados con nodos circulares visibles en cada articulación.
   */
  function drawPose(joints, options) {
    if (!joints) return "";
    var opts = options || {};
    var pal = opts.palette || getPalette(true);
    var isGhost = Boolean(opts.isGhost);
    var facing = opts.facing || "right";
    var isFront = opts.view === "front";

    var mainStyle = {
      isGhost: isGhost,
      fill: pal.bodyFill,
      stroke: pal.bodyStroke,
      ghostStroke: pal.ghostStroke,
      strokeWidth: 1.25,
      fillOpacity: 0.94
    };
    var torsoStyle = {
      isGhost: isGhost,
      fill: pal.torsoFill,
      stroke: pal.bodyStroke,
      ghostStroke: pal.ghostStroke,
      strokeWidth: 1.3,
      fillOpacity: 0.94
    };
    var backStyle = {
      isGhost: isGhost,
      fill: pal.bodySecondaryFill,
      stroke: pal.equipStroke,
      ghostStroke: pal.ghostStroke,
      strokeWidth: 1.1,
      fillOpacity: 0.72
    };

    var parts = [];

    // 1. Extremidades secundarias / fondo (para profundidad real en vistas laterales y frontales)
    if (joints.knee2 && joints.ankle2) {
      var hipRef2 = joints.hip2 || joints.hip;
      parts.push(drawSegment(hipRef2, joints.knee2, 6.0, 4.6, isFront ? mainStyle : backStyle));
      parts.push(drawSegment(joints.knee2, joints.ankle2, 4.4, 3.0, isFront ? mainStyle : backStyle));
    }
    if (joints.shoulder2 && joints.elbow2 && joints.hand2) {
      parts.push(drawSegment(joints.shoulder2, joints.elbow2, 4.4, 3.5, isFront ? mainStyle : backStyle));
      parts.push(drawSegment(joints.elbow2, joints.hand2, 3.4, 2.5, isFront ? mainStyle : backStyle));
    }

    // 2. Torso anatómico (vista frontal trapezoidal o lateral cónica/curva)
    if (isFront && joints.shoulder && joints.shoulder2 && joints.hip && joints.hip2) {
      parts.push(drawFrontTorso(joints.shoulder, joints.shoulder2, joints.hip, joints.hip2, torsoStyle));
    } else if (joints.shoulder && joints.hip) {
      if (joints.spineMid) {
        parts.push(drawCurvedTorso(joints.shoulder, joints.spineMid, joints.hip, torsoStyle));
      } else {
        parts.push(drawSegment(joints.shoulder, joints.hip, 7.6, 6.8, torsoStyle));
      }
    }

    // 3. Cuello y cabeza
    if (joints.head && joints.shoulder) {
      var neckBase = isFront && joints.shoulder2
        ? { x: (joints.shoulder.x + joints.shoulder2.x) / 2, y: (joints.shoulder.y + joints.shoulder2.y) / 2 }
        : joints.shoulder;
      parts.push(drawSegment(neckBase, joints.head, 3.3, 3.0, torsoStyle));
      parts.push(
        '<circle cx="' + r1(joints.head.x) + '" cy="' + r1(joints.head.y) + '" r="8.4" fill="' +
        (isGhost ? "none" : pal.bodyFill) + '" stroke="' +
        (isGhost ? pal.ghostStroke : pal.bodyStroke) + '" stroke-width="' +
        (isGhost ? "1.35" : "1.5") + '"' + (isGhost ? ' stroke-dasharray="3.5 2.5"' : "") + " />"
      );
      // Pequeña marca facial direccional en silueta sólida lateral
      if (!isGhost && !isFront) {
        var dir = facing === "left" ? -1 : 1;
        parts.push(
          '<circle cx="' + r1(joints.head.x + dir * 4.2) + '" cy="' + r1(joints.head.y - 1.2) +
          '" r="1.25" fill="' + pal.jointStroke + '" />'
        );
      }
    }

    // 4. Pierna principal (muslo, pantorrilla y pie)
    if (joints.hip && joints.knee) {
      parts.push(drawSegment(joints.hip, joints.knee, 6.6, 4.9, mainStyle));
    }
    if (joints.knee && joints.ankle) {
      parts.push(drawSegment(joints.knee, joints.ankle, 4.7, 3.2, mainStyle));
      var footTarget = joints.foot;
      if (!footTarget && !isFront) {
        var fDir = facing === "left" ? -1 : 1;
        footTarget = { x: joints.ankle.x + fDir * 11, y: joints.ankle.y + 1.5 };
      }
      if (footTarget) {
        parts.push(drawSegment(joints.ankle, footTarget, 3.0, 2.3, mainStyle));
      }
    }

    // 5. Brazo principal (húmero y antebrazo)
    if (joints.shoulder && joints.elbow) {
      parts.push(drawSegment(joints.shoulder, joints.elbow, 4.6, 3.7, mainStyle));
    }
    if (joints.elbow && joints.hand) {
      parts.push(drawSegment(joints.elbow, joints.hand, 3.6, 2.6, mainStyle));
    }

    // 6. Nodos circulares visibles en cada articulación
    var secondaryJoints = [
      { pt: joints.hip2, r: 3.4 },
      { pt: joints.knee2, r: 3.2 },
      { pt: joints.ankle2, r: 2.7 },
      { pt: joints.shoulder2, r: 3.4 },
      { pt: joints.elbow2, r: 3.0 },
      { pt: joints.hand2, r: 2.5 }
    ];
    secondaryJoints.forEach(function (j) {
      if (j.pt) {
        parts.push(drawJointNode(j.pt, j.r, pal, isGhost, !isFront));
      }
    });

    var primaryJoints = [
      { pt: joints.hip, r: 4.1 },
      { pt: joints.spineMid, r: 3.3 },
      { pt: joints.knee, r: 3.7 },
      { pt: joints.ankle, r: 3.1 },
      { pt: joints.shoulder, r: 4.0 },
      { pt: joints.elbow, r: 3.4 },
      { pt: joints.hand, r: 2.9 }
    ];
    primaryJoints.forEach(function (j) {
      if (j.pt) {
        parts.push(drawJointNode(j.pt, j.r, pal, isGhost, false));
      }
    });

    var groupAttrs = isGhost ? ' opacity="0.28"' : "";
    return "<g" + groupAttrs + ">" + parts.join("") + "</g>";
  }

  /* =========================================================
     CANVAS, FLECHAS, EQUIPAMIENTO Y LEADER LINES
     ========================================================= */

  function drawCanvasBase(pal, uid, floorY) {
    var gridId = uid + "_grid";
    var arrowId = uid + "_arrow";
    var warnId = uid + "_warn";

    return (
      "<defs>" +
      '<pattern id="' + gridId + '" width="20" height="20" patternUnits="userSpaceOnUse">' +
      '<path d="M 20 0 L 0 0 0 20" fill="none" stroke="' + pal.grid + '" stroke-width="0.7" opacity="0.55" />' +
      "</pattern>" +
      '<marker id="' + arrowId + '" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="' + pal.arrow + '" />' +
      "</marker>" +
      '<marker id="' + warnId + '" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="' + pal.vectorWarn + '" />' +
      "</marker>" +
      "</defs>" +
      '<rect x="0" y="0" width="360" height="220" rx="14" fill="' + pal.bg + '" />' +
      '<rect x="0" y="0" width="360" height="220" rx="14" fill="url(#' + gridId + ')" />' +
      '<line x1="16" y1="' + floorY + '" x2="344" y2="' + floorY + '" stroke="' + pal.floor + '" stroke-width="1.6" stroke-linecap="round" />' +
      // Leyenda discreta de 2 fases en esquina superior izquierda
      '<g font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Text\', sans-serif" font-size="8.2" font-weight="600" fill="' + pal.mutedText + '">' +
      '<line x1="16" y1="14" x2="28" y2="14" stroke="' + pal.ghostStroke + '" stroke-width="1.6" stroke-dasharray="3 2" opacity="0.75" />' +
      '<text x="32" y="16.8">Inicio</text>' +
      '<line x1="62" y1="14" x2="74" y2="14" stroke="' + pal.bodyStroke + '" stroke-width="2.2" stroke-linecap="round" />' +
      '<text x="78" y="16.8">Final</text>' +
      "</g>"
    );
  }

  function drawDumbbell(pt, pal, isGhost, angleDeg) {
    if (!pt) return "";
    var rot = angleDeg || 0;
    var opacity = isGhost ? ' opacity="0.32"' : "";
    var dash = isGhost ? ' stroke-dasharray="2.5 2"' : "";
    var fill = isGhost ? "none" : pal.equipPlate;
    var stroke = isGhost ? pal.ghostStroke : pal.equipStroke;
    return (
      '<g transform="translate(' + r1(pt.x) + "," + r1(pt.y) + ") rotate(" + rot + ')"' + opacity + ">" +
      '<line x1="-11" y1="0" x2="11" y2="0" stroke="' + stroke + '" stroke-width="2.4" stroke-linecap="round"' + dash + " />" +
      '<rect x="-14" y="-6.5" width="5.5" height="13" rx="2" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4"' + dash + " />" +
      '<rect x="8.5" y="-6.5" width="5.5" height="13" rx="2" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4"' + dash + " />" +
      "</g>"
    );
  }

  function drawPlate(pt, radius, pal, isGhost) {
    if (!pt) return "";
    var r = radius || 14;
    if (isGhost) {
      return (
        '<g opacity="0.3">' +
        '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r + '" fill="none" stroke="' + pal.ghostStroke + '" stroke-width="1.8" stroke-dasharray="4 3" />' +
        '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(r * 0.28) + '" fill="none" stroke="' + pal.ghostStroke + '" stroke-width="1.2" />' +
        "</g>"
      );
    }
    return (
      "<g>" +
      '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r + '" fill="' + pal.equipPlate + '" fill-opacity="0.72" stroke="' + pal.equipStroke + '" stroke-width="2.2" />' +
      '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(r * 0.62) + '" fill="none" stroke="' + pal.equipFrame + '" stroke-width="1" opacity="0.7" />' +
      '<circle cx="' + r1(pt.x) + '" cy="' + r1(pt.y) + '" r="' + r1(r * 0.24) + '" fill="' + pal.bg + '" stroke="' + pal.equipStroke + '" stroke-width="1.4" />' +
      "</g>"
    );
  }

  function drawCableColumn(x, topY, bottomY, pulleyY, pal) {
    var bricks = "";
    var stackBottom = bottomY - 6;
    for (var i = 0; i < 6; i++) {
      var by = stackBottom - i * 8;
      bricks +=
        '<rect x="' + r1(x - 9) + '" y="' + r1(by - 5.5) + '" width="18" height="5" rx="1.5" fill="' +
        pal.equipPlate + '" stroke="' + pal.equipFrame + '" stroke-width="0.9" />';
    }
    return (
      "<g>" +
      '<rect x="' + r1(x - 12) + '" y="' + r1(topY) + '" width="24" height="' + r1(bottomY - topY) + '" rx="4" fill="' + pal.equipPad + '" fill-opacity="0.45" stroke="' + pal.equipFrame + '" stroke-width="1.5" />' +
      bricks +
      '<line x1="' + r1(x) + '" y1="' + r1(topY) + '" x2="' + r1(x) + '" y2="' + r1(bottomY) + '" stroke="' + pal.equipFrame + '" stroke-width="1.2" opacity="0.7" />' +
      '<circle cx="' + r1(x) + '" cy="' + r1(pulleyY) + '" r="5.5" fill="' + pal.bg + '" stroke="' + pal.equipStroke + '" stroke-width="1.8" />' +
      '<circle cx="' + r1(x) + '" cy="' + r1(pulleyY) + '" r="1.8" fill="' + pal.cable + '" />' +
      "</g>"
    );
  }

  function drawCableLine(p1, p2, pal, isGhost) {
    if (!p1 || !p2) return "";
    if (isGhost) {
      return (
        '<line x1="' + r1(p1.x) + '" y1="' + r1(p1.y) + '" x2="' + r1(p2.x) + '" y2="' + r1(p2.y) +
        '" stroke="' + pal.cableGhost + '" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.35" />'
      );
    }
    return (
      '<line x1="' + r1(p1.x) + '" y1="' + r1(p1.y) + '" x2="' + r1(p2.x) + '" y2="' + r1(p2.y) +
      '" stroke="' + pal.cable + '" stroke-width="1.8" stroke-linecap="round" />'
    );
  }

  function drawPadLine(x1, y1, x2, y2, thickness, pal) {
    return (
      '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) +
      '" stroke="' + pal.equipStroke + '" stroke-width="' + (thickness + 2.4) + '" stroke-linecap="round" />' +
      '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) +
      '" stroke="' + pal.equipPad + '" stroke-width="' + thickness + '" stroke-linecap="round" />'
    );
  }

  function drawArrow(pathD, uid, pal, options) {
    var opts = options || {};
    var color = opts.warn ? pal.vectorWarn : pal.arrow;
    var markerId = opts.warn ? uid + "_warn" : uid + "_arrow";
    var dash = opts.dashed ? ' stroke-dasharray="4 3"' : "";
    var startMarker = opts.bothEnds ? ' marker-start="url(#' + markerId + ')"' : "";
    return (
      '<path d="' + pathD + '" fill="none" stroke="' + color + '" stroke-width="2.1" stroke-linecap="round"' +
      dash + startMarker + ' marker-end="url(#' + markerId + ')" />'
    );
  }

  /**
   * Línea guía con punto anclado a la articulación exacta y etiqueta corta sin recortes.
   */
  function drawLeaderLine(anchorPt, boxPos, text, pal) {
    var pillH = 19;
    var pillW = Math.max(66, Math.round(text.length * 5.7 + 16));
    var clampedX = Math.max(8, Math.min(352 - pillW, boxPos.x));
    var clampedY = Math.max(24, Math.min(212 - pillH, boxPos.y));

    var pillCenterX = clampedX + pillW / 2;
    var pillCenterY = clampedY + pillH / 2;

    var attachX = pillCenterX;
    var attachY = pillCenterY;
    if (anchorPt.x < clampedX) {
      attachX = clampedX;
    } else if (anchorPt.x > clampedX + pillW) {
      attachX = clampedX + pillW;
    } else if (anchorPt.y < clampedY) {
      attachY = clampedY;
    } else {
      attachY = clampedY + pillH;
    }

    var elbowX = Math.abs(attachX - anchorPt.x) > 18 ? anchorPt.x + (attachX - anchorPt.x) * 0.45 : attachX;

    return (
      "<g>" +
      '<polyline points="' +
      r1(anchorPt.x) + "," + r1(anchorPt.y) + " " +
      r1(elbowX) + "," + r1(attachY) + " " +
      r1(attachX) + "," + r1(attachY) +
      '" fill="none" stroke="' + pal.leaderLine + '" stroke-width="1.15" stroke-opacity="0.72" />' +
      '<circle cx="' + r1(anchorPt.x) + '" cy="' + r1(anchorPt.y) + '" r="5.2" fill="' + pal.leaderDot + '" fill-opacity="0.22" />' +
      '<circle cx="' + r1(anchorPt.x) + '" cy="' + r1(anchorPt.y) + '" r="2.7" fill="' + pal.leaderDot + '" stroke="' + pal.bg + '" stroke-width="1" />' +
      '<rect x="' + r1(clampedX) + '" y="' + r1(clampedY) + '" width="' + pillW + '" height="' + pillH +
      '" rx="6" fill="' + pal.pillBg + '" stroke="' + pal.pillBorder + '" stroke-width="1.1" />' +
      '<text x="' + r1(clampedX + pillW / 2) + '" y="' + r1(clampedY + 12.6) +
      '" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Text\', sans-serif" font-size="9.5" font-weight="600" fill="' +
      pal.pillText + '">' + escapeXml(text) + "</text>" +
      "</g>"
    );
  }

  /* =========================================================
     DEFINICIÓN COMPLETA DE LOS 37 DIAGRAMAS (33 VARIANTES + 4 MOVILIDAD)
     ========================================================= */

  var SCENES = {
    /* ---------- SESIÓN 1 · TORSO ---------- */
    s1_incline_db_press__base: {
      start: {
        head: { x: 108, y: 92 },
        shoulder: { x: 128, y: 112 },
        elbow: { x: 126, y: 134 },
        hand: { x: 146, y: 108 },
        hip: { x: 170, y: 144 },
        knee: { x: 214, y: 152 },
        ankle: { x: 222, y: 188 }
      },
      end: {
        head: { x: 108, y: 92 },
        shoulder: { x: 128, y: 112 },
        elbow: { x: 136, y: 82 },
        hand: { x: 144, y: 52 },
        hip: { x: 170, y: 144 },
        knee: { x: 214, y: 152 },
        ankle: { x: 222, y: 188 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="118" y1="130" x2="118" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" stroke-linecap="round" />' +
          '<line x1="194" y1="158" x2="194" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" stroke-linecap="round" />' +
          '<line x1="108" y1="193" x2="206" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3" stroke-linecap="round" />' +
          drawPadLine(98, 108, 166, 152, 8, pal) +
          drawPadLine(166, 154, 204, 156, 8, pal) +
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, 0)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 164 108 L 164 56", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 14, y: 42 }, text: "Escápulas fijas" },
          { anchor: end.hip, box: { x: 244, y: 112 }, text: "Costillas bajas" }
        ];
      }
    },

    s1_chest_supported_row__base: {
      start: {
        head: { x: 184, y: 74 },
        shoulder: { x: 170, y: 96 },
        elbow: { x: 204, y: 112 },
        hand: { x: 238, y: 116 },
        hip: { x: 132, y: 138 },
        knee: { x: 158, y: 162 },
        ankle: { x: 148, y: 190 }
      },
      end: {
        head: { x: 184, y: 74 },
        shoulder: { x: 170, y: 96 },
        elbow: { x: 144, y: 110 },
        hand: { x: 174, y: 122 },
        hip: { x: 132, y: 138 },
        knee: { x: 158, y: 162 },
        ankle: { x: 148, y: 190 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="122" y1="150" x2="122" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="176" y1="146" x2="226" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="258" y1="126" x2="258" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="258" y1="138" x2="' + start.hand.x + '" y2="' + start.hand.y + '" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="4 3" opacity="0.35" />' +
          '<line x1="258" y1="138" x2="' + end.hand.x + '" y2="' + end.hand.y + '" stroke="' + pal.equipStroke + '" stroke-width="3.2" stroke-linecap="round" />' +
          '<circle cx="258" cy="138" r="5" fill="' + pal.equipPlate + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />' +
          drawPadLine(158, 142, 192, 98, 9, pal) +
          drawPadLine(108, 148, 146, 152, 8, pal)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 234 94 L 182 94", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 244, y: 42 }, text: "Pecho apoyado" },
          { anchor: end.elbow, box: { x: 16, y: 84 }, text: "Codo atrás" }
        ];
      }
    },

    s1_unilateral_lat_pulldown__base: {
      start: {
        head: { x: 196, y: 78 },
        shoulder: { x: 192, y: 100 },
        elbow: { x: 162, y: 74 },
        hand: { x: 136, y: 50 },
        hip: { x: 192, y: 148 },
        knee: { x: 158, y: 154 },
        ankle: { x: 156, y: 190 }
      },
      end: {
        head: { x: 196, y: 78 },
        shoulder: { x: 192, y: 100 },
        elbow: { x: 184, y: 134 },
        hand: { x: 166, y: 110 },
        hip: { x: 192, y: 148 },
        knee: { x: 158, y: 154 },
        ankle: { x: 156, y: 190 }
      },
      facing: "left",
      equipment: function (pal, start, end) {
        var pulley = { x: 90, y: 34 };
        return (
          drawCableColumn(90, 26, 193, 34, pal) +
          '<line x1="194" y1="156" x2="194" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(176, 154, 212, 154, 8, pal) +
          '<circle cx="162" cy="142" r="6" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />' +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 134 64 Q 144 94 162 118", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 244, y: 66 }, text: "Hombro abajo" },
          { anchor: end.hip, box: { x: 242, y: 138 }, text: "Tronco firme" }
        ];
      }
    },

    s1_seated_db_ohp__base: {
      start: {
        head: { x: 162, y: 76 },
        shoulder: { x: 162, y: 98 },
        elbow: { x: 186, y: 112 },
        hand: { x: 192, y: 84 },
        hip: { x: 174, y: 144 },
        knee: { x: 214, y: 150 },
        ankle: { x: 220, y: 189 }
      },
      end: {
        head: { x: 162, y: 76 },
        shoulder: { x: 162, y: 98 },
        elbow: { x: 172, y: 68 },
        hand: { x: 176, y: 38 },
        hip: { x: 174, y: 144 },
        knee: { x: 214, y: 150 },
        ankle: { x: 220, y: 189 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="156" y1="154" x2="150" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="194" y1="154" x2="198" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(146, 86, 160, 148, 8, pal) +
          drawPadLine(160, 152, 200, 152, 8, pal) +
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, 0)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 212 86 L 200 40", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 18, y: 132 }, text: "Espalda pegada" },
          { anchor: end.elbow, box: { x: 242, y: 54 }, text: "Plano 30°" }
        ];
      }
    },

    s1_cable_lateral_raise__base: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 184, y: 54 },
        shoulder: { x: 198, y: 78 },
        elbow: { x: 194, y: 108 },
        hand: { x: 178, y: 134 },
        hip: { x: 194, y: 126 },
        knee: { x: 196, y: 158 },
        ankle: { x: 198, y: 190 },
        shoulder2: { x: 170, y: 78 },
        elbow2: { x: 142, y: 92 },
        hand2: { x: 112, y: 92 },
        hip2: { x: 174, y: 126 },
        knee2: { x: 172, y: 158 },
        ankle2: { x: 170, y: 190 }
      },
      end: {
        head: { x: 184, y: 54 },
        shoulder: { x: 198, y: 78 },
        elbow: { x: 228, y: 80 },
        hand: { x: 256, y: 84 },
        hip: { x: 194, y: 126 },
        knee: { x: 196, y: 158 },
        ankle: { x: 198, y: 190 },
        shoulder2: { x: 170, y: 78 },
        elbow2: { x: 142, y: 92 },
        hand2: { x: 112, y: 92 },
        hip2: { x: 174, y: 126 },
        knee2: { x: 172, y: 158 },
        ankle2: { x: 170, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 100, y: 136 };
        return (
          drawCableColumn(100, 30, 193, 136, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 218 134 Q 254 120 264 92", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 234, y: 34 }, text: "Hombro nivelado" },
          { anchor: end.hip, box: { x: 244, y: 144 }, text: "Pelvis fija" }
        ];
      }
    },

    s1_pallof_press__base: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 192, y: 54 },
        shoulder: { x: 206, y: 78 },
        elbow: { x: 214, y: 102 },
        hand: { x: 192, y: 100 },
        hip: { x: 204, y: 128 },
        knee: { x: 208, y: 160 },
        ankle: { x: 212, y: 190 },
        shoulder2: { x: 178, y: 78 },
        elbow2: { x: 170, y: 102 },
        hand2: { x: 190, y: 100 },
        hip2: { x: 180, y: 128 },
        knee2: { x: 176, y: 160 },
        ankle2: { x: 172, y: 190 }
      },
      end: {
        head: { x: 192, y: 54 },
        shoulder: { x: 206, y: 78 },
        elbow: { x: 222, y: 94 },
        hand: { x: 238, y: 106 },
        hip: { x: 204, y: 128 },
        knee: { x: 208, y: 160 },
        ankle: { x: 212, y: 190 },
        shoulder2: { x: 178, y: 78 },
        elbow2: { x: 204, y: 96 },
        hand2: { x: 236, y: 106 },
        hip2: { x: 180, y: 128 },
        knee2: { x: 176, y: 160 },
        ankle2: { x: 172, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 86, y: 102 };
        return (
          drawCableColumn(86, 30, 193, 102, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 156 104 L 106 104", uid, pal, { warn: true, dashed: true }) +
          drawArrow("M 204 114 L 246 118", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 244, y: 142 }, text: "Sin rotar pelvis" },
          { anchor: end.shoulder, box: { x: 236, y: 40 }, text: "Antirotación" }
        ];
      }
    },

    /* ---------- SESIÓN 2 · PIERNA A ---------- */
    s2_leg_press__incline: {
      start: {
        head: { x: 76, y: 112 },
        shoulder: { x: 96, y: 132 },
        elbow: { x: 116, y: 152 },
        hand: { x: 140, y: 160 },
        hip: { x: 136, y: 166 },
        knee: { x: 150, y: 122 },
        ankle: { x: 194, y: 120 }
      },
      end: {
        head: { x: 76, y: 112 },
        shoulder: { x: 96, y: 132 },
        elbow: { x: 116, y: 152 },
        hand: { x: 140, y: 160 },
        hip: { x: 136, y: 166 },
        knee: { x: 184, y: 124 },
        ankle: { x: 228, y: 88 }
      },
      equipment: function (pal) {
        return (
          '<line x1="86" y1="146" x2="86" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="158" y1="176" x2="158" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="172" y1="184" x2="292" y2="64" stroke="' + pal.equipFrame + '" stroke-width="3.2" />' +
          '<line x1="184" y1="192" x2="304" y2="72" stroke="' + pal.equipFrame + '" stroke-width="2" opacity="0.65" />' +
          drawPadLine(76, 128, 134, 174, 8, pal) +
          drawPadLine(134, 175, 166, 175, 8, pal) +
          '<line x1="194" y1="100" x2="220" y2="128" stroke="' + pal.ghostStroke + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 3" opacity="0.32" />' +
          '<line x1="226" y1="68" x2="256" y2="98" stroke="' + pal.equipStroke + '" stroke-width="6.5" stroke-linecap="round" />' +
          drawPlate({ x: 256, y: 66 }, 13, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 192 94 L 222 64", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 16, y: 162 }, text: "Sacro pegado" },
          { anchor: end.knee, box: { x: 248, y: 136 }, text: "Sin bloquear" }
        ];
      }
    },

    s2_leg_press__hack_squat: {
      start: {
        head: { x: 148, y: 94 },
        shoulder: { x: 140, y: 114 },
        elbow: { x: 158, y: 120 },
        hand: { x: 166, y: 104 },
        hip: { x: 118, y: 156 },
        knee: { x: 168, y: 146 },
        ankle: { x: 184, y: 182 }
      },
      end: {
        head: { x: 186, y: 50 },
        shoulder: { x: 178, y: 70 },
        elbow: { x: 196, y: 76 },
        hand: { x: 204, y: 60 },
        hip: { x: 156, y: 112 },
        knee: { x: 174, y: 148 },
        ankle: { x: 184, y: 182 }
      },
      equipment: function (pal) {
        return (
          '<line x1="92" y1="193" x2="212" y2="38" stroke="' + pal.equipFrame + '" stroke-width="4" />' +
          '<line x1="212" y1="38" x2="212" y2="193" stroke="' + pal.equipFrame + '" stroke-width="2.5" opacity="0.55" />' +
          '<line x1="168" y1="192" x2="226" y2="162" stroke="' + pal.equipStroke + '" stroke-width="6" stroke-linecap="round" />' +
          '<line x1="108" y1="156" x2="136" y2="112" stroke="' + pal.ghostStroke + '" stroke-width="6" stroke-dasharray="4 3" opacity="0.28" />' +
          drawPadLine(146, 112, 174, 68, 8, pal) +
          '<rect x="172" y="58" width="14" height="10" rx="3" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />' +
          drawPlate({ x: 130, y: 100 }, 13, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 122 104 L 154 62", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 238, y: 42 }, text: "Carga pareja" },
          { anchor: end.ankle, box: { x: 244, y: 162 }, text: "Talón fijo" }
        ];
      }
    },

    s2_bulgarian_split_squat__base: {
      start: {
        head: { x: 184, y: 48 },
        shoulder: { x: 178, y: 70 },
        elbow: { x: 178, y: 98 },
        hand: { x: 180, y: 122 },
        hip: { x: 174, y: 118 },
        knee: { x: 194, y: 154 },
        ankle: { x: 204, y: 190 },
        knee2: { x: 152, y: 150 },
        ankle2: { x: 116, y: 152 }
      },
      end: {
        head: { x: 192, y: 74 },
        shoulder: { x: 184, y: 94 },
        elbow: { x: 184, y: 122 },
        hand: { x: 184, y: 146 },
        hip: { x: 170, y: 140 },
        knee: { x: 212, y: 152 },
        ankle: { x: 204, y: 190 },
        knee2: { x: 150, y: 178 },
        ankle2: { x: 116, y: 152 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="78" y1="158" x2="78" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="120" y1="158" x2="120" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(72, 154, 124, 154, 8, pal) +
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, 0)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 228 96 L 228 136", uid, pal, { bothEnds: true });
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 18, y: 102 }, text: "Cadera cuadrada" },
          { anchor: end.knee, box: { x: 244, y: 144 }, text: "Rodilla estable" }
        ];
      }
    },

    s2_leg_extension__base: {
      start: {
        head: { x: 134, y: 66 },
        shoulder: { x: 132, y: 88 },
        elbow: { x: 142, y: 118 },
        hand: { x: 158, y: 138 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 178, y: 184 }
      },
      end: {
        head: { x: 134, y: 66 },
        shoulder: { x: 132, y: 88 },
        elbow: { x: 142, y: 118 },
        hand: { x: 158, y: 138 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 230, y: 138 }
      },
      equipment: function (pal) {
        return (
          '<line x1="126" y1="150" x2="126" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="180" y1="148" x2="180" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(118, 82, 126, 144, 8, pal) +
          drawPadLine(126, 148, 180, 148, 8, pal) +
          '<line x1="184" y1="146" x2="186" y2="180" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.3" />' +
          '<line x1="184" y1="146" x2="224" y2="132" stroke="' + pal.equipStroke + '" stroke-width="3" />' +
          '<circle cx="184" cy="146" r="5" fill="' + pal.equipPlate + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />' +
          '<circle cx="226" cy="132" r="5.5" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 196 184 Q 228 176 238 150", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 16, y: 126 }, text: "Pelvis fija" },
          { anchor: end.knee, box: { x: 222, y: 80 }, text: "Eje alineado" }
        ];
      }
    },

    s2_seated_leg_curl__base: {
      start: {
        head: { x: 132, y: 66 },
        shoulder: { x: 130, y: 88 },
        elbow: { x: 144, y: 114 },
        hand: { x: 166, y: 124 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 230, y: 138 }
      },
      end: {
        head: { x: 132, y: 66 },
        shoulder: { x: 130, y: 88 },
        elbow: { x: 144, y: 114 },
        hand: { x: 166, y: 124 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 158, y: 182 }
      },
      equipment: function (pal) {
        return (
          '<line x1="126" y1="150" x2="126" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="184" y1="146" x2="184" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(118, 82, 126, 144, 8, pal) +
          drawPadLine(126, 148, 178, 148, 8, pal) +
          '<circle cx="168" cy="128" r="6" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.8" />' +
          '<line x1="184" y1="146" x2="226" y2="146" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.3" />' +
          '<line x1="184" y1="146" x2="164" y2="184" stroke="' + pal.equipStroke + '" stroke-width="3" />' +
          '<circle cx="164" cy="184" r="5.5" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 232 152 Q 214 184 176 186", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.knee, box: { x: 224, y: 80 }, text: "Muslo ceñido" },
          { anchor: end.hip, box: { x: 16, y: 126 }, text: "Sin redondear" }
        ];
      }
    },

    s2_calf_raise__base: {
      start: {
        head: { x: 80, y: 112 },
        shoulder: { x: 98, y: 132 },
        elbow: { x: 118, y: 152 },
        hand: { x: 142, y: 162 },
        hip: { x: 136, y: 166 },
        knee: { x: 180, y: 128 },
        ankle: { x: 222, y: 98 },
        foot: { x: 226, y: 84 }
      },
      end: {
        head: { x: 80, y: 112 },
        shoulder: { x: 98, y: 132 },
        elbow: { x: 118, y: 152 },
        hand: { x: 142, y: 162 },
        hip: { x: 136, y: 166 },
        knee: { x: 180, y: 128 },
        ankle: { x: 222, y: 98 },
        foot: { x: 238, y: 88 }
      },
      equipment: function (pal) {
        return (
          '<line x1="176" y1="186" x2="292" y2="70" stroke="' + pal.equipFrame + '" stroke-width="3" />' +
          drawPadLine(80, 128, 134, 174, 8, pal) +
          drawPadLine(134, 175, 166, 175, 8, pal) +
          '<line x1="224" y1="68" x2="246" y2="90" stroke="' + pal.ghostStroke + '" stroke-width="5" stroke-dasharray="4 3" opacity="0.3" />' +
          '<line x1="234" y1="58" x2="256" y2="80" stroke="' + pal.equipStroke + '" stroke-width="6.5" stroke-linecap="round" />' +
          drawPlate({ x: 266, y: 66 }, 12, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 218 76 L 238 56", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.knee, box: { x: 240, y: 138 }, text: "Microflexión" },
          { anchor: end.ankle, box: { x: 116, y: 42 }, text: "Pausa 1s abajo" }
        ];
      }
    },

    s2_dead_bug__base: {
      start: {
        head: { x: 96, y: 174 },
        shoulder: { x: 120, y: 176 },
        elbow: { x: 120, y: 146 },
        hand: { x: 120, y: 116 },
        hip: { x: 178, y: 178 },
        knee: { x: 178, y: 138 },
        ankle: { x: 214, y: 138 }
      },
      end: {
        head: { x: 96, y: 174 },
        shoulder: { x: 120, y: 176 },
        elbow: { x: 90, y: 162 },
        hand: { x: 64, y: 156 },
        hip: { x: 178, y: 178 },
        knee: { x: 218, y: 168 },
        ankle: { x: 256, y: 166 },
        shoulder2: { x: 122, y: 176 },
        elbow2: { x: 122, y: 146 },
        hand2: { x: 122, y: 118 },
        knee2: { x: 178, y: 138 },
        ankle2: { x: 212, y: 138 }
      },
      equipment: function (pal) {
        return drawPadLine(48, 190, 292, 190, 6, pal);
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 106 122 Q 82 128 66 146", uid, pal) +
          drawArrow("M 224 142 L 260 158", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: { x: 152, y: 180 }, box: { x: 128, y: 66 }, text: "Lumbar neutra" },
          { anchor: end.ankle, box: { x: 244, y: 102 }, text: "Exhala lento" }
        ];
      }
    },

    /* ---------- SESIÓN 3 · EMPUJE ---------- */
    s3_flat_db_press__db: {
      start: {
        head: { x: 94, y: 138 },
        shoulder: { x: 124, y: 144 },
        elbow: { x: 124, y: 166 },
        hand: { x: 134, y: 136 },
        hip: { x: 190, y: 146 },
        knee: { x: 230, y: 152 },
        ankle: { x: 236, y: 189 }
      },
      end: {
        head: { x: 94, y: 138 },
        shoulder: { x: 124, y: 144 },
        elbow: { x: 126, y: 112 },
        hand: { x: 128, y: 80 },
        hip: { x: 190, y: 146 },
        knee: { x: 230, y: 152 },
        ankle: { x: 236, y: 189 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="104" y1="158" x2="104" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="204" y1="158" x2="204" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(86, 154, 214, 154, 8, pal) +
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, 0)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 152 132 L 152 82", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 16, y: 74 }, text: "Codos a 45°" },
          { anchor: end.hip, box: { x: 236, y: 98 }, text: "Glúteo firme" }
        ];
      }
    },

    s3_flat_db_press__convergent: {
      start: {
        head: { x: 138, y: 70 },
        shoulder: { x: 136, y: 94 },
        elbow: { x: 116, y: 112 },
        hand: { x: 146, y: 110 },
        hip: { x: 142, y: 144 },
        knee: { x: 184, y: 150 },
        ankle: { x: 192, y: 189 }
      },
      end: {
        head: { x: 138, y: 70 },
        shoulder: { x: 136, y: 94 },
        elbow: { x: 170, y: 100 },
        hand: { x: 204, y: 98 },
        hip: { x: 142, y: 144 },
        knee: { x: 184, y: 150 },
        ankle: { x: 192, y: 189 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="118" y1="42" x2="118" y2="193" stroke="' + pal.equipFrame + '" stroke-width="4" />' +
          '<line x1="168" y1="154" x2="168" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(124, 84, 130, 148, 8, pal) +
          drawPadLine(130, 152, 174, 152, 8, pal) +
          '<line x1="120" y1="50" x2="' + start.hand.x + '" y2="' + start.hand.y + '" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="4 3" opacity="0.3" />' +
          '<line x1="120" y1="50" x2="' + end.hand.x + '" y2="' + end.hand.y + '" stroke="' + pal.equipStroke + '" stroke-width="3.2" stroke-linecap="round" />' +
          '<circle cx="120" cy="50" r="4.5" fill="' + pal.equipPlate + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 156 80 L 204 80", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 14, y: 46 }, text: "Escápulas fijas" },
          { anchor: end.hip, box: { x: 232, y: 142 }, text: "Espalda pegada" }
        ];
      }
    },

    s3_cable_fly__cable: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 180, y: 54 },
        shoulder: { x: 194, y: 78 },
        elbow: { x: 224, y: 84 },
        hand: { x: 252, y: 86 },
        hip: { x: 190, y: 128 },
        knee: { x: 194, y: 160 },
        ankle: { x: 196, y: 190 },
        shoulder2: { x: 166, y: 78 },
        elbow2: { x: 136, y: 84 },
        hand2: { x: 108, y: 86 },
        hip2: { x: 170, y: 128 },
        knee2: { x: 166, y: 160 },
        ankle2: { x: 164, y: 190 }
      },
      end: {
        head: { x: 180, y: 54 },
        shoulder: { x: 194, y: 78 },
        elbow: { x: 208, y: 98 },
        hand: { x: 186, y: 102 },
        hip: { x: 190, y: 128 },
        knee: { x: 194, y: 160 },
        ankle: { x: 196, y: 190 },
        shoulder2: { x: 166, y: 78 },
        elbow2: { x: 152, y: 98 },
        hand2: { x: 174, y: 102 },
        hip2: { x: 170, y: 128 },
        knee2: { x: 166, y: 160 },
        ankle2: { x: 164, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pL = { x: 46, y: 84 };
        var pR = { x: 314, y: 84 };
        return (
          drawCableColumn(46, 30, 193, 84, pal) +
          drawCableColumn(314, 30, 193, 84, pal) +
          drawCableLine(pL, start.hand2, pal, true) +
          drawCableLine(pR, start.hand, pal, true) +
          drawCableLine(pL, end.hand2, pal, false) +
          drawCableLine(pR, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 110 102 Q 134 114 166 110", uid, pal) +
          drawArrow("M 250 102 Q 226 114 194 110", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 214, y: 140 }, text: "Codo semifijo" },
          { anchor: end.shoulder2, box: { x: 64, y: 34 }, text: "Hombros abajo" }
        ];
      }
    },

    s3_cable_fly__peck_deck: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 180, y: 54 },
        shoulder: { x: 194, y: 78 },
        elbow: { x: 224, y: 82 },
        hand: { x: 248, y: 78 },
        hip: { x: 190, y: 128 },
        knee: { x: 198, y: 156 },
        ankle: { x: 200, y: 190 },
        shoulder2: { x: 166, y: 78 },
        elbow2: { x: 136, y: 82 },
        hand2: { x: 112, y: 78 },
        hip2: { x: 170, y: 128 },
        knee2: { x: 162, y: 156 },
        ankle2: { x: 160, y: 190 }
      },
      end: {
        head: { x: 180, y: 54 },
        shoulder: { x: 194, y: 78 },
        elbow: { x: 206, y: 94 },
        hand: { x: 188, y: 94 },
        hip: { x: 190, y: 128 },
        knee: { x: 198, y: 156 },
        ankle: { x: 200, y: 190 },
        shoulder2: { x: 166, y: 78 },
        elbow2: { x: 154, y: 94 },
        hand2: { x: 172, y: 94 },
        hip2: { x: 170, y: 128 },
        knee2: { x: 162, y: 156 },
        ankle2: { x: 160, y: 190 }
      },
      equipment: function (pal) {
        return (
          '<rect x="166" y="34" width="28" height="158" rx="4" fill="' + pal.equipPad + '" stroke="' + pal.equipFrame + '" stroke-width="1.6" />' +
          '<rect x="158" y="134" width="44" height="10" rx="4" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />' +
          '<path d="M 180 42 L 112 42 L 112 88 M 180 42 L 248 42 L 248 88" fill="none" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="4 3" opacity="0.3" />' +
          '<path d="M 180 42 L 170 50 L 170 100 M 180 42 L 190 50 L 190 100" fill="none" stroke="' + pal.equipStroke + '" stroke-width="3" stroke-linecap="round" />'
        );
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 114 96 Q 138 112 166 104", uid, pal) +
          drawArrow("M 246 96 Q 222 112 194 104", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 236, y: 40 }, text: "Línea horizontal" },
          { anchor: end.hip2, box: { x: 22, y: 132 }, text: "Espalda fija" }
        ];
      }
    },

    s3_low_cable_lateral_raise__base: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 184, y: 54 },
        shoulder: { x: 198, y: 78 },
        elbow: { x: 194, y: 108 },
        hand: { x: 178, y: 136 },
        hip: { x: 194, y: 126 },
        knee: { x: 196, y: 158 },
        ankle: { x: 198, y: 190 },
        shoulder2: { x: 170, y: 78 },
        elbow2: { x: 142, y: 92 },
        hand2: { x: 112, y: 92 },
        hip2: { x: 174, y: 126 },
        knee2: { x: 172, y: 158 },
        ankle2: { x: 170, y: 190 }
      },
      end: {
        head: { x: 184, y: 54 },
        shoulder: { x: 198, y: 78 },
        elbow: { x: 228, y: 78 },
        hand: { x: 258, y: 82 },
        hip: { x: 194, y: 126 },
        knee: { x: 196, y: 158 },
        ankle: { x: 198, y: 190 },
        shoulder2: { x: 170, y: 78 },
        elbow2: { x: 142, y: 92 },
        hand2: { x: 112, y: 92 },
        hip2: { x: 174, y: 126 },
        knee2: { x: 172, y: 158 },
        ankle2: { x: 170, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 98, y: 182 };
        return (
          drawCableColumn(98, 30, 193, 182, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 218 136 Q 256 122 266 90", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 244, y: 36 }, text: "Codo guía" },
          { anchor: end.hip, box: { x: 244, y: 142 }, text: "Sin inclinar" }
        ];
      }
    },

    s3_triceps_pushdown__base: {
      start: {
        head: { x: 162, y: 56 },
        shoulder: { x: 154, y: 78 },
        elbow: { x: 162, y: 110 },
        hand: { x: 188, y: 98 },
        hip: { x: 144, y: 126 },
        knee: { x: 152, y: 158 },
        ankle: { x: 152, y: 190 }
      },
      end: {
        head: { x: 162, y: 56 },
        shoulder: { x: 154, y: 78 },
        elbow: { x: 162, y: 110 },
        hand: { x: 176, y: 140 },
        hip: { x: 144, y: 126 },
        knee: { x: 152, y: 158 },
        ankle: { x: 152, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 238, y: 36 };
        return (
          drawCableColumn(238, 28, 193, 36, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 200 100 Q 204 126 188 142", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 18, y: 78 }, text: "Codo anclado" },
          { anchor: end.hip, box: { x: 16, y: 138 }, text: "Abdomen firme" }
        ];
      }
    },

    s3_overhead_triceps_ext__base: {
      start: {
        head: { x: 178, y: 66 },
        shoulder: { x: 168, y: 86 },
        elbow: { x: 174, y: 56 },
        hand: { x: 150, y: 72 },
        hip: { x: 156, y: 132 },
        knee: { x: 184, y: 158 },
        ankle: { x: 194, y: 190 },
        knee2: { x: 144, y: 160 },
        ankle2: { x: 134, y: 190 }
      },
      end: {
        head: { x: 178, y: 66 },
        shoulder: { x: 168, y: 86 },
        elbow: { x: 174, y: 56 },
        hand: { x: 204, y: 40 },
        hip: { x: 156, y: 132 },
        knee: { x: 184, y: 158 },
        ankle: { x: 194, y: 190 },
        knee2: { x: 144, y: 160 },
        ankle2: { x: 134, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 76, y: 136 };
        return (
          drawCableColumn(76, 30, 193, 136, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 150 56 Q 174 30 202 32", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 244, y: 50 }, text: "Codo estable" },
          { anchor: end.hip, box: { x: 240, y: 134 }, text: "Costillas bajas" }
        ];
      }
    },

    /* ---------- SESIÓN 4 · TRACCIÓN ---------- */
    s4_neutral_lat_pulldown__base: {
      start: {
        head: { x: 168, y: 76 },
        shoulder: { x: 166, y: 98 },
        elbow: { x: 178, y: 68 },
        hand: { x: 190, y: 42 },
        hip: { x: 174, y: 144 },
        knee: { x: 214, y: 148 },
        ankle: { x: 216, y: 190 }
      },
      end: {
        head: { x: 168, y: 76 },
        shoulder: { x: 166, y: 98 },
        elbow: { x: 168, y: 132 },
        hand: { x: 190, y: 108 },
        hip: { x: 174, y: 144 },
        knee: { x: 214, y: 148 },
        ankle: { x: 216, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 190, y: 26 };
        return (
          '<path d="M 262 193 L 262 24 L 182 24" fill="none" stroke="' + pal.equipFrame + '" stroke-width="3.8" stroke-linecap="round" />' +
          '<circle cx="190" cy="26" r="5" fill="' + pal.bg + '" stroke="' + pal.equipStroke + '" stroke-width="1.8" />' +
          '<line x1="176" y1="154" x2="176" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(158, 152, 196, 152, 8, pal) +
          '<circle cx="208" cy="136" r="6" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />' +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 206 48 L 206 102", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 16, y: 66 }, text: "Depresión pareja" },
          { anchor: end.hip, box: { x: 18, y: 140 }, text: "Sin balanceo" }
        ];
      }
    },

    s4_unilateral_seated_row__base: {
      start: {
        head: { x: 138, y: 76 },
        shoulder: { x: 134, y: 98 },
        elbow: { x: 168, y: 112 },
        hand: { x: 204, y: 122 },
        hip: { x: 132, y: 146 },
        knee: { x: 178, y: 146 },
        ankle: { x: 222, y: 158 }
      },
      end: {
        head: { x: 138, y: 76 },
        shoulder: { x: 134, y: 98 },
        elbow: { x: 116, y: 122 },
        hand: { x: 146, y: 132 },
        hip: { x: 132, y: 146 },
        knee: { x: 178, y: 146 },
        ankle: { x: 222, y: 158 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 274, y: 132 };
        return (
          drawCableColumn(274, 34, 193, 132, pal) +
          '<line x1="120" y1="158" x2="120" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="168" y1="158" x2="168" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(112, 156, 174, 156, 8, pal) +
          '<line x1="226" y1="142" x2="236" y2="176" stroke="' + pal.equipStroke + '" stroke-width="5" stroke-linecap="round" />' +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 204 106 L 152 106", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 16, y: 50 }, text: "Sin rotar torso" },
          { anchor: end.elbow, box: { x: 16, y: 124 }, text: "Codo a cadera" }
        ];
      }
    },

    s4_cable_pullover__base: {
      start: {
        head: { x: 166, y: 72 },
        shoulder: { x: 154, y: 90 },
        elbow: { x: 184, y: 74 },
        hand: { x: 214, y: 60 },
        hip: { x: 128, y: 130 },
        knee: { x: 144, y: 160 },
        ankle: { x: 142, y: 190 }
      },
      end: {
        head: { x: 166, y: 72 },
        shoulder: { x: 154, y: 90 },
        elbow: { x: 158, y: 120 },
        hand: { x: 156, y: 146 },
        hip: { x: 128, y: 130 },
        knee: { x: 144, y: 160 },
        ankle: { x: 142, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 274, y: 36 };
        return (
          drawCableColumn(274, 28, 193, 36, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 218 74 Q 214 124 170 148", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 196, y: 160 }, text: "Brazo semifijo" },
          { anchor: end.hip, box: { x: 16, y: 118 }, text: "Bisagra fija" }
        ];
      }
    },

    s4_face_pulls__base: {
      start: {
        head: { x: 152, y: 54 },
        shoulder: { x: 148, y: 76 },
        elbow: { x: 182, y: 76 },
        hand: { x: 214, y: 72 },
        hip: { x: 146, y: 126 },
        knee: { x: 152, y: 158 },
        ankle: { x: 150, y: 190 }
      },
      end: {
        head: { x: 152, y: 54 },
        shoulder: { x: 148, y: 76 },
        elbow: { x: 126, y: 76 },
        hand: { x: 142, y: 54 },
        hip: { x: 146, y: 126 },
        knee: { x: 152, y: 158 },
        ankle: { x: 150, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 272, y: 66 };
        return (
          drawCableColumn(272, 28, 193, 66, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 212 90 Q 176 94 146 72", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hand, box: { x: 16, y: 34 }, text: "Rotación externa" },
          { anchor: end.hip, box: { x: 18, y: 132 }, text: "Sin arqueo" }
        ];
      }
    },

    s4_incline_db_curl__base: {
      start: {
        head: { x: 140, y: 76 },
        shoulder: { x: 146, y: 98 },
        elbow: { x: 138, y: 130 },
        hand: { x: 136, y: 160 },
        hip: { x: 168, y: 142 },
        knee: { x: 210, y: 150 },
        ankle: { x: 218, y: 189 }
      },
      end: {
        head: { x: 140, y: 76 },
        shoulder: { x: 146, y: 98 },
        elbow: { x: 138, y: 130 },
        hand: { x: 162, y: 112 },
        hip: { x: 168, y: 142 },
        knee: { x: 210, y: 150 },
        ankle: { x: 218, y: 189 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="136" y1="146" x2="130" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="194" y1="156" x2="196" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(126, 90, 158, 148, 8, pal) +
          drawPadLine(158, 152, 200, 154, 8, pal) +
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, -20)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 152 162 Q 176 152 174 124", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 18, y: 132 }, text: "Codo atrás" },
          { anchor: end.shoulder, box: { x: 234, y: 66 }, text: "Espalda fija" }
        ];
      }
    },

    s4_cable_hammer_curl__base: {
      start: {
        head: { x: 148, y: 54 },
        shoulder: { x: 144, y: 76 },
        elbow: { x: 148, y: 110 },
        hand: { x: 168, y: 136 },
        hip: { x: 144, y: 126 },
        knee: { x: 148, y: 158 },
        ankle: { x: 148, y: 190 }
      },
      end: {
        head: { x: 148, y: 54 },
        shoulder: { x: 144, y: 76 },
        elbow: { x: 148, y: 110 },
        hand: { x: 174, y: 90 },
        hip: { x: 144, y: 126 },
        knee: { x: 148, y: 158 },
        ankle: { x: 148, y: 190 }
      },
      equipment: function (pal, start, end) {
        var pulley = { x: 268, y: 182 };
        return (
          drawCableColumn(268, 30, 193, 182, pal) +
          drawCableLine(pulley, start.hand, pal, true) +
          drawCableLine(pulley, end.hand, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 184 134 Q 194 112 186 92", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 18, y: 88 }, text: "Codo pegado" },
          { anchor: end.hip, box: { x: 18, y: 144 }, text: "Tronco firme" }
        ];
      }
    },

    /* ---------- SESIÓN 5 · PIERNA B ---------- */
    s5_hip_thrust__machine: {
      start: {
        head: { x: 112, y: 108 },
        shoulder: { x: 124, y: 128 },
        elbow: { x: 148, y: 146 },
        hand: { x: 172, y: 156 },
        hip: { x: 162, y: 168 },
        knee: { x: 202, y: 144 },
        ankle: { x: 218, y: 186 }
      },
      end: {
        head: { x: 104, y: 112 },
        shoulder: { x: 124, y: 124 },
        elbow: { x: 148, y: 124 },
        hand: { x: 176, y: 124 },
        hip: { x: 174, y: 126 },
        knee: { x: 218, y: 126 },
        ankle: { x: 218, y: 186 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="106" y1="138" x2="106" y2="193" stroke="' + pal.equipFrame + '" stroke-width="4" />' +
          '<rect x="98" y="122" width="24" height="16" rx="5" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.8" />' +
          '<line x1="202" y1="192" x2="246" y2="178" stroke="' + pal.equipStroke + '" stroke-width="5.5" stroke-linecap="round" />' +
          '<line x1="112" y1="184" x2="' + start.hip.x + '" y2="' + start.hip.y + '" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.3" />' +
          '<line x1="112" y1="184" x2="' + end.hip.x + '" y2="' + end.hip.y + '" stroke="' + pal.equipStroke + '" stroke-width="3.2" />' +
          '<rect x="167" y="118" width="14" height="16" rx="4" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />' +
          drawPlate({ x: 144, y: 160 }, 12, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 174 162 L 174 134", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 128, y: 50 }, text: "Retroversión suave" },
          { anchor: end.knee, box: { x: 244, y: 112 }, text: "Tibia vertical" }
        ];
      }
    },

    s5_hip_thrust__barbell: {
      start: {
        head: { x: 112, y: 108 },
        shoulder: { x: 124, y: 128 },
        elbow: { x: 146, y: 146 },
        hand: { x: 164, y: 164 },
        hip: { x: 162, y: 168 },
        knee: { x: 204, y: 144 },
        ankle: { x: 218, y: 188 }
      },
      end: {
        head: { x: 106, y: 112 },
        shoulder: { x: 124, y: 124 },
        elbow: { x: 148, y: 126 },
        hand: { x: 174, y: 122 },
        hip: { x: 174, y: 126 },
        knee: { x: 218, y: 126 },
        ankle: { x: 218, y: 188 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="72" y1="138" x2="72" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="118" y1="138" x2="118" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(64, 134, 126, 134, 8, pal) +
          drawPlate(start.hip, 18, pal, true) +
          drawPlate(end.hip, 18, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 196 164 L 196 134", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.head, box: { x: 22, y: 54 }, text: "Mentón abajo" },
          { anchor: end.hip, box: { x: 230, y: 66 }, text: "Sin arquear" }
        ];
      }
    },

    s5_db_rdl__base: {
      start: {
        head: { x: 176, y: 46 },
        shoulder: { x: 174, y: 68 },
        elbow: { x: 176, y: 98 },
        hand: { x: 178, y: 124 },
        hip: { x: 172, y: 118 },
        knee: { x: 176, y: 154 },
        ankle: { x: 176, y: 190 }
      },
      end: {
        head: { x: 218, y: 84 },
        shoulder: { x: 198, y: 94 },
        elbow: { x: 196, y: 124 },
        hand: { x: 194, y: 152 },
        hip: { x: 152, y: 116 },
        knee: { x: 176, y: 154 },
        ankle: { x: 176, y: 190 }
      },
      equipment: function (pal, start, end) {
        return (
          drawDumbbell(start.hand, pal, true, 0) +
          drawDumbbell(end.hand, pal, false, 0)
        );
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 164 114 L 136 114", uid, pal) +
          drawArrow("M 212 120 L 212 154", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 18, y: 102 }, text: "Cadera atrás" },
          { anchor: end.knee, box: { x: 244, y: 150 }, text: "Ángulo fijo" }
        ];
      }
    },

    s5_unilateral_leg_press__base: {
      start: {
        head: { x: 76, y: 112 },
        shoulder: { x: 96, y: 132 },
        elbow: { x: 116, y: 152 },
        hand: { x: 140, y: 160 },
        hip: { x: 136, y: 166 },
        knee: { x: 152, y: 120 },
        ankle: { x: 194, y: 114 },
        knee2: { x: 164, y: 168 },
        ankle2: { x: 166, y: 190 }
      },
      end: {
        head: { x: 76, y: 112 },
        shoulder: { x: 96, y: 132 },
        elbow: { x: 116, y: 152 },
        hand: { x: 140, y: 160 },
        hip: { x: 136, y: 166 },
        knee: { x: 186, y: 120 },
        ankle: { x: 228, y: 84 },
        knee2: { x: 164, y: 168 },
        ankle2: { x: 166, y: 190 }
      },
      equipment: function (pal) {
        return (
          '<line x1="86" y1="146" x2="86" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="176" y1="184" x2="292" y2="68" stroke="' + pal.equipFrame + '" stroke-width="3.2" />' +
          drawPadLine(76, 128, 134, 174, 8, pal) +
          drawPadLine(134, 175, 166, 175, 8, pal) +
          '<line x1="194" y1="96" x2="220" y2="124" stroke="' + pal.ghostStroke + '" stroke-width="5" stroke-dasharray="4 3" opacity="0.3" />' +
          '<line x1="226" y1="64" x2="256" y2="94" stroke="' + pal.equipStroke + '" stroke-width="6.5" stroke-linecap="round" />' +
          drawPlate({ x: 258, y: 64 }, 12, pal, false)
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 192 92 L 222 62", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 16, y: 162 }, text: "Pelvis pareja" },
          { anchor: end.knee, box: { x: 248, y: 136 }, text: "Sin girar" }
        ];
      }
    },

    s5_lying_leg_curl__lying: {
      start: {
        head: { x: 86, y: 128 },
        shoulder: { x: 112, y: 134 },
        elbow: { x: 96, y: 152 },
        hand: { x: 78, y: 158 },
        hip: { x: 166, y: 132 },
        knee: { x: 212, y: 136 },
        ankle: { x: 262, y: 138 }
      },
      end: {
        head: { x: 86, y: 128 },
        shoulder: { x: 112, y: 134 },
        elbow: { x: 96, y: 152 },
        hand: { x: 78, y: 158 },
        hip: { x: 166, y: 132 },
        knee: { x: 212, y: 136 },
        ankle: { x: 222, y: 88 }
      },
      equipment: function (pal) {
        return (
          '<line x1="112" y1="150" x2="112" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="210" y1="148" x2="210" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(98, 148, 166, 142, 8, pal) +
          drawPadLine(166, 142, 214, 148, 8, pal) +
          '<line x1="216" y1="142" x2="262" y2="130" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.3" />' +
          '<line x1="216" y1="142" x2="228" y2="88" stroke="' + pal.equipStroke + '" stroke-width="3" />' +
          '<circle cx="216" cy="142" r="5" fill="' + pal.equipPlate + '" stroke="' + pal.equipStroke + '" stroke-width="1.5" />' +
          '<circle cx="228" cy="88" r="5.5" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 268 128 Q 264 94 238 82", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 110, y: 54 }, text: "Pelvis pegada" },
          { anchor: end.knee, box: { x: 248, y: 158 }, text: "Al borde" }
        ];
      }
    },

    s5_lying_leg_curl__seated: {
      start: {
        head: { x: 132, y: 66 },
        shoulder: { x: 130, y: 88 },
        elbow: { x: 144, y: 114 },
        hand: { x: 166, y: 124 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 230, y: 138 }
      },
      end: {
        head: { x: 132, y: 66 },
        shoulder: { x: 130, y: 88 },
        elbow: { x: 144, y: 114 },
        hand: { x: 166, y: 124 },
        hip: { x: 136, y: 138 },
        knee: { x: 182, y: 140 },
        ankle: { x: 158, y: 182 }
      },
      equipment: function (pal) {
        return (
          '<line x1="126" y1="150" x2="126" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          '<line x1="184" y1="146" x2="184" y2="193" stroke="' + pal.equipFrame + '" stroke-width="3.5" />' +
          drawPadLine(118, 82, 126, 144, 8, pal) +
          drawPadLine(126, 148, 178, 148, 8, pal) +
          '<circle cx="168" cy="128" r="6" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.8" />' +
          '<line x1="184" y1="146" x2="226" y2="146" stroke="' + pal.ghostStroke + '" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.3" />' +
          '<line x1="184" y1="146" x2="164" y2="184" stroke="' + pal.equipStroke + '" stroke-width="3" />' +
          '<circle cx="164" cy="184" r="5.5" fill="' + pal.equipPad + '" stroke="' + pal.equipStroke + '" stroke-width="1.6" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 232 152 Q 214 184 176 186", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 16, y: 124 }, text: "Espalda neutra" },
          { anchor: end.ankle, box: { x: 222, y: 166 }, text: "Control bajada" }
        ];
      }
    },

    s5_suitcase_carry__base: {
      view: "front",
      facing: "front",
      start: {
        head: { x: 174, y: 54 },
        shoulder: { x: 188, y: 78 },
        elbow: { x: 194, y: 108 },
        hand: { x: 198, y: 136 },
        hip: { x: 184, y: 126 },
        knee: { x: 186, y: 158 },
        ankle: { x: 186, y: 184 },
        shoulder2: { x: 160, y: 78 },
        elbow2: { x: 150, y: 106 },
        hand2: { x: 142, y: 130 },
        hip2: { x: 164, y: 126 },
        knee2: { x: 162, y: 158 },
        ankle2: { x: 162, y: 190 }
      },
      end: {
        head: { x: 182, y: 54 },
        shoulder: { x: 196, y: 78 },
        elbow: { x: 202, y: 108 },
        hand: { x: 206, y: 136 },
        hip: { x: 192, y: 126 },
        knee: { x: 194, y: 158 },
        ankle: { x: 194, y: 190 },
        shoulder2: { x: 168, y: 78 },
        elbow2: { x: 156, y: 106 },
        hand2: { x: 146, y: 130 },
        hip2: { x: 172, y: 126 },
        knee2: { x: 170, y: 158 },
        ankle2: { x: 170, y: 182 }
      },
      equipment: function (pal, start, end) {
        return (
          '<line x1="140" y1="78" x2="226" y2="78" stroke="' + pal.arrow + '" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.7" />' +
          drawDumbbell(start.hand, pal, true, 90) +
          drawDumbbell(end.hand, pal, false, 90)
        );
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 222 132 L 222 172", uid, pal, { warn: true, dashed: true }) +
          drawArrow("M 142 172 L 178 172", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.shoulder, box: { x: 236, y: 40 }, text: "Hombros a nivel" },
          { anchor: end.hip2, box: { x: 18, y: 116 }, text: "Sin inclinar" }
        ];
      }
    },

    /* ---------- MOVILIDAD OPCIONAL (4) ---------- */
    mob_cat_camel: {
      start: {
        head: { x: 112, y: 114 },
        shoulder: { x: 136, y: 130 },
        spineMid: { x: 174, y: 142 },
        elbow: { x: 134, y: 160 },
        hand: { x: 134, y: 188 },
        hip: { x: 214, y: 132 },
        knee: { x: 214, y: 186 },
        ankle: { x: 254, y: 188 }
      },
      end: {
        head: { x: 114, y: 144 },
        shoulder: { x: 136, y: 130 },
        spineMid: { x: 174, y: 108 },
        elbow: { x: 134, y: 160 },
        hand: { x: 134, y: 188 },
        hip: { x: 214, y: 134 },
        knee: { x: 214, y: 186 },
        ankle: { x: 254, y: 188 }
      },
      facing: "left",
      equipment: function (pal) {
        return drawPadLine(64, 191, 296, 191, 6, pal);
      },
      arrows: function (uid, pal) {
        return drawArrow("M 174 146 L 174 100", uid, pal, { bothEnds: true });
      },
      labels: function (end) {
        return [
          { anchor: end.spineMid, box: { x: 140, y: 42 }, text: "Rango fluido" },
          { anchor: end.hand, box: { x: 18, y: 148 }, text: "Manos firmes" }
        ];
      }
    },

    mob_thread_needle: {
      start: {
        head: { x: 122, y: 118 },
        shoulder: { x: 144, y: 126 },
        elbow: { x: 132, y: 92 },
        hand: { x: 124, y: 58 },
        hip: { x: 214, y: 132 },
        knee: { x: 214, y: 186 },
        ankle: { x: 256, y: 188 },
        shoulder2: { x: 146, y: 128 },
        elbow2: { x: 146, y: 158 },
        hand2: { x: 146, y: 188 }
      },
      end: {
        head: { x: 128, y: 172 },
        shoulder: { x: 148, y: 168 },
        elbow: { x: 178, y: 178 },
        hand: { x: 204, y: 184 },
        hip: { x: 214, y: 132 },
        knee: { x: 214, y: 186 },
        ankle: { x: 256, y: 188 },
        shoulder2: { x: 148, y: 152 },
        elbow2: { x: 122, y: 154 },
        hand2: { x: 118, y: 188 }
      },
      facing: "left",
      equipment: function (pal) {
        return drawPadLine(64, 191, 296, 191, 6, pal);
      },
      arrows: function (uid, pal) {
        return drawArrow("M 122 68 Q 92 128 156 176", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 236, y: 74 }, text: "Cadera quieta" },
          { anchor: end.shoulder, box: { x: 18, y: 92 }, text: "Giro torácico" }
        ];
      }
    },

    mob_side_plank: {
      start: {
        head: { x: 108, y: 148 },
        shoulder: { x: 130, y: 154 },
        elbow: { x: 126, y: 186 },
        hand: { x: 156, y: 186 },
        hip: { x: 184, y: 184 },
        knee: { x: 228, y: 184 },
        ankle: { x: 268, y: 186 }
      },
      end: {
        head: { x: 108, y: 122 },
        shoulder: { x: 130, y: 134 },
        elbow: { x: 126, y: 186 },
        hand: { x: 156, y: 186 },
        hip: { x: 186, y: 152 },
        knee: { x: 228, y: 168 },
        ankle: { x: 268, y: 184 },
        shoulder2: { x: 134, y: 130 },
        elbow2: { x: 160, y: 126 },
        hand2: { x: 186, y: 144 }
      },
      equipment: function (pal) {
        return (
          drawPadLine(64, 191, 296, 191, 6, pal) +
          '<line x1="130" y1="134" x2="268" y2="184" stroke="' + pal.arrow + '" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.6" />'
        );
      },
      arrows: function (uid, pal) {
        return drawArrow("M 186 184 L 186 158", uid, pal);
      },
      labels: function (end) {
        return [
          { anchor: end.elbow, box: { x: 18, y: 80 }, text: "Codo bajo hombro" },
          { anchor: end.hip, box: { x: 222, y: 88 }, text: "Línea recta" }
        ];
      }
    },

    mob_bird_dog: {
      start: {
        head: { x: 118, y: 118 },
        shoulder: { x: 142, y: 128 },
        elbow: { x: 142, y: 158 },
        hand: { x: 142, y: 188 },
        hip: { x: 204, y: 130 },
        knee: { x: 204, y: 186 },
        ankle: { x: 242, y: 188 }
      },
      end: {
        head: { x: 118, y: 118 },
        shoulder: { x: 142, y: 128 },
        elbow: { x: 112, y: 126 },
        hand: { x: 82, y: 124 },
        hip: { x: 204, y: 130 },
        knee: { x: 242, y: 130 },
        ankle: { x: 278, y: 130 },
        shoulder2: { x: 144, y: 130 },
        elbow2: { x: 144, y: 158 },
        hand2: { x: 144, y: 188 },
        knee2: { x: 204, y: 186 },
        ankle2: { x: 240, y: 188 }
      },
      facing: "left",
      equipment: function (pal) {
        return drawPadLine(60, 191, 300, 191, 6, pal);
      },
      arrows: function (uid, pal) {
        return (
          drawArrow("M 114 110 L 76 110", uid, pal) +
          drawArrow("M 244 114 L 284 114", uid, pal)
        );
      },
      labels: function (end) {
        return [
          { anchor: end.hip, box: { x: 138, y: 50 }, text: "Sin rotar pelvis" },
          { anchor: end.ankle, box: { x: 248, y: 66 }, text: "Talón atrás" }
        ];
      }
    }
  };

  function resolveScene(variantId) {
    if (SCENES[variantId]) return SCENES[variantId];
    if (global.VEKTOR_DATA && global.VEKTOR_DATA.EXERCISES && global.VEKTOR_DATA.EXERCISES[variantId]) {
      var ex = global.VEKTOR_DATA.EXERCISES[variantId];
      if (ex.variants && ex.variants[0] && SCENES[ex.variants[0].variantId]) {
        return SCENES[ex.variants[0].variantId];
      }
    }
    return SCENES.s1_incline_db_press__base;
  }

  function renderExerciseSVG(variantId, isDark) {
    var pal = getPalette(isDark);
    var uid = nextUid("ex");
    var scene = resolveScene(variantId);

    var equipLayer = scene.equipment ? scene.equipment(pal, scene.start, scene.end) : "";
    var ghostPoseLayer = drawPose(scene.start, {
      palette: pal,
      isGhost: true,
      facing: scene.facing || "right",
      view: scene.view || "side"
    });
    var solidPoseLayer = drawPose(scene.end, {
      palette: pal,
      isGhost: false,
      facing: scene.facing || "right",
      view: scene.view || "side"
    });
    var arrowLayer = scene.arrows ? scene.arrows(uid, pal, scene.start, scene.end) : "";
    var labelsList = scene.labels ? scene.labels(scene.end, scene.start) : [];
    var labelsLayer = labelsList
      .map(function (item) {
        return drawLeaderLine(item.anchor, item.box, item.text, pal);
      })
      .join("");

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="100%" height="auto" role="img" aria-label="Diagrama técnico de ' +
      escapeXml(variantId) +
      '">' +
      drawCanvasBase(pal, uid, 194) +
      equipLayer +
      ghostPoseLayer +
      solidPoseLayer +
      arrowLayer +
      labelsLayer +
      "</svg>"
    );
  }

  /* =========================================================
     MAPA MUSCULAR FRONTAL Y POSTERIOR (viewBox="0 0 220 130")
     ========================================================= */

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function mapMuscleGroups(muscleList) {
    var active = {};
    (muscleList || []).forEach(function (raw) {
      var s = normalizeText(raw);
      if (s.indexOf("pectoral") !== -1) active.chest = true;
      if (s.indexOf("deltoides anterior") !== -1) active.front_delts = true;
      if (s.indexOf("deltoides lateral") !== -1 || s.indexOf("supraespinoso") !== -1) active.side_delts = true;
      if (s.indexOf("deltoides posterior") !== -1 || s.indexOf("manguito") !== -1) active.rear_delts = true;
      if (s.indexOf("triceps") !== -1 || s.indexOf("anconeo") !== -1) active.triceps = true;
      if (s.indexOf("biceps") !== -1 || s.indexOf("braquial") !== -1) active.biceps = true;
      if (s.indexOf("antebrazo") !== -1 || s.indexOf("braquiorradial") !== -1 || s.indexOf("agarre") !== -1) active.forearms = true;
      if (s.indexOf("dorsal") !== -1 || s.indexOf("redondo") !== -1) active.lats = true;
      if (s.indexOf("romboides") !== -1 || s.indexOf("trapecio medio") !== -1 || s.indexOf("trapecio inferior") !== -1 || s.indexOf("escapular") !== -1) active.mid_back = true;
      if (s.indexOf("trapecio superior") !== -1 || s === "trapecio") active.traps = true;
      if (s.indexOf("serrato") !== -1) active.serratus = true;
      if (s.indexOf("oblicuo") !== -1) active.obliques = true;
      if (s.indexOf("recto abdominal") !== -1 || s.indexOf("transverso") !== -1 || s.indexOf("core") !== -1) active.abs = true;
      if (s.indexOf("erector") !== -1 || s.indexOf("cuadrado lumbar") !== -1 || s.indexOf("lumbar") !== -1) active.lower_back = true;
      if (s.indexOf("gluteo") !== -1) active.glutes = true;
      if (s.indexOf("cuadriceps") !== -1 || s.indexOf("recto femoral") !== -1 || s.indexOf("flexores profundos") !== -1) active.quads = true;
      if (s.indexOf("aductor") !== -1) active.adductors = true;
      if (s.indexOf("isquio") !== -1) active.hamstrings = true;
      if (s.indexOf("gastrocnemio") !== -1 || s.indexOf("soleo") !== -1 || s.indexOf("gemelo") !== -1) active.calves = true;
      if (s.indexOf("tibial") !== -1 || s.indexOf("tobillo") !== -1) active.shins = true;
    });
    return active;
  }

  function renderMuscleMapSVG(primaryMuscles, secondaryMuscles, isDark) {
    var pal = getPalette(isDark);
    var prim = mapMuscleGroups(primaryMuscles);
    var sec = mapMuscleGroups(secondaryMuscles);

    function styleFor(key) {
      if (prim[key]) {
        return 'fill="' + pal.musclePrimary + '" fill-opacity="0.92" stroke="' + pal.musclePrimary + '" stroke-width="0.6"';
      }
      if (sec[key]) {
        return 'fill="' + pal.muscleSecondary + '" fill-opacity="0.48" stroke="' + pal.muscleSecondary + '" stroke-width="0.6"';
      }
      return 'fill="' + pal.muscleBase + '" stroke="' + pal.muscleStroke + '" stroke-width="0.6"';
    }

    var bodyFill = pal.muscleBase;
    var bodyStroke = pal.muscleStroke;

    var frontFigure =
      "<g>" +
      '<text x="58" y="11" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Text\', sans-serif" font-size="7.5" font-weight="700" letter-spacing="0.8" fill="' + pal.mutedText + '">FRONTAL</text>' +
      '<circle cx="58" cy="22" r="5.8" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="0.9" />' +
      '<rect x="55" y="27.5" width="6" height="4" rx="1.5" fill="' + bodyFill + '" />' +
      '<path d="M 55 29 L 47 32 L 51 35 L 55 32 Z M 61 29 L 69 32 L 65 35 L 61 32 Z" ' + styleFor("traps") + " />" +
      '<path d="M 47 34 Q 52 33 57.5 35 L 57.5 45 Q 52 46 47.5 43 Z" ' + styleFor("chest") + " />" +
      '<path d="M 69 34 Q 64 33 58.5 35 L 58.5 45 Q 64 46 68.5 43 Z" ' + styleFor("chest") + " />" +
      '<ellipse cx="44" cy="36.5" rx="3.8" ry="4.6" ' + styleFor(prim.front_delts ? "front_delts" : sec.front_delts && !prim.side_delts ? "front_delts" : "side_delts") + " />" +
      '<ellipse cx="72" cy="36.5" rx="3.8" ry="4.6" ' + styleFor(prim.front_delts ? "front_delts" : sec.front_delts && !prim.side_delts ? "front_delts" : "side_delts") + " />" +
      '<rect x="39.5" y="41.5" width="5.2" height="13.5" rx="2.5" transform="rotate(8 42 48)" ' + styleFor("biceps") + " />" +
      '<rect x="71.3" y="41.5" width="5.2" height="13.5" rx="2.5" transform="rotate(-8 74 48)" ' + styleFor("biceps") + " />" +
      '<rect x="37.2" y="55" width="4.4" height="14.5" rx="2.1" transform="rotate(6 39 62)" ' + styleFor("forearms") + " />" +
      '<rect x="74.4" y="55" width="4.4" height="14.5" rx="2.1" transform="rotate(-6 77 62)" ' + styleFor("forearms") + " />" +
      '<path d="M 47.5 44 L 50.5 45.5 L 50 51 L 47.2 49 Z M 68.5 44 L 65.5 45.5 L 66 51 L 68.8 49 Z" ' + styleFor("serratus") + " />" +
      '<rect x="52.5" y="46.5" width="11" height="18.5" rx="3" ' + styleFor("abs") + " />" +
      '<path d="M 48 50 L 52 49 L 52 63 L 49 62 Z M 68 50 L 64 49 L 64 63 L 67 62 Z" ' + styleFor("obliques") + " />" +
      '<path d="M 48.5 64.5 L 67.5 64.5 L 66 71 L 58 73 L 50 71 Z" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="0.7" />' +
      '<path d="M 54.5 72 L 57.5 73 L 56.5 88 L 53.5 87 Z M 61.5 72 L 58.5 73 L 59.5 88 L 62.5 87 Z" ' + styleFor("adductors") + " />" +
      '<path d="M 48.5 71 L 54.8 72 L 54 91 L 49.5 91 Z" ' + styleFor("quads") + " />" +
      '<path d="M 67.5 71 L 61.2 72 L 62 91 L 66.5 91 Z" ' + styleFor("quads") + " />" +
      '<path d="M 49.5 92.5 L 54.5 92.5 L 53.5 111 L 50 111 Z" ' + styleFor("shins") + " />" +
      '<path d="M 66.5 92.5 L 61.5 92.5 L 62.5 111 L 66 111 Z" ' + styleFor("shins") + " />" +
      "</g>";

    var backFigure =
      "<g>" +
      '<text x="162" y="11" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Text\', sans-serif" font-size="7.5" font-weight="700" letter-spacing="0.8" fill="' + pal.mutedText + '">POSTERIOR</text>' +
      '<circle cx="162" cy="22" r="5.8" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="0.9" />' +
      '<rect x="159" y="27.5" width="6" height="4" rx="1.5" fill="' + bodyFill + '" />' +
      '<path d="M 159 29 L 150 33 L 162 39 L 174 33 L 165 29 Z" ' + styleFor("traps") + " />" +
      '<path d="M 155 36.5 L 169 36.5 L 166.5 49 L 162 52 L 157.5 49 Z" ' + styleFor("mid_back") + " />" +
      '<ellipse cx="148" cy="36.5" rx="3.8" ry="4.6" ' + styleFor(prim.rear_delts ? "rear_delts" : sec.rear_delts && !prim.side_delts ? "rear_delts" : "side_delts") + " />" +
      '<ellipse cx="176" cy="36.5" rx="3.8" ry="4.6" ' + styleFor(prim.rear_delts ? "rear_delts" : sec.rear_delts && !prim.side_delts ? "rear_delts" : "side_delts") + " />" +
      '<path d="M 150.5 40.5 L 156.5 41 L 157.5 56 L 152.5 55 Z" ' + styleFor("lats") + " />" +
      '<path d="M 173.5 40.5 L 167.5 41 L 166.5 56 L 171.5 55 Z" ' + styleFor("lats") + " />" +
      '<rect x="143.5" y="41.5" width="5.2" height="13.5" rx="2.5" transform="rotate(8 146 48)" ' + styleFor("triceps") + " />" +
      '<rect x="175.3" y="41.5" width="5.2" height="13.5" rx="2.5" transform="rotate(-8 178 48)" ' + styleFor("triceps") + " />" +
      '<rect x="141.2" y="55" width="4.4" height="14.5" rx="2.1" transform="rotate(6 143 62)" ' + styleFor("forearms") + " />" +
      '<rect x="178.4" y="55" width="4.4" height="14.5" rx="2.1" transform="rotate(-6 181 62)" ' + styleFor("forearms") + " />" +
      '<rect x="156.5" y="52.5" width="11" height="11" rx="2.5" ' + styleFor("lower_back") + " />" +
      '<path d="M 152 64.5 Q 156.5 63.5 161.5 65 L 161.5 76 Q 154 77 151.5 72 Z" ' + styleFor("glutes") + " />" +
      '<path d="M 172 64.5 Q 167.5 63.5 162.5 65 L 162.5 76 Q 170 77 172.5 72 Z" ' + styleFor("glutes") + " />" +
      '<path d="M 152.5 76.5 L 160.5 76.5 L 159.5 91.5 L 153.5 91.5 Z" ' + styleFor("hamstrings") + " />" +
      '<path d="M 171.5 76.5 L 163.5 76.5 L 164.5 91.5 L 170.5 91.5 Z" ' + styleFor("hamstrings") + " />" +
      '<path d="M 153.5 93 Q 152 100 154 111 L 158.5 111 Q 160 100 158.5 93 Z" ' + styleFor("calves") + " />" +
      '<path d="M 170.5 93 Q 172 100 170 111 L 165.5 111 Q 164 100 165.5 93 Z" ' + styleFor("calves") + " />" +
      "</g>";

    var divider =
      '<line x1="110" y1="16" x2="110" y2="112" stroke="' + pal.grid + '" stroke-width="1" stroke-dasharray="2 2" />';

    var legend =
      '<g font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Text\', sans-serif" font-size="8" font-weight="600" fill="' + pal.mutedText + '">' +
      '<circle cx="64" cy="122" r="3" fill="' + pal.musclePrimary + '" />' +
      '<text x="70" y="124.8">Principal</text>' +
      '<circle cx="122" cy="122" r="3" fill="' + pal.muscleSecondary + '" fill-opacity="0.65" />' +
      '<text x="128" y="124.8">Secundario</text>' +
      "</g>";

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130" width="100%" height="auto" role="img" aria-label="Mapa muscular frontal y posterior">' +
      '<rect x="0" y="0" width="220" height="130" rx="12" fill="' + pal.bg + '" />' +
      frontFigure +
      divider +
      backFigure +
      legend +
      "</svg>"
    );
  }

  global.VEKTOR_DIAGRAMS = {
    drawPose: drawPose,
    renderExerciseSVG: renderExerciseSVG,
    renderMuscleMapSVG: renderMuscleMapSVG,
    getSupportedIds: function () {
      return Object.keys(SCENES);
    }
  };
})(window);
