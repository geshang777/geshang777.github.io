import React, { useEffect, useRef } from 'react';
import { BAYER_4X4, bayer4, hexToRgb, prefersReducedMotion, RGB } from '../../lib/dither';

interface WebGLSmokeProps {
  theme: 'dark' | 'light';
  /** [0..1] Hero -> Biography progress: gently lowers smoke height with zero horizontal drift */
  heroScrollRef?: React.RefObject<number>;
  /** [0..1] Biography -> Bottom progress: gently drifts plumes across body sections */
  bodyScrollRef?: React.RefObject<number>;
  scale?: number;
  height?: number;
  wind?: number;
  density?: number;
  cell?: number;
  speed?: number;
  stillTime?: number;
}

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_heroScroll;
uniform float u_bodyScroll;
uniform vec2 u_mouse;
uniform float u_mouseActive;
uniform float u_levels;
uniform float u_paletteSize;
uniform sampler2D u_thresholds;
uniform vec3 u_palette[3];

uniform float smokeAmount;
uniform float smokeHeight;
uniform float smokeScale;
uniform float smokeWind;

// Ashima 2D Simplex Noise (verbatim dithercn.dev helper)
vec3 dither_permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = dither_permute(dither_permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float smokeDensity(vec2 p, float t, vec2 mp, float mInteract, vec2 mOffset) {
  // Rising coordinates, stretched upright so the puffs climb in plumes.
  // Hero -> Biography has zero horizontal shift; bodyScroll glides plumes gently sideways.
  vec2 q = vec2(p.x + u_bodyScroll * 0.85 - mOffset.x * 0.12, p.y * 0.82)
    - vec2(smokeWind * t * 0.04, t * 0.045);

  // Restrained, wide air-current curl around the pointer (like parting rising incense softly)
  vec2 dm = p - mp;
  float dist2 = dot(dm, dm);
  float eddy = exp(-dist2 * 0.85) * mInteract;
  vec2 breeze = vec2(dm.x, dm.y * 0.65) * eddy * 0.14;

  // A slow warp curls the plumes as they climb.
  vec2 warp = vec2(
    snoise(q * 0.45 + vec2(0.0, t * 0.012)),
    snoise(q * 0.45 + vec2(5.2, 1.3) - vec2(t * 0.01, 0.0))
  );
  vec2 w = q + warp * 0.6 + breeze;
  return 0.5 + 0.36 * snoise(w * 0.8) + 0.14 * snoise(w * 1.9 + 3.0);
}

float field(vec2 uv, vec2 res, float t) {
  float aspect = res.x / res.y;
  float readingMode = smoothstep(0.0, 1.0, u_heroScroll);
  // Attenuate pointer response on reading sections so text remains completely calm
  float mInteract = u_mouseActive * mix(1.0, 0.35, readingMode);
  vec2 mOffset = (u_mouse - 0.5) * mInteract;

  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y) * 2.2 * smokeScale;
  vec2 mp = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y) * 2.2 * smokeScale;

  float d = smokeDensity(p, t, mp, mInteract, mOffset);
  // Light from upper left with restrained pointer glide so plume rims catch soft sheen
  vec2 lightOff = vec2(-0.2 + mOffset.x * 0.16, 0.3 + mOffset.y * 0.12);
  float lit = smokeDensity(p + lightOff, t, mp, mInteract, mOffset);
  float light = clamp(0.75 + (d - lit) * 1.6, 0.35, 1.0);

  // Smoothly lower smoke horizon on reading sections (Hero -> Biography pure vertical calm)
  float effHeight = mix(smokeHeight, min(smokeHeight, 0.48), readingMode);
  float rise = uv.y / max(effHeight, 0.05);
  float body = smoothstep(0.3, 0.85, d - rise * 0.5 + 0.25);
  // The top edge follows the plumes, so it never reads as a straight line.
  body *= 1.0 - smoothstep(0.6, 1.2, rise - (d - 0.5) * 0.9);
  // Peaks stop short of solid ink so the dither shows inside the thickest smoke.
  return clamp(body * light * smokeAmount * 0.9, 0.0, 1.0);
}

vec3 paletteEntry(float idx) {
  if (idx < 0.5) return u_palette[0];
  if (idx < 1.5) return u_palette[1];
  return u_palette[2];
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / u_resolution;
  float tone = clamp(field(uv, u_resolution, u_time), 0.0, 1.0);
  float steps = u_levels - 1.0;
  tone = floor(tone * steps + 0.5) / steps;

  // Authentic dithercn.dev 4x4 Bayer threshold lookup
  vec2 at = (mod(cell, 4.0) + 0.5) / 4.0;
  float threshold = texture2D(u_thresholds, at).r;

  float scaled = tone * (u_paletteSize - 1.0);
  float idx = floor(scaled);
  idx = min(idx + step(threshold, scaled - idx), u_paletteSize - 1.0);
  vec3 col = paletteEntry(idx);
  gl_FragColor = vec4(col, 1.0);
}
`;

// Authentic dithercn.dev SmokeDemo 3-stop palettes: [--dither-paper, toward(ink, 45%), --dither-ink]
const DARK_PALETTE_HEX = ['#060608', '#3e4976', '#859dff'];
const LIGHT_PALETTE_HEX = ['#f7f8fc', '#9ea9f4', '#2e48e9'];

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Exact dithercn.dev/docs/backgrounds/smoke WebGL 4×4 Bayer dithered Smoke
 * with restrained damped pointer interaction and Dark & Light mode adaptation.
 */
export const WebGLSmoke: React.FC<WebGLSmokeProps> = ({
  theme,
  heroScrollRef,
  bodyScrollRef,
  scale = 1,
  height = 0.82,
  wind = 0.2,
  density = 1,
  cell = 3,
  speed = 1,
  stillTime = 12,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const paletteHex = theme === 'dark' ? DARK_PALETTE_HEX : LIGHT_PALETTE_HEX;
    const paletteRgb: RGB[] = paletteHex.map(hexToRgb);

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'default',
      preserveDrawingBuffer: false,
    });

    const reduced = prefersReducedMotion();
    let visible = true;
    let rafId = 0;

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '120px' }
    );
    io.observe(canvas);

    // Fallback 2D renderer if WebGL is unavailable
    if (!gl) {
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return () => io.disconnect();

      let w = 0;
      let h = 0;
      let img: ImageData | null = null;
      const resize2d = () => {
        const rect = canvas.getBoundingClientRect();
        w = Math.max(96, Math.ceil(rect.width / cell));
        h = Math.max(72, Math.ceil(rect.height / cell));
        canvas.width = w;
        canvas.height = h;
        img = ctx.createImageData(w, h);
      };
      resize2d();
      const ro2d = new ResizeObserver(resize2d);
      ro2d.observe(canvas);

      const start = performance.now();
      const render2d = (now: number) => {
        if (img && visible) {
          const t = reduced ? stillTime : stillTime + (now - start) * 0.001 * speed;
          const data = img.data;
          let ptr = 0;
          for (let y = 0; y < h; y++) {
            const ny = 1 - y / h;
            const rise = ny / Math.max(height, 0.05);
            for (let x = 0; x < w; x++) {
              const nx = x / w;
              const plume =
                0.5 +
                0.35 * Math.sin(nx * 6.5 * scale - t * 0.25 + Math.sin(ny * 4.0 - t * 0.18)) +
                0.15 * Math.cos(nx * 14.0 * scale + ny * 3.0 - t * 0.35);
              const tone = Math.max(0, Math.min(1, (plume - rise * 0.6 + 0.25) * density * 0.85));
              const scaled = tone * 2;
              const baseIdx = Math.floor(scaled);
              const frac = scaled - baseIdx;
              const idx = Math.min(2, baseIdx + (frac > bayer4(x, y) ? 1 : 0));
              const col = paletteRgb[idx];
              data[ptr++] = col[0];
              data[ptr++] = col[1];
              data[ptr++] = col[2];
              data[ptr++] = 255;
            }
          }
          ctx.putImageData(img, 0, 0);
        }
        if (!reduced) rafId = requestAnimationFrame(render2d);
      };
      rafId = requestAnimationFrame(render2d);
      return () => {
        cancelAnimationFrame(rafId);
        ro2d.disconnect();
        io.disconnect();
      };
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return () => io.disconnect();

    const program = gl.createProgram();
    if (!program) return () => io.disconnect();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return () => io.disconnect();
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Upload 4x4 Bayer threshold matrix
    const bayerTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, bayerTex);
    const bayerBytes = new Uint8Array(16);
    for (let i = 0; i < 16; i++) {
      bayerBytes[i] = Math.min(255, Math.max(0, Math.round(BAYER_4X4[i] * 255)));
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 4, 4, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bayerBytes);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uHeroScroll = gl.getUniformLocation(program, 'u_heroScroll');
    const uBodyScroll = gl.getUniformLocation(program, 'u_bodyScroll');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uMouseActive = gl.getUniformLocation(program, 'u_mouseActive');
    gl.uniform1i(gl.getUniformLocation(program, 'u_thresholds'), 0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_levels'), 17.0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_paletteSize'), 3.0);

    const flatPalette = new Float32Array(9);
    for (let i = 0; i < 3; i++) {
      flatPalette[i * 3] = paletteRgb[i][0] / 255;
      flatPalette[i * 3 + 1] = paletteRgb[i][1] / 255;
      flatPalette[i * 3 + 2] = paletteRgb[i][2] / 255;
    }
    gl.uniform3fv(gl.getUniformLocation(program, 'u_palette'), flatPalette);

    gl.uniform1f(
      gl.getUniformLocation(program, 'smokeAmount'),
      Math.min(1.5, Math.max(0, theme === 'light' ? density * 0.9 : density))
    );
    gl.uniform1f(gl.getUniformLocation(program, 'smokeHeight'), Math.min(1, Math.max(0, height)));
    gl.uniform1f(gl.getUniformLocation(program, 'smokeScale'), Math.max(0.1, scale));
    gl.uniform1f(gl.getUniformLocation(program, 'smokeWind'), wind);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const deviceCell = Math.max(1, Math.round(cell * dpr));
      const snapped = deviceCell / dpr;
      const cols = Math.max(64, Math.ceil(rect.width / snapped));
      const rows = Math.max(48, Math.ceil(rect.height / snapped));
      canvas.width = cols;
      canvas.height = rows;
      gl.viewport(0, 0, cols, rows);
      gl.uniform2f(uResolution, cols, rows);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Heavily damped pointer state for restrained air-current inertia
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let targetMouseActive = 0.0;
    let smoothMouseX = 0.5;
    let smoothMouseY = 0.5;
    let smoothMouseActive = 0.0;

    const onPointerMove = (e: PointerEvent) => {
      if (reduced || e.pointerType === 'touch') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetMouseX = Math.max(0, Math.min(1, e.clientX / w));
      targetMouseY = Math.max(0, Math.min(1, 1 - e.clientY / h));
      targetMouseActive = 1.0;
    };

    const onPointerLeave = () => {
      targetMouseActive = 0.0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    window.addEventListener('blur', onPointerLeave, { passive: true });

    let elapsed = stillTime;
    let smoothHero = heroScrollRef?.current ?? 0;
    let smoothBody = bodyScrollRef?.current ?? 0;
    let lastDraw = 0;
    const FRAME_MS = 1000 / 30;
    let hasDrawnOnce = false;

    const draw = (now: number) => {
      if ((visible || !hasDrawnOnce) && document.visibilityState === 'visible') {
        if (!hasDrawnOnce || now - lastDraw >= FRAME_MS) {
          const frameDt = hasDrawnOnce ? Math.min(0.1, (now - lastDraw) / 1000) : 0;
          const targetHero = heroScrollRef?.current ?? 0;
          const targetBody = bodyScrollRef?.current ?? 0;
          const ease = Math.min(1, frameDt * 8.0);
          const mouseEase = Math.min(1, frameDt * 2.6);
          const activeEase = Math.min(1, frameDt * 2.0);
          smoothHero += (targetHero - smoothHero) * ease;
          smoothBody += (targetBody - smoothBody) * ease;
          smoothMouseX += (targetMouseX - smoothMouseX) * mouseEase;
          smoothMouseY += (targetMouseY - smoothMouseY) * mouseEase;
          smoothMouseActive += (targetMouseActive - smoothMouseActive) * activeEase;
          if (!reduced && hasDrawnOnce) {
            elapsed += frameDt * speed;
          }
          gl.uniform1f(uTime, elapsed);
          gl.uniform1f(uHeroScroll, smoothHero);
          gl.uniform1f(uBodyScroll, smoothBody);
          gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);
          gl.uniform1f(uMouseActive, smoothMouseActive);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          lastDraw = now;
          hasDrawnOnce = true;
        }
      }

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      ro.disconnect();
      io.disconnect();
      gl.deleteTexture(bayerTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [theme, heroScrollRef, bodyScrollRef, scale, height, wind, density, cell, speed, stillTime]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pixelated absolute inset-0 h-full w-full pointer-events-none"
    />
  );
};
