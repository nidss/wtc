/*
 * Cursor Grid: ตารางเส้นที่สว่างตามตำแหน่งเมาส์ (WebGL2)
 * พอร์ตเป็น vanilla JS จาก React Bits "CursorGrid" — https://reactbits.dev/animations/cursor-grid
 *
 * MIT + Commons Clause License Condition v1.0
 * Copyright (c) 2026 David Haz
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
 * and associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, and distribute the
 * Software as part of an application, website, or product, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 * Commons Clause: you may not sell, sublicense, or redistribute the components themselves.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 */
(function () {
  'use strict';

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform vec2 uOffset;
uniform float uCellSize;
uniform sampler2D uState;
uniform ivec2 uCells;
uniform vec3 uColor;
uniform vec3 uGridColor;
uniform float uLineWidth;
uniform float uMaxOpacity;
uniform float uFillOpacity;
uniform float uGridOpacity;
uniform float uCellRadius;
uniform float uCellGap;
uniform int uGridStyle;
uniform vec2 uMouse;
uniform float uRadius;
uniform float uSpotlight;
uniform float uPresence;
uniform float uEdgeFade;
uniform float uReveal;
uniform vec4 uMask[24];
uniform int uMaskCount;
uniform float uMaskRadius;

out vec4 outColor;

float level(vec2 cell) {
  if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= float(uCells.x) || cell.y >= float(uCells.y)) return 0.0;
  float v = texelFetch(uState, ivec2(cell), 0).r;
  return v * v * (3.0 - 2.0 * v);
}

float line(float d, float width) {
  float w = max(width, 1.0);
  return clamp(w * 0.5 + 0.5 - d, 0.0, 1.0) * (width / w);
}

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 pos = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 g = (pos - uOffset) / uCellSize;
  vec2 cell = floor(g);
  vec2 f = g - cell;
  vec2 edge = min(f, 1.0 - f) * uCellSize;

  float vx = line(edge.x, uLineWidth);
  float vy = line(edge.y, uLineWidth);
  if (uGridStyle == 1) {
    float dash = uCellSize / 6.0;
    vx *= step(0.5, fract((pos.y - uOffset.y) / dash + 0.25));
    vy *= step(0.5, fract((pos.x - uOffset.x) / dash + 0.25));
  } else if (uGridStyle == 2) {
    float r = max(uLineWidth * 1.25, 1.2);
    float d = length(edge);
    vx = clamp(r + 0.5 - d, 0.0, 1.0);
    vy = 0.0;
  } else if (uGridStyle == 3) {
    float arm = uCellSize * 0.1 + uLineWidth;
    vx *= step(edge.y, arm);
    vy *= step(edge.x, arm);
  }
  float mark = max(vx, vy);

  vec2 toMouse = pos - uMouse;
  float spot = exp(-dot(toMouse, toMouse) / max(uRadius * uRadius, 1.0) * 1.6) * uSpotlight * uPresence;

  vec2 center = uResolution * 0.5;
  float reach = length(center);
  float shown = smoothstep(uReveal * (reach + uCellSize * 2.0), uReveal * (reach + uCellSize * 2.0) - uCellSize * 2.0, length(pos - center));
  shown = uReveal >= 1.0 ? 1.0 : shown;

  float fade = 1.0;
  if (uEdgeFade > 0.0) {
    vec2 norm = pos / uResolution;
    vec2 a = clamp(norm / uEdgeFade, 0.0, 1.0);
    vec2 b = clamp((1.0 - norm) / uEdgeFade, 0.0, 1.0);
    vec2 sa = a * a * a * (a * (a * 6.0 - 15.0) + 10.0);
    vec2 sb = b * b * b * (b * (b * 6.0 - 15.0) + 10.0);
    fade = sa.x * sa.y * sb.x * sb.y;
  }

  float own = level(cell);
  float gridAlpha = mark * min(uGridOpacity + spot * 0.45, 1.0) * fade * shown;
  float litAlpha = 0.0;
  float fillAlpha = 0.0;

  if (uCellGap <= 0.0 && uCellRadius <= 0.0) {
    vec2 side = step(0.5, f) * 2.0 - 1.0;
    float nx = level(cell + vec2(side.x, 0.0));
    float ny = level(cell + vec2(0.0, side.y));
    float nc = level(cell + side);
    float ex = max(own, nx);
    float ey = max(own, ny);
    float joint = max(max(ex, ey), nc);
    float lit;
    if (uGridStyle == 2) lit = vx * joint;
    else if (uGridStyle == 3) lit = max(vx * (edge.y < uLineWidth ? joint : ex), vy * (edge.x < uLineWidth ? joint : ey));
    else lit = max(vx * (edge.y < uLineWidth ? joint : ex), vy * (edge.x < uLineWidth ? joint : ey));
    litAlpha = lit * uMaxOpacity;
    fillAlpha = own * uFillOpacity;
  } else if (own > 0.0) {
    vec2 local = (f - 0.5) * uCellSize;
    float halfSize = uCellSize * 0.5 - max(uCellGap, 0.0);
    float radius = min(uCellRadius, halfSize);
    float sd = roundBox(local, vec2(halfSize), radius);
    float inside = clamp(0.5 - sd, 0.0, 1.0);
    float border = line(abs(sd + uLineWidth * 0.5), uLineWidth) * inside;
    litAlpha = border * own * uMaxOpacity;
    fillAlpha = inside * own * uFillOpacity;
  }
  litAlpha *= fade;
  fillAlpha *= fade;

  /* ส่วนที่ทับการ์ด (ตามตัวเลือก exclude) ไม่ให้เอฟเฟกต์แสดงทะลุ */
  float keep = 1.0;
  for (int i = 0; i < 24; i++) {
    if (i >= uMaskCount) break;
    vec4 m = uMask[i];
    vec2 hs = m.zw * 0.5;
    float d = roundBox(pos - (m.xy + hs), hs, min(uMaskRadius, min(hs.x, hs.y)));
    keep = min(keep, clamp(d + 0.5, 0.0, 1.0));
  }
  litAlpha *= keep;
  fillAlpha *= keep;
  gridAlpha *= keep;

  float cellAlpha = clamp(max(litAlpha, fillAlpha), 0.0, 1.0);
  float alpha = cellAlpha + gridAlpha * (1.0 - cellAlpha);
  vec3 premul = uColor * cellAlpha + uGridColor * gridAlpha * (1.0 - cellAlpha);
  outColor = vec4(premul, alpha);
}`;

  var INTRO_SECONDS = 1.4;
  var STYLES = { lines: 0, dashed: 1, dots: 2, crosses: 3 };
  var FALLOFF = {
    linear: function (t) { return t; },
    smooth: function (t) { return t * t * (3 - 2 * t); },
    sharp: function (t) { return t * t * t; }
  };
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function compile(gl, type, source) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return sh;
    gl.deleteShader(sh);
    return null;
  }
  function link(gl) {
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) return null;
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }
    var uniforms = {};
    var n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var info = gl.getActiveUniform(prog, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { program: prog, uniforms: uniforms };
  }
  function hexToRgb(hex) {
    var h = String(hex || '#ffffff').replace('#', '').trim();
    if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map(function (c) { return c + c; }).join('');
    var num = parseInt(h.slice(0, 6), 16);
    if (isNaN(num)) return [1, 1, 1];
    return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
  }

  /* สร้าง cursor grid ใน container (ต้องเป็น position: relative) — คืนฟังก์ชันสำหรับยกเลิก */
  function CursorGrid(container, opts) {
    opts = opts || {};
    var o = function (k, d) { return opts[k] !== undefined ? opts[k] : d; };
    var s = {
      cellSize: Math.max(8, o('cellSize', 60)),
      color: o('color', '#ffffff'),
      gridColor: o('gridColor', o('color', '#ffffff')),
      radius: Math.max(1, o('radius', 140)),
      falloff: o('falloff', 'smooth'),
      highlight: o('highlight', 'area'),
      holdTime: Math.max(0, o('holdTime', 400)),
      fadeDuration: Math.max(16, o('fadeDuration', 800)),
      lineWidth: Math.max(0.25, o('lineWidth', 1)),
      maxOpacity: clamp(o('maxOpacity', 1), 0, 1),
      fillOpacity: clamp(o('fillOpacity', 0.06), 0, 1),
      gridOpacity: clamp(o('gridOpacity', 0.08), 0, 1),
      gridStyle: STYLES[o('gridStyle', 'lines')] || 0,
      cellRadius: Math.max(0, o('cellRadius', 0)),
      cellGap: Math.max(0, o('cellGap', 0)),
      spotlight: clamp(o('spotlight', 0.6), 0, 1),
      clickPulse: o('clickPulse', true),
      pulseSpeed: Math.max(1, o('pulseSpeed', 600)),
      ambient: clamp(o('ambient', 0), 0, 1),
      edgeFade: clamp(o('edgeFade', 0.2), 0, 0.5),
      intro: o('intro', true),
      dpr: o('dpr', 0),
      exclude: o('exclude', '')
    };

    var canvas = document.createElement('canvas');
    canvas.className = 'cursor-grid__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.insertBefore(canvas, container.firstChild);
    var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) { canvas.remove(); return function () {}; } /* เบราว์เซอร์ไม่รองรับ WebGL2: ไม่แสดงเอฟเฟกต์ */
    var shader = link(gl);
    if (!shader) { canvas.remove(); return function () {}; }
    var u = shader.uniforms;
    var vao = gl.createVertexArray();
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
    var color = hexToRgb(s.color), gridColor = hexToRgb(s.gridColor);
    var view = { width: 1, height: 1, ratio: 1 };
    var grid = { cols: 0, rows: 0, offX: 0, offY: 0 };
    var pointer = { x: 0, y: 0, inside: false };
    var mouse = { x: 0, y: 0 };
    var pulses = [];
    var levels = new Float32Array(0), waves = new Float32Array(0), targets = new Float32Array(0);
    var touched = new Float32Array(0), pixels = new Uint8Array(0);
    var presence = 0, clock = 0, introClock = s.intro && !reduce ? 0 : 1;
    var raf = 0, last = 0, visible = true, dirty = true;

    function rebuild() {
      view.width = Math.max(1, container.clientWidth);
      view.height = Math.max(1, container.clientHeight);
      view.ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(view.width * view.ratio));
      canvas.height = Math.max(1, Math.round(view.height * view.ratio));
      var size = s.cellSize;
      var cols = Math.ceil(view.width / size) + 1;
      var rows = Math.ceil(view.height / size) + 1;
      var resized = cols !== grid.cols || rows !== grid.rows;
      grid.cols = cols; grid.rows = rows;
      grid.offX = (view.width - cols * size) / 2;
      grid.offY = (view.height - rows * size) / 2;
      if (resized) {
        levels = new Float32Array(cols * rows);
        waves = new Float32Array(cols * rows);
        targets = new Float32Array(cols * rows);
        touched = new Float32Array(cols * rows).fill(-1e9);
        pixels = new Uint8Array(cols * rows);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
      }
      dirty = true;
    }

    function light(i, v) { if (v > targets[i]) targets[i] = v; touched[i] = clock; }

    /* จุดไฟช่องตารางรอบตำแหน่งเมาส์ */
    function energize(x, y) {
      var size = s.cellSize;
      if (s.highlight === 'cell') {
        var c = Math.floor((x - grid.offX) / size), r0 = Math.floor((y - grid.offY) / size);
        if (c >= 0 && r0 >= 0 && c < grid.cols && r0 < grid.rows) light(r0 * grid.cols + c, 1);
        return;
      }
      var r = s.radius, ease = FALLOFF[s.falloff] || FALLOFF.linear;
      var minC = Math.max(0, Math.floor((x - r - grid.offX) / size));
      var maxC = Math.min(grid.cols - 1, Math.floor((x + r - grid.offX) / size));
      var minR = Math.max(0, Math.floor((y - r - grid.offY) / size));
      var maxR = Math.min(grid.rows - 1, Math.floor((y + r - grid.offY) / size));
      for (var row = minR; row <= maxR; row++) {
        for (var col = minC; col <= maxC; col++) {
          var cx = grid.offX + col * size + size / 2, cy = grid.offY + row * size + size / 2;
          var d = Math.hypot(cx - x, cy - y);
          if (d > r) continue;
          var v = ease(1 - d / r);
          if (v > 0) light(row * grid.cols + col, v);
        }
      }
    }

    /* คลื่นวงแหวนจากจุดที่คลิก */
    function sweepPulses() {
      var size = s.cellSize, ahead = size * 0.6, behind = size * 1.4;
      var far = Math.hypot(view.width, view.height);
      waves.fill(0);
      for (var k = pulses.length - 1; k >= 0; k--) {
        var p = pulses[k];
        var ringR = (clock - p.t0) * s.pulseSpeed;
        if (ringR - behind * 2 > far) { pulses.splice(k, 1); continue; }
        if (ringR < 0) continue;
        var env = p.strength * Math.pow(Math.max(0, 1 - ringR / (far + behind)), 0.6);
        var outer = ringR + ahead * 2;
        var minC = Math.max(0, Math.floor((p.x - outer - grid.offX) / size));
        var maxC = Math.min(grid.cols - 1, Math.floor((p.x + outer - grid.offX) / size));
        var minR = Math.max(0, Math.floor((p.y - outer - grid.offY) / size));
        var maxR = Math.min(grid.rows - 1, Math.floor((p.y + outer - grid.offY) / size));
        for (var row = minR; row <= maxR; row++) {
          for (var col = minC; col <= maxC; col++) {
            var cx = grid.offX + col * size + size / 2, cy = grid.offY + row * size + size / 2;
            var off = Math.hypot(cx - p.x, cy - p.y) - ringR;
            if (off > ahead * 2 || off < -behind * 2) continue;
            var t = off > 0 ? off / ahead : off / behind;
            var v = env * Math.exp(-t * t);
            var i = row * grid.cols + col;
            if (v > waves[i]) waves[i] = v;
          }
        }
      }
      dirty = true;
    }

    /* ตำแหน่งการ์ดที่ต้องเว้น (หน่วย device pixel เทียบกับ container) วัดใหม่ทุกเฟรม
       เพื่อให้ตรงแม้การ์ดกำลังเลื่อนเข้ามาหรือถูกสร้างใหม่ */
    var maskData = new Float32Array(24 * 4);
    var maskRadius = 0;
    function measureMask() {
      if (!s.exclude) return 0;
      var base = container.getBoundingClientRect();
      var els = container.querySelectorAll(s.exclude);
      var n = 0, r = view.ratio;
      for (var i = 0; i < els.length && n < 24; i++) {
        var b = els[i].getBoundingClientRect();
        if (!b.width || !b.height) continue;
        maskData[n * 4] = (b.left - base.left) * r;
        maskData[n * 4 + 1] = (b.top - base.top) * r;
        maskData[n * 4 + 2] = b.width * r;
        maskData[n * 4 + 3] = b.height * r;
        if (n === 0) maskRadius = (parseFloat(getComputedStyle(els[i]).borderTopLeftRadius) || 0) * r;
        n++;
      }
      return n;
    }

    function draw() {
      var ratio = view.ratio;
      var maskCount = measureMask();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(shader.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (dirty) {
        for (var i = 0; i < levels.length; i++) pixels[i] = Math.round(clamp(Math.max(levels[i], waves[i]), 0, 1) * 255);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.cols, grid.rows, gl.RED, gl.UNSIGNED_BYTE, pixels);
        dirty = false;
      }
      var lineDevice = s.lineWidth * ratio;
      var snap = Math.round(lineDevice) % 2 === 1 ? 0.5 : 0;
      gl.uniform1i(u.uState, 0);
      gl.uniform2f(u.uResolution, canvas.width, canvas.height);
      gl.uniform2f(u.uOffset, Math.round(grid.offX * ratio) + snap, Math.round(grid.offY * ratio) + snap);
      gl.uniform1f(u.uCellSize, s.cellSize * ratio);
      gl.uniform2i(u.uCells, grid.cols, grid.rows);
      gl.uniform3fv(u.uColor, color);
      gl.uniform3fv(u.uGridColor, gridColor);
      gl.uniform1f(u.uLineWidth, lineDevice);
      gl.uniform1f(u.uMaxOpacity, s.maxOpacity);
      gl.uniform1f(u.uFillOpacity, s.fillOpacity);
      gl.uniform1f(u.uGridOpacity, s.gridOpacity);
      gl.uniform1f(u.uCellRadius, s.cellRadius * ratio);
      gl.uniform1f(u.uCellGap, s.cellGap * ratio);
      gl.uniform1i(u.uGridStyle, s.gridStyle);
      gl.uniform2f(u.uMouse, mouse.x * ratio, mouse.y * ratio);
      gl.uniform1f(u.uRadius, s.radius * ratio);
      gl.uniform1f(u.uSpotlight, s.spotlight);
      gl.uniform1f(u.uPresence, presence);
      gl.uniform1f(u.uEdgeFade, s.edgeFade);
      gl.uniform1i(u.uMaskCount, maskCount);
      if (maskCount) { gl.uniform4fv(u['uMask[0]'], maskData); gl.uniform1f(u.uMaskRadius, maskRadius); }
      gl.uniform1f(u.uReveal, introClock >= 1 ? 1 : 1 - Math.pow(1 - introClock, 2.2));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      var dt = last ? clamp((now - last) / 1000, 0, 1 / 20) : 1 / 60;
      last = now;
      clock += dt;
      if (introClock < 1) introClock = Math.min(1, introClock + dt / INTRO_SECONDS);

      var follow = 1 - Math.exp(-dt / 0.07);
      mouse.x += (pointer.x - mouse.x) * follow;
      mouse.y += (pointer.y - mouse.y) * follow;
      var goal = pointer.inside ? 1 : 0;
      presence += (goal - presence) * (1 - Math.exp(-dt / 0.25));

      if (s.ambient > 0 && !reduce && levels.length) {
        var chance = s.ambient * dt * levels.length * 0.04;
        var spawns = Math.floor(chance) + (Math.random() < chance % 1 ? 1 : 0);
        while (spawns-- > 0) light(Math.floor(Math.random() * levels.length), 0.25 + Math.random() * 0.45);
      }
      if (pulses.length) sweepPulses();
      else if (waves.length && waves.some(function (v) { return v > 0; })) { waves.fill(0); dirty = true; }

      var holdSec = s.holdTime / 1000;
      var fadeStep = dt / (s.fadeDuration / 1000);
      var attack = 1 - Math.exp(-dt / 0.045);
      var active = pulses.length > 0 || introClock < 1 || Math.abs(presence - goal) > 0.002;
      for (var i = 0; i < levels.length; i++) {
        var target = targets[i];
        if (target <= 0 && levels[i] <= 0) continue;
        if (clock - touched[i] > holdSec) target = Math.max(0, target - fadeStep);
        targets[i] = target;
        var before = levels[i];
        var next = target > before ? before + (target - before) * attack : target;
        levels[i] = next < 0.002 ? 0 : next;
        if (levels[i] !== before) dirty = true;
        if (levels[i] > 0 || targets[i] > 0) active = true;
      }
      if (Math.abs(mouse.x - pointer.x) + Math.abs(mouse.y - pointer.y) > 0.05 && presence > 0.002) active = true;
      if (s.ambient > 0 && !reduce) active = true;

      draw();
      if (active) raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }
    function locate(e) {
      var rect = container.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      return { x: x, y: y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    }
    function onMove(e) {
      var p = locate(e), was = pointer.inside;
      pointer.inside = p.inside;
      if (!p.inside) { if (was) wake(); return; }
      pointer.x = p.x; pointer.y = p.y;
      if (!was) { mouse.x = p.x; mouse.y = p.y; }
      energize(p.x, p.y);
      wake();
    }
    function onDown(e) {
      var p = locate(e);
      if (!p.inside || !s.clickPulse || reduce) return;
      pulses.push({ x: p.x, y: p.y, t0: clock, strength: 1 });
      wake();
    }
    function onLeave() { pointer.inside = false; wake(); }

    var ro = new ResizeObserver(function () { rebuild(); draw(); wake(); });
    ro.observe(container);
    var io = new IntersectionObserver(function (entries) {
      visible = entries.some(function (en) { return en.isIntersecting; });
      if (visible) wake();
    });
    io.observe(container);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', wake);
    rebuild();
    if (introClock < 1) pulses.push({ x: view.width / 2, y: view.height / 2, t0: 0.15, strength: 0.6 });
    draw();
    wake();

    return function destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', wake);
      gl.deleteTexture(tex); gl.deleteVertexArray(vao); gl.deleteProgram(shader.program);
      canvas.remove();
    };
  }

  window.CursorGrid = CursorGrid;
})();
