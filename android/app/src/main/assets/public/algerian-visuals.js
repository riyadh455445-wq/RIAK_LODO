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
    host.dataset.identity = 'riak-future-identity';

    host.innerHTML = `
      <div class="alg-royal-horizon" aria-hidden="true"></div>

      <!-- Layer 1: Deep Carbon Atmosphere, Holographic Orbital Horizon & RIAK Core Emissive Axis -->
      <div class="alg-layer alg-sky-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="riakCoreHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#3af2a8" stop-opacity="0.34"/>
              <stop offset="35%" stop-color="#148056" stop-opacity="0.22"/>
              <stop offset="68%" stop-color="#dfb555" stop-opacity="0.09"/>
              <stop offset="100%" stop-color="#030508" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="riakBeamVert" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#22d68d" stop-opacity="0"/>
              <stop offset="45%" stop-color="#22d68d" stop-opacity="0.26"/>
              <stop offset="55%" stop-color="#fff0bd" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="#dfb555" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="riakSilverLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#b8c7d6" stop-opacity="0"/>
              <stop offset="50%" stop-color="#e9f2fa" stop-opacity="0.52"/>
              <stop offset="100%" stop-color="#b8c7d6" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <!-- Deep Horizon Energy Axis -->
          <rect x="786" y="0" width="28" height="900" fill="url(#riakBeamVert)"/>
          <circle cx="800" cy="410" r="320" fill="url(#riakCoreHalo)"/>
          <!-- Horizontal Precision Orbital Lines -->
          <line x1="0" y1="410" x2="1600" y2="410" stroke="url(#riakSilverLine)" stroke-width="1"/>
          <line x1="180" y1="138" x2="1420" y2="138" stroke="url(#riakSilverLine)" stroke-width="0.8" opacity="0.6"/>
          <line x1="120" y1="712" x2="1480" y2="712" stroke="url(#riakSilverLine)" stroke-width="0.9" opacity="0.65"/>
          <!-- Precision Rotating Holographic Rings -->
          <g class="riak-core-orbit">
            <circle cx="800" cy="410" r="245" fill="none" stroke="#d8e4ef" stroke-width="1" stroke-dasharray="14 10 3 10" opacity="0.34"/>
            <circle cx="800" cy="410" r="196" fill="none" stroke="#e2b857" stroke-width="1.4" stroke-dasharray="28 16" opacity="0.46"/>
          </g>
          <g class="riak-core-orbit-rev">
            <circle cx="800" cy="410" r="168" fill="none" stroke="#22d68d" stroke-width="1.2" stroke-dasharray="8 12" opacity="0.52"/>
            <polygon points="800,262 928,336 928,484 800,558 672,484 672,336" fill="none" stroke="#e2b857" stroke-width="1" opacity="0.3"/>
          </g>
        </svg>
      </div>

      <!-- Layer 2: Precision Octagonal Electronic Lattice & Metallic Circuit Matrix -->
      <div class="alg-layer alg-zellige-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="riakTechGrid" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="none"/>
              <!-- Sub-grid Titanium Hairlines -->
              <path d="M0 60 H120 M60 0 V120" stroke="#7d90a1" stroke-width="0.55" opacity="0.24"/>
              <path d="M0 0 L24 24 M120 0 L96 24 M0 120 L24 96 M120 120 L96 96" stroke="#22d68d" stroke-width="0.9" opacity="0.32"/>
              <!-- Precision Octagonal Tech Frame -->
              <polygon points="44,18 76,18 102,44 102,76 76,102 44,102 18,76 18,44"
                fill="none" stroke="#d8b052" stroke-width="0.95" opacity="0.34"/>
              <!-- Inner Emerald Circuit Diamond -->
              <polygon points="60,34 86,60 60,86 34,60"
                fill="none" stroke="#c8d6e3" stroke-width="0.75" opacity="0.28"/>
              <circle cx="60" cy="60" r="2.2" fill="#e5be5c" opacity="0.55"/>
              <circle cx="18" cy="44" r="1.4" fill="#22d68d" opacity="0.55"/>
              <circle cx="102" cy="76" r="1.4" fill="#22d68d" opacity="0.55"/>
            </pattern>
            <pattern id="riakDataRail" width="160" height="24" patternUnits="userSpaceOnUse">
              <path d="M0 12 H44 L56 4 H104 L116 12 H160" fill="none" stroke="#e2b857" stroke-width="1.3" opacity="0.52"/>
              <circle cx="56" cy="4" r="2" fill="#26e095" opacity="0.8"/>
              <circle cx="104" cy="4" r="2" fill="#eef5fc" opacity="0.75"/>
            </pattern>
          </defs>
          <rect x="0" y="0" width="1600" height="900" fill="url(#riakTechGrid)"/>
          <rect x="0" y="20" width="1600" height="24" fill="url(#riakDataRail)"/>
          <rect x="0" y="856" width="1600" height="24" fill="url(#riakDataRail)"/>
        </svg>
      </div>

      <!-- Layer 3: Monumental Futuristic Royal Columns, Arches & Light Conduits -->
      <div class="alg-layer alg-arch-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="riakObsidianWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d171d" stop-opacity="0.96"/>
              <stop offset="55%" stop-color="#060b0f" stop-opacity="0.98"/>
              <stop offset="100%" stop-color="#020406" stop-opacity="0.99"/>
            </linearGradient>
            <linearGradient id="riakGoldMetal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fff4c4"/>
              <stop offset="48%" stop-color="#e2b857"/>
              <stop offset="100%" stop-color="#7c5613"/>
            </linearGradient>
            <linearGradient id="riakSilverMetal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f4f8fc"/>
              <stop offset="50%" stop-color="#9fb0bf"/>
              <stop offset="100%" stop-color="#414e5a"/>
            </linearGradient>
            <linearGradient id="riakEmeraldConduit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#6affbe" stop-opacity="0.95"/>
              <stop offset="50%" stop-color="#19b879" stop-opacity="0.88"/>
              <stop offset="100%" stop-color="#0b4b31" stop-opacity="0.5"/>
            </linearGradient>
          </defs>

          <!-- Outer Twin Imperial Carbon Buttresses & Pointed Futuristic Arches -->
          <g>
            <path d="M0,0 L330,0 L330,900 L0,900 Z M62,895 L62,360 L108,218 L182,138 L256,218 L286,360 L286,895 Z"
                  fill="url(#riakObsidianWall)" fill-rule="evenodd" opacity="0.9"/>
            <path d="M62,895 L62,360 L108,218 L182,138 L256,218 L286,360 L286,895"
                  fill="none" stroke="url(#riakGoldMetal)" stroke-width="3.2"/>
            <path d="M80,895 L80,368 L120,236 L182,166 L244,236 L268,368 L268,895"
                  fill="none" stroke="url(#riakSilverMetal)" stroke-width="1.3" opacity="0.72"/>
            <line class="riak-conduit-pulse" x1="38" y1="70" x2="38" y2="830" stroke="url(#riakEmeraldConduit)" stroke-width="3"/>
            <line class="riak-conduit-pulse" x1="306" y1="110" x2="306" y2="820" stroke="url(#riakEmeraldConduit)" stroke-width="2.2"/>
            <polygon points="182,118 194,138 182,158 170,138" fill="#179f68" stroke="#fff3be" stroke-width="1.4"/>
          </g>

          <g>
            <path d="M1270,0 L1600,0 L1600,900 L1270,900 Z M1314,895 L1314,360 L1344,218 L1418,138 L1492,218 L1538,360 L1538,895 Z"
                  fill="url(#riakObsidianWall)" fill-rule="evenodd" opacity="0.9"/>
            <path d="M1314,895 L1314,360 L1344,218 L1418,138 L1492,218 L1538,360 L1538,895"
                  fill="none" stroke="url(#riakGoldMetal)" stroke-width="3.2"/>
            <path d="M1332,895 L1332,368 L1356,236 L1418,166 L1480,236 L1520,368 L1520,895"
                  fill="none" stroke="url(#riakSilverMetal)" stroke-width="1.3" opacity="0.72"/>
            <line class="riak-conduit-pulse" x1="1562" y1="70" x2="1562" y2="830" stroke="url(#riakEmeraldConduit)" stroke-width="3"/>
            <line class="riak-conduit-pulse" x1="1294" y1="110" x2="1294" y2="820" stroke="url(#riakEmeraldConduit)" stroke-width="2.2"/>
            <polygon points="1418,118 1430,138 1418,158 1406,138" fill="#179f68" stroke="#fff3be" stroke-width="1.4"/>
          </g>

          <!-- Portrait-Visible Inner Sanctum Colonnades & Faceted Arches (x=548..668 and x=932..1052) -->
          <g opacity="0.88">
            <path d="M548,740 L548,188 L598,96 L652,188 L652,740"
                  fill="none" stroke="url(#riakGoldMetal)" stroke-width="2.4"/>
            <path d="M562,740 L562,196 L598,122 L638,196 L638,740"
                  fill="none" stroke="url(#riakSilverMetal)" stroke-width="1.2" opacity="0.7"/>
            <line class="riak-conduit-pulse" x1="598" y1="96" x2="598" y2="174" stroke="url(#riakEmeraldConduit)" stroke-width="2.2"/>
            <polygon points="598,174 608,190 598,208 588,190" fill="#22d68d" stroke="#fff4c4" stroke-width="1.2"/>

            <path d="M948,740 L948,188 L1002,96 L1052,188 L1052,740"
                  fill="none" stroke="url(#riakGoldMetal)" stroke-width="2.4"/>
            <path d="M962,740 L962,196 L1002,122 L1038,196 L1038,740"
                  fill="none" stroke="url(#riakSilverMetal)" stroke-width="1.2" opacity="0.7"/>
            <line class="riak-conduit-pulse" x1="1002" y1="96" x2="1002" y2="174" stroke="url(#riakEmeraldConduit)" stroke-width="2.2"/>
            <polygon points="1002,174 1012,190 1002,208 992,190" fill="#22d68d" stroke="#fff4c4" stroke-width="1.2"/>
          </g>

          <!-- Top Imperial Command Arch & Diagonal Light Ribs -->
          <path d="M330,0 L1270,0 L1270,74 L1060,40 L800,82 L540,40 L330,74 Z"
                fill="#04080d" opacity="0.92" stroke="url(#riakGoldMetal)" stroke-width="2.2"/>
          <polyline points="355,64 542,32 800,70 1058,32 1245,64"
                    fill="none" stroke="url(#riakSilverMetal)" stroke-width="1.2" opacity="0.65"/>
          <polygon points="800,52 820,70 800,88 780,70" fill="#0d4f36" stroke="#fff2bc" stroke-width="1.6"/>
        </svg>
      </div>

      <!-- Layer 4: Foreground Obsidian Architectural Plinths, Energy Core Deck & Metallic Reflections -->
      <div class="alg-layer alg-dunes-layer" aria-hidden="true">
        <svg class="alg-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="riakDeckFar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#14232d" stop-opacity="0.88"/>
              <stop offset="100%" stop-color="#05080c" stop-opacity="0.98"/>
            </linearGradient>
            <linearGradient id="riakDeckFront" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0b1318" stop-opacity="0.96"/>
              <stop offset="50%" stop-color="#060a0e" stop-opacity="0.99"/>
              <stop offset="100%" stop-color="#020305" stop-opacity="1"/>
            </linearGradient>
            <linearGradient id="riakHorizonGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#7c5613" stop-opacity="0.2"/>
              <stop offset="28%" stop-color="#e5bc5b" stop-opacity="0.85"/>
              <stop offset="50%" stop-color="#22d68d" stop-opacity="0.95"/>
              <stop offset="72%" stop-color="#e5bc5b" stop-opacity="0.85"/>
              <stop offset="100%" stop-color="#7c5613" stop-opacity="0.2"/>
            </linearGradient>
          </defs>
          <!-- Stepped Architectural Citadel Horizon Platforms -->
          <polygon points="0,730 340,680 610,708 800,664 990,708 1260,680 1600,730 1600,900 0,900"
                   fill="url(#riakDeckFar)"/>
          <polyline points="0,730 340,680 610,708 800,664 990,708 1260,680 1600,730"
                    fill="none" stroke="url(#riakHorizonGold)" stroke-width="2.2"/>
          <!-- Isometric Conduit Perspective Lines -->
          <g stroke="#22d68d" stroke-width="1.1" opacity="0.34">
            <line x1="800" y1="664" x2="800" y2="900"/>
            <line x1="690" y1="692" x2="480" y2="900"/>
            <line x1="910" y1="692" x2="1120" y2="900"/>
            <line x1="560" y1="704" x2="190" y2="900"/>
            <line x1="1040" y1="704" x2="1410" y2="900"/>
          </g>
          <!-- Foreground Monolithic Carbon Terrace -->
          <polygon points="0,810 420,762 800,796 1180,762 1600,810 1600,900 0,900"
                   fill="url(#riakDeckFront)"/>
          <polyline points="0,810 420,762 800,796 1180,762 1600,810"
                    fill="none" stroke="#c8d6e3" stroke-width="1.4" opacity="0.45"/>
          <!-- Central Lower Core Emitter Crest -->
          <polygon points="800,772 832,796 800,820 768,796" fill="#0c261d" stroke="#e5bc5b" stroke-width="1.8"/>
          <circle cx="800" cy="796" r="6" fill="#26e095"/>
        </svg>
      </div>

      <!-- Layer 5: Floating Light Motes & Calm Match Scrim -->
      <div class="alg-particles" id="algParticles" aria-hidden="true"></div>
      <div class="alg-match-scrim" aria-hidden="true"></div>
    `;

    const particlesHost = document.getElementById('algParticles');
    if (particlesHost) {
      const isCompact = window.innerWidth <= 640;
      const count = isCompact ? 16 : 24;
      const kinds = ['gold', 'emerald', 'silver', 'gold', 'emerald'];
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const mote = document.createElement('span');
        const kind = kinds[i % kinds.length];
        mote.className = `alg-mote ${kind}`;
        const mx = (6 + ((i * 37) % 88)).toFixed(1) + '%';
        const my = (12 + ((i * 53) % 78)).toFixed(1) + '%';
        const ms = (2.6 + (i % 4) * 1.1).toFixed(1) + 'px';
        const md = (12 + (i % 7) * 2.1).toFixed(1) + 's';
        const ml = (-1 * ((i * 1.7) % 14)).toFixed(1) + 's';
        const mdx = ((i % 2 === 0 ? 1 : -1) * (8 + (i % 5) * 5)) + 'px';
        const mdy = (-42 - (i % 4) * 16) + 'px';
        const mo = (0.36 + (i % 4) * 0.13).toFixed(2);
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
