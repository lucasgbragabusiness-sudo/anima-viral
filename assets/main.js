/* Anima Viral — comportamento da página
   (configurações ficam em assets/config.js) */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- ano no rodapé ---------- */
  $$(".js-year").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- página de obrigado: mostra o e-mail cadastrado ---------- */
  var leadEl = $(".js-lead-email");
  if (leadEl) {
    try { var saved = sessionStorage.getItem("lead_email"); if (saved) leadEl.textContent = saved; } catch (e) {}
  }

  /* ---------- Instagram ---------- */
  if (cfg.instagramUrl) {
    $$(".js-instagram").forEach(function (a) { a.href = cfg.instagramUrl; });
  }

  /* ---------- fitas: duplica o conteúdo para o loop ser contínuo ---------- */
  $$(".js-marquee").forEach(function (t) { t.innerHTML += t.innerHTML; });

  /* ---------- texto que se colore conforme a página rola ---------- */
  var reveal = $(".js-reveal");
  if (reveal) {
    (function wrapWords(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span");
            s.className = "w";
            s.textContent = part;
            frag.appendChild(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrapWords(child);
        }
      });
    })(reveal);

    var words = $$(".w", reveal);
    var ticking = false;
    function updateReveal() {
      ticking = false;
      var r = reveal.getBoundingClientRect();
      var vh = window.innerHeight;
      var start = vh * 0.85; // começa quando o topo do texto entra a 85% da tela
      var end = vh * 0.35;   // termina quando o fim do texto chega a 35%
      var p = (start - r.top) / (r.height + (start - end));
      p = Math.max(0, Math.min(1, p));
      var n = Math.round(p * words.length);
      words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateReveal); }
    }, { passive: true });
    window.addEventListener("resize", updateReveal);
    updateReveal();
  }

  /* ---------- foto de quem ensina ---------- */
  var photo = $(".js-author-photo");
  if (photo) {
    if (cfg.authorPhoto) {
      photo.style.backgroundImage = "url('" + cfg.authorPhoto + "')";
    } else {
      photo.style.backgroundImage = "url('assets/avatar.png')";
      photo.classList.add("is-avatar");
    }
  }

  /* ---------- vídeo do topo (com aviso ao pausar) ---------- */
  var vsl = $(".js-vsl");
  var v = cfg.video || {};
  if (vsl && (v.url || v.youtubeId)) {
    var screen = $(".js-screen", vsl);
    var poster = $(".js-poster", vsl);
    var soundOverlay = $(".js-sound", vsl);
    var soundLabel = $(".js-sound-label", vsl);
    var pauseOverlay = $(".js-pause", vsl);
    var progressWrap = $(".js-progress-wrap", vsl);
    var progress = $(".js-progress", vsl);
    var withSound = false; // já tocou com áudio?

    var soundHint = $(".js-sound-hint", vsl);
    if (v.soundLabel) soundLabel.textContent = v.soundLabel;
    if (v.soundHint && soundHint) soundHint.textContent = v.soundHint;
    if (v.pauseTitle) $(".js-pause-title", vsl).textContent = v.pauseTitle;
    if (v.pauseText) $(".js-pause-text", vsl).textContent = v.pauseText;
    if (v.pauseButton) $(".js-continue", vsl).textContent = v.pauseButton;

    // os dois modos (MP4 e YouTube) expõem a mesma interface
    var player = { play: function () {}, pause: function () {}, restartWithSound: function () {}, isPaused: function () { return true; } };

    function onPlaying() { pauseOverlay.hidden = true; }
    function onPaused() { if (withSound) pauseOverlay.hidden = false; }
    function onEnded() {
      pauseOverlay.hidden = true;
      soundLabel.textContent = v.replayLabel || "Assistir de novo";
      if (soundHint) soundHint.hidden = true;
      soundOverlay.hidden = false;
      withSound = false;
    }
    function onProgress(current, duration) {
      if (duration) progress.style.width = (current / duration * 100) + "%";
    }
    function startWithSound() {
      withSound = true;
      soundOverlay.hidden = true;
      pauseOverlay.hidden = true;
      player.restartWithSound();
    }

    progressWrap.hidden = false;
    $(".vsl__sound", vsl).addEventListener("click", startWithSound);
    $(".js-continue", vsl).addEventListener("click", function () { player.play(); });

    if (v.youtubeId) {
      /* ----- modo YouTube (vídeo não listado; tráfego ilimitado) ----- */
      // O iframe fica maior que a moldura e é cortado em cima e embaixo: assim a barra
      // de título do YouTube (nome do arquivo e do canal) e a área de legendas ficam
      // fora da vista. Uma camada transparente por cima recebe os cliques, para o
      // menu do YouTube não aparecer ao passar o mouse.
      var crop = document.createElement("div");
      // ?semcorte no endereço desliga o corte e a camada de clique (só para comparação)
      var semCorte = /[?&]semcorte/.test(location.search);
      crop.className = semCorte ? "yt-crop yt-crop--off" : "yt-crop";
      var host = document.createElement("div");
      crop.appendChild(host);
      screen.replaceChild(crop, poster);
      var clickLayer = document.createElement("button");
      clickLayer.type = "button";
      clickLayer.className = "yt-click";
      clickLayer.setAttribute("aria-label", "Pausar ou continuar o vídeo");
      if (!semCorte) screen.insertBefore(clickLayer, crop.nextSibling);
      clickLayer.addEventListener("click", function () {
        if (!withSound) return startWithSound();
        if (!yt || !yt.getPlayerState) return;
        if (yt.getPlayerState() === window.YT.PlayerState.PLAYING) yt.pauseVideo(); else yt.playVideo();
      });
      soundOverlay.hidden = false;
      var yt = null, poll = null;

      function pollProgress() {
        if (yt && yt.getDuration) onProgress(yt.getCurrentTime(), yt.getDuration());
      }
      window.onYouTubeIframeAPIReady = function () {
        yt = new window.YT.Player(host, {
          videoId: v.youtubeId,
          playerVars: { autoplay: 1, mute: 1, controls: 0, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, disablekb: 1, cc_load_policy: 0, fs: 0, hl: "pt", vq: "hd1080" },
          events: {
            onReady: function () {
              // sem legenda automática (o YouTube liga legendas quando o vídeo começa mudo)
              try { yt.unloadModule("captions"); yt.unloadModule("cc"); } catch (e) {}
              try { yt.setPlaybackQuality("hd1080"); } catch (e) {} // pedido; o YouTube pode ignorar
              yt.mute(); yt.playVideo(); poll = setInterval(pollProgress, 250);
            },
            onStateChange: function (e) {
              var S = window.YT.PlayerState;
              if (e.data === S.PLAYING) {
                // desliga legendas de novo: o YouTube às vezes as liga depois que o vídeo começa
                try { yt.unloadModule("captions"); yt.unloadModule("cc"); yt.setOption("captions", "track", {}); } catch (err) {}
                onPlaying();
              }
              else if (e.data === S.PAUSED) onPaused();
              else if (e.data === S.ENDED) onEnded();
            }
          }
        });
      };
      player = {
        play: function () { if (yt) yt.playVideo(); },
        pause: function () { if (yt) yt.pauseVideo(); },
        restartWithSound: function () {
          if (!yt) return;
          yt.unMute(); yt.setVolume(100); yt.seekTo(0, true); yt.playVideo();
          // confere se o som ligou de fato; se não, tenta de novo (o YouTube às vezes ignora o primeiro pedido)
          var tries = 0;
          (function ensureSound() {
            if (!yt.isMuted || !yt.isMuted()) return;
            if (tries++ > 8) return;
            yt.unMute(); yt.setVolume(100); yt.playVideo();
            setTimeout(ensureSound, 250);
          })();
        }
      };
      var tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    } else {
      /* ----- modo MP4 (arquivo em assets/) ----- */
      var video = document.createElement("video");
      video.src = v.url;
      if (v.poster) video.poster = v.poster;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("preload", "auto");
      video.setAttribute("tabindex", "0");
      video.setAttribute("aria-label", "Vídeo de apresentação do produto");
      screen.replaceChild(video, poster);

      player = {
        play: function () { video.play().catch(function () {}); },
        pause: function () { video.pause(); },
        restartWithSound: function () { video.currentTime = 0; video.muted = false; video.play().catch(function () {}); }
      };
      function toggle() {
        if (!withSound) return startWithSound();
        if (video.paused) player.play(); else player.pause();
      }
      // 1ª tentativa: começar já com som. Os navegadores só permitem se a pessoa já
      // interagiu com o site; se bloquearem, cai para o modo mudo com o aviso
      // "toque para ouvir" (e, se até o mudo for bloqueado, o aviso vira o botão de play).
      video.muted = false;
      video.play().then(function () {
        withSound = true;
        soundOverlay.hidden = true;
      }).catch(function () {
        video.muted = true;
        soundOverlay.hidden = false;
        video.play().catch(function () {});
      });
      video.addEventListener("click", toggle);
      video.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
      });
      video.addEventListener("pause", function () { if (!video.ended) onPaused(); });
      video.addEventListener("play", onPlaying);
      video.addEventListener("timeupdate", function () { onProgress(video.currentTime, video.duration); });
      video.addEventListener("ended", onEnded);
    }
  }

  /* ---------- perguntas respondidas em áudio ---------- */
  var voices = $$(".js-voice");
  var current = null; // o áudio que está tocando
  function fmt(t) { t = Math.max(0, Math.round(t || 0)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  voices.forEach(function (box) {
    var audio = new Audio();
    audio.preload = "metadata";
    audio.src = box.getAttribute("data-src");
    var btn = $(".voice__play", box), fill = $(".voice__fill", box), time = $(".voice__time", box);
    var details = box.closest("details");

    function stop() { audio.pause(); audio.currentTime = 0; }
    function play() {
      if (current && current !== audio) { current.pause(); }
      current = audio;
      audio.play().catch(function () {});
    }
    audio.addEventListener("loadedmetadata", function () { time.textContent = fmt(audio.duration); });
    audio.addEventListener("play", function () { box.classList.add("is-playing"); btn.setAttribute("aria-label", "Pausar"); });
    audio.addEventListener("pause", function () { box.classList.remove("is-playing"); btn.setAttribute("aria-label", "Ouvir a resposta"); });
    audio.addEventListener("timeupdate", function () {
      if (audio.duration) {
        fill.style.width = (audio.currentTime / audio.duration * 100) + "%";
        time.textContent = fmt(audio.duration - audio.currentTime);
      }
    });
    audio.addEventListener("ended", function () { fill.style.width = "0%"; time.textContent = fmt(audio.duration); });

    btn.addEventListener("click", function () { if (audio.paused) play(); else audio.pause(); });
    // abrir a pergunta já toca a resposta; fechar, pausa
    if (details) {
      details.addEventListener("toggle", function () {
        if (details.open) play(); else stop();
      });
    }
  });

  /* ---------- Lançamento: horário, contagem regressiva e modo venda ---------- */
  var launch = cfg.launch || {};
  function now() {
    // ?agora=2026-11-01T15:00 simula outro horário (para conferir antes de publicar)
    try {
      var q = new URLSearchParams(location.search).get("agora");
      if (q) {
        var base = new Date(q.length <= 16 ? q + ":00-03:00" : q).getTime();
        var started = window.__agoraStart || (window.__agoraStart = Date.now());
        return base + (Date.now() - started);
      }
    } catch (e) {}
    return Date.now();
  }
  var opensAt = launch.opensAt ? new Date(launch.opensAt).getTime() : 0;
  var endsAt = launch.endsAt ? new Date(launch.endsAt).getTime() : 0;
  var hasCheckout = !!(cfg.hotmartCheckoutUrl && cfg.hotmartCheckoutUrl.trim());

  function phase() {
    var t = now();
    if (!hasCheckout) return "lista";
    if (opensAt && t < opensAt) return "antes";
    if (endsAt && t >= endsAt) return "depois";
    return "venda";
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function split(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
  }

  var currentPhase = null;
  function applyPhase(p) {
    if (p === currentPhase) return;
    currentPhase = p;
    document.documentElement.setAttribute("data-fase", p);
    var after = p === "depois";
    var checkout = after && cfg.hotmartCheckoutUrlAfter ? cfg.hotmartCheckoutUrlAfter : cfg.hotmartCheckoutUrl;
    // preço promocional x preço cheio
    $$(".js-promo").forEach(function (el) { el.hidden = after; });
    $$(".js-regular").forEach(function (el) { el.hidden = !after; });
    // botões de compra
    $$(".js-hotmart").forEach(function (a) {
      if (!a.getAttribute("data-label")) a.setAttribute("data-label", a.textContent);
      if (p === "antes") {
        a.href = "#oferta"; a.removeAttribute("target");
        a.textContent = "Abre hoje às " + new Date(opensAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
        a.classList.add("is-waiting");
      } else {
        a.href = checkout; a.target = "_blank"; a.rel = "noopener";
        a.textContent = a.getAttribute("data-label");
        a.classList.remove("is-waiting");
      }
    });
    $$(".js-cta").forEach(function (a) {
      if (p === "venda" || after) { a.href = checkout; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Quero o Anima Viral"; }
      else { a.href = "#oferta"; a.removeAttribute("target"); a.textContent = "Ver a oferta"; }
    });
  }

  /* ---------- contatos (mentoria e empresas) por e-mail ---------- */
  // Celular: abre direto o app de e-mail. Computador: mostra opções (Gmail, Outlook,
  // ou copiar o endereço), porque o link mailto não faz nada se o PC não tiver
  // um programa de e-mail configurado.
  if (cfg.contactEmail) {
    var to = cfg.contactEmail;
    var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var pick = $(".js-mailpick");
    function mailParts(a) {
      var subject = (a.getAttribute("data-subject") || "Contato pelo site") + " — Anima Viral";
      var body = a.getAttribute("data-body") || "";
      return { subject: subject, body: body };
    }
    function mailto(m) {
      return "mailto:" + to + "?subject=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body);
    }
    $$(".js-contact").forEach(function (a) {
      var m = mailParts(a);
      a.href = mailto(m);
      a.addEventListener("click", function (ev) {
        if (isMobile || !pick || typeof pick.showModal !== "function") return; // segue o mailto
        ev.preventDefault();
        $(".js-mail-to", pick).textContent = to;
        $(".js-mail-gmail", pick).href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to) +
          "&su=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body);
        $(".js-mail-outlook", pick).href = "https://outlook.live.com/mail/0/deeplink/compose?to=" + encodeURIComponent(to) +
          "&subject=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body);
        $(".js-mail-msg", pick).textContent = "";
        pick.showModal();
      });
    });
    if (pick) {
      $(".js-mail-copy", pick).addEventListener("click", function () {
        var msg = $(".js-mail-msg", pick);
        var done = function () { msg.textContent = "E-mail copiado: " + to; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(to).then(done, function () { msg.textContent = "Envie para: " + to; });
        } else { msg.textContent = "Envie para: " + to; }
      });
      $$(".js-mail-gmail, .js-mail-outlook", pick).forEach(function (l) {
        l.addEventListener("click", function () { setTimeout(function () { pick.close(); }, 300); });
      });
      pick.addEventListener("click", function (ev) { if (ev.target === pick) pick.close(); }); // clique fora fecha
    }
  }

  var bar = $(".js-countdown");
  function tick() {
    var p = phase();
    applyPhase(p);
    if (!bar) return;
    var target = p === "antes" ? opensAt : p === "venda" ? endsAt : 0;
    if (!target) { bar.hidden = true; return; }
    bar.hidden = false;
    var parts = split(target - now());
    $(".js-cd-label", bar).textContent = p === "antes" ? "As vendas abrem em" : "A oferta de lançamento termina em";
    $(".js-cd-h", bar).textContent = pad(parts.h);
    $(".js-cd-m", bar).textContent = pad(parts.m);
    $(".js-cd-s", bar).textContent = pad(parts.s);
    $$(".js-cd-inline").forEach(function (el) { el.textContent = pad(parts.h) + ":" + pad(parts.m) + ":" + pad(parts.s); });
    $$(".js-cd-word").forEach(function (el) {
      var w = p === "antes" ? "começa" : "termina";
      var orig = el.getAttribute("data-orig") || el.textContent;
      el.setAttribute("data-orig", orig);
      el.textContent = orig.charAt(0) === orig.charAt(0).toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    });
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- UTMs (para saber de onde veio cada e-mail) ---------- */
  function readUtm() {
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search);
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        var val = params.get(k);
        if (val) out[k] = val;
      });
      if (Object.keys(out).length) {
        sessionStorage.setItem("utm", JSON.stringify(out));
      } else {
        var saved = sessionStorage.getItem("utm");
        if (saved) out = JSON.parse(saved);
      }
    } catch (e) { /* armazenamento indisponível: segue sem UTM */ }
    return out;
  }

  /* ---------- captura de e-mail ---------- */
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setMsg(form, text, kind) {
    var msg = $(".capture__msg", form);
    if (!msg) return;
    msg.textContent = text || "";
    msg.classList.remove("is-ok", "is-error");
    if (kind) msg.classList.add(kind);
  }

  $$(".js-capture").forEach(function (form) {
    var input = $("input[name=email]", form);
    var button = $("button[type=submit]", form);
    var hp = $("input[name=website]", form);
    var source = $("input[name=source]", form);

    input.addEventListener("input", function () {
      input.removeAttribute("aria-invalid");
      setMsg(form, "");
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = (input.value || "").trim().toLowerCase();

      if (!emailRe.test(email)) {
        input.setAttribute("aria-invalid", "true");
        setMsg(form, "Digite um e-mail válido, como nome@exemplo.com.", "is-error");
        input.focus();
        return;
      }

      button.disabled = true;
      var label = button.textContent;
      button.textContent = "Enviando…";
      setMsg(form, "");

      var payload = {
        email: email,
        website: hp ? hp.value : "",
        source: source ? source.value : "",
        page: window.location.pathname,
        utm: readUtm()
      };

      fetch(form.getAttribute("action") || "/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, data: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.data.ok) {
            throw new Error(res.data.error || "Não foi possível salvar seu e-mail agora. Tente de novo em instantes.");
          }
          try { sessionStorage.setItem("lead_email", email); } catch (e) {}
          if (window.fbq) window.fbq("track", "Lead");
          if (window.gtag) window.gtag("event", "generate_lead", { method: "waitlist" });
          window.location.href = "/obrigado";
        })
        .catch(function (err) {
          setMsg(form, err.message, "is-error");
          button.disabled = false;
          button.textContent = label;
        });
    });
  });

  /* ---------- rastreamento opcional ---------- */
  if (cfg.metaPixelId) {
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", cfg.metaPixelId);
    window.fbq("track", "PageView");
  }
  if (cfg.gaMeasurementId) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.gaMeasurementId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.gaMeasurementId);
  }
})();
