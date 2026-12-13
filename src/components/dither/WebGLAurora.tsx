import React, { useEffect, useRef } from 'react';
import { BAYER_8X8, bayer8, hexToRgb, prefersReducedMotion, RGB } from '../../lib/dither';

interface WebGLAuroraProps {
  theme: 'dark' | 'light';
  /** [0..1] Hero -> Biography progress: descends aurora vertically with zero horizontal drift */
  heroScrollRef?: React.RefObject<number>;
  /** [0..1] Biography -> Bottom progress: glides aurora leftward across body sections */
  bodyScrollRef?: React.RefObject<number>;
  curtains?: number;
  height?: number;
  spread?: number;
  sway?: number;
  turbulence?: number;
  rays?: number;
  length?: number;
  glow?: number;
  intensity?: number;
  shimmer?: number;
  cell?: number;
  speed?: number;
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
uniform float u_levels;
uniform float u_paletteSize;
uniform sampler2D u_thresholds;
uniform vec3 u_palette[5];

uniform float auroraCurtains;
uniform float auroraHeight;
uniform float auroraSpread;
uniform float auroraSway;
uniform float auroraTurbulence;
uniform float auroraRays;
uniform float auroraLength;
uniform float auroraGlow;
uniform float auroraIntensity;
uniform float auroraShimmer;
uniform float auroraScale;
uniform float auroraTilt;
uniform float auroraDrift;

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

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * (0.5 + 0.5 * snoise(p));
    p *= 2.02;
    amp *= 0.5;
  }
  return value;
}

float field(vec2 uv, vec2 res, float t) {
  float aspect = res.x / res.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float c = cos(auroraTilt);
  float s = sin(auroraTilt);
  p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) + vec2(0.0, 0.5);
  // Hero -> Biography: ZERO horizontal shift (u_bodyScroll == 0).
  // Biography -> Publications -> Experience -> Education -> Honors: smooth leftward glide.
  float x = p.x * auroraScale + t * auroraDrift * 0.04 + u_bodyScroll * 1.15;
  float decayBase = mix(15.0, 2.2, auroraLength);
  float light = 0.0;

  // Hero -> Biography: smooth pure downward descent to bottom horizon
  float readingMode = smoothstep(0.0, 1.0, u_heroScroll);
  float baseHeight = mix(auroraHeight, 0.03, readingMode);
  float spreadScale = mix(1.0, 0.52, readingMode);

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi >= auroraCurtains) {
      break;
    }
    float depth = fi / max(auroraCurtains - 1.0, 1.0);
    float edge = baseHeight + fi * auroraSpread * spreadScale
      + auroraSway * 0.11 * mix(1.0, 0.55, readingMode) * snoise(vec2(x * 0.55 + fi * 3.1, t * 0.035 + fi * 1.7 + u_bodyScroll * 0.65))
      + auroraTurbulence * 0.05 * mix(1.0, 0.55, readingMode) * snoise(vec2(x * 2.1 - fi * 1.3, t * 0.07 + fi));
    float above = p.y - edge;
    float curtain = above > 0.0
      ? exp(-above * decayBase * (1.0 + fi * 0.4))
      : exp(above * 48.0);
    float bend = snoise(vec2(x * 0.8, t * 0.03 + fi)) * (0.25 + 0.35 * auroraSway);
    float rx = (x + bend) * auroraRays;
    float rays = mix(0.2, 1.0, smoothstep(0.25, 0.75, fbm(vec2(rx + fi * 9.0, t * 0.045 + fi))));
    rays *= 0.75 + 0.25 * snoise(vec2(rx * 3.2, fi * 4.0 + t * 0.02));
    float patchMask = mix(0.3, 1.0, smoothstep(0.25, 0.7, fbm(vec2(x * 0.45 + fi * 5.0, t * 0.02 + fi * 2.0))));
    float rim = exp(-abs(above) * 34.0) * auroraGlow;
    float haze = above > 0.0 ? exp(-above * 5.0) * 0.09 : exp(above * 14.0) * 0.05;
    light += (curtain * rays + rim * (0.5 + 0.5 * rays) + haze) * patchMask * mix(1.0, 0.5, depth);
  }

  float ripple = 0.5 + 0.5 * sin(t * 0.8 + p.x * 4.0 + 2.0 * snoise(vec2(p.x * 2.5, t * 0.15)));
  float tone = (1.0 - exp(-light * 1.25)) * auroraIntensity * (1.0 - auroraShimmer * 0.45 * ripple);
  return tone;
}

vec3 paletteEntry(float idx) {
  if (idx < 0.5) return u_palette[0];
  if (idx < 1.5) return u_palette[1];
  if (idx < 2.5) return u_palette[2];
  if (idx < 3.5) return u_palette[3];
  return u_palette[4];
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

// Authentic dithercn.dev 5-stop Aurora palettes (paper -> faint -> mid -> ink -> peak)
const DARK_PALETTE_HEX = ['#060608', '#222844', '#5262aa', '#859dff', '#c2ceff'];
const LIGHT_PALETTE_HEX = ['#f7f8fc', '#d5dcfb', '#879af3', '#2e48e9', '#192678'];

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
 * Exact dithercn.dev/docs/backgrounds/aurora WebGL 8×8 Bayer dithered Aurora
 * with full Dark & Light mode palette adaptation.
 */
export const WebGLAurora: React.FC<WebGLAuroraProps> = ({
  theme,
  heroScrollRef,
  bodyScrollRef,
  curtains = 3,
  height = 0.34,
  spread = 0.11,
  sway = 1.05,
  turbulence = 0.6,
  rays = 8,
  length = 0.5,
  glow = 0.92,
  intensity = 0.95,
  shimmer = 0.2,
  cell = 3,
  speed = 1,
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
          const t = reduced ? 0 : (now - start) * 0.0005 * speed;
          const data = img.data;
          let ptr = 0;
          for (let y = 0; y < h; y++) {
            const ny = 1 - y / h;
            for (let x = 0; x < w; x++) {
              const nx = x / w;
              const edge =
                height +
                0.08 * Math.sin(nx * 5.0 + t) +
                0.03 * Math.cos(nx * 13.0 - t * 1.4);
              const above = ny - edge;
              const curtain = above > 0 ? Math.exp(-above * 5.2) : Math.exp(above * 34.0);
              const ray = 0.55 + 0.45 * Math.sin(nx * 44.0 + Math.sin(t + nx * 8.0) * 1.4);
              const tone = Math.max(0, Math.min(1, curtain * ray * intensity));
              const scaled = tone * 4;
              const baseIdx = Math.floor(scaled);
              const frac = scaled - baseIdx;
              const idx = Math.min(4, baseIdx + (frac > bayer8(x, y) ? 1 : 0));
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
    gl.uniform1i(gl.getUniformLocation(program, 'u_thresholds'), 0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_levels'), 65.0);
    gl.uniform1f(gl.getUniformLocation(program, 'u_paletteSize'), 5.0);

    const flatPalette = new Float32Array(15);
    for (let i = 0; i < 5; i++) {
      flatPalette[i * 3] = paletteRgb[i][0] / 255;
      flatPalette[i * 3 + 1] = paletteRgb[i][1] / 255;
      flatPalette[i * 3 + 2] = paletteRgb[i][2] / 255;
    }
    gl.uniform3fv(gl.getUniformLocation(program, 'u_palette'), flatPalette);

    gl.uniform1f(gl.getUniformLocation(program, 'auroraCurtains'), curtains);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraHeight'), height);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraSpread'), spread);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraSway'), sway);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraTurbulence'), turbulence);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraRays'), rays);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraLength'), length);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraGlow'), glow);
    gl.uniform1f(
      gl.getUniformLocation(program, 'auroraIntensity'),
      theme === 'light' ? intensity * 0.88 : intensity
    );
    gl.uniform1f(gl.getUniformLocation(program, 'auroraShimmer'), shimmer);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraScale'), 1.0);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraTilt'), -0.06);
    gl.uniform1f(gl.getUniformLocation(program, 'auroraDrift'), 0.25);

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

    let elapsed = 8.0;
    let smoothHero = heroScrollRef?.current ?? 0;
    let smoothBody = bodyScrollRef?.current ?? 0;
    let lastNow = performance.now();
    let lastDraw = 0;
    const FRAME_MS = 1000 / 30;
    let hasDrawnOnce = false;

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;

      if ((visible || !hasDrawnOnce) && document.visibilityState === 'visible') {
        if (!hasDrawnOnce || now - lastDraw >= FRAME_MS) {
          const targetHero = heroScrollRef?.current ?? 0;
          const targetBody = bodyScrollRef?.current ?? 0;
          const ease = Math.min(1, dt * 8.0);
          smoothHero += (targetHero - smoothHero) * ease;
          smoothBody += (targetBody - smoothBody) * ease;
          if (!reduced && hasDrawnOnce) {
            elapsed += dt * speed;
          }
          gl.uniform1f(uTime, elapsed);
          gl.uniform1f(uHeroScroll, smoothHero);
          gl.uniform1f(uBodyScroll, smoothBody);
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
      ro.disconnect();
      io.disconnect();
      gl.deleteTexture(bayerTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [theme, heroScrollRef, bodyScrollRef, curtains, height, spread, sway, turbulence, rays, length, glow, intensity, shimmer, cell, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pixelated absolute inset-0 h-full w-full pointer-events-none"
    />
  );
};
