// Benchmaxxing, site de download.
// 1. O botão "Baixar" aponta direto pro zip da versão mais nova (API pública do GitHub). Sem a API,
//    ele continua levando pra página da versão mais nova.
// 2. O contador da pontuação e as seções que aparecem ao rolar. Com "reduzir movimento", nada se mexe.
(function () {
  'use strict';
  var REPO = 'JouberthAlves/benchmaxxing-download';
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mb(bytes) {
    return Math.round(bytes / 1048576).toLocaleString('pt-BR') + ' MB';
  }

  function ultimaVersao() {
    if (!window.fetch) return;
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rel) {
        if (!rel || !rel.assets) return;
        var zip = rel.assets.filter(function (a) { return /\.zip$/i.test(a.name); })[0];
        var versao = String(rel.tag_name || '').replace(/^v/, '');
        if (/^\d+\.\d+\.\d+$/.test(versao)) {
          document.querySelectorAll('[data-versao]').forEach(function (el) { el.textContent = versao; });
        }
        if (zip && /^https:\/\/github\.com\//.test(zip.browser_download_url)) {
          document.querySelectorAll('[data-baixar]').forEach(function (el) { el.href = zip.browser_download_url; });
          document.querySelectorAll('[data-tamanho]').forEach(function (el) { el.textContent = 'Zip de ' + mb(zip.size); });
        }
        if (/^https:\/\/github\.com\//.test(rel.html_url || '')) {
          document.querySelectorAll('[data-novidades]').forEach(function (el) { el.href = rel.html_url; });
        }
      })
      .catch(function () { /* fica o link da página de versões */ });
  }

  function contador() {
    var el = document.querySelector('[data-contador]');
    if (!el || calmo) return;
    var alvo = Number(el.getAttribute('data-contador'));
    var t0 = null;
    el.textContent = '0';
    function passo(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1800);
      el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))).toLocaleString('pt-BR');
      if (p < 1) requestAnimationFrame(passo);
    }
    var obs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entradas) {
      if (entradas[0].isIntersecting) { obs.disconnect(); requestAnimationFrame(passo); }
    }, { threshold: 0.6 }) : null;
    if (obs) obs.observe(el); else requestAnimationFrame(passo);
  }

  function revelar() {
    var itens = document.querySelectorAll('.revela');
    if (calmo || !('IntersectionObserver' in window)) {
      itens.forEach(function (el) { el.classList.add('visivel'); });
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    itens.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 0.08 + 's';
      obs.observe(el);
    });
  }

  // A água do "maxx": a mesma conta de cáusticas do LogoAgua do app (soma de senos com deformação),
  // na cor da marca, preenchendo o botão inteiro. O vale fica em 85% do verde-água pro texto escuro
  // continuar legível (≥ 4,5:1). Só anima com o botão na tela e a aba visível; com "reduzir movimento",
  // um quadro parado.
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*0.5+0.5;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision mediump float;',
    'varying vec2 v;uniform float t;uniform vec2 r;uniform float escala;',
    'const vec3 cor=vec3(0.1216,0.7216,0.6588);const vec3 branco=vec3(0.949,0.949,0.949);const float piso=0.85;',
    'float caustica(vec2 q){vec2 p=q;float c=0.;',
    'for(int i=0;i<4;i++){float fi=float(i);',
    'p+=vec2(sin(p.y*1.7+t*0.9+fi*1.3),cos(p.x*1.5-t*0.7+fi*2.1))*0.55;',
    'c+=0.09/abs(sin(p.x*1.1+fi)*sin(p.y*0.9-fi)+0.03);}',
    'return c/4.;}',
    'void main(){vec2 q=vec2(v.x*r.x/r.y,v.y)*escala;float c=clamp(caustica(q),0.,1.6);',
    'vec3 agua=mix(cor*piso,cor,smoothstep(0.15,0.7,c));',
    'agua=mix(agua,mix(cor,branco,0.8),smoothstep(0.95,1.5,c)*0.75);',
    'gl_FragColor=vec4(agua,1.);}',
  ].join('\n');

  function agua(botao) {
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    function shader(tipo, src) {
      var s = gl.createShader(tipo);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = shader(gl.VERTEX_SHADER, VS);
    var fs = shader(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uT = gl.getUniformLocation(prog, 't');
    var uR = gl.getUniformLocation(prog, 'r');
    // Como no logo pequeno do app: umas 1,6 células de cáustica na altura do botão.
    gl.uniform1f(gl.getUniformLocation(prog, 'escala'), 1.6);
    botao.insertBefore(cv, botao.firstChild);

    function medir() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.round(botao.clientWidth * dpr));
      var h = Math.max(1, Math.round(botao.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uR, w, h);
    }
    function quadro(seg) {
      gl.uniform1f(uT, seg);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    medir();
    if (calmo) { quadro(3.7); return; } // o quadro em que a água do app para

    var t0 = performance.now();
    var visivel = true;
    var raf = 0;
    function passo(agora) {
      raf = 0;
      if (!visivel || document.hidden) return;
      quadro((agora - t0) / 1000);
      raf = requestAnimationFrame(passo);
    }
    function retomar() { if (!raf && visivel && !document.hidden) raf = requestAnimationFrame(passo); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; retomar(); }).observe(botao);
    }
    document.addEventListener('visibilitychange', retomar);
    if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); quadro((performance.now() - t0) / 1000); }).observe(botao);
    retomar();
  }

  ultimaVersao();
  contador();
  revelar();
  document.querySelectorAll('.btn-agua').forEach(agua);
})();
