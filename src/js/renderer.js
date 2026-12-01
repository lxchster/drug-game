// Minimal WebGL2 renderer: scenes drawn in a coarse pass and then in full, perception
// effects with a ping-pong feedback buffer, background shader compiling and GPU timing.
window.Renderer = class {
  constructor(canvas) {
    this.canvas = canvas;
    // opaque, with no depth buffer: less for the graphics card to keep and blend
    const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;
    this.vao = gl.createVertexArray();
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.queries = [];
    this.gpuTime = 0;           // milliseconds of graphics work per frame, smoothed
    this.pending = {};
    this.spares = {};           // targets used only now and then
    this.progs = {};
    this.scale = 0.6;           // scene resolution scale, adapts to the graphics time
    // ceilings in pixels, so a large screen cannot overload the graphics card
    this.screenPixels = 2.1e6;
    this.scenePixels = 0.9e6;
    this.blank = this.target(1, 1);
    this.flip = 0;
    this.w = this.h = 0;
    // what is compiled before play begins, quickest first (see compile)
    this.essential = ['mix', 'post', 'hands', 'vision', 'scene', 'forest'];
    this.compiled = false;
  }

  // Compile these side by side and wait for them, in order. Waiting holds the window
  // still, but a shader is only saved for the next launch if it was waited for.
  compile(names = this.essential) {
    names.forEach(name => this.prepare(name));
    names.forEach(name => this.scene(name));
    this.compiled = true;
  }

  begin(fragSrc) {
    const gl = this.gl;
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram();
    const vs = shader(gl.VERTEX_SHADER, SHADERS.vert), fs = shader(gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    return { p, vs, fs };
  }

  finish({ p, vs, fs }) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      for (const s of [vs, fs]) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      throw new Error('Link: ' + gl.getProgramInfoLog(p));
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    const uniforms = [];
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      uniforms.push({ name: info.name, loc: gl.getUniformLocation(p, info.name), type: info.type });
    }
    return { p, uniforms };
  }

  program(fragSrc) { return this.finish(this.begin(fragSrc)); }

  // start compiling in the background so arriving somewhere does not stall
  prepare(name) {
    if (this.progs[name] || this.pending[name] || !SHADERS[name]) return;
    this.pending[name] = this.begin(SHADERS[name]);
  }

  // whether a shader can be used without waiting for it
  ready(name) {
    if (this.progs[name]) return true;
    this.prepare(name);
    const p = this.pending[name];
    return !this.parallel || !p || this.gl.getProgramParameter(p.p, this.parallel.COMPLETION_STATUS_KHR);
  }

  scene(name) {
    if (!this.progs[name]) {
      this.prepare(name);
      this.progs[name] = this.finish(this.pending[name]);
      delete this.pending[name];
    }
    return this.progs[name];
  }

  target(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }

  free(t) {
    if (!t) return;
    this.gl.deleteTexture(t.tex);
    this.gl.deleteFramebuffer(t.fbo);
  }

  // targets that are only needed now and then are made when first used
  spare(key, w = this.sceneT.w, h = this.sceneT.h) {
    const t = this.spares[key];
    if (t && t.w === w && t.h === h) return t;
    this.free(t);
    return this.spares[key] = this.target(w, h);
  }

  resize() {
    const area = Math.max(1, this.canvas.clientWidth * this.canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(this.screenPixels / area));
    const w = Math.max(2, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(this.canvas.clientHeight * dpr));
    const scale = Math.min(this.scale, Math.sqrt(this.scenePixels / (w * h)));
    const sw = Math.max(2, Math.round(w * scale));
    const sh = Math.max(2, Math.round(h * scale));
    if (w !== this.w || h !== this.h) {
      this.w = this.canvas.width = w;
      this.h = this.canvas.height = h;
      if (this.post) this.post.forEach(t => this.free(t));
      this.post = [this.target(w, h), this.target(w, h)];
    }
    if (!this.sceneT || this.sceneT.w !== sw || this.sceneT.h !== sh) {
      this.free(this.sceneT);
      this.sceneT = this.target(sw, sh);
      Object.values(this.spares).forEach(t => this.free(t));
      this.spares = {};
      this.fromDrawn = false;
    }
  }

  setUniforms(prog, values) {
    const gl = this.gl;
    for (const u of prog.uniforms) {
      const v = values[u.name];
      if (v === undefined) continue;
      if (u.type === gl.FLOAT) gl.uniform1f(u.loc, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
      else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.loc, false, v);
      else gl.uniform1i(u.loc, v);
    }
  }

  // res: the picture size the shader should believe in, if not the size of the target
  pass(prog, dest, values, textures, res) {
    const gl = this.gl;
    const w = dest ? dest.w : this.w, h = dest ? dest.h : this.h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.fbo : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.p);
    textures.forEach(([name, tex], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      values[name] = i;
    });
    values.uRes = res || [w, h];
    this.setUniforms(prog, values);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // a place: first how far each block of pixels can jump, then the picture
  drawScene(name, dest, values, key = 'coarse') {
    const prog = this.scene(name);
    // a few places have shapes too irregular to jump ahead through
    if (name.startsWith('r:') && REALMS[name.slice(2)].coarse === false) return this.pass(prog, dest, { ...values, uPass: 0 }, [['uStart', this.blank.tex]]);
    const rough = this.spare(key, Math.ceil(dest.w / 4), Math.ceil(dest.h / 4));
    this.pass(prog, rough, { ...values, uPass: 1 }, [['uStart', this.blank.tex]], [dest.w / 4, dest.h / 4]);
    this.pass(prog, dest, { ...values, uPass: 2 }, [['uStart', rough.tex]]);
  }

  // graphics time is read back a few frames late, without ever waiting for it
  startClock() {
    const gl = this.gl, t = this.timer;
    if (!t) return null;
    while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.queries.shift();
      if (!gl.getParameter(t.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        this.gpuTime = this.gpuTime ? this.gpuTime + (ms - this.gpuTime) * 0.08 : ms;
      }
      gl.deleteQuery(q);
    }
    if (this.queries.length > 4) return null;
    const q = gl.createQuery();
    gl.beginQuery(t.TIME_ELAPSED_EXT, q);
    return q;
  }

  // false: a shader is still being prepared, so the last picture stays up
  render(values) {
    const name = values.scene || 'scene', b = values.blend;
    if (!this.compiled || !this.ready(name) || (b && !this.ready(b.values.scene))) return false;
    this.resize();
    const clock = this.startClock();
    const gl = this.gl;
    const out = this.post[this.flip], prev = this.post[1 - this.flip];
    this.drawScene(name, this.sceneT, values);
    // misses are discarded, so the hand simply overlays the room
    if (values.uHeld > 0.5) this.pass(this.scene('hands'), this.sceneT, { ...values }, []);
    let picture = this.sceneT;
    // between two places: draw the one being left too, and let it give way
    if (b) {
      // the place being left only needs redrawing every other frame
      this.odd = !this.odd;
      const from = this.spare('from');
      if (this.odd || !this.fromDrawn) this.drawScene(b.values.scene, from, b.values, 'coarseFrom');
      this.fromDrawn = true;
      const mixed = this.spare('mix');
      this.pass(this.scene('mix'), mixed, { ...values, uMix: b.p, uRaw: b.raw, uStyle: b.style }, [['uFrom', from.tex], ['uScene', picture.tex]]);
      picture = mixed;
    }
    if (!b) this.fromDrawn = false;
    // visions are laid over the finished room, one at a time
    (values.visions || []).slice(0, 2).forEach((v, i) => {
      const seen = this.spare('vision' + i);
      this.pass(this.scene('vision'), seen, { ...values, uVision: v.id, uWeight: v.w, uK: v.k }, [['uScene', picture.tex]]);
      picture = seen;
    });
    this.pass(this.scene('post'), out, { ...values }, [['uScene', picture.tex], ['uPrev', prev.tex]]);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, out.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.flip = 1 - this.flip;
    if (clock) { gl.endQuery(this.timer.TIME_ELAPSED_EXT); this.queries.push(clock); }
    return true;
  }
};
