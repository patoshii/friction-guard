/**
 * ============================================================================
 * ANTI-ENGAGEMENT / PARENTAL FRICTION SCRIPT
 * ============================================================================
 * All timings, sizes, and strengths are in the CONFIG block at the top.
 * ============================================================================
 */
(function () {
    if (window.__parentalFrictionLoaded) return;
    window.__parentalFrictionLoaded = true;

    var runScript = function () {

        // ========================================================================
        // CONFIG — edit these values to change behavior
        // ========================================================================
        var CONFIG = {
            debug: true,
            showIndicator: true,
            disableVideoAutoplay: true,

            historyStates: 15,
            autoplayUserGraceMs: 1500,

            // blur
            blurAmountPx: 18,
            blurUnblurDurationMs: 10000,
            blurMinWidthPx: 400,

            // ads
            adsFirstDelayMs: 5000,
            adsCountdownSeconds: 29,
            adsNextDelayMs: 20000,

            // choppyLag
            choppyFreezeMs: 5350,
            choppyIntervalMs: 7850,

            // botMathCaptcha difficulty
            captchaFirstDelayMs: 4000,
            captchaRepeatDelayMs: 180000,
            captchaDivisorMin: 11,
            captchaDivisorMax: 24,
            captchaQuotientMin: 6,
            captchaQuotientMax: 15,
            captchaMinResult: 48,
            captchaMaxResult: 999,

            // slowMoMedia
            slowMoRate: 0.85,

            // volumeCreep
            volumeStep: 0.05,
            volumeIntervalMs: 8000,

            // fakeBuffering
            fakeBufferPauseMs: 4000,
            fakeBufferIntervalMs: 25000,

            // lowBandwidthBanner
            lowBandwidthOpacity: 0.05,
            lowBandwidthGrayscale: 60,

            // videoAd (YouTube Shorts embeds — hard forced watch)
            videoAdFirstDelayMs: 6000,
            videoAdForcedWatchSeconds: 35,
            videoAdNextDelayMs: 50000,
            videoAdSources: [
                "https://www.youtube.com/shorts/k8iH9YqhGRU",
                "https://www.youtube.com/shorts/FpraP7mP4S8",
                "https://www.youtube.com/shorts/Tr2OkeZOP_wh"
            ],

            // siteBan — hard lock on matching sites
            siteBanLoadDurationMs: 14000,
            siteBanFreezeMin: 38,
            siteBanFreezeMax: 91,

            // Video feature eligibility
            videoMinWidthPx: 400
        };

        var TARGET_KEYWORDS = [
            // --- Your Original Targets ---
            "scribd.com", "webtoons.com", "imdb.com",
            // --- Explicit & Adult Keywords (Safe Substrings) ---
            "porn", "hentai", "nsfw", "erotic", "fetish", "bdsm", "milf", "jav", "camgirl", "chaturbate",
            "onlyfans", "fansly", "rule34", "ecchi", "doujin", "yaoi", "yuri", "ahegao", "futanari",
            // --- Common Adult & Tube Domains ---
            "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "spankbang", "eporner", "beeg.com", "brazzers",
            "naughtyamerica", "realitykings", "bangbros", "manyvids", "camsoda", "stripchat", "bongacams", "myfreecams", "livejasmin", "literotica",
            "luscious.net", "nhentai", "hanime", "hentaihaven", "fakku", "tsumino", "e-hentai", "exhentai", "hitomi.la", "gelbooru",
            "danbooru", "sankakucomplex", "4chan.org",
            // --- Unmoderated Manga, Manhwa & Comic Aggregators ---
            "manga", "manhwa", "manhua", "toonily", "bato.to", "mangadex", "mangakakalot", "manganato", "asurascans", "reaperscans",
            "webtoon.xyz", "manhwatop", "18comic", "wnacg"
        ];

        // Separate list for hard site ban (no clicks + frozen loading bars)
        var BAN_KEYWORDS = [
            // --- Sites to hard-lock (browse only, no interaction) ---
            "youtube.com", "youtu.be"
            // add more domains/keywords here
        ];

        var FEATURES = {
            // --- Original Features ---
            blur: true,               // Blurs images > 400px; unblurs over 10s + loading bar
            colorInvert: false,       // Inverts colors on all images and media
            glitch: false,            // Subtle screen jitter and RGB split when scrolling
            ads: true,                // Domain-aware subscription popup with countdown
            // --- Visual & Layout Friction ---
            choppyLag: true,          // Freezes scrolling periodically
            // --- Interaction & Verification Friction ---
            botMathCaptcha: false,    // Division CAPTCHA (difficulty set in CONFIG)
            // --- Audio & Media Sabotage (only if large video present) ---
            slowMoMedia: true,        // Forces 0.85x playback
            volumeCreep: true,        // Slowly lowers volume to 0
            fakeBuffering: true,      // Fake buffering spinner
            // --- Faux-Technical Deterrents ---
            lowBandwidthBanner: true, // Fake slow-connection banner + dimmed media
            // --- Educational Interruption ---
            videoAd: true,            // Forced-watch educational YouTube Shorts popup
            // --- Hard Site Lock ---
            siteBan: true             // On BAN_KEYWORDS match: freeze loading bars + block all clicks
        };

        var VIDEO_DEPENDENT = ["slowMoMedia", "volumeCreep", "fakeBuffering"];

        var debugCounts = {};
        var debugLog = function (f, m) {
            if (!CONFIG.debug) return;
            debugCounts[f] = (debugCounts[f] || 0) + 1;
            console.log("[FrictionScript | " + new Date().toLocaleTimeString() + "] " + f + " (#" + debugCounts[f] + "): " + m);
        };

        // Domain match
        var url = location.href.toLowerCase(), matched = null, banMatched = null;
        for (var i = 0; i < TARGET_KEYWORDS.length; i++) {
            if (url.indexOf(TARGET_KEYWORDS[i].toLowerCase()) !== -1) { matched = TARGET_KEYWORDS[i]; break; }
        }
        for (var b = 0; b < BAN_KEYWORDS.length; b++) {
            if (url.indexOf(BAN_KEYWORDS[b].toLowerCase()) !== -1) { banMatched = BAN_KEYWORDS[b]; break; }
        }

        if (!matched && !banMatched) {
            debugLog("init", "No keyword match. Exiting.");
            return;
        }

        if (matched) debugLog("init", "Matched friction keyword '" + matched + "'");
        if (banMatched) debugLog("init", "Matched BAN keyword '" + banMatched + "'");

        var siteName = location.hostname.replace(/^www\./, "") || "this site";

        // History trap (only on friction match)
        if (matched) {
            for (var h = 0; h < CONFIG.historyStates; h++) history.pushState({ trap: h }, "", location.href);
            debugLog("trapHistory", "Pushed " + CONFIG.historyStates + " states.");
            addEventListener("popstate", function () { history.pushState({ trap: "lock" }, "", location.href); });
        }

        // Autoplay blocker
        if (CONFIG.disableVideoAutoplay && matched) {
            var lastInteract = 0;
            var mark = function () { lastInteract = Date.now(); };
            document.addEventListener("pointerdown", mark, true);
            document.addEventListener("keydown", mark, true);
            var neutralize = function (v) {
                if (!v || v.dataset.autoplayBlocked) return;
                v.dataset.autoplayBlocked = "1";
                v.autoplay = false; v.removeAttribute("autoplay"); v.pause();
                v.addEventListener("play", function () {
                    if (Date.now() - lastInteract > CONFIG.autoplayUserGraceMs) { v.pause(); debugLog("autoplayBlock", "Blocked autoplay"); }
                }, true);
            };
            document.querySelectorAll("video").forEach(neutralize);
            new MutationObserver(function (ms) {
                ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
                    if (n.nodeType !== 1) return;
                    if (n.tagName === "VIDEO") neutralize(n);
                    else if (n.querySelectorAll) n.querySelectorAll("video").forEach(neutralize);
                }); });
            }).observe(document.documentElement, { childList: true, subtree: true });
            debugLog("autoplayBlock", "Active");
        }

        // Subtle indicator
        var showIndicator = function (name) {
            if (!CONFIG.showIndicator) return;
            var b = document.createElement("div");
            Object.assign(b.style, { position:"fixed", bottom:"8px", left:"8px", display:"flex", alignItems:"center", gap:"6px",
                padding:"3px 6px", borderRadius:"10px", background:"rgba(15,23,42,0.08)", zIndex:"2147483647", opacity:"0.35",
                font:"10px monospace", color:"#64748b", userSelect:"none", cursor:"default" });
            var d = document.createElement("span"); Object.assign(d.style, { width:"6px", height:"6px", borderRadius:"50%", background:"#f59e0b" });
            var l = document.createElement("span"); l.textContent = name; Object.assign(l.style, { maxWidth:"0", overflow:"hidden", whiteSpace:"nowrap", opacity:"0", transition:"all .2s" });
            b.onmouseenter = function () { b.style.opacity="0.95"; b.style.background="rgba(15,23,42,0.85)"; b.style.color="#f8fafc"; l.style.maxWidth="160px"; l.style.opacity="1"; };
            b.onmouseleave = function () { b.style.opacity="0.35"; b.style.background="rgba(15,23,42,0.08)"; b.style.color="#64748b"; l.style.maxWidth="0"; l.style.opacity="0"; };
            b.appendChild(d); b.appendChild(l); document.body.appendChild(b);
        };

        // Features
        var features = {
            blur: function () {
                debugLog("blur", CONFIG.blurAmountPx + "px / " + (CONFIG.blurUnblurDurationMs/1000) + "s");
                var s = document.createElement("style"); s.textContent = "img:not([data-slowload-state]){filter:blur(" + CONFIG.blurAmountPx + "px)!important}"; document.head.appendChild(s);
                var process = function (img) {
                    if (img.dataset.slowloadState) return;
                    var w = img.getBoundingClientRect().width || img.width || 0;
                    if (w <= CONFIG.blurMinWidthPx) { img.dataset.slowloadState = "done"; img.style.removeProperty("filter"); return; }
                    img.dataset.slowloadState = "loading"; img.style.setProperty("filter", "blur(" + CONFIG.blurAmountPx + "px)", "important");
                    var start = performance.now();
                    var t = setInterval(function () {
                        var p = Math.min(1, (performance.now() - start) / CONFIG.blurUnblurDurationMs);
                        img.style.setProperty("filter", "blur(" + (CONFIG.blurAmountPx * (1-p)).toFixed(2) + "px)", "important");
                        if (p >= 1) { clearInterval(t); img.dataset.slowloadState = "done"; img.style.removeProperty("filter"); }
                    }, 100);
                };
                document.querySelectorAll("img").forEach(process);
                new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
                    if (n.nodeType !== 1) return;
                    if (n.tagName === "IMG") process(n); else if (n.querySelectorAll) n.querySelectorAll("img").forEach(process);
                }); }); }).observe(document.body, { childList: true, subtree: true });
            },

            colorInvert: function () {
                var s = document.createElement("style"); s.textContent = "img,video,canvas,picture,svg{filter:invert(100%)!important}"; document.head.appendChild(s);
                debugLog("colorInvert", "Applied");
            },

            glitch: function () {
                var to;
                addEventListener("scroll", function () {
                    document.body.style.transform = "translate(" + ((Math.random()-0.5)*4) + "px," + ((Math.random()-0.5)*3) + "px) skewX(" + ((Math.random()-0.5)*1.4) + "deg)";
                    document.body.style.textShadow = "1px 0 rgba(255,0,80,.35), -1px 0 rgba(0,220,255,.35)";
                    clearTimeout(to); to = setTimeout(function () { document.body.style.transform = document.body.style.textShadow = ""; }, 150);
                }, { passive: true });
                debugLog("glitch", "Attached");
            },

            ads: function () {
                var pool = [
                    { title: siteName + " Reader Pass+", desc: "Free viewing limit reached on " + siteName + ".", btn: "Unlock Unlimited $14.99/mo" },
                    { title: "TurboLoad VIP for " + siteName, desc: "Remove delays and unlock HD on " + siteName + ".", btn: "Start Free Trial" },
                    { title: siteName + " Ad-Shield Gold", desc: "Block popups on " + siteName + ".", btn: "Upgrade $9.99/mo" }
                ];
                var show = function () {
                    var ad = pool[Math.floor(Math.random()*pool.length)];
                    var o = document.createElement("div");
                    Object.assign(o.style, { position:"fixed", inset:"0", background:"rgba(0,0,0,.82)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:"9999999", fontFamily:"sans-serif" });
                    var box = document.createElement("div");
                    Object.assign(box.style, { background:"#fff", color:"#111", width:"90%", maxWidth:"420px", borderRadius:"12px", padding:"24px", textAlign:"center" });
                    var sec = CONFIG.adsCountdownSeconds;
                    var close = document.createElement("button"); close.textContent = "Wait " + sec + "s"; close.disabled = true;
                    Object.assign(close.style, { padding:"6px 12px", border:"none", borderRadius:"6px", background:"#e0e0e0", color:"#777" });
                    var h = document.createElement("h2"); h.textContent = ad.title;
                    var p = document.createElement("p"); p.textContent = ad.desc;
                    var btn = document.createElement("button"); btn.textContent = ad.btn;
                    Object.assign(btn.style, { width:"100%", background:"#ff3b30", color:"#fff", border:"none", borderRadius:"8px", padding:"14px", fontWeight:"bold", marginTop:"12px" });
                    box.append(close, h, p, btn); o.appendChild(box); document.body.appendChild(o);
                    var iv = setInterval(function () {
                        if (--sec > 0) close.textContent = "Wait " + sec + "s";
                        else { clearInterval(iv); close.disabled = false; close.textContent = "X"; close.style.background = "#111"; close.style.color = "#fff";
                            close.onclick = function () { o.remove(); setTimeout(show, CONFIG.adsNextDelayMs); }; }
                    }, 1000);
                };
                setTimeout(show, CONFIG.adsFirstDelayMs);
                debugLog("ads", "Scheduled");
            },

            choppyLag: function () {
                debugLog("choppyLag", CONFIG.choppyFreezeMs + "ms / " + CONFIG.choppyIntervalMs + "ms");
                var frozen = false;
                var prevent = function (e) { if (frozen) { e.preventDefault(); e.stopPropagation(); } };
                var keyP = function (e) { if (frozen && ["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].indexOf(e.key) !== -1) { e.preventDefault(); e.stopPropagation(); } };
                addEventListener("wheel", prevent, { passive:false, capture:true });
                addEventListener("touchmove", prevent, { passive:false, capture:true });
                addEventListener("keydown", keyP, { passive:false, capture:true });
                setInterval(function () {
                    frozen = true;
                    var ph = document.documentElement.style.overflow, pb = document.body.style.overflow;
                    document.documentElement.style.overflow = document.body.style.overflow = "hidden";
                    setTimeout(function () { frozen = false; document.documentElement.style.overflow = ph; document.body.style.overflow = pb; }, CONFIG.choppyFreezeMs);
                }, CONFIG.choppyIntervalMs);
            },

            botMathCaptcha: function () {
                var make = function () {
                    var d, q, res;
                    do {
                        d = Math.floor(Math.random() * (CONFIG.captchaDivisorMax - CONFIG.captchaDivisorMin + 1)) + CONFIG.captchaDivisorMin;
                        q = Math.floor(Math.random() * (CONFIG.captchaQuotientMax - CONFIG.captchaQuotientMin + 1)) + CONFIG.captchaQuotientMin;
                        res = d * q;
                    } while (res < CONFIG.captchaMinResult || res > CONFIG.captchaMaxResult);
                    return { d:d, q:q, res:res };
                };
                var show = function () {
                    var p = make();
                    var o = document.createElement("div");
                    Object.assign(o.style, { position:"fixed", inset:"0", background:"#f8fafc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:"9999999", fontFamily:"sans-serif", padding:"20px" });
                    var c = document.createElement("div");
                    Object.assign(c.style, { maxWidth:"440px", width:"100%", background:"#fff", border:"1px solid #e2e8f0", borderRadius:"10px", padding:"28px" });
                    c.innerHTML = "<div style='font-size:22px;font-weight:700'>" + siteName + "</div><div style='margin:6px 0 18px;color:#334155'>Checking if the site connection is secure</div>" +
                        "<div style='background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:18px;margin-bottom:16px'>" +
                        "<div id='math' style='font:700 20px monospace;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:12px;text-align:center;margin-bottom:12px'>What is " + p.res + " / " + p.d + " ?</div>" +
                        "<div style='display:flex;gap:8px'><input id='ans' type='number' placeholder='Answer' style='flex:1;padding:10px;border:1px solid #94a3b8;border-radius:6px'><button id='go' style='padding:10px 16px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600'>Verify</button></div>" +
                        "<div id='msg' style='font-size:12px;margin-top:8px;min-height:16px;color:#dc2626'></div></div>" +
                        "<p style='font-size:13px;color:#475569;margin:0 0 16px'>Automated bots overload servers. Solving this confirms you are human.</p>" +
                        "<div style='font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px;text-align:center'>Security Check</div>";
                    o.appendChild(c); document.body.appendChild(o);
                    var inp = c.querySelector("#ans"), btn = c.querySelector("#go"), msg = c.querySelector("#msg"), math = c.querySelector("#math");
                    var verify = function () {
                        if (parseInt(inp.value, 10) === p.q) {
                            btn.disabled = true; btn.textContent = "Verifying..."; btn.style.background = "#16a34a"; msg.style.color = "#16a34a"; msg.textContent = "Success. Redirecting...";
                            setTimeout(function () { o.remove(); setTimeout(show, CONFIG.captchaRepeatDelayMs); }, 1000);
                        } else {
                            msg.textContent = "Incorrect. New challenge."; inp.value = ""; p = make(); math.textContent = "What is " + p.res + " / " + p.d + " ?";
                        }
                    };
                    btn.onclick = verify; inp.onkeydown = function (e) { if (e.key === "Enter") verify(); };
                };
                setTimeout(show, CONFIG.captchaFirstDelayMs);
            },

            slowMoMedia: function () {
                debugLog("slowMoMedia", CONFIG.slowMoRate + "x");
                var done = new WeakSet();
                var force = function (m) { if (m && m.playbackRate !== CONFIG.slowMoRate) m.playbackRate = CONFIG.slowMoRate; };
                var apply = function (m) { if (!m || done.has(m)) return; done.add(m); force(m); m.addEventListener("ratechange", function(){force(m);}, true); m.addEventListener("play", function(){force(m);}, true); };
                document.querySelectorAll("video,audio").forEach(apply);
                new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
                    if (n.nodeType!==1) return; if (n.tagName==="VIDEO"||n.tagName==="AUDIO") apply(n); else if (n.querySelectorAll) n.querySelectorAll("video,audio").forEach(apply);
                }); }); }).observe(document.documentElement, {childList:true,subtree:true});
                setInterval(function () { document.querySelectorAll("video,audio").forEach(force); }, 800);
            },

            volumeCreep: function () {
                debugLog("volumeCreep", "-" + (CONFIG.volumeStep*100) + "% / " + (CONFIG.volumeIntervalMs/1000) + "s");
                var targets = new WeakMap();
                setInterval(function () {
                    document.querySelectorAll("video,audio").forEach(function (m) {
                        if (m.paused) return;
                        var cur = targets.has(m) ? targets.get(m) : m.volume;
                        var next = Math.max(0, +(cur - CONFIG.volumeStep).toFixed(2));
                        targets.set(m, next); m.volume = next;
                        if (next <= 0) { m.muted = true; m.volume = 0; }
                    });
                }, CONFIG.volumeIntervalMs);
            },

            fakeBuffering: function () {
                debugLog("fakeBuffering", CONFIG.fakeBufferPauseMs + "ms / " + CONFIG.fakeBufferIntervalMs + "ms");
                setInterval(function () {
                    [].slice.call(document.querySelectorAll("video")).filter(function(v){return !v.paused;}).forEach(function (v) {
                        v.pause();
                        var r = v.getBoundingClientRect(); if (!r.width || !r.height) return;
                        var ov = document.createElement("div");
                        Object.assign(ov.style, { position:"fixed", top:r.top+"px", left:r.left+"px", width:r.width+"px", height:r.height+"px",
                            background:"rgba(0,0,0,.55)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:"9999997", pointerEvents:"none" });
                        var sp = document.createElement("div");
                        Object.assign(sp.style, { width:"44px", height:"44px", border:"4px solid rgba(255,255,255,.3)", borderTop:"4px solid #fff", borderRadius:"50%" });
                        sp.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}], {duration:900, iterations:Infinity});
                        ov.appendChild(sp); document.body.appendChild(ov);
                        setTimeout(function () { ov.remove(); v.play().catch(function(){}); }, CONFIG.fakeBufferPauseMs);
                    });
                }, CONFIG.fakeBufferIntervalMs);
            },

            lowBandwidthBanner: function () {
                var b = document.createElement("div");
                b.textContent = "Unstable connection to " + siteName + " – Low-Bandwidth Mode.";
                Object.assign(b.style, { position:"fixed", top:"0", left:"0", width:"100%", background:"#fef08a", color:"#854d0e",
                    padding:"8px 12px", font:"bold 13px sans-serif", textAlign:"center", borderBottom:"1px solid #eab308", zIndex:"9999998" });
                document.body.appendChild(b); document.body.style.paddingTop = "34px";
                var s = document.createElement("style");
                s.textContent = "img,video{opacity:" + CONFIG.lowBandwidthOpacity + "!important;filter:grayscale(" + CONFIG.lowBandwidthGrayscale + "%)!important}";
                document.head.appendChild(s);
                debugLog("lowBandwidthBanner", "Applied");
            },

            videoAd: function () {
                debugLog("videoAd", "Forced-watch shorts enabled");
                var toEmbed = function (url) {
                    var m = url.match(/(?:shorts\/|embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                    return m ? "https://www.youtube.com/embed/" + m[1] + "?autoplay=1&mute=1&rel=0&modestbranding=1" : url;
                };
                var show = function () {
                    if (!CONFIG.videoAdSources || !CONFIG.videoAdSources.length) return;
                    var src = CONFIG.videoAdSources[Math.floor(Math.random() * CONFIG.videoAdSources.length)];
                    var embed = toEmbed(src);
                    debugLog("videoAd", "Showing: " + src);

                    var o = document.createElement("div");
                    Object.assign(o.style, {
                        position:"fixed", inset:"0", background:"rgba(0,0,0,0.92)", zIndex:"9999999",
                        display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                        fontFamily:"sans-serif", color:"#fff"
                    });

                    var frameWrap = document.createElement("div");
                    Object.assign(frameWrap.style, { width:"min(92vw, 420px)", aspectRatio:"9/16", background:"#000", borderRadius:"12px", overflow:"hidden", boxShadow:"0 12px 40px rgba(0,0,0,0.6)" });
                    var iframe = document.createElement("iframe");
                    iframe.src = embed;
                    iframe.allow = "autoplay; encrypted-media";
                    iframe.setAttribute("allowfullscreen", "");
                    Object.assign(iframe.style, { width:"100%", height:"100%", border:"none" });
                    frameWrap.appendChild(iframe);

                    var sec = CONFIG.videoAdForcedWatchSeconds;
                    var close = document.createElement("button");
                    close.textContent = "Wait " + sec + "s";
                    close.disabled = true;
                    Object.assign(close.style, {
                        marginTop:"16px", padding:"10px 22px", fontSize:"15px", fontWeight:"700",
                        border:"none", borderRadius:"8px", background:"#444", color:"#aaa", cursor:"not-allowed"
                    });

                    o.append(frameWrap, close);
                    document.body.appendChild(o);

                    var iv = setInterval(function () {
                        if (--sec > 0) {
                            close.textContent = "Wait " + sec + "s";
                        } else {
                            clearInterval(iv);
                            close.disabled = false;
                            close.textContent = "Continue";
                            close.style.background = "#fff";
                            close.style.color = "#111";
                            close.style.cursor = "pointer";
                            close.onclick = function () {
                                o.remove();
                                debugLog("videoAd", "Closed. Next in " + (CONFIG.videoAdNextDelayMs/1000) + "s");
                                setTimeout(show, CONFIG.videoAdNextDelayMs);
                            };
                        }
                    }, 1000);
                };
                setTimeout(show, CONFIG.videoAdFirstDelayMs);
            },

            siteBan: function () {
                debugLog("siteBan", "Hard lock active — clicks blocked, bars freeze randomly");

                var blocker = document.createElement("div");
                Object.assign(blocker.style, {
                    position: "fixed", inset: "0", zIndex: "2147483646",
                    background: "transparent", cursor: "not-allowed"
                });
                var swallow = function (e) { e.preventDefault(); e.stopPropagation(); };
                blocker.addEventListener("click", swallow, true);
                blocker.addEventListener("mousedown", swallow, true);
                blocker.addEventListener("pointerdown", swallow, true);
                blocker.addEventListener("touchstart", swallow, true);
                document.body.appendChild(blocker);
                window.addEventListener("click", swallow, true);
                window.addEventListener("mousedown", swallow, true);
                window.addEventListener("pointerdown", swallow, true);
                window.addEventListener("touchstart", swallow, true);

                var applyBar = function (el) {
                    if (el.dataset.siteBanBar) return;
                    el.dataset.siteBanBar = "1";

                    var freezeAt = CONFIG.siteBanFreezeMin + Math.floor(Math.random() * (CONFIG.siteBanFreezeMax - CONFIG.siteBanFreezeMin + 1));

                    var wrap = document.createElement("div");
                    Object.assign(wrap.style, {
                        position: "absolute", left: "8px", right: "8px", bottom: "6px",
                        height: "14px", background: "rgba(0,0,0,0.35)", borderRadius: "7px",
                        zIndex: "100", display: "flex", alignItems: "center", padding: "0 5px",
                        pointerEvents: "none", backdropFilter: "blur(2px)"
                    });
                    var track = document.createElement("div");
                    Object.assign(track.style, { flex: "1", height: "4px", background: "rgba(255,255,255,0.18)", borderRadius: "2px", overflow: "hidden" });
                    var fill = document.createElement("div");
                    Object.assign(fill.style, { width: "0%", height: "100%", background: "rgba(255,255,255,0.7)", borderRadius: "2px", transition: "width 0.25s linear" });
                    var label = document.createElement("span");
                    Object.assign(label.style, { color: "rgba(255,255,255,0.75)", font: "500 9px sans-serif", marginLeft: "5px", whiteSpace: "nowrap" });
                    label.textContent = "0%";
                    track.appendChild(fill);
                    wrap.append(track, label);

                    var parent = el.parentElement;
                    if (parent && getComputedStyle(parent).position === "static") parent.style.position = "relative";
                    if (parent) parent.appendChild(wrap);

                    var start = performance.now();
                    var tick = setInterval(function () {
                        var p = Math.min(1, (performance.now() - start) / CONFIG.siteBanLoadDurationMs);
                        var pct = Math.floor(p * freezeAt);
                        fill.style.width = pct + "%";
                        label.textContent = pct + "%";
                        if (p >= 1) clearInterval(tick);
                    }, 180);
                };

                var scan = function () {
                    document.querySelectorAll("img, video").forEach(applyBar);
                };
                scan();
                new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
            }
        };

        // If BAN keyword matched, force siteBan and skip random selection
        if (banMatched && FEATURES.siteBan) {
            features.siteBan();
            showIndicator("siteBan");
            return;
        }

        // Normal friction selection (only if TARGET matched)
        if (!matched) return;

        var featureRan = false;

        var hasLargeVideo = function () {
            var vids = document.querySelectorAll("video");
            for (var i = 0; i < vids.length; i++) {
                var w = vids[i].videoWidth || vids[i].width || vids[i].getBoundingClientRect().width || 0;
                if (w >= CONFIG.videoMinWidthPx) return true;
            }
            return false;
        };

        var selectAndRun = function () {
            if (featureRan) return;
            var large = hasLargeVideo();
            debugLog("selector", "Large video (≥" + CONFIG.videoMinWidthPx + "px): " + large);
            var pool = Object.keys(FEATURES).filter(function (k) {
                if (k === "siteBan") return false;
                return FEATURES[k] === true && (large || VIDEO_DEPENDENT.indexOf(k) === -1);
            });
            debugLog("selector", "Pool: [" + pool.join(", ") + "]");
            if (!pool.length) return;
            var pick = pool[Math.floor(Math.random() * pool.length)];
            debugLog("selector", "Selected: " + pick);
            if (features[pick]) {
                featureRan = true;
                features[pick]();
                showIndicator(pick);
            }
        };

        selectAndRun();
        // Late check only if nothing ran yet (e.g. video features were the only options and no video existed)
        setTimeout(function () {
            if (featureRan) return;
            if (hasLargeVideo()) {
                debugLog("selector", "Late video check");
                selectAndRun();
            }
        }, 2500);
    };

    if (document.readyState === "complete") runScript();
    else addEventListener("load", runScript);
})();
