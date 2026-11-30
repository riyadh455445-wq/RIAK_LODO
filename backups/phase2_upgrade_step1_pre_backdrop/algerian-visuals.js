/* ==========================================================================
   RIAK LUDO – ROYAL EDITION
   Presentation Controller: Algerian Parallax Backdrop & 3D Jewel Pieces
   Strictly visual; reads DOM visibility/classes without altering game state.
   ========================================================================== */
(() => {
  'use strict';

  const REDUCED_MOTION = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PIECE_STYLES = {
    red: {
      crownFill: '#fff8e6',
      crownStroke: '#48040a',
      facetLight: 'rgba(255, 224, 220, 0.28)',
      facetMid: 'rgba(222, 32, 46, 0.24)',
      facetDark: 'rgba(64, 2, 8, 0.45)',
      rim: '#ffe4b5'
    },
    green: {
      crownFill: '#fff8e6',
      crownStroke: '#03301d',
      facetLight: 'rgba(218, 255, 236, 0.26)',
      facetMid: 'rgba(18, 162, 98, 0.22)',
      facetDark: 'rgba(2, 38, 22, 0.46)',
      rim: '#ffe4a8'
    },
    yellow: {
      crownFill: '#3b2404',
      crownStroke: '#fff7d4',
      facetLight: 'rgba(255, 252, 224, 0.34)',
      facetMid: 'rgba(224, 164, 24, 0.22)',
      facetDark: 'rgba(84, 50, 2, 0.46)',
      rim: '#fff3ba'
    },
    blue: {
      crownFill: '#fff9e6',
      crownStroke: '#071f48',
      facetLight: 'rgba(210, 238, 255, 0.28)',
      facetMid: 'rgba(30, 114, 224, 0.24)',
      facetDark: 'rgba(6, 22, 60, 0.48)',
      rim: '#ffe3ab'
    }
  };

  function buildAlgerianBackdrop() {
    const host = document.getElementById('algerianBackdrop');
    if (!host || host.dataset.built === '1') return host;
    host.dataset.built = '1';

    host.innerHTML = `
      <div class="alg-royal-horizon" aria-hidden="true"></div>

      <!-- Layer 1: Twilight Sky, Algerian Crescent & Mediterranean Sea Glow -->
      <div class="alg-layer alg-sky-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="algMoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fff8d6" stop-opacity="0.95"/>
              <stop offset="38%" stop-color="#f0c866" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="#f0c866" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="algMedWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#125060" stop-opacity="0.65"/>
              <stop offset="55%" stop-color="#082834" stop-opacity="0.88"/>
              <stop offset="100%" stop-color="#031218" stop-opacity="0.95"/>
            </linearGradient>
          </defs>
          <!-- Crescent & Royal Star Emblem in Twilight Sky -->
          <circle cx="800" cy="148" r="110" fill="url(#algMoonGlow)"/>
          <path d="M812 96 A44 44 0 1 0 812 184 A34 38 0 1 1 812 96 Z" fill="#fff3c4" opacity="0.82"/>
          <polygon points="824,126 828,136 838,136 830,142 833,152 824,146 815,152 818,142 810,136 820,136" fill="#e9525d" opacity="0.88"/>
          <!-- Distant Constellation Points -->
          <g fill="#fff4cf" opacity="0.55">
            <circle cx="210" cy="120" r="1.8"/><circle cx="340" cy="78" r="2.2"/><circle cx="490" cy="140" r="1.5"/>
            <circle cx="620" cy="84" r="1.7"/><circle cx="980" cy="92" r="2.1"/><circle cx="1140" cy="135" r="1.6"/>
            <circle cx="1290" cy="88" r="2.0"/><circle cx="1430" cy="145" r="1.8"/><circle cx="136" cy="210" r="1.4"/>
            <circle cx="1470" cy="220" r="1.6"/>
          </g>
          <!-- Mediterranean Horizon Band -->
          <rect x="0" y="592" width="1600" height="120" fill="url(#algMedWater)"/>
          <g stroke="#8be0ea" stroke-width="1.4" opacity="0.24" stroke-linecap="round">
            <line x1="180" y1="620" x2="360" y2="620"/><line x1="650" y1="615" x2="940" y2="615"/>
            <line x1="1140" y1="624" x2="1380" y2="624"/><line x1="420" y1="642" x2="580" y2="642"/>
            <line x1="720" y1="646" x2="880" y2="646"/><line x1="1020" y1="640" x2="1220" y2="640"/>
          </g>
        </svg>
        <div class="alg-med-shimmer"></div>
      </div>

      <!-- Layer 2: Zellige Octagonal Tessellation & Amazigh Geometric Motifs -->
      <div class="alg-layer alg-zellige-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="algZelligeTile" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="none"/>
              <!-- 8-pointed Algerian Zellige Star -->
              <polygon points="60,12 72,42 102,42 78,60 88,90 60,72 32,90 42,60 18,42 48,42"
                fill="none" stroke="#e4bd5b" stroke-width="1.15" opacity="0.45"/>
              <polygon points="60,24 69,49 95,60 69,71 60,96 51,71 25,60 51,49"
                fill="none" stroke="#f8f2e2" stroke-width="0.9" opacity="0.34"/>
              <!-- Amazigh Diamond & Chevron Inlay -->
              <polygon points="60,46 72,60 60,74 48,60" fill="none" stroke="#d84652" stroke-width="1.2" opacity="0.52"/>
              <path d="M0,60 L14,48 L14,72 Z M120,60 L106,48 L106,72 Z M60,0 L48,14 L72,14 Z M60,120 L48,106 L72,106 Z"
                fill="none" stroke="#24a872" stroke-width="1" opacity="0.4"/>
              <circle cx="60" cy="60" r="3" fill="#e4bd5b" opacity="0.45"/>
            </pattern>
            <pattern id="algAmazighBand" width="80" height="28" patternUnits="userSpaceOnUse">
              <path d="M0,24 L20,4 L40,24 L60,4 L80,24" fill="none" stroke="#dfb555" stroke-width="1.6" opacity="0.46"/>
              <polygon points="20,9 26,16 20,23 14,16" fill="none" stroke="#f8f2e2" stroke-width="1.1" opacity="0.48"/>
              <polygon points="60,9 66,16 60,23 54,16" fill="none" stroke="#d63a47" stroke-width="1.2" opacity="0.54"/>
            </pattern>
          </defs>
          <rect x="0" y="0" width="1600" height="900" fill="url(#algZelligeTile)"/>
          <rect x="0" y="22" width="1600" height="28" fill="url(#algAmazighBand)"/>
          <rect x="0" y="852" width="1600" height="28" fill="url(#algAmazighBand)"/>
        </svg>
      </div>

      <!-- Layer 3: Algerian Moorish Horseshoe Arches, Casbah Domes & Royal Lanterns -->
      <div class="alg-layer alg-arch-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="algArchWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d3123" stop-opacity="0.92"/>
              <stop offset="55%" stop-color="#071e15" stop-opacity="0.96"/>
              <stop offset="100%" stop-color="#030d09" stop-opacity="0.98"/>
            </linearGradient>
            <linearGradient id="algArchTrim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fff4c4"/>
              <stop offset="50%" stop-color="#dfb555"/>
              <stop offset="100%" stop-color="#7c5515"/>
            </linearGradient>
            <radialGradient id="algLanternGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fff3be" stop-opacity="0.95"/>
              <stop offset="42%" stop-color="#df515c" stop-opacity="0.42"/>
              <stop offset="100%" stop-color="#dfb555" stop-opacity="0"/>
            </radialGradient>
          </defs>

          <!-- Distant Casbah Whitewashed Terraces & Minaret Silhouettes (wide + portrait-visible) -->
          <g fill="#0e3426" stroke="#d9ae52" stroke-width="1.2" opacity="0.86">
            <!-- Left Casbah Skyline -->
            <rect x="24" y="470" width="110" height="170" rx="2"/>
            <path d="M52,470 Q79,432 106,470 Z" fill="#f7eed6" opacity="0.3"/>
            <rect x="148" y="390" width="54" height="250"/>
            <path d="M155,390 Q175,356 195,390 Z" fill="#f0cb6e" opacity="0.58"/>
            <line x1="175" y1="358" x2="175" y2="338" stroke="#fff2bc" stroke-width="1.6"/>
            <rect x="214" y="505" width="96" height="135"/>
            <!-- Portrait-Centered Casbah & Tlemcen Arcade Silhouette -->
            <rect x="598" y="538" width="58" height="90"/>
            <path d="M608,538 Q627,510 646,538 Z" fill="#f7eed6" opacity="0.34"/>
            <rect x="664" y="486" width="38" height="142"/>
            <path d="M669,486 Q683,460 697,486 Z" fill="#e8c362" opacity="0.62"/>
            <rect x="902" y="492" width="38" height="136"/>
            <path d="M907,492 Q921,466 935,492 Z" fill="#e8c362" opacity="0.62"/>
            <rect x="948" y="536" width="60" height="92"/>
            <path d="M958,536 Q978,508 998,536 Z" fill="#f7eed6" opacity="0.34"/>
            <!-- Right Casbah Skyline -->
            <rect x="1466" y="470" width="110" height="170" rx="2"/>
            <path d="M1494,470 Q1521,432 1548,470 Z" fill="#f7eed6" opacity="0.3"/>
            <rect x="1398" y="390" width="54" height="250"/>
            <path d="M1405,390 Q1425,356 1445,390 Z" fill="#f0cb6e" opacity="0.58"/>
            <line x1="1425" y1="358" x2="1425" y2="338" stroke="#fff2bc" stroke-width="1.6"/>
            <rect x="1290" y="505" width="96" height="135"/>
          </g>

          <!-- Portrait-Visible Twin Moorish Horseshoe Side Arches (x=548..636 and x=964..1052) -->
          <g opacity="0.72">
            <path d="M555,612 L555,154 C555,98 584,72 606,58 C628,72 657,98 657,154 L657,612"
                  fill="none" stroke="url(#algArchTrim)" stroke-width="2.2"/>
            <path d="M567,612 L567,160 C567,114 589,90 606,78 C623,90 645,114 645,160 L645,612"
                  fill="none" stroke="#f7eed6" stroke-width="1" stroke-dasharray="6 5" opacity="0.55"/>
            <line x1="606" y1="58" x2="606" y2="112" stroke="#f0ca6a" stroke-width="1.4"/>
            <circle cx="606" cy="124" r="22" fill="url(#algLanternGlow)"/>
            <polygon points="606,110 614,121 611,134 601,134 598,121" fill="#dfb555" stroke="#fff4c4" stroke-width="1"/>
            <polygon points="606,115 610,122 608,131 604,131 602,122" fill="#e03a47"/>

            <path d="M943,612 L943,154 C943,98 972,72 994,58 C1016,72 1045,98 1045,154 L1045,612"
                  fill="none" stroke="url(#algArchTrim)" stroke-width="2.2"/>
            <path d="M955,612 L955,160 C955,114 977,90 994,78 C1011,90 1033,114 1033,160 L1033,612"
                  fill="none" stroke="#f7eed6" stroke-width="1" stroke-dasharray="6 5" opacity="0.55"/>
            <line x1="994" y1="58" x2="994" y2="112" stroke="#f0ca6a" stroke-width="1.4"/>
            <circle cx="994" cy="124" r="22" fill="url(#algLanternGlow)"/>
            <polygon points="994,110 1002,121 999,134 989,134 986,121" fill="#dfb555" stroke="#fff4c4" stroke-width="1"/>
            <polygon points="994,115 998,122 996,131 992,131 990,122" fill="#1aa86f"/>
          </g>

          <!-- Left Grand Moorish Horseshoe Archway -->
          <g>
            <path d="M0,0 L345,0 L345,900 L0,900 Z
                     M58,890 L58,410
                     C58,280 120,210 176,178
                     C232,210 294,280 294,410
                     L294,890 Z"
                  fill="url(#algArchWall)" fill-rule="evenodd" opacity="0.88"/>
            <path d="M58,890 L58,410 C58,280 120,210 176,178 C232,210 294,280 294,410 L294,890"
                  fill="none" stroke="url(#algArchTrim)" stroke-width="3.4"/>
            <path d="M76,890 L76,416 C76,304 128,238 176,208 C224,238 276,304 276,416 L276,890"
                  fill="none" stroke="#f7eed6" stroke-width="1.4" stroke-dasharray="10 6" opacity="0.64"/>
            <!-- Hanging Royal Algerian Lantern -->
            <line x1="176" y1="178" x2="176" y2="262" stroke="#e8c365" stroke-width="1.8"/>
            <circle cx="176" cy="284" r="42" fill="url(#algLanternGlow)"/>
            <polygon points="176,262 190,278 184,302 168,302 162,278" fill="#dfb555" stroke="#fff4c4" stroke-width="1.4"/>
            <polygon points="176,270 183,281 179,296 173,296 169,281" fill="#d9404d"/>
          </g>

          <!-- Right Grand Moorish Horseshoe Archway -->
          <g>
            <path d="M1255,0 L1600,0 L1600,900 L1255,900 Z
                     M1306,890 L1306,410
                     C1306,280 1368,210 1424,178
                     C1480,210 1542,280 1542,410
                     L1542,890 Z"
                  fill="url(#algArchWall)" fill-rule="evenodd" opacity="0.88"/>
            <path d="M1306,890 L1306,410 C1306,280 1368,210 1424,178 C1480,210 1542,280 1542,410 L1542,890"
                  fill="none" stroke="url(#algArchTrim)" stroke-width="3.4"/>
            <path d="M1324,890 L1324,416 C1324,304 1376,238 1424,208 C1472,238 1524,304 1524,416 L1524,890"
                  fill="none" stroke="#f7eed6" stroke-width="1.4" stroke-dasharray="10 6" opacity="0.64"/>
            <!-- Hanging Royal Algerian Lantern -->
            <line x1="1424" y1="178" x2="1424" y2="262" stroke="#e8c365" stroke-width="1.8"/>
            <circle cx="1424" cy="284" r="42" fill="url(#algLanternGlow)"/>
            <polygon points="1424,262 1438,278 1432,302 1416,302 1410,278" fill="#dfb555" stroke="#fff4c4" stroke-width="1.4"/>
            <polygon points="1424,270 1431,281 1427,296 1421,296 1417,281" fill="#1aa06b"/>
          </g>

          <!-- Top Imperial Scalloped Palace Canopy Arch -->
          <path d="M345,0 L1255,0 L1255,86 Q1025,28 800,72 Q575,28 345,86 Z"
                fill="#05160f" opacity="0.88" stroke="url(#algArchTrim)" stroke-width="2.2"/>
          <path d="M365,68 Q585,22 800,60 Q1015,22 1235,68"
                fill="none" stroke="#f8f2e2" stroke-width="1.2" opacity="0.48"/>
        </svg>
      </div>

      <!-- Layer 4: Layered Sahara Sand Dunes & Date Palm Oasis Silhouettes -->
      <div class="alg-layer alg-dunes-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="algDuneFar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#c9933c" stop-opacity="0.84"/>
              <stop offset="100%" stop-color="#4e320d" stop-opacity="0.95"/>
            </linearGradient>
            <linearGradient id="algDuneMid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#d69e46" stop-opacity="0.88"/>
              <stop offset="55%" stop-color="#704815" stop-opacity="0.95"/>
              <stop offset="100%" stop-color="#2c1a05" stop-opacity="0.98"/>
            </linearGradient>
            <linearGradient id="algDuneFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3c260c" stop-opacity="0.95"/>
              <stop offset="100%" stop-color="#050b07" stop-opacity="0.99"/>
            </linearGradient>
          </defs>
          <!-- Far Sahara Erg Ridges -->
          <path d="M0,715 Q260,646 530,702 T1080,688 T1600,712 L1600,900 L0,900 Z" fill="url(#algDuneFar)"/>
          <path d="M0,715 Q260,646 530,702 T1080,688 T1600,712" fill="none" stroke="#ffe194" stroke-width="1.8" opacity="0.54"/>
          <!-- Mid Sahara Dunes with Wind Crest -->
          <path d="M0,764 Q330,688 670,758 T1330,734 T1600,768 L1600,900 L0,900 Z" fill="url(#algDuneMid)"/>
          <path d="M0,764 Q330,688 670,758 T1330,734 T1600,768" fill="none" stroke="#ffecb8" stroke-width="2" opacity="0.62"/>
          <!-- Foreground Oasis Palm Silhouettes (wide + portrait-edge visible) -->
          <g fill="#061910" opacity="0.92">
            <path d="M126,845 Q134,768 144,724 L151,724 Q142,770 138,845 Z"/>
            <path d="M147,725 Q116,704 94,718 Q119,717 145,730 Z"/>
            <path d="M148,725 Q128,690 104,694 Q130,702 146,728 Z"/>
            <path d="M149,725 Q162,690 188,698 Q166,704 150,729 Z"/>
            <path d="M149,726 Q180,712 198,730 Q174,722 148,731 Z"/>

            <path d="M626,842 Q634,776 642,738 L647,738 Q640,778 636,842 Z"/>
            <path d="M644,739 Q622,724 606,734 Q624,734 643,742 Z"/>
            <path d="M645,739 Q630,712 612,716 Q632,722 644,741 Z"/>
            <path d="M646,739 Q656,712 676,719 Q658,724 646,742 Z"/>
            <path d="M646,740 Q670,729 684,743 Q664,737 645,743 Z"/>

            <path d="M976,842 Q968,776 960,738 L955,738 Q962,778 966,842 Z"/>
            <path d="M958,739 Q936,724 920,734 Q938,734 957,742 Z"/>
            <path d="M959,739 Q944,712 926,716 Q946,722 958,741 Z"/>
            <path d="M960,739 Q970,712 990,719 Q972,724 960,742 Z"/>
            <path d="M960,740 Q984,729 998,743 Q978,737 959,743 Z"/>

            <path d="M1462,850 Q1454,772 1446,726 L1439,726 Q1447,774 1450,850 Z"/>
            <path d="M1442,727 Q1412,708 1390,724 Q1416,719 1442,732 Z"/>
            <path d="M1443,727 Q1428,690 1404,696 Q1427,705 1442,730 Z"/>
            <path d="M1444,727 Q1465,692 1490,702 Q1467,706 1445,731 Z"/>
            <path d="M1444,728 Q1476,716 1494,734 Q1470,724 1443,733 Z"/>
          </g>
          <!-- Deep Foreground Dune Shadow Anchor -->
          <path d="M0,828 Q410,778 810,824 T1600,814 L1600,900 L0,900 Z" fill="url(#algDuneFront)"/>
        </svg>
      </div>

      <!-- Layer 5: Floating Light Motes & Calm Match Scrim -->
      <div class="alg-particles" id="algParticles" aria-hidden="true"></div>
      <div class="alg-match-scrim" aria-hidden="true"></div>
    `;

    const particlesHost = document.getElementById('algParticles');
    if (particlesHost) {
      const isCompact = window.innerWidth <= 640;
      const count = isCompact ? 18 : 26;
      const kinds = ['gold', 'gold', 'emerald', 'ivory', 'crimson'];
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const mote = document.createElement('span');
        const kind = kinds[i % kinds.length];
        mote.className = `alg-mote ${kind}`;
        const mx = (6 + ((i * 37) % 88)).toFixed(1) + '%';
        const my = (12 + ((i * 53) % 78)).toFixed(1) + '%';
        const ms = (3 + (i % 4) * 1.4).toFixed(1) + 'px';
        const md = (11 + (i % 7) * 2.2).toFixed(1) + 's';
        const ml = (-1 * ((i * 1.7) % 14)).toFixed(1) + 's';
        const mdx = ((i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 6)) + 'px';
        const mdy = (-45 - (i % 4) * 18) + 'px';
        const mo = (0.42 + (i % 4) * 0.14).toFixed(2);
        mote.style.setProperty('--mx', mx);
        mote.style.setProperty('--my', my);
        mote.style.setProperty('--ms', ms);
        mote.style.setProperty('--md', md);
        mote.style.setProperty('--ml', ml);
        mote.style.setProperty('--mdx', mdx);
        mote.style.setProperty('--mdy', mdy);
        mote.style.setProperty('--mo', mo);
        frag.appendChild(mote);
      }
      particlesHost.appendChild(frag);
    }

    return host;
  }

  function syncSceneMode() {
    const gameView = document.getElementById('gameView');
    const inMatch = gameView && !gameView.classList.contains('is-hidden');
    document.body.dataset.sceneMode = inMatch ? 'match' : 'showcase';
  }

  function setupParallax(backdrop) {
    if (!backdrop || REDUCED_MOTION) return;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;

    function tick() {
      rafId = 0;
      if (document.hidden) return;
      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;
      backdrop.style.setProperty('--px', curX.toFixed(2) + 'px');
      backdrop.style.setProperty('--py', curY.toFixed(2) + 'px');
      if (Math.abs(targetX - curX) > 0.12 || Math.abs(targetY - curY) > 0.12) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function nudge(nx, ny) {
      const scale = document.body.dataset.sceneMode === 'match' ? 7 : 15;
      targetX = Math.max(-1, Math.min(1, nx)) * scale;
      targetY = Math.max(-1, Math.min(1, ny)) * scale;
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('pointermove', (e) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      nudge(((e.clientX / w) - 0.5) * 2, ((e.clientY / h) - 0.5) * 2);
    }, { passive: true });

    if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', (e) => {
        if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
        nudge(e.gamma / 32, (e.beta - 35) / 32);
      }, { passive: true });
    }
  }

  function createJewelCoreSvg(color) {
    const pal = PIECE_STYLES[color] || PIECE_STYLES.yellow;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'piece-jewel-core');
    svg.setAttribute('viewBox', '0 0 64 64');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <!-- Outer Beveled Metal Collar & 8 Stud Rivets -->
      <circle cx="32" cy="32" r="27" fill="none" stroke="${pal.rim}" stroke-width="1.3" opacity="0.72"/>
      <!-- Faceted Gemstone Cut Geometry -->
      <polygon points="32,10 47,17 54,32 47,47 32,54 17,47 10,32 17,17" fill="none" stroke="${pal.facetLight}" stroke-width="1.15"/>
      <polygon points="32,10 47,17 32,24 17,17" fill="${pal.facetLight}"/>
      <polygon points="17,47 32,54 47,47 32,42" fill="${pal.facetDark}"/>
      <polygon points="10,32 17,17 22,32 17,47" fill="${pal.facetMid}"/>
      <polygon points="54,32 47,17 42,32 47,47" fill="${pal.facetDark}"/>
      <!-- Raised Royal Crown Crest Relief -->
      <path d="M20,39 L22,25 L28,31 L32,21 L36,31 L42,25 L44,39 Z"
            fill="${pal.crownFill}" stroke="${pal.crownStroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="20" y="40.5" width="24" height="4.2" rx="1.8"
            fill="${pal.crownFill}" stroke="${pal.crownStroke}" stroke-width="1.5"/>
      <circle cx="22" cy="23.5" r="1.8" fill="${pal.crownFill}"/>
      <circle cx="32" cy="19.5" r="2.2" fill="${pal.crownFill}"/>
      <circle cx="42" cy="23.5" r="1.8" fill="${pal.crownFill}"/>
      <!-- Specular Jewel Glint -->
      <ellipse cx="24" cy="19" rx="5.5" ry="2.2" transform="rotate(-24 24 19)" fill="#ffffff" opacity="0.52"/>
    `;
    return svg;
  }

  function createShieldBadge() {
    const badge = document.createElement('span');
    badge.className = 'piece-state-badge shield';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2L4 5.5v6.2c0 5.1 3.4 9.7 8 10.9 4.6-1.2 8-5.8 8-10.9V5.5L12 2z" fill="#176d49" stroke="#3b2606" stroke-width="1.8"/><path d="M12 5.2l5 2.2v4.3c0 3.4-2.1 6.6-5 7.6-2.9-1-5-4.2-5-7.6V7.4l5-2.2z" fill="#ffe68a"/></svg>`;
    return badge;
  }

  function createRoyalCrownCrest() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'piece-royal-crown-crest');
    svg.setAttribute('viewBox', '0 0 40 26');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <path d="M4,21 L7,8 L14,14 L20,4 L26,14 L33,8 L36,21 Z" fill="#ffe895" stroke="#4f3307" stroke-width="2" stroke-linejoin="round"/>
      <rect x="4" y="21" width="32" height="3.6" rx="1.6" fill="#dfb555" stroke="#4f3307" stroke-width="1.5"/>
      <circle cx="7" cy="6.5" r="2.1" fill="#fff9da"/>
      <circle cx="20" cy="3" r="2.6" fill="#fff9da"/>
      <circle cx="33" cy="6.5" r="2.1" fill="#fff9da"/>
    `;
    return svg;
  }

  function createFrostOverlay() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'piece-frost-overlay');
    svg.setAttribute('viewBox', '0 0 64 64');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <!-- Open-center crystalline rim so the player gemstone color stays 100% vivid -->
      <circle cx="32" cy="32" r="29" fill="none" stroke="#d8f3ff" stroke-width="2" stroke-dasharray="5 3"/>
      <g stroke="#e8f7ff" stroke-width="1.8" stroke-linecap="round" opacity="0.95">
        <line x1="32" y1="2" x2="32" y2="11"/>
        <line x1="32" y1="53" x2="32" y2="62"/>
        <line x1="2" y1="32" x2="11" y2="32"/>
        <line x1="53" y1="32" x2="62" y2="32"/>
        <line x1="9" y1="9" x2="16" y2="16"/>
        <line x1="48" y1="48" x2="55" y2="55"/>
        <line x1="55" y1="9" x2="48" y2="16"/>
        <line x1="16" y1="48" x2="9" y2="55"/>
      </g>
    `;
    return svg;
  }

  function createFrostBadge() {
    const badge = document.createElement('span');
    badge.className = 'piece-state-badge frost';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = `<svg viewBox="0 0 24 24"><g stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"><line x1="12" y1="3" x2="12" y2="21"/><line x1="4.2" y1="7.5" x2="19.8" y2="16.5"/><line x1="19.8" y1="7.5" x2="4.2" y2="16.5"/></g></svg>`;
    return badge;
  }

  function getPieceColor(el) {
    if (el.classList.contains('red')) return 'red';
    if (el.classList.contains('green')) return 'green';
    if (el.classList.contains('yellow')) return 'yellow';
    if (el.classList.contains('blue')) return 'blue';
    return 'yellow';
  }

  function spawnTrailGhost(board, color, xPct, yPct, delayMs) {
    if (!board || REDUCED_MOTION || document.hidden) return;
    const ghost = document.createElement('span');
    ghost.className = `piece-trail-ghost ${color}`;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = xPct.toFixed(2) + '%';
    ghost.style.top = yPct.toFixed(2) + '%';
    if (delayMs > 0) ghost.style.animationDelay = delayMs + 'ms';
    board.appendChild(ghost);
    setTimeout(() => {
      if (ghost.parentNode) ghost.remove();
    }, 280 + delayMs);
  }

  function decorateMovingToken(token, board) {
    if (!token || token.dataset.movingDecorated === '1') return;
    token.dataset.movingDecorated = '1';
    const color = getPieceColor(token);

    if (!token.classList.contains('has-jewel-core')) {
      token.classList.add('has-jewel-core');
      token.appendChild(createJewelCoreSvg(color));
    }
    if (!REDUCED_MOTION && !token.querySelector('.piece-move-aura')) {
      const aura = document.createElement('span');
      aura.className = 'piece-move-aura';
      aura.setAttribute('aria-hidden', 'true');
      token.appendChild(aura);
    }

    if (REDUCED_MOTION || typeof MutationObserver === 'undefined') return;
    let lastX = parseFloat(token.style.left);
    let lastY = parseFloat(token.style.top);
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;

    const styleObs = new MutationObserver(() => {
      if (!token.parentNode) {
        styleObs.disconnect();
        return;
      }
      const curX = parseFloat(token.style.left);
      const curY = parseFloat(token.style.top);
      if (Number.isFinite(curX) && Number.isFinite(curY) && Number.isFinite(lastX) && Number.isFinite(lastY)) {
        const dist = Math.hypot(curX - lastX, curY - lastY);
        if (dist > 0.25) {
          spawnTrailGhost(board, color, lastX, lastY, 0);
          if (!isMobile) {
            spawnTrailGhost(board, color, lastX * 0.55 + curX * 0.45, lastY * 0.55 + curY * 0.45, 35);
          }
          lastX = curX;
          lastY = curY;
        }
      }
    });
    styleObs.observe(token, { attributes: true, attributeFilter: ['style'] });
  }

  function locatePieceContainerKey(el) {
    const p = el.parentElement;
    if (!p) return null;
    if (p.dataset && p.dataset.path !== undefined) return 'path:' + p.dataset.path;
    if (p.classList && p.classList.contains('home-lane')) {
      return 'lane:' + p.style.left + ',' + p.style.top;
    }
    if (p.classList && p.classList.contains('center-finished')) return 'finish';
    if (p.classList && p.classList.contains('base-slot')) {
      const yard = p.parentElement;
      return 'base:' + (yard?.dataset?.player || '') + ':' + (p.dataset?.slot || '');
    }
    return null;
  }

  const prevPieceLoc = new Map();
  let lastBoardSignature = '';

  function enhanceBoardPieces() {
    const board = document.getElementById('board');
    if (!board) return;
    const pieces = board.querySelectorAll('.piece');
    if (!pieces.length) return;

    const currentLoc = new Map();
    const movedPieces = [];

    pieces.forEach((el) => {
      const color = getPieceColor(el);
      if (!el.classList.contains('has-jewel-core')) {
        el.classList.add('has-jewel-core');
        el.appendChild(createJewelCoreSvg(color));
      }
      if (el.classList.contains('moving-token')) {
        decorateMovingToken(el, board);
        return;
      }
      if (el.classList.contains('legal-piece')) {
        if (!el.querySelector('.piece-select-ring')) {
          const ring = document.createElement('span');
          ring.className = 'piece-select-ring';
          ring.setAttribute('aria-hidden', 'true');
          el.appendChild(ring);
        }
        if (!el.querySelector('.piece-hit-pad')) {
          const hitPad = document.createElement('span');
          hitPad.className = 'piece-hit-pad';
          hitPad.setAttribute('aria-hidden', 'true');
          el.appendChild(hitPad);
        }
      }
      if (el.classList.contains('protected')) {
        if (!el.querySelector('.piece-state-badge.shield')) el.appendChild(createShieldBadge());
        if (!el.querySelector('.piece-royal-crown-crest')) el.appendChild(createRoyalCrownCrest());
      }
      if (el.classList.contains('frozen')) {
        if (!el.querySelector('.piece-frost-overlay')) el.appendChild(createFrostOverlay());
        if (!el.querySelector('.piece-state-badge.frost')) el.appendChild(createFrostBadge());
      }

      const pKey = el.dataset && el.dataset.player !== undefined && el.dataset.piece !== undefined
        ? `${el.dataset.player}:${el.dataset.piece}`
        : null;
      const locKey = locatePieceContainerKey(el);
      if (pKey && locKey) {
        currentLoc.set(pKey, locKey);
        const oldLoc = prevPieceLoc.get(pKey);
        if (oldLoc && oldLoc !== locKey && !locKey.startsWith('base:')) {
          movedPieces.push(el);
        }
      }
    });

    const sig = Array.from(currentLoc.entries()).sort().map(([k, v]) => `${k}=${v}`).join('|');
    if (sig && sig !== lastBoardSignature && prevPieceLoc.size > 0) {
      movedPieces.forEach((el) => {
        el.classList.add('piece-arrived');
        if (!REDUCED_MOTION && !el.querySelector('.piece-arrival-halo')) {
          const halo = document.createElement('span');
          halo.className = 'piece-arrival-halo';
          halo.setAttribute('aria-hidden', 'true');
          el.appendChild(halo);
          setTimeout(() => { if (halo.parentNode) halo.remove(); }, 380);
        }
        const cell = el.parentElement;
        if (cell && cell.classList && cell.classList.contains('cell')) {
          cell.classList.remove('cell-arrival-ripple');
          void cell.offsetWidth;
          cell.classList.add('cell-arrival-ripple');
          setTimeout(() => { if (cell.classList) cell.classList.remove('cell-arrival-ripple'); }, 480);
        }
        setTimeout(() => { if (el.classList) el.classList.remove('piece-arrived'); }, 360);
      });
    }
    if (currentLoc.size > 0) {
      prevPieceLoc.clear();
      currentLoc.forEach((v, k) => prevPieceLoc.set(k, v));
      lastBoardSignature = sig;
    }
  }

  function initVisuals() {
    const backdrop = buildAlgerianBackdrop();
    syncSceneMode();
    setupParallax(backdrop);
    enhanceBoardPieces();

    const gameView = document.getElementById('gameView');
    if (gameView && typeof MutationObserver !== 'undefined') {
      const screenObs = new MutationObserver(() => syncSceneMode());
      screenObs.observe(gameView, { attributes: true, attributeFilter: ['class'] });
    }

    const board = document.getElementById('board');
    if (board && typeof MutationObserver !== 'undefined') {
      let scheduled = false;
      const boardObs = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node && node.classList && node.classList.contains('moving-token')) {
              decorateMovingToken(node, board);
            }
          }
        }
        if (scheduled) return;
        scheduled = true;
        Promise.resolve().then(() => {
          scheduled = false;
          enhanceBoardPieces();
        });
      });
      boardObs.observe(board, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVisuals, { once: true });
  } else {
    initVisuals();
  }
})();
