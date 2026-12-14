export class PortfolioEngine {
  constructor(props) {
    this.props = props;
    var self = this;
    var scope = props.root || document;
    if (scope.dataset && scope.dataset.ref) self['_' + scope.dataset.ref] = scope;
    scope.querySelectorAll('[data-ref]').forEach(function (el) { self['_' + el.dataset.ref] = el; });
  }

  componentDidMount() {
    var s = this;
    this.mountTimer = setTimeout(function () { s.start(); }, 30);
  }

  componentWillUnmount() {
    this.dead = true;
    if (this.mountTimer) clearTimeout(this.mountTimer);
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.roleTimer) clearInterval(this.roleTimer);
    if (this.win) {
      this.win.removeEventListener('pointermove', this.onMove);
      this.win.removeEventListener('pointerdown', this.onMove);
      this.win.removeEventListener('resize', this.onResize);
      if (this.onRevResize) this.win.removeEventListener('resize', this.onRevResize);
    }
  }

  rgb01() {
    var h = (this.props.accent ?? '#9ED4F5').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  start() {
    var self = this, root = this._root;
    if (!root || this.dead) return;
    var win = root.ownerDocument.defaultView || window;
    this.win = win;
    this.reduce = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.onResize = function () { self.setStage(); };
    this.setStage();
    win.addEventListener('resize', this.onResize);
    root.classList.add('js');
    setTimeout(function () { root.classList.add('intro'); }, 150);

    this.reveals = Array.prototype.slice.call(root.querySelectorAll('.reveal'));
    this.words = this._man ? Array.prototype.slice.call(this._man.querySelectorAll('.w')) : [];
    this.lit = -1;
    this.scenes = Array.prototype.slice.call(root.querySelectorAll('[data-scene]'));
    this.sceneNames = this.props.sceneNames || ['Prologue', 'The Craft', 'Selected Work', 'The Reel', 'Fin'];
    this.mx = 0.5; this.my = 0.5; this.tmx = 0.5; this.tmy = 0.5;
    this.trail = []; for (var i = 0; i < 10; i++) this.trail.push([0, 0, 0]);
    this.ti = 0; this.lastP = null;
    this.scene = 0; this.frame = 0;

    this.gl = this.initGL();
    this.initReveal();

    this.onMove = function (e) { self.pointer(e); };
    win.addEventListener('pointermove', this.onMove, { passive: true });
    win.addEventListener('pointerdown', this.onMove, { passive: true });

    var roles = this.props.roles || ['Full-Stack Developer'], ri = 0;
    this.roleTimer = setInterval(function () { ri = (ri + 1) % roles.length; self.scramble(roles[ri]); }, 3200);

    this.t0 = performance.now();
    var loop = function (t) { if (self.dead) return; self.tick(t); self.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  setStage() {
    var ih = this.win.innerHeight || 900;
    this.stageH = ih > 1500 ? 900 : Math.max(560, ih);
    this._root.style.setProperty('--stage', this.stageH + 'px');
    // hero fills the screen *below* the sticky nav
    var hd = this._root.querySelector('header');
    if (hd) this._root.style.setProperty('--nav', hd.offsetHeight + 'px');
  }

  initGL() {
    var cv = this._cv;
    if (!cv) return null;
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = [
      'precision highp float;',
      'uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScene;uniform vec3 uAccent;uniform vec3 uWarm;uniform vec3 uTrail[10];uniform float uDim;uniform float uInt;',
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}',
      'vec3 hiCol(float s){vec3 a=uAccent;vec3 b=vec3(.25,1.,.55);vec3 c=vec3(.15,.9,.6);vec3 d=vec3(.55,1.,.4);vec3 e=uAccent*1.15;',
      ' return s<1.?mix(a,b,s):s<2.?mix(b,c,s-1.):s<3.?mix(c,d,s-2.):mix(d,e,clamp(s-3.,0.,1.));}',
      'void main(){',
      ' vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;float t=uTime;vec2 asp=vec2(uRes.x/uRes.y,1.);',
      ' vec2 p=uv;',
      ' for(int i=0;i<10;i++){vec3 tr=uTrail[i];vec2 tp=(tr.xy-.5)*asp;vec2 d=p-tp;float l=length(d)+.001;',
      '  p+=d/l*tr.z*.05*exp(-l*5.)*sin(l*26.-t*6.);p-=d*tr.z*.35*exp(-l*l*24.);}',
      ' vec2 m=(uMouse-.5)*asp;p+=(m-p)*.05*exp(-length(p-m)*2.5);',
      ' float tw=smoothstep(1.35,2.1,uScene)*(1.-smoothstep(2.55,3.3,uScene));',
      ' vec2 pol=vec2(atan(p.y,p.x)/3.14159*2.,.35/(length(p)+.06)+t*.22);',
      ' vec2 q0=mix(p*1.35+vec2(0.,uScene*.6),pol,tw);',
      ' vec2 q=vec2(fbm(q0+t*.045),fbm(q0+vec2(5.2,1.3)-t*.035));',
      ' vec2 r=vec2(fbm(q0+3.6*q+vec2(1.7,9.2)+t*.07),fbm(q0+3.6*q+vec2(8.3,2.8)+t*.055));',
      ' float f=fbm(q0+3.2*r);',
      ' float bands=pow(.5+.5*sin(f*15.+t*.7+length(q)*6.),20.);',
      ' float side=clamp(gl_FragCoord.x/uRes.x,0.,1.);',
      ' vec3 gold=vec3(.839,.886,.290);',
      ' vec3 sweep=side<.5?mix(uWarm,gold,side*2.):mix(gold,uAccent,(side-.5)*2.);',
      ' vec3 hi0=hiCol(uScene);',
      ' vec3 hi=sweep*max(hi0.r,max(hi0.g,hi0.b));',
      ' vec3 col=sweep*.16;',
      ' col=mix(col,sweep*.34,smoothstep(.2,.82,f));',
      ' col=mix(col,hi*.62,smoothstep(.4,.9,f*length(r)*1.55));',
      ' col+=hi*bands*.9;',
      ' col+=tw*hi*.25*pow(.5+.5*sin(pol.y*18.),30.)*smoothstep(.0,.6,length(p));',
      ' float orb=smoothstep(3.25,4.,uScene);float d0=length(uv-vec2(0.,.02));',
      ' col+=hi*orb*(.03/(d0+.025))*(.85+.15*sin(t*2.));',
      ' col*=uInt*mix(1.,.38,uDim);',
      ' col*=1.-.28*smoothstep(.8,1.65,length(uv*vec2(.72,1.)));',
      ' col+=(hash(gl_FragCoord.xy+fract(t*7.)*91.)-.5)*.045;',
      ' gl_FragColor=vec4(max(col,0.),1.);}'
    ].join('\n');
    var sh = function (type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var u = {};
    ['uRes', 'uTime', 'uMouse', 'uScene', 'uAccent', 'uWarm', 'uTrail', 'uDim', 'uInt'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
    this.u = u; this.trailArr = new Float32Array(30);
    cv.style.background = 'linear-gradient(100deg, #1a0e04 0%, #141806 48%, #04140c 100%)';
    return gl;
  }

  pointer(e) {
    var W = this.win.innerWidth || 1, H = (this._cv && this._cv.clientHeight) || this.win.innerHeight || 900;
    var x = e.clientX / W, y = 1 - e.clientY / H;
    this.tmx = x; this.tmy = y;
    if (this.lastP) {
      var dx = x - this.lastP[0], dy = y - this.lastP[1], d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.012 || e.type === 'pointerdown') {
        this.trail[this.ti] = [x, y, Math.min(1, e.type === 'pointerdown' ? 1 : d * 14)];
        this.ti = (this.ti + 1) % 10;
        this.lastP = [x, y];
      }
    } else this.lastP = [x, y];

    if (this.rv && this._revCv) {
      var rb = this._revCv.getBoundingClientRect();
      var rx = e.clientX - rb.left, ry = e.clientY - rb.top;
      if (rx >= -20 && ry >= -20 && rx <= rb.width + 20 && ry <= rb.height + 20) {
        this.rv.target = [rx / rb.width, ry / rb.height];
        this.rv.lastUser = performance.now();
      }
    }
    var t = e.target && e.target.closest ? e.target : null;
    var tilt = t ? t.closest('.tilt') : null;
    if (this.tiltEl && this.tiltEl !== tilt) this.tiltEl.style.transform = '';
    this.tiltEl = tilt;
    if (tilt && !this.reduce) {
      var b = tilt.getBoundingClientRect(), lx = e.clientX - b.left, ly = e.clientY - b.top;
      tilt.style.setProperty('--mx', lx + 'px'); tilt.style.setProperty('--my', ly + 'px');
      tilt.style.transform = 'perspective(1100px) rotateX(' + ((ly / b.height - 0.5) * -5).toFixed(2) + 'deg) rotateY(' + ((lx / b.width - 0.5) * 7).toFixed(2) + 'deg)';
    }
    var mag = t ? t.closest('.mag') : null;
    if (this.magEl && this.magEl !== mag) this.magEl.style.transform = '';
    this.magEl = mag;
    if (mag && !this.reduce) {
      var m = mag.getBoundingClientRect();
      mag.style.transform = 'translate(' + ((e.clientX - m.left - m.width / 2) * 0.28).toFixed(1) + 'px,' + ((e.clientY - m.top - m.height / 2) * 0.4).toFixed(1) + 'px)';
    }
  }

  scramble(target) {
    var el = this._role, self = this;
    if (!el) return;
    if (this.reduce) { el.textContent = target; return; }
    var chars = '!<>-_/[]{}=+*^?#01ABXZ', from = el.textContent, len = Math.max(from.length, target.length), f = 0, q = [];
    for (var i = 0; i < len; i++) { var s = Math.floor(Math.random() * 16); q.push({ a: from[i] || '', b: target[i] || '', s: s, e: s + 6 + Math.floor(Math.random() * 18) }); }
    var step = function () {
      if (self.dead) return;
      var out = '', done = 0;
      for (var j = 0; j < q.length; j++) { var c = q[j]; if (f >= c.e) { done++; out += c.b; } else if (f >= c.s) out += chars[Math.floor(Math.random() * chars.length)]; else out += c.a; }
      el.textContent = out; f++;
      if (done < q.length) requestAnimationFrame(step);
    };
    step();
  }

  countUp(el) {
    var to = parseFloat(el.getAttribute('data-to')), dec = parseInt(el.getAttribute('data-dec') || '0', 10), t0 = performance.now();
    var step = function (t) { var k = Math.min(1, (t - t0) / 1800), e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k); el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  pin(sec) {
    var r = sec.getBoundingClientRect();
    return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - this.stageH)));
  }

  tick(now) {
    var win = this.win, el = now - this.t0, vh = win.innerHeight || 900, sy = win.scrollY || win.pageYOffset || 0;
    this.frame++;

    // scene index from chapter positions
    var sc = 0;
    for (var i = 0; i < this.scenes.length; i++) {
      var rt = this.scenes[i].getBoundingClientRect().top;
      sc += Math.max(0, Math.min(1, (vh * 0.8 - rt) / (vh * 0.9)));
    }
    this.scene += (sc - this.scene) * 0.06;
    var si = Math.min(4, Math.round(this.scene));
    if (this._hud && si !== this.hudI) { this.hudI = si; this._hud.textContent = 'Ch 0' + si + ' — ' + this.sceneNames[si]; }

    // manifesto words
    if (this._man && this.words.length) {
      var lit = Math.floor(this.pin(this._man) * this.words.length * 1.12);
      if (lit !== this.lit) {
        for (var w = 0; w < this.words.length; w++) { if (w < lit) this.words[w].classList.add('on'); else this.words[w].classList.remove('on'); }
        this.lit = lit;
      }
    }

    // horizontal work track
    if (this._work && this._track && this._workStage) {
      var wp = this.pin(this._work);
      var maxX = Math.max(0, this._track.scrollWidth - this._workStage.clientWidth);
      this._track.style.transform = 'translate3d(' + (-wp * maxX).toFixed(1) + 'px,0,0)';
      if (this._workCount) {
        // count the project card nearest the centre of the screen, not a fixed fraction of scroll
        var cards = this._track.children, mid = this._workStage.clientWidth / 2, best = 0, bd = Infinity;
        for (var ci = 0; ci < Math.min(this.props.projectCount || 3, cards.length); ci++) {
          var cb = cards[ci].getBoundingClientRect(), dd = Math.abs(cb.left + cb.width / 2 - mid);
          if (dd < bd) { bd = dd; best = ci; }
        }
        var c = '0' + (best + 1);
        if (this._workCount.textContent !== c) this._workCount.textContent = c;
      }
    }

    // timeline line
    if (this._tl && this._line) {
      var tr = this._tl.getBoundingClientRect();
      var lp = Math.max(0, Math.min(1, (vh * 0.65 - tr.top) / tr.height));
      this._line.style.transform = 'scaleY(' + lp.toFixed(3) + ')';
    }

    // marquee
    if (this._mq && !this.reduce) {
      var half = this._mq.scrollWidth / 2 || 1;
      this._mq.style.transform = 'translate3d(' + (-((el * 0.05 + sy * 0.3) % half)).toFixed(1) + 'px,0,0)';
    }

    // hero parallax
    if (this._hero && !this.reduce) {
      var k = Math.min(1, sy / (this.stageH * 0.9));
      this._hero.style.transform = 'translate3d(0,' + (sy * 0.35).toFixed(1) + 'px,0) scale(' + (1 - k * 0.06).toFixed(3) + ')';
      this._hero.style.opacity = (1 - k * 1.15).toFixed(3);
    }

    if (this._prog) {
      var max = Math.max(1, win.document.documentElement.scrollHeight - vh);
      this._prog.style.width = Math.min(100, sy / max * 100).toFixed(2) + '%';
    }

    if (this._tc && this.frame % 2 === 0) {
      var s = el / 1000, pad = function (n) { return (n < 10 ? '0' : '') + n; };
      this._tc.textContent = '00:' + pad(Math.floor(s / 60) % 60) + ':' + pad(Math.floor(s) % 60) + ':' + pad(Math.floor((s % 1) * 24));
    }

    if (this.frame % 5 === 0 && this.reveals.length) {
      var keep = [];
      for (var j = 0; j < this.reveals.length; j++) {
        var r = this.reveals[j], rb = r.getBoundingClientRect();
        if (rb.top < vh * 0.9 && rb.bottom > -50) {
          r.classList.add('in');
          var cs = r.querySelectorAll('.count');
          for (var q = 0; q < cs.length; q++) this.countUp(cs[q]);
        } else keep.push(r);
      }
      this.reveals = keep;
    }

    this.render(el);
    this.drawReveal(now);
  }

  // ---------- portrait: shard cloud, wiped back to the cartoon ----------
  // The resting portrait is the photo rebuilt as small triangles, silver on the
  // figure and a cyan band across the eyes. The pointer leaves soft blobs in a
  // low-res field; thresholding that field (plus moving noise) gives a gooey edge
  // where the shell opens onto the cartoon. The field fades every frame, so the
  // shards flow back in and the trail heals.
  initReveal() {
    var self = this, cv = this._revCv;
    if (!cv || this.reduce) {
      if (cv) cv.style.display = 'none';
      if (this._revHint) this._revHint.style.display = 'none';
      return;
    }
    // start from the photo; a cartoon cover is optional and, when it loads, is what the wipe reveals
    var img = new Image(), cover = new Image(), left = 1;
    var done = function () {
      if (--left || self.dead) return;
      self.rv = { img: img, cover: cover.naturalWidth ? cover : img, ready: false, target: null, pos: null, lastUser: 0, born: performance.now() };
      self.buildReveal();
    };
    img.onload = done;
    var coverSrc = (this._revImg && this._revImg.getAttribute('data-cover')) || '';
    if (coverSrc) {
      left = 2;
      cover.onload = cover.onerror = done;
      cover.src = coverSrc;
    }
    img.src = (this._revImg && this._revImg.getAttribute('src')) || '';
    this.onRevResize = function () { if (self.rv) self.buildReveal(); };
    this.win.addEventListener('resize', this.onRevResize);
  }

  coverDraw(ctx, img, w, h) {
    var s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  buildReveal() {
    var rv = this.rv, cv = this._revCv, doc = this.win.document;
    var cw = cv.clientWidth, ch = cv.clientHeight;
    if (!cw || !ch) return;
    var dpr = Math.min(2, this.win.devicePixelRatio || 1);
    var w = Math.min(900, Math.round(cw * dpr)), h = Math.round(w * ch / cw);
    cv.width = w; cv.height = h;
    rv.w = w; rv.h = h; rv.r = w * 0.15;
    var mk = function (a, b) { var c = doc.createElement('canvas'); c.width = a; c.height = b; return c; };
    rv.photo = mk(w, h); this.coverDraw(rv.photo.getContext('2d'), rv.img, w, h);
    rv.tmp = mk(w, h);

    var acc = this.rgb01();
    rv.acc = [Math.round(acc[0] * 255), Math.round(acc[1] * 255), Math.round(acc[2] * 255)];

    // top layer: the cartoon portrait
    rv.top = mk(w, h); this.coverDraw(rv.top.getContext('2d'), rv.cover, w, h);

    // low-res field for the liquid mask
    var fs = 3; rv.fs = fs; rv.fw = Math.ceil(w / fs); rv.fh = Math.ceil(h / fs);
    rv.field = mk(rv.fw, rv.fh);
    rv.fctx = rv.field.getContext('2d', { willReadFrequently: true });
    rv.cut = mk(rv.fw, rv.fh); rv.rim = mk(rv.fw, rv.fh);
    rv.cutData = rv.cut.getContext('2d').createImageData(rv.fw, rv.fh);
    rv.rimData = rv.rim.getContext('2d').createImageData(rv.fw, rv.fh);
    var cd = rv.cutData.data, rd = rv.rimData.data;
    for (var i = 0; i < cd.length; i += 4) {
      cd[i] = cd[i + 1] = cd[i + 2] = 255;
      rd[i] = rv.acc[0]; rd[i + 1] = rv.acc[1]; rd[i + 2] = rv.acc[2];
    }
    // the smoothed field is written back every frame, so the trail diffuses like a liquid
    rv.fieldData = rv.fctx.createImageData(rv.fw, rv.fh);
    var fd = rv.fieldData.data;
    for (var j = 0; j < fd.length; j += 4) fd[j] = fd[j + 1] = fd[j + 2] = 255;
    // half-size copy of the rim: drawing it back up softens it into a smooth glowing line
    rv.rimS = mk(Math.ceil(rv.fw / 2), Math.ceil(rv.fh / 2));
    // edge fade baked into the canvas (a CSS mask glitches into a dark box while the hero fades on scroll)
    rv.fade = mk(w, h);
    var fc = rv.fade.getContext('2d');
    var gx = fc.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.16, '#000'); gx.addColorStop(0.84, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    fc.fillStyle = gx; fc.fillRect(0, 0, w, h);
    var gy = fc.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.12, '#000'); gy.addColorStop(0.8, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    fc.globalCompositeOperation = 'destination-in'; fc.fillStyle = gy; fc.fillRect(0, 0, w, h);
    this.buildShards();
    rv.ready = true;
    if (this._revImg) this._revImg.style.visibility = 'hidden';
  }

  buildShards() {
    var rv = this.rv, w = rv.w, h = rv.h;
    var data = rv.photo.getContext('2d').getImageData(0, 0, w, h).data;
    var stride = Math.max(7, Math.round(Math.min(w, h) / 62));
    var shards = [], skin = [];
    for (var y = stride * 0.5; y < h; y += stride) {
      for (var x = stride * 0.5; x < w; x += stride) {
        var ix = Math.min(w - 1, x | 0), iy = Math.min(h - 1, y | 0);
        var p = (iy * w + ix) * 4;
        var r = data[p], g = data[p + 1], b = data[p + 2];
        var L = 0.299 * r + 0.587 * g + 0.114 * b;
        if (L < 16) continue;
        if (Math.random() > 0.84) continue;
        var max = r > g ? (r > b ? r : b) : (g > b ? g : b);
        var min = r < g ? (r < b ? r : b) : (g < b ? g : b);
        var sat = max === 0 ? 0 : (max - min) / max;
        var skinPx = r > 120 && g > 75 && b > 45 && r > g && r > b && (r - b) > 18 && sat > 0.15 && sat < 0.68 && y < h * 0.62;
        var sky = b > r + 12 && b >= g && L > 120 && y < h * 0.45;
        var silver = 28 + L * 0.82;
        var mix = sky ? 0.15 : 0.38;
        var cr = r * (1 - mix) + silver * mix;
        var cg = g * (1 - mix) + silver * mix;
        var cb = b * (1 - mix) + (silver + 16) * mix;
        if (skinPx) { cr += 16; cg += 4; }
        shards.push({
          x: x + (Math.random() - 0.5) * stride * 0.7,
          y: y + (Math.random() - 0.5) * stride * 0.7,
          s: stride * (0.46 + Math.random() * 0.42) * (Math.random() < 0.14 ? 1.65 : 1),
          rot: Math.random() * 6.2832,
          spin: (Math.random() - 0.5) * 0.8,
          phase: Math.random() * 6.2832,
          drift: 1.4 + Math.random() * (Math.random() < 0.1 ? 12 : 2.4),
          z: Math.random(),
          kick: Math.random(),
          power: 0.62 + Math.random() * 0.7,
          r: cr < 0 ? 0 : cr > 255 ? 255 : cr,
          g: cg < 0 ? 0 : cg > 255 ? 255 : cg,
          b: cb < 0 ? 0 : cb > 255 ? 255 : cb,
          sky: sky ? 1 : 0,
          band: 0
        });
        if (skinPx) skin.push(shards.length - 1);
      }
    }
    if (skin.length > 8) {
      var ys = [], xs = [], i;
      for (i = 0; i < skin.length; i++) { ys.push(shards[skin[i]].y); xs.push(shards[skin[i]].x); }
      ys.sort(function (a, b) { return a - b; });
      xs.sort(function (a, b) { return a - b; });
      var eyeY = ys[(ys.length * 0.22) | 0];
      var x0 = xs[(xs.length * 0.05) | 0], x1 = xs[(xs.length * 0.95) | 0];
      var thick = Math.max(8, stride * 1.15);
      for (i = 0; i < shards.length; i++) {
        var s = shards[i];
        if (!s.sky && s.x > x0 - stride && s.x < x1 + stride && Math.abs(s.y - eyeY) < thick) {
          s.band = 1;
          s.r = 80 + Math.random() * 40;
          s.g = 196 + Math.random() * 40;
          s.b = 255;
        }
      }
    }
    rv.shards = shards;
  }

  drawShards(ctx, rv, now) {
    var shards = rv.shards;
    if (!shards || !shards.length) return;
    var t = (now - (rv.born || now)) / 1000;
    // picture holds, blasts apart, then the pieces load back into place
    var hold = 0.42, boom = 0.62, load = 1.35;
    var scatter = 0;
    if (t >= hold && t < hold + boom) {
      var u = (t - hold) / boom;
      scatter = 1 - Math.pow(1 - u, 3);
    } else if (t >= hold + boom && t < hold + boom + load) {
      var v = (t - hold - boom) / load;
      scatter = 1 - (1 - Math.pow(1 - v, 3));
    }
    var wob = Math.sin(Math.max(0, t - hold - boom) * 0.32);
    var cx = rv.w * 0.5, cy = rv.h * 0.42;
    var reach = Math.max(rv.w, rv.h);
    if (t > hold && t < hold + boom + 0.35) {
      var flash = t < hold + boom * 0.45
        ? (t - hold) / (boom * 0.45)
        : 1 - (t - hold - boom * 0.45) / (boom * 0.55 + 0.35);
      if (flash < 0) flash = 0;
      var rad = reach * (0.18 + (t - hold) * 1.15);
      var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      glow.addColorStop(0, 'rgba(255,255,255,' + (0.9 * flash).toFixed(3) + ')');
      glow.addColorStop(0.22, 'rgba(90,214,255,' + (0.55 * flash).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(90,214,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, 6.2832);
      ctx.fill();
    }
    var leanX = 0, leanY = 0;
    if (rv.target && now - rv.lastUser < 500 && scatter < 0.05) {
      leanX = (rv.target[0] - 0.5) * 14;
      leanY = (rv.target[1] - 0.5) * 10;
    }
    var cosA = Math.cos(wob * 0.06), sinA = Math.sin(wob * 0.06);
    for (var i = 0; i < shards.length; i++) {
      var s = shards[i];
      var life = 1 - scatter * 0.4;
      var dx = s.x - cx, dy = s.y - cy;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var dirx = dx / dist, diry = dy / dist;
      var kick = (s.kick - 0.5) * 1.1;
      var kx = dirx * Math.cos(kick) - diry * Math.sin(kick);
      var ky = dirx * Math.sin(kick) + diry * Math.cos(kick);
      var fly = reach * (1.05 + s.z * 0.6) * s.power * scatter;
      var x = s.x + kx * fly + Math.cos(t * 0.65 + s.phase) * s.drift * (scatter < 0.08 ? 1 : 0.25) + leanX * (0.35 + s.z);
      var y = s.y + ky * fly + Math.sin(t * 0.85 + s.phase) * s.drift * 0.7 * (scatter < 0.08 ? 1 : 0.25) + wob * (s.z - 0.5) * 7 + leanY * s.z;
      var ox = x - cx, oy = y - cy;
      x = cx + ox * cosA - oy * sinA;
      y = cy + ox * sinA + oy * cosA;
      var rot = s.rot + t * s.spin * (1 + scatter * 7);
      var size = s.s * (0.7 + s.z * 0.55) * (1 + scatter * 0.35);
      ctx.globalAlpha = (s.band ? 0.98 : s.sky ? 0.42 : 0.92) * (0.2 + 0.8 * life);
      ctx.fillStyle = 'rgb(' + (s.r | 0) + ',' + (s.g | 0) + ',' + (s.b | 0) + ')';
      if (s.band) {
        ctx.globalAlpha *= 0.35;
        this.shardTri(ctx, x, y, size * 2.1, rot);
        ctx.globalAlpha = 0.98 * (0.2 + 0.8 * life);
        ctx.fillStyle = 'rgb(' + (s.r | 0) + ',' + (s.g | 0) + ',' + (s.b | 0) + ')';
      }
      this.shardTri(ctx, x, y, size, rot);
    }
    ctx.globalAlpha = 1;
  }

  shardTri(ctx, x, y, size, rot) {
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(rot) * size, y + Math.sin(rot) * size);
    ctx.lineTo(x + Math.cos(rot + 2.15) * size * 0.84, y + Math.sin(rot + 2.15) * size * 0.84);
    ctx.lineTo(x + Math.cos(rot + 4.1) * size * 0.6, y + Math.sin(rot + 4.1) * size * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  blob(ctx, x, y, r, t) {
    for (var k = 0; k < 5; k++) {
      var ang = t * 0.002 + k * 1.2566, wob = r * 0.28;
      var bx = x + Math.cos(ang) * wob * Math.sin(t * 0.003 + k), by = y + Math.sin(ang * 1.3) * wob * Math.cos(t * 0.0025 + k);
      var br = r * (0.55 + 0.25 * Math.sin(t * 0.004 + k * 2.1));
      var gr = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.2832); ctx.fill();
    }
  }

  drawReveal(now) {
    var rv = this.rv;
    if (!rv || !rv.ready || !this._revCv) return;
    var vb = this._revCv.getBoundingClientRect();
    if (vb.bottom < 0 || vb.top > (this.win.innerHeight || 900)) return; // off-screen: skip the work
    var w = rv.w, h = rv.h, fw = rv.fw, fh = rv.fh, m = rv.fctx;

    // heal the trail
    m.globalCompositeOperation = 'destination-out';
    m.fillStyle = 'rgba(0,0,0,0.03)'; m.fillRect(0, 0, fw, fh);
    m.globalCompositeOperation = 'source-over';

    // the pointer wipes the shell open; it heals after the pointer leaves
    var tgt = null, idle = now - rv.lastUser > 2500, r = rv.r / rv.fs;
    if (!idle && rv.target) tgt = [rv.target[0] * fw, rv.target[1] * fh];
    if (tgt) {
      if (!rv.pos) rv.pos = tgt.slice();
      var dx = tgt[0] - rv.pos[0], dy = tgt[1] - rv.pos[1], d = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.max(1, Math.ceil(d / (r * 0.2)));
      for (var i = 1; i <= steps; i++) this.blob(m, rv.pos[0] + dx * i / steps, rv.pos[1] + dy * i / steps, r * (idle ? 0.8 : 1), now);
      rv.pos = tgt;
    }

    // threshold the field (+ drifting noise) into a liquid cut-out and a glowing rim
    var src = m.getImageData(0, 0, fw, fh).data, fd = rv.fieldData.data, cd = rv.cutData.data, rd = rv.rimData.data, t = now * 0.001;
    for (var y = 0; y < fh; y++) {
      for (var x = 0; x < fw; x++) {
        var p = (y * fw + x) * 4;
        // 5-tap average: removes 8-bit banding/dither and, written back, diffuses the trail
        var f = (src[p + 3] * 2 + src[(x > 0 ? p - 4 : p) + 3] + src[(x < fw - 1 ? p + 4 : p) + 3]
          + src[(y > 0 ? p - fw * 4 : p) + 3] + src[(y < fh - 1 ? p + fw * 4 : p) + 3]) / 1530;
        fd[p + 3] = f * 255;
        if (f < 0.08) { cd[p + 3] = 0; rd[p + 3] = 0; continue; }
        var v = f + 0.1 * (Math.sin(x * 0.21 + t * 1.7) * Math.sin(y * 0.18 - t * 1.3) + 0.5 * Math.sin((x - y) * 0.11 + t * 2.3));
        var c = (v - 0.38) / 0.12; c = c < 0 ? 0 : c > 1 ? 1 : c * c * (3 - 2 * c);
        var a = (v - 0.27) / 0.1; a = a < 0 ? 0 : a > 1 ? 1 : a * a * (3 - 2 * a);
        var b = (v - 0.38) / 0.1; b = b < 0 ? 0 : b > 1 ? 1 : b * b * (3 - 2 * b);
        cd[p + 3] = c * 255;
        rd[p + 3] = a * (1 - b) * 255;
      }
    }
    m.putImageData(rv.fieldData, 0, 0);
    rv.cut.getContext('2d').putImageData(rv.cutData, 0, 0);
    rv.rim.getContext('2d').putImageData(rv.rimData, 0, 0);
    var rs = rv.rimS.getContext('2d');
    rs.clearRect(0, 0, rv.rimS.width, rv.rimS.height);
    rs.drawImage(rv.rim, 0, 0, rv.rimS.width, rv.rimS.height);

    // shard shell; the liquid hole cuts it away so the cartoon shows through
    var tc = rv.tmp.getContext('2d');
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalCompositeOperation = 'source-over';
    tc.globalAlpha = 1;
    tc.clearRect(0, 0, w, h);
    tc.fillStyle = '#070b12';
    tc.fillRect(0, 0, w, h);
    this.drawShards(tc, rv, now);
    tc.globalCompositeOperation = 'destination-out';
    tc.drawImage(rv.cut, 0, 0, w, h);
    tc.globalCompositeOperation = 'source-over';

    var vc = this._revCv.getContext('2d');
    vc.setTransform(1, 0, 0, 1, 0, 0);
    vc.globalCompositeOperation = 'source-over';
    vc.globalAlpha = 1;
    vc.clearRect(0, 0, w, h);
    vc.drawImage(rv.top, 0, 0);
    vc.drawImage(rv.tmp, 0, 0);
    vc.globalCompositeOperation = 'lighter';
    vc.drawImage(rv.rimS, 0, 0, w, h);
    vc.globalCompositeOperation = 'destination-in';
    vc.drawImage(rv.fade, 0, 0);
    vc.globalCompositeOperation = 'source-over';
  }

  render(el) {
    var gl = this.gl, cv = this._cv;
    if (!gl || !cv) return;
    if (this.reduce && this.drawnOnce && Math.abs(this.scene - (this.lastScene || 0)) < 0.01) return;
    var W = cv.clientWidth, H = cv.clientHeight;
    var scale = Math.min(1.5, this.win.devicePixelRatio || 1) * (W < 700 ? 0.55 : 0.7);
    var w = Math.max(2, Math.round(W * scale)), h = Math.max(2, Math.round(H * scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);

    this.mx += (this.tmx - this.mx) * 0.06; this.my += (this.tmy - this.my) * 0.06;
    for (var i = 0; i < 10; i++) {
      var p = this.trail[i]; p[2] *= 0.965;
      this.trailArr[i * 3] = p[0]; this.trailArr[i * 3 + 1] = p[1]; this.trailArr[i * 3 + 2] = this.reduce ? 0 : p[2];
    }
    var dims = [0.05, 0.55, 0.3, 0.6, 0.1];
    var s = Math.max(0, Math.min(4, this.scene)), a = Math.floor(s), b = Math.min(4, a + 1), fr = s - a;
    var dim = dims[a] + (dims[b] - dims[a]) * fr;
    var u = this.u, acc = this.rgb01();
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uTime, this.reduce ? 12.0 : el / 1000);
    gl.uniform2f(u.uMouse, this.mx, this.my);
    gl.uniform1f(u.uScene, s);
    gl.uniform3f(u.uAccent, acc[0], acc[1], acc[2]);
    gl.uniform3f(u.uWarm, 1.0, 0.604, 0.122);
    gl.uniform3fv(u.uTrail, this.trailArr);
    gl.uniform1f(u.uDim, dim);
    gl.uniform1f(u.uInt, this.props.intensity ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.drawnOnce = true; this.lastScene = this.scene;
  }
}
