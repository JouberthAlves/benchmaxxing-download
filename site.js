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

  ultimaVersao();
  contador();
  revelar();
})();
