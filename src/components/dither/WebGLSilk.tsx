import React, { useEffect, useRef } from 'react';
import { BAYER_8X8, bayer8, hexToRgb, prefersReducedMotion, RGB } from '../../lib/dither';

interface WebGLSilkProps {
  theme: 'dark' | 'light';
  /** [0..1] Hero -> Biography progress: gently lowers silk folds vertically with zero horizontal drift */
  heroScrollRef?: React.RefObject<number>;
  /** [0..1] Biography -> Bottom progress: smoothly glides silk folds across body sections */
  bodyScrollRef?: React.RefObject<number>;
  folds?: number;
  angle?: number;
  sheen?: number;
  intensity?: number;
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
uniform vec3 u_palette[4];

uniform float silkFolds;
uniform float silkAngle;
uniform float silkSheen;
uniform float silkIntensity;

// Ashima 2D Simplex Noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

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
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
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

float silkHeight(vec2 p, float t, vec2 mp, float mInteract) {
  float bend = 0.55 * sin(p.x * 0.9 + t * 0.09)
    + 0.3 * sin(p.x * 1.7 - p.y * 0.4 + t * 0.06 + 1.3)
    + 0.35 * snoise(p * 0.35 + vec2(t * 0.015, 0.0));
  float across = (p.y + bend) * silkFolds * 0.9;
  across += 0.6 * sin(across * 0.5 + p.x * 0.3 + t * 0.04);
  float base = sin(across + 0.4 * sin(p.x * 0.7 - t * 0.05));

  // Restrained, wide silk indentation under cursor that gently tilts local normals
  vec2 dm = p - mp;
  float ripple = exp(-dot(dm, dm) * 0.65) * mInteract * 0.95;
  return base + ripple;
}

float field(vec2 uv, vec2 res, float t) {
  float aspect = res.x / res.y;
  float readingMode = smoothstep(0.0, 1.0, u_heroScroll);
  // Attenuate pointer response smoothly on reading sections so text remains serene
  float mInteract = u_mouseActive * mix(1.0, 0.35, readingMode);
  vec2 mOffset = (u_mouse - 0.5) * mInteract;

  // Hero -> Biography: gentle vertical parallax only (no horizontal shift).
  // Biography -> Honors: gentle leftward horizontal glide for continuous flow.
  // Plus a whisper of restrained pointer parallax (~1.5% viewport depth).
  vec2 c = vec2(
    (uv.x - 0.5) * aspect + u_bodyScroll * 0.42 - mOffset.x * 0.04,
    (uv.y - 0.5) + u_heroScroll * 0.24 - mOffset.y * 0.03
  ) * 3.2;

  vec2 mc = vec2(
    (u_mouse.x - 0.5) * aspect + u_bodyScroll * 0.42 - mOffset.x * 0.04,
    (u_mouse.y - 0.5) + u_heroScroll * 0.24 - mOffset.y * 0.03
  ) * 3.2;

  float a = radians(silkAngle - 90.0);
  mat2 rot = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 p = rot * c;
  vec2 mp = rot * mc;

  float e = 3.2 / res.y;
  float h = silkHeight(p, t, mp, mInteract);
  float hx = silkHeight(p + vec2(e, 0.0), t, mp, mInteract);
  float hy = silkHeight(p + vec2(0.0, e), t, mp, mInteract);
  vec2 grad = vec2(hx - h, hy - h) / e / max(silkFolds, 0.5);
  vec3 n = normalize(vec3(-grad * 1.4, 1.0));

  // Subtle studio key-light glide following cursor so sheen breathes naturally across folds
  vec3 light = normalize(vec3(-0.45 + mOffset.x * 0.34, 0.65 + mOffset.y * 0.24, 0.6));
  float diffuse = 0.5 + 0.5 * dot(n, light);
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  float shine = pow(max(dot(n, halfway), 0.0), mix(6.0, 48.0, silkSheen));

  float pool = smoothstep(-0.6, 0.9, snoise(c * 0.3 + vec2(t * 0.012, 0.4)) * 0.6 + 0.3 * c.y);
  float tone = pow(smoothstep(0.25, 1.0, diffuse), 2.0) * 0.72 + shine * mix(0.45, 0.85, silkSheen);
  return clamp(tone * mix(0.55, 1.0, pool), 0.0, 1.0) * silkIntensity;
}

vec3 paletteEntry(float idx) {
  if (idx < 0.5) return u_palette[0];
  if (idx < 1.5) return u_palette[1];
  if (idx < 2.5) return u_palette[2];
  return u_palette[3];
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / u_resolution;
  float tone = clamp(field(uv, u_resolution, u_time), 0.0, 1.0);
  float steps = u_levels - 1.0;
  tone = floor(tone * steps + 0.5) / steps;

  vec2 at = (mod(cell, 8.0) + 0.5) / 8.0;
  float threshold = texture2D(u_thresholds, at).r;

  float scaled = tone * (u_paletteSize - 1.0);
  float idx = floor(scaled);
  idx = min(idx + step(threshold, scaled - idx), u_paletteSize - 1.0);
  vec3 col = paletteEntry(idx);
  gl_FragColor = vec4(col, 1.0);
}
`;

// Authentic dithercn.dev 4-stop Silk palettes (paper -> 30% -> 65% -> ink)
const DARK_PALETTE_HEX = ['#060608', '#29304f', '#5869b3', '#859dff'];
const LIGHT_PALETTE_HEX = ['#f7f8fc', '#cdd5f8', '#7d90ef', '#2e48e9'];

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
 * Exact dithercn.dev/docs/backgrounds/silk WebGL 8×8 Bayer dithered Silk
 * with full Dark & Light mode palette adaptation.
 */
export const WebGLSilk: React.FC<WebGLSilkProps> = ({
  theme,
  heroScrollRef,
  bodyScrollRef,
  folds = 6,
  angle = 110,
  sheen = 0.6,
  intensity = 1.0,
  cell = 3,
  speed = 1,
  stillTime = 7,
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
          const rad = ((angle - 90) * Math.PI) / 180;
          const ca = Math.cos(rad);
          const sa = Math.sin(rad);
          const aspect = w / Math.max(1, h);
          for (let y = 0; y < h; y++) {
            const ny = 1 - y / h;
            for (let x = 0; x < w; x++) {
              const nx = x / w;
              const cx = (nx - 0.5) * aspect * 3.2;
              const cy = (ny - 0.5) * 3.2;
              const px = ca * cx + sa * cy;
              const py = -sa * cx + ca * cy;
              const bend = 0.55 * Math.sin(px * 0.9 + t * 0.09) + 0.3 * Math.sin(px * 1.7 - py * 0.4 + t * 0.06 + 1.3);
              const wave = 0.5 + 0.5 * Math.sin((py + bend) * folds * 0.9);
              const tone = Math.max(0, Math.min(1, Math.pow(wave, 1.6) * (theme === 'light' ? intensity * 0.85 : intensity)));
              const scaled = tone * 3;
              const baseIdx = Math.floor(scaled);
              const frac = scaled - baseIdx;
              const idx = Math.min(3, baseIdx + (frac > bayer8(x, y) ? 1 : 0));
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

    const bayerTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, bayerTex);
    const bayerBytes = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      bayerBytes[i] = Math.min(255, Math.max(0, Math.round(BAYER_8X8[i] * 255)));
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 8, 8, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bayerBytes);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uHeroScroll = gl.getUniformLocation(program, 'u_heroScroll');
    const uBodyScroll = gl.getUniformLocation(program, 'u_bodyScroll');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uMouseActive = gl.getUniformLocation(program, 'u_mouseActive');
    gl.uniform1i(gl.getUniformLocation(program, 'u_thresholds'), 0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_levels'), 65.0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_paletteSize'), 4.0);

    const flatPalette = new Float32Array(12);
    for (let i = 0; i < 4; i++) {
      flatPalette[i * 3] = paletteRgb[i][0] / 255;
      flatPalette[i * 3 + 1] = paletteRgb[i][1] / 255;
      flatPalette[i * 3 + 2] = paletteRgb[i][2] / 255;
    }
    gl.uniform3fv(gl.getUniformLocation(program, 'u_palette'), flatPalette);

    gl.uniform1f(gl.getUniformLocation(program, 'silkFolds'), folds);
    gl.uniform1f(gl.getUniformLocation(program, 'silkAngle'), angle);
    gl.uniform1f(gl.getUniformLocation(program, 'silkSheen'), sheen);
    gl.uniform1f(
      gl.getUniformLocation(program, 'silkIntensity'),
      theme === 'light' ? intensity * 0.86 : intensity
    );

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

    // Heavily damped pointer state for restrained, heavy-silk inertia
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
  }, [theme, heroScrollRef, bodyScrollRef, folds, angle, sheen, intensity, cell, speed, stillTime]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pixelated absolute inset-0 h-full w-full pointer-events-none"
    />
  );
};
