/* =========================================================
   十三行行動博物館 - 主互動腳本
   ========================================================= */

(function () {
    'use strict';

    /* ---------- 通用：DOM 就緒 ---------- */
    document.addEventListener('DOMContentLoaded', init);

    function init() {
        setupLockedUnits();
        setupSidebarNav();
        setupMap();
        setupTimeSlider();
        setupHouseInteraction();   // 1-2 建築互動
        setupHouseRotation();      // 1-2 拖曳旋轉
        setupFlipCards();          // 1-2 六大原因翻牌卡
        setupSpoilers();           // 1-1 模糊揭示
        setupAccordion();          // 1-1 手風琴 FAQ
        setupMysteryBox();         // 1-3 文物盲盒
        setupQuiz();
        setupQuizBank();
        setupRevealOnScroll();
        setupSkeletonLoading();
    }

    /* ====================================================
       1. 鎖定單元：滑鼠經過顯示提示
       ==================================================== */
    function setupLockedUnits() {
        const tip = document.getElementById('floatingTip');
        const lockedItems = document.querySelectorAll('.unit-item.is-locked');

        lockedItems.forEach(item => {
            const btn = item.querySelector('.unit-item__btn');
            if (!btn) return;

            btn.addEventListener('mouseenter', e => showTip(e, '此單元尚未開放，敬請期待'));
            btn.addEventListener('mousemove', moveTip);
            btn.addEventListener('mouseleave', hideTip);
            btn.addEventListener('click', e => {
                e.preventDefault();
                shakeElement(item);
            });
        });

        function showTip(e, text) {
            tip.textContent = text;
            tip.hidden = false;
            moveTip(e);
        }
        function moveTip(e) {
            tip.style.left = e.clientX + 'px';
            tip.style.top  = e.clientY + 'px';
        }
        function hideTip() {
            tip.hidden = true;
        }
    }

    function shakeElement(el) {
        el.style.animation = 'none';
        // force reflow
        void el.offsetWidth;
        el.style.animation = 'shake 380ms';
        setTimeout(() => { el.style.animation = ''; }, 400);
    }

    /* ====================================================
       2. 側邊單元導覽：點擊子單元跳轉並更新樣式
       ==================================================== */
    function setupSidebarNav() {
        const subLinks = document.querySelectorAll('.sub-link');
        subLinks.forEach(link => {
            link.addEventListener('click', () => {
                subLinks.forEach(l => l.classList.remove('is-current'));
                link.classList.add('is-current');
            });
        });

        // 使用 IntersectionObserver 在滾動時自動高亮目前單元
        const sections = document.querySelectorAll('.sub-section');
        if (!('IntersectionObserver' in window) || sections.length === 0) return;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const id = entry.target.id;
                    subLinks.forEach(l => {
                        l.classList.toggle('is-current', l.getAttribute('href') === '#' + id);
                    });
                }
            });
        }, { rootMargin: '-30% 0px -60% 0px' });

        sections.forEach(s => observer.observe(s));
    }

    /* ====================================================
       3. 子單元 1-1：地圖互動 Tooltip
       ==================================================== */
    function setupMap() {
        const mapFrame = document.querySelector('.map-frame');
        const spots = document.querySelectorAll('.map-spot');
        const tooltip = document.querySelector('.map-tooltip');
        if (!mapFrame || !tooltip || spots.length === 0) return;

        const data = {
            site: {
                era:   '距今約 1500 年',
                title: '十三行遺址',
                desc:  '位於淡水河口南岸，是台灣鐵器時代最具代表性的聚落遺址，1957 年被發現。'
            },
            mountain: {
                era:   '史前環境',
                title: '觀音山',
                desc:  '觀音山的安山岩是十三行人重要的石器原料來源，遺址北側可遠眺其山形。'
            },
            estuary: {
                era:   '史前環境',
                title: '淡水河出海口',
                desc:  '潮汐交會處，十三行人在此捕魚、撿貝，並與外界進行海上貿易。'
            }
        };

        spots.forEach(spot => {
            const key = spot.dataset.spot;
            const info = data[key];
            if (!info) return;

            spot.addEventListener('mouseenter', () => showSpot(spot, info));
            spot.addEventListener('mouseleave', hideSpot);
            spot.addEventListener('focus', () => showSpot(spot, info));
            spot.addEventListener('blur', hideSpot);
        });

        function showSpot(spot, info) {
            tooltip.querySelector('.map-tooltip__era').textContent   = info.era;
            tooltip.querySelector('.map-tooltip__title').textContent = info.title;
            tooltip.querySelector('.map-tooltip__desc').textContent  = info.desc;

            const dot = spot.querySelector('.map-spot__dot');
            const rect = mapFrame.getBoundingClientRect();
            const dotRect = dot.getBoundingClientRect();

            tooltip.style.left = (dotRect.left - rect.left + dotRect.width / 2) + 'px';
            tooltip.style.top  = (dotRect.top  - rect.top) + 'px';
            tooltip.hidden = false;
        }
        function hideSpot() { tooltip.hidden = true; }
    }

    /* ====================================================
       4. 時光滑桿：圖層 cross-fade + 顏色平滑內插
       ==================================================== */
    function setupTimeSlider() {
        const range  = document.getElementById('timeRange');
        const yearEl = document.getElementById('timeYear');
        const eraEl  = document.getElementById('timeEra');
        const svg    = document.getElementById('estuaryMap');
        if (!range || !yearEl || !eraEl || !svg) return;

        // 四個時代的關鍵幀：位置（0-100）、配色、年代
        const stages = [
            {
                key: 'prehistoric', name: '史前', year: '距今 1500 年', at: 0,
                colors: {
                    sky1: '#B5D9D4', sky2: '#E4EBE2',
                    water1: '#3A6F8A', water2: '#1F3A52',
                    land1: '#9DAA7A', land2: '#6E7A55',
                    mtn1: '#5A6B45',  mtn2: '#2E3A1F'
                }
            },
            {
                key: 'qing', name: '清領', year: '西元 1750 年', at: 33,
                colors: {
                    sky1: '#F0D8A0', sky2: '#FAE8C8',
                    water1: '#4A7DA0', water2: '#2A5070',
                    land1: '#D4B888', land2: '#A88A5C',
                    mtn1: '#7A6B4D',  mtn2: '#4D4030'
                }
            },
            {
                key: 'japanese', name: '日治', year: '西元 1920 年', at: 66,
                colors: {
                    sky1: '#D0D8E0', sky2: '#E8ECF0',
                    water1: '#5A7895', water2: '#3A506B',
                    land1: '#B8A890', land2: '#88775A',
                    mtn1: '#6E7060',  mtn2: '#3E4030'
                }
            },
            {
                key: 'modern', name: '現代', year: '西元 2025 年', at: 100,
                colors: {
                    sky1: '#A8C8E8', sky2: '#D8E5F0',
                    water1: '#5A8DBA', water2: '#2E5E80',
                    land1: '#C8C2B5', land2: '#9A968A',
                    mtn1: '#88927A',  mtn2: '#4A5340'
                }
            }
        ];

        // 取得四組漸層 stop 節點
        const stops = {
            sky1: document.getElementById('skyStop1'),
            sky2: document.getElementById('skyStop2'),
            water1: document.getElementById('waterStop1'),
            water2: document.getElementById('waterStop2'),
            land1: document.getElementById('landStop1'),
            land2: document.getElementById('landStop2'),
            mtn1: document.getElementById('mtnStop1'),
            mtn2: document.getElementById('mtnStop2')
        };

        const eraLayers = svg.querySelectorAll('.era-layer');

        /* --- 工具函式 --- */
        function hexToRgb(hex) {
            const h = hex.replace('#', '');
            return {
                r: parseInt(h.slice(0, 2), 16),
                g: parseInt(h.slice(2, 4), 16),
                b: parseInt(h.slice(4, 6), 16)
            };
        }
        function rgbToHex(r, g, b) {
            const to = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
            return `#${to(r)}${to(g)}${to(b)}`;
        }
        function lerpColor(c1, c2, t) {
            const a = hexToRgb(c1), b = hexToRgb(c2);
            return rgbToHex(
                a.r + (b.r - a.r) * t,
                a.g + (b.g - a.g) * t,
                a.b + (b.b - a.b) * t
            );
        }
        function clamp(v, lo, hi) {
            return Math.max(lo, Math.min(hi, v));
        }
        function smoothstep(t) {
            // 平滑曲線（緩入緩出）
            t = clamp(t, 0, 1);
            return t * t * (3 - 2 * t);
        }

        function update() {
            const v = parseFloat(range.value);

            // 找出當前 v 落在哪兩個時代之間
            let i = 0;
            while (i < stages.length - 1 && v > stages[i + 1].at) i++;
            const a = stages[i];
            const b = stages[Math.min(i + 1, stages.length - 1)];
            const span = Math.max(1, b.at - a.at);
            const tRaw = (v - a.at) / span;
            const t = smoothstep(tRaw);

            // ① 內插顏色並套用到漸層 stop
            Object.keys(stops).forEach(k => {
                if (!stops[k]) return;
                const c = lerpColor(a.colors[k], b.colors[k], t);
                stops[k].setAttribute('stop-color', c);
            });

            // ② 各時代圖層的 cross-fade
            eraLayers.forEach(layer => {
                const stage = stages.find(s => s.key === layer.dataset.era);
                if (!stage) return;
                const dist = Math.abs(v - stage.at);
                // 33 距離為一個區段：在此距離內線性淡出
                const op = clamp(1 - dist / 33, 0, 1);
                layer.setAttribute('opacity', op.toFixed(3));
            });

            // ③ 文字標籤：以最接近者為準
            let nearest = stages[0];
            let bestDist = Math.abs(v - nearest.at);
            stages.forEach(s => {
                const d = Math.abs(v - s.at);
                if (d < bestDist) { bestDist = d; nearest = s; }
            });
            yearEl.textContent = nearest.year;
            eraEl.textContent  = nearest.name;
            range.setAttribute('aria-valuenow', String(Math.round(v)));
        }

        range.addEventListener('input', update);
        range.addEventListener('change', update);
        update();
    }

    /* ====================================================
       5. 子單元 1-2 重點：建築部位懸浮互動
       ==================================================== */
    function setupHouseInteraction() {
        const stage = document.getElementById('houseStage');
        const svg   = document.querySelector('.house-svg');
        const parts = document.querySelectorAll('.house-part');
        const callouts = document.querySelectorAll('.part-callouts .callout');
        const cards = document.querySelectorAll('#infoPanel .info-card');
        if (!stage || parts.length === 0) return;

        let activeKey = null;

        parts.forEach(part => {
            const key = part.dataset.part;

            part.addEventListener('mouseenter', () => activatePart(key));
            part.addEventListener('focus',      () => activatePart(key));
            part.addEventListener('mouseleave', () => deactivatePart(key));
            part.addEventListener('blur',       () => deactivatePart(key));

            // 點擊：鎖定該部位（再點一次取消）
            part.addEventListener('click', () => {
                if (part.classList.contains('is-active')) {
                    part.classList.remove('is-active');
                    deactivatePart(key);
                } else {
                    parts.forEach(p => p.classList.remove('is-active'));
                    part.classList.add('is-active');
                    activatePart(key, true);
                }
            });
        });

        function activatePart(key, locked = false) {
            activeKey = key;
            svg.classList.add('has-hover');

            callouts.forEach(c => {
                c.classList.toggle('is-on', c.dataset.for === key);
            });

            showCard(key);
        }

        function deactivatePart(key) {
            // 若有鎖定中的部位則不要解除
            const lockedPart = document.querySelector('.house-part.is-active');
            if (lockedPart) {
                activatePart(lockedPart.dataset.part, true);
                return;
            }
            activeKey = null;
            svg.classList.remove('has-hover');
            callouts.forEach(c => c.classList.remove('is-on'));
            showCard('default');
        }

        function showCard(key) {
            cards.forEach(c => {
                const match = c.dataset.info === key;
                c.hidden = !match;
            });
        }
    }

    /* ====================================================
       6. 建築 3D 旋轉：拖曳與按鈕控制
       ==================================================== */
    function setupHouseRotation() {
        const wrap = document.getElementById('house3D');
        const svg  = document.querySelector('.house-svg');
        if (!wrap || !svg) return;

        let rotY = 0;
        let rotX = -6;
        let dragging = false;
        let startX = 0, startY = 0;
        let startRotY = 0, startRotX = 0;

        function apply() {
            svg.style.setProperty('--rot-y', rotY + 'deg');
            svg.style.setProperty('--rot-x', rotX + 'deg');
        }

        // 滑鼠拖曳
        wrap.addEventListener('pointerdown', e => {
            // 若點到建築部位（按鈕），不啟動拖曳，避免衝突
            if (e.target.closest('.house-part')) return;
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startRotY = rotY;
            startRotX = rotX;
            wrap.setPointerCapture(e.pointerId);
        });
        wrap.addEventListener('pointermove', e => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            rotY = startRotY + dx * 0.4;
            rotX = Math.max(-25, Math.min(15, startRotX - dy * 0.25));
            apply();
        });
        wrap.addEventListener('pointerup', e => {
            dragging = false;
            try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
        });
        wrap.addEventListener('pointercancel', () => { dragging = false; });

        // 控制按鈕
        document.querySelectorAll('.ctrl-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const act = btn.dataset.rotate;
                if (act === 'left')  rotY -= 25;
                if (act === 'right') rotY += 25;
                if (act === 'reset') { rotY = 0; rotX = -6; }
                apply();
            });
        });

        apply();
    }

    /* ====================================================
       7. 子單元 1-3：證據點選測驗
       ==================================================== */
    function setupQuiz() {
        const quiz = document.getElementById('quiz');
        if (!quiz) return;
        const options = quiz.querySelectorAll('.quiz-opt');
        const feedback = document.getElementById('quizFeedback');
        let answered = false;

        options.forEach(opt => {
            opt.addEventListener('click', () => {
                if (answered) return;
                const correct = opt.dataset.correct === 'true';

                if (correct) {
                    answered = true;
                    options.forEach(o => o.disabled = true);
                    opt.classList.add('is-correct');
                    feedback.textContent = '答對了！「煉鐵爐渣」是十三行人擁有煉鐵技術的直接證據，這也是十三行文化最具代表性的特徵之一。';
                    feedback.className = 'quiz__feedback is-correct';
                    celebrate();
                } else {
                    opt.classList.add('is-wrong');
                    feedback.textContent = '再想想看～這個文物雖然是十三行重要的器物，但無法直接證明「煉鐵」這個行為。';
                    feedback.className = 'quiz__feedback is-wrong';
                    setTimeout(() => opt.classList.remove('is-wrong'), 600);
                }
            });
        });
    }

    /* ====================================================
       5.5  翻牌卡 (Flip Cards)
       ==================================================== */
    function setupFlipCards() {
        const cards = document.querySelectorAll('.flip-card');
        if (cards.length === 0) return;

        cards.forEach(card => {
            const flip = () => card.classList.toggle('is-flipped');

            card.addEventListener('click', flip);
            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    flip();
                }
            });
        });
    }

    /* ====================================================
       5.6  模糊揭示 (Spoiler Reveal)
       ==================================================== */
    function setupSpoilers() {
        const spoilers = document.querySelectorAll('.spoiler');
        if (spoilers.length === 0) return;

        spoilers.forEach(box => {
            const trigger = box.querySelector('.spoiler__answer');
            if (!trigger) return;

            const reveal = () => {
                if (box.classList.contains('is-revealed')) return;
                box.classList.add('is-revealed');
            };

            trigger.addEventListener('click', reveal);
            trigger.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    reveal();
                }
            });
        });
    }

    /* ====================================================
       5.7  手風琴 FAQ (Accordion)
       ==================================================== */
    function setupAccordion() {
        const accordions = document.querySelectorAll('.accordion');
        if (accordions.length === 0) return;

        accordions.forEach(acc => {
            const items = acc.querySelectorAll('.accordion__item');
            items.forEach(item => {
                const head = item.querySelector('.accordion__head');
                if (!head) return;

                head.addEventListener('click', () => {
                    const isOpen = item.classList.contains('is-open');
                    // 同一組內互斥：開新的時關掉其他（如要允許多開可註解這段）
                    items.forEach(other => {
                        other.classList.remove('is-open');
                        const h = other.querySelector('.accordion__head');
                        if (h) h.setAttribute('aria-expanded', 'false');
                    });
                    if (!isOpen) {
                        item.classList.add('is-open');
                        head.setAttribute('aria-expanded', 'true');
                    }
                });
            });
        });
    }

    /* ====================================================
       5.8  文物盲盒 (Mystery Box)
       ==================================================== */
    function setupMysteryBox() {
        const box = document.getElementById('mysteryBox');
        if (!box) return;

        const boxImg     = document.getElementById('mysteryBoxImg');
        const svgHolder  = document.getElementById('mysterySvg');
        const info       = document.getElementById('mysteryInfo');
        const chip       = document.getElementById('mysteryChip');
        const nameEl     = document.getElementById('mysteryName');
        const enEl       = document.getElementById('mysteryEn');
        const descEl     = document.getElementById('mysteryDesc');
        const statsEl    = document.getElementById('mysteryStats');
        const btn        = document.getElementById('mysteryBtn');
        const btnText    = document.getElementById('mysteryBtnText');
        const countEl    = document.getElementById('mysteryCount');

        let openCount = 0;
        let lastIndex = -1;

        const ART = [
            {
                name: '人面陶罐', en: 'ANTHROPOMORPHIC POT',
                rare: '★★★★★', era: '距今 1500 年', found: '數件', tag: '鎮館之寶',
                svg: `<defs><radialGradient id="potG" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#D9B888"/><stop offset="100%" stop-color="#6B4A2A"/></radialGradient></defs>
                      <ellipse cx="50" cy="60" rx="32" ry="28" fill="url(#potG)" stroke="#3D2A18" stroke-width="2"/>
                      <ellipse cx="50" cy="34" rx="20" ry="7" fill="#A88A5C" stroke="#3D2A18" stroke-width="2"/>
                      <circle cx="42" cy="56" r="3" fill="#1F1208"/>
                      <circle cx="58" cy="56" r="3" fill="#1F1208"/>
                      <path d="M42 70 Q50 76 58 70" fill="none" stroke="#1F1208" stroke-width="2" stroke-linecap="round"/>`,
                desc: '十三行文化最具代表性的器物。陶罐肩部塑有一張<b>圓眼凸鼻的人臉</b>，推測與祭祀、葬儀或祖靈信仰有關，是台灣考古學界公認的「<b>鎮館之寶</b>」。'
            },
            {
                name: '玻璃珠', en: 'GLASS BEADS',
                rare: '★★★★', era: '距今 1500–800 年', found: '數千顆', tag: '貿易證據',
                svg: `<defs><radialGradient id="bdG" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#9FD3F0"/><stop offset="100%" stop-color="#1F3A5F"/></radialGradient></defs>
                      <circle cx="35" cy="40" r="14" fill="url(#bdG)" stroke="#0F2238" stroke-width="2"/>
                      <circle cx="65" cy="55" r="11" fill="#E8A845" stroke="#6B4A2A" stroke-width="2"/>
                      <circle cx="48" cy="72" r="9" fill="#7FB3D5" stroke="#1F3A5F" stroke-width="2"/>
                      <circle cx="35" cy="40" r="4" fill="#fff" opacity="0.7"/>`,
                desc: '遺址中出土數千顆，色彩繽紛。化學分析顯示部分來自<b>東南亞</b>，是十三行人參與<b>海洋貿易網</b>的直接證據。在當時可能等同於今天的「珠寶」。'
            },
            {
                name: '煉鐵爐渣', en: 'IRON SLAG',
                rare: '★★★', era: '距今 1500 年', found: '大量', tag: '冶金證據',
                svg: `<path d="M22 70 L48 28 L74 70 Z" fill="#5A5A5A" stroke="#1F1F1F" stroke-width="2"/>
                      <path d="M30 70 L48 40 L66 70 Z" fill="#3A3A3A"/>
                      <circle cx="48" cy="55" r="6" fill="#FF7A45"/>
                      <circle cx="40" cy="62" r="2" fill="#FFB07A"/>
                      <circle cx="56" cy="62" r="2" fill="#FFB07A"/>`,
                desc: '煉鐵後留下的<b>黑色金屬殘渣</b>，內含未提煉乾淨的鐵。它是十三行人擁有「<b>煉鐵技術</b>」最直接的證據，也是十三行被歸為鐵器時代的關鍵物證。'
            },
            {
                name: '骨針與骨器', en: 'BONE NEEDLES',
                rare: '★★', era: '距今 1500 年', found: '少量', tag: '生活工具',
                svg: `<rect x="20" y="48" width="55" height="3" fill="#E8DFC9" stroke="#6B4A2A" stroke-width="1.2"/>
                      <circle cx="22" cy="49.5" r="2.5" fill="none" stroke="#6B4A2A" stroke-width="1.2"/>
                      <rect x="22" y="58" width="50" height="3" fill="#D9C8A8" stroke="#6B4A2A" stroke-width="1.2"/>
                      <circle cx="24" cy="59.5" r="2.5" fill="none" stroke="#6B4A2A" stroke-width="1.2"/>
                      <rect x="20" y="68" width="58" height="3" fill="#E8DFC9" stroke="#6B4A2A" stroke-width="1.2"/>
                      <circle cx="22" cy="69.5" r="2.5" fill="none" stroke="#6B4A2A" stroke-width="1.2"/>`,
                desc: '由<b>獸骨</b>磨製而成，用於縫製<em>樹皮布、獸皮、麻布</em>等衣物。骨針的存在告訴我們，十三行人已有<b>紡織與縫紉</b>技術，能製作合身的衣物。'
            },
            {
                name: '貝類飾品', en: 'SHELL ORNAMENTS',
                rare: '★★★', era: '距今 1500 年', found: '中等', tag: '裝飾品',
                svg: `<defs><radialGradient id="shG" cx="40%" cy="40%" r="70%"><stop offset="0%" stop-color="#FFF8E8"/><stop offset="100%" stop-color="#C8A878"/></radialGradient></defs>
                      <path d="M50 20 Q78 28 76 60 Q74 80 50 82 Q26 80 24 60 Q22 28 50 20 Z" fill="url(#shG)" stroke="#6B4A2A" stroke-width="2"/>
                      <path d="M50 25 Q70 32 70 58" fill="none" stroke="#6B4A2A" stroke-width="1" opacity="0.5"/>
                      <path d="M50 30 Q65 36 65 56" fill="none" stroke="#6B4A2A" stroke-width="1" opacity="0.5"/>
                      <path d="M50 35 Q60 40 60 54" fill="none" stroke="#6B4A2A" stroke-width="1" opacity="0.5"/>`,
                desc: '用<b>螺、貝殼</b>磨製成耳飾、項鍊或腕飾。某些貝種來自外地，顯示他們會<em>專門挑選稀有貝類</em>，並擁有美學概念與身份象徵的意識。'
            },
            {
                name: '青銅錢幣', en: 'CHINESE COINS',
                rare: '★★★★', era: '唐宋時期', found: '數十枚', tag: '舶來品',
                svg: `<defs><linearGradient id="coG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#C8A85C"/><stop offset="100%" stop-color="#6B5A2A"/></linearGradient></defs>
                      <circle cx="50" cy="50" r="32" fill="url(#coG)" stroke="#3D2A18" stroke-width="2"/>
                      <rect x="42" y="42" width="16" height="16" fill="#3D2A18"/>
                      <text x="36" y="38" font-size="8" fill="#3D2A18" font-weight="700">開</text>
                      <text x="56" y="38" font-size="8" fill="#3D2A18" font-weight="700">元</text>
                      <text x="36" y="74" font-size="8" fill="#3D2A18" font-weight="700">通</text>
                      <text x="56" y="74" font-size="8" fill="#3D2A18" font-weight="700">寶</text>`,
                desc: '中央方孔圓形錢，多為<b>「開元通寶」</b>或宋代銅錢。這些是來自<em>中國的舶來品</em>，可能透過貿易、漂流或交換流入，是中台兩岸早期接觸的物證。'
            },
            {
                name: '磨製石斧', en: 'POLISHED STONE AXE',
                rare: '★★', era: '距今 1500 年', found: '常見', tag: '日常工具',
                svg: `<polygon points="38,20 62,20 70,75 30,75" fill="#7E7E7E" stroke="#2E2E2E" stroke-width="2"/>
                      <polygon points="38,20 62,20 60,32 40,32" fill="#5A5A5A" stroke="#2E2E2E" stroke-width="2"/>
                      <line x1="40" y1="40" x2="60" y2="40" stroke="#2E2E2E" stroke-width="1" opacity="0.4"/>
                      <line x1="40" y1="52" x2="60" y2="52" stroke="#2E2E2E" stroke-width="1" opacity="0.4"/>
                      <line x1="40" y1="64" x2="60" y2="64" stroke="#2E2E2E" stroke-width="1" opacity="0.4"/>`,
                desc: '用<b>觀音山安山岩</b>磨製而成，是<em>砍伐木材、加工建材</em>的主要工具。雖然此時已有鐵器，但石斧仍因取材方便、堅固耐用而被廣泛使用。'
            },
            {
                name: '陶罐（生活器）', en: 'DAILY POTTERY',
                rare: '★', era: '距今 1500 年', found: '極大量', tag: '出土最多',
                svg: `<defs><linearGradient id="cpG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#D9B888"/><stop offset="100%" stop-color="#8B6A3A"/></linearGradient></defs>
                      <ellipse cx="50" cy="78" rx="26" ry="6" fill="#5A3F1A" opacity="0.4"/>
                      <path d="M30 30 Q28 50 32 72 L68 72 Q72 50 70 30 Q60 26 50 27 Q40 26 30 30 Z" fill="url(#cpG)" stroke="#3D2A18" stroke-width="2"/>
                      <ellipse cx="50" cy="30" rx="20" ry="5" fill="#A88A5C" stroke="#3D2A18" stroke-width="2"/>
                      <line x1="34" y1="48" x2="66" y2="48" stroke="#3D2A18" stroke-width="0.8" opacity="0.4"/>
                      <line x1="33" y1="58" x2="67" y2="58" stroke="#3D2A18" stroke-width="0.8" opacity="0.4"/>`,
                desc: '一般家庭用來<b>盛水、貯糧、烹煮</b>的陶器，數量極多，因此在遺址中以<em>碎陶片</em>的形式廣泛分布。每一片陶片都是當時生活的痕跡。'
            }
        ];

        countEl.textContent = `已開啟 ${openCount} 次　·　共 ${ART.length} 種文物`;

        function pickRandom() {
            if (ART.length === 1) return 0;
            let idx;
            do {
                idx = Math.floor(Math.random() * ART.length);
            } while (idx === lastIndex);
            lastIndex = idx;
            return idx;
        }

        function reveal() {
            const idx = pickRandom();
            const art = ART[idx];

            // 開盒動畫
            boxImg.classList.remove('is-opened');
            boxImg.classList.add('is-shaking');
            btn.disabled = true;
            btnText.textContent = '抽取中…';

            setTimeout(() => {
                boxImg.classList.remove('is-shaking');
                boxImg.classList.add('is-opened');
                svgHolder.innerHTML = art.svg;

                info.classList.remove('is-empty');
                chip.textContent = art.tag;
                nameEl.textContent = art.name;
                enEl.textContent = art.en;
                descEl.innerHTML = art.desc;

                statsEl.style.display = 'flex';
                statsEl.innerHTML = `
                    <span><b>${art.era}</b>距今年代</span>
                    <span><b>${art.found}</b>出土數量</span>
                    <span><b>${art.rare}</b>稀有度</span>
                `;

                openCount++;
                countEl.textContent = `已開啟 ${openCount} 次　·　共 ${ART.length} 種文物`;
                btnText.textContent = '再抽一次';
                btn.disabled = false;
            }, 650);
        }

        btn.addEventListener('click', reveal);
    }

    /* ====================================================
       7.5  進階測驗題庫 (1-3)
       ==================================================== */
    function setupQuizBank() {
        const bank = document.getElementById('quizBank');
        if (!bank) return;

        const questions = bank.querySelectorAll('.quiz-q');
        let totalCorrect = 0;
        let totalAnswered = 0;
        let firstAllCorrectFired = false;

        questions.forEach(q => {
            const correctAns = q.dataset.correct;
            const choices = q.querySelectorAll('.quiz-choice');

            choices.forEach(choice => {
                choice.addEventListener('click', () => {
                    if (q.classList.contains('is-answered')) return;

                    const isCorrect = choice.dataset.ans === correctAns;

                    if (isCorrect) {
                        choice.classList.add('is-correct');
                        q.classList.add('is-answered');
                        totalCorrect++;
                        totalAnswered++;
                        // 顯示其他正確答案
                        choices.forEach(c => {
                            if (c.dataset.ans === correctAns) c.classList.add('is-correct');
                        });
                        // 全部答對時也慶祝一下
                        if (totalAnswered === questions.length && !firstAllCorrectFired) {
                            firstAllCorrectFired = true;
                            celebrate();
                        }
                    } else {
                        choice.classList.add('is-wrong');
                        setTimeout(() => choice.classList.remove('is-wrong'), 600);
                    }
                });
            });
        });
    }

    /* ====================================================
       7.6  捲動進場動畫
       ==================================================== */
    function setupRevealOnScroll() {
        if (!('IntersectionObserver' in window)) return;

        const targets = document.querySelectorAll(
            '.lead-block, .know-card, .timeline__item, .pull-quote, ' +
            '.cmp-table, .tip-box, .data-strip, .reading-list li, ' +
            '.quiz-q, .glossary__term, .two-col__col, ' +
            '.flip-card, .spoiler, .accordion__item, .mystery'
        );

        targets.forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(16px)';
            el.style.transition = 'opacity 600ms cubic-bezier(.4,0,.2,1), transform 600ms cubic-bezier(.4,0,.2,1)';
        });

        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

        targets.forEach(el => io.observe(el));
    }

    /* ====================================================
       8. 慶祝光點微噴泉
       ==================================================== */
    function celebrate() {
        const container = document.getElementById('celebrate');
        if (!container) return;

        // 以視窗中央為噴發起點，避免依賴特定 DOM
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        const colors = ['#FFD86E', '#4F86B3', '#1F3A5F', '#C8965C', '#B8D4E8'];

        for (let i = 0; i < 36; i++) {
            const spark = document.createElement('span');
            spark.className = 'spark';
            const angle = (Math.PI * 2 * i) / 36 + (Math.random() * 0.4);
            const dist  = 120 + Math.random() * 120;
            const dx = Math.cos(angle) * dist;
            const dy = Math.sin(angle) * dist - 40;

            spark.style.left = cx + 'px';
            spark.style.top  = cy + 'px';
            spark.style.setProperty('--dx', dx + 'px');
            spark.style.setProperty('--dy', dy + 'px');
            spark.style.background =
                `radial-gradient(circle, ${colors[i % colors.length]}, transparent 70%)`;
            spark.style.animationDelay = (Math.random() * 200) + 'ms';

            container.appendChild(spark);
            setTimeout(() => spark.remove(), 1500);
        }
    }

    /* ====================================================
       9. Skeleton 骨架屏載入動效
       ==================================================== */
    function setupSkeletonLoading() {
        const targets = document.querySelectorAll('.skeleton');
        targets.forEach(el => el.classList.add('is-loading'));

        // 模擬資源載入完成
        window.addEventListener('load', () => {
            setTimeout(() => {
                targets.forEach(el => el.classList.remove('is-loading'));
            }, 400);
        });

        // 保險：若 load 已經觸發
        if (document.readyState === 'complete') {
            setTimeout(() => {
                targets.forEach(el => el.classList.remove('is-loading'));
            }, 400);
        }
    }

})();
