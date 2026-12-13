(() => {
  "use strict";
  const win = window;
  const cellFor = (width, dpr) => Math.min(960, Math.max(320, 16 * Math.ceil((width * dpr) / 16)));
  const loadImage = (url) =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
  const VERTEX = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
  const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uCy;
uniform float uSh;
uniform float uCw;
uniform float uGap;
uniform float uFlat;
uniform float uOff;
uniform float uN;
uniform vec2 uGrid;
uniform sampler2D uTex;
const float STRETCH = 2.2;
const float FLARE = 0.55;
const float BLUR = 0.22;
vec4 card(float s, float v){
  float pitch = uCw + uGap;
  float p = s - uOff;
  float idx = floor(p / pitch);
  float local = p - idx * pitch;
  if (local > uCw || v < 0. || v > 1.) return vec4(0.);
  float i = mod(idx, uN);
  float col = mod(i, uGrid.x), row = floor(i / uGrid.x);
  vec2 uv = vec2((col + local / uCw) / uGrid.x, (row + v) / uGrid.y);
  return vec4(texture2D(uTex, uv).rgb, 1.);
}
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float hw = uRes.x * .5;
  float dx = fc.x - hw;
  float side = sign(dx);
  float wd = max(hw - uFlat, 1.);
  float e = max(abs(dx) - uFlat, 0.);
  float t = clamp(e / wd, 0., 1.);
  float sa = sqrt(STRETCH);
  float s = hw + side * (min(abs(dx), uFlat) + wd / sa * atan(sa * e / wd));
  float sy = 1. + FLARE * t * t;
  float v = (fc.y - uCy) / (uSh * sy) + .5;
  vec4 acc;
  if (t <= 0.) {
    acc = card(s, v);
  } else {
    float bl = BLUR * uCw * pow(t, 1.4);
    acc = vec4(0.);
    float wsum = 0.;
    for (int k = -4; k <= 4; k++){
      float fk = float(k);
      float w = 1. - abs(fk) / 5.;
      acc += card(s + fk * bl * .25, v) * w;
      wsum += w;
    }
    acc /= wsum;
    float f = .002 + .07 * t;
    acc *= smoothstep(0., f, v) * smoothstep(1., 1. - f, v);
  }
  float a = acc.a * (1. - smoothstep(.45, 1., t));
  gl_FragColor = vec4(acc.rgb * a, a);
}`;

  const makeShader = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || "shader");
    }
    return shader;
  };

  const makeAtlas = async (baseUrl, bases, cell, gl) => {
    const sourceWidth = cell <= 640 ? 640 : 960;
    const images = await Promise.all(
      bases.map((base) => loadImage(new URL(`${base}-${sourceWidth}.webp`, baseUrl).href)),
    );
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    const cols = Math.max(1, Math.min(4, Math.floor(maxTexture / cell)));
    const rows = Math.ceil(images.length / cols);
    const cellHeight = Math.round(0.75 * cell);
    const canvas = document.createElement("canvas");
    canvas.width = cols * cell;
    canvas.height = rows * cellHeight;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    images.forEach((image, index) => {
      const scale = Math.max(cell / image.naturalWidth, cellHeight / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      const x = (index % cols) * cell;
      const y = Math.floor(index / cols) * cellHeight;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, cell, cellHeight);
      ctx.clip();
      ctx.drawImage(image, x + (cell - width) / 2, y + (cellHeight - height) / 2, width, height);
      ctx.restore();
    });
    return { canvas, cols, rows, cell };
  };

  const createStripGL = async (canvas, bases, tileW, onChange, baseUrl) => {
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return null;
    const program = gl.createProgram();
    gl.attachShader(program, makeShader(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, makeShader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniforms = {
      res: gl.getUniformLocation(program, "uRes"),
      cy: gl.getUniformLocation(program, "uCy"),
      sh: gl.getUniformLocation(program, "uSh"),
      cw: gl.getUniformLocation(program, "uCw"),
      gap: gl.getUniformLocation(program, "uGap"),
      flat: gl.getUniformLocation(program, "uFlat"),
      off: gl.getUniformLocation(program, "uOff"),
      n: gl.getUniformLocation(program, "uN"),
      grid: gl.getUniformLocation(program, "uGrid"),
    };
    gl.uniform1f(uniforms.n, bases.length);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let destroyed = false;
    let loadedCell = 0;
    let queuedCell = 0;
    let loading = false;
    let dpr = Math.min(win.devicePixelRatio || 1, 2);
    const upload = (atlas) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, atlas.canvas);
      gl.uniform2f(uniforms.grid, atlas.cols, atlas.rows);
      loadedCell = atlas.cell;
      if (!destroyed && onChange) onChange();
    };
    const refresh = (target) => {
      queuedCell = target;
      if (destroyed || loading) return;
      if (loadedCell && target <= 1.15 * loadedCell && target >= 0.75 * loadedCell) return;
      loading = true;
      const requested = target;
      makeAtlas(baseUrl, bases, target, gl)
        .then((atlas) => {
          if (!destroyed) upload(atlas);
        })
        .catch(() => {
          if (queuedCell === requested) queuedCell = 0;
        })
        .finally(() => {
          loading = false;
          if (!destroyed && queuedCell && queuedCell !== loadedCell) refresh(queuedCell);
        });
    };
    const initial = await makeAtlas(baseUrl, bases, cellFor(tileW, dpr), gl);
    upload(initial);
    return {
      resize(cssWidth, cssHeight, width, height, gap, sideCount) {
        dpr = Math.min(win.devicePixelRatio || 1, 2);
        refresh(cellFor(width, dpr));
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniforms.res, canvas.width, canvas.height);
        gl.uniform1f(uniforms.cy, canvas.height / 2);
        gl.uniform1f(uniforms.sh, height * dpr);
        gl.uniform1f(uniforms.cw, width * dpr);
        gl.uniform1f(uniforms.gap, gap * dpr);
        gl.uniform1f(
          uniforms.flat,
          ((sideCount / 2) * width + Math.ceil(sideCount / 2) * gap) * dpr,
        );
      },
      render(offset) {
        if (destroyed) return;
        gl.uniform1f(uniforms.off, offset * dpr);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      destroy() {
        destroyed = true;
        gl.deleteTexture(texture);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      },
    };
  };

  win.__atlasCreateStripGL = createStripGL;
})();
