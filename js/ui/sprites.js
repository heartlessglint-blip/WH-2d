// js/ui/sprites.js
// Top-down tabletop token artwork (large/small drop-in PNG/WebP + built-in SVG miniatures),
// smart conditional unit badges, and illustrated terrain sprites (Ruins, Crumbled Walls, Solid Walls, Craters).
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var React = global.React;
  var html = global.htm.bind(React.createElement);

  /* ---- 1. Faction Visual Palettes ---- */

  var PALETTES = {
    orcs: {
      body: '#4e7a37', armor: '#454a47', trim: '#b84a2a', accent: '#d8a63c',
      metal: '#b7c0c4', glow: '#f0b844', base: '#3d372c', skin: '#5c8c41'
    },
    ig: {
      body: '#697250', armor: '#48523f', trim: '#b7a67d', accent: '#c9a64b',
      metal: '#9ba4a8', glow: '#78d2ff', base: '#3b372e', skin: '#cfa686'
    },
    custodes: {
      body: '#d4a63d', armor: '#a97b1e', trim: '#9c2222', accent: '#f3d478',
      metal: '#d8e0e6', glow: '#5ad6ff', base: '#3d342c', skin: '#d8b090'
    },
    tau: {
      body: '#c7b488', armor: '#424952', trim: '#b84b2d', accent: '#e3d5b2',
      metal: '#8e99a4', glow: '#48c8ff', base: '#3b3831', skin: '#748899'
    },
    deathguard: {
      body: '#6d7b4b', armor: '#4b5437', trim: '#926f3c', accent: '#8e7386',
      metal: '#8c9487', glow: '#9ee048', base: '#333829', skin: '#899272'
    },
    drukhari: {
      body: '#2d2b42', armor: '#1c1b29', trim: '#2c8f83', accent: '#b32d48',
      metal: '#b9c4cf', glow: '#5ef2c8', base: '#2b2833', skin: '#d8cfd2'
    },
    greyknights: {
      body: '#a8b6c4', armor: '#5a6674', trim: '#9c2626', accent: '#d9ae49',
      metal: '#dce5ee', glow: '#58caff', base: '#35383e', skin: '#cfa98e'
    },
    tyranids: {
      body: '#d7cab0', armor: '#5b2f6e', trim: '#8d3855', accent: '#efe6d4',
      metal: '#e5dac3', glow: '#7fd142', base: '#352d33', skin: '#c8b498'
    },
    spacemarines: {
      body: '#2a5699', armor: '#1c3b6e', trim: '#c9a03b', accent: '#e8c766',
      metal: '#c4cdd6', glow: '#5ad2ff', base: '#33363b', skin: '#d2a88a'
    },
    ultramarines: {
      body: '#2a5699', armor: '#1c3b6e', trim: '#c9a03b', accent: '#e8c766',
      metal: '#c4cdd6', glow: '#5ad2ff', base: '#33363b', skin: '#d2a88a'
    },
    whitescars: {
      body: '#e6e8ec', armor: '#c7ccd4', trim: '#c42b2b', accent: '#e0b144',
      metal: '#b8c2cc', glow: '#ff6e54', base: '#383632', skin: '#c99f7e'
    },
    bloodangels: {
      body: '#a82224', armor: '#731518', trim: '#d4a63d', accent: '#1e1e22',
      metal: '#c8d0d8', glow: '#66dcff', base: '#352f2d', skin: '#d6b094'
    },
    darkangels: {
      body: '#234a34', armor: '#173323', trim: '#c7b893', accent: '#a32626',
      metal: '#c0c8ce', glow: '#72e0a8', base: '#2f332e', skin: '#d0a88c'
    },
    spacewolves: {
      body: '#6c8396', armor: '#4c5f70', trim: '#d6a83e', accent: '#b5332a',
      metal: '#cad2da', glow: '#7ce2ff', base: '#34393e', skin: '#d4aa8c'
    },
    blacktemplars: {
      body: '#26282e', armor: '#16181c', trim: '#e6e4dc', accent: '#b82828',
      metal: '#c2cad2', glow: '#ff7052', base: '#34312d', skin: '#cfa688'
    },
    imperialfists: {
      body: '#d99e26', armor: '#b07b14', trim: '#a62626', accent: '#24262b',
      metal: '#c4ccd4', glow: '#66d4ff', base: '#36332e', skin: '#cfa688'
    },
    ironhands: {
      body: '#2b2e33', armor: '#1b1d21', trim: '#c7d0d8', accent: '#e0e6ec',
      metal: '#dce4ec', glow: '#70dcff', base: '#33312e', skin: '#cfa88e'
    },
    salamanders: {
      body: '#2f7a3e', armor: '#1f5429', trim: '#222426', accent: '#e08b26',
      metal: '#b8c0c6', glow: '#ff9638', base: '#2c2928', skin: '#3b3736'
    },
    ravenguard: {
      body: '#25272c', armor: '#17181c', trim: '#e2e6ec', accent: '#b52a2a',
      metal: '#bcc4cc', glow: '#78d8ff', base: '#303236', skin: '#e2dad8'
    },
    deathwatch: {
      body: '#24262b', armor: '#15171a', trim: '#c6d0da', accent: '#a82226',
      metal: '#dfe8f0', glow: '#66d6ff', base: '#323338', skin: '#cfa688'
    },
    worldeaters: {
      body: '#9e1f1f', armor: '#6e1313', trim: '#c7963b', accent: '#e0b862',
      metal: '#b89e72', glow: '#ff5226', base: '#382926', skin: '#c88d74'
    },
    thousandsons: {
      body: '#1d5c8c', armor: '#143f63', trim: '#d4a438', accent: '#f0d264',
      metal: '#d2c28a', glow: '#4ef2ff', base: '#2d333d', skin: '#74b6d8'
    },
    emperorschildren: {
      body: '#7d2b78', armor: '#421845', trim: '#d4a446', accent: '#e868b8',
      metal: '#d0cad6', glow: '#ff6ef0', base: '#302634', skin: '#e0cddc'
    },
    chaosspacemarines: {
      body: '#26282c', armor: '#17181b', trim: '#b88d36', accent: '#a82424',
      metal: '#9ea6ae', glow: '#ff6438', base: '#322f2c', skin: '#c9a288'
    },
    chaosdaemons: {
      body: '#8c2638', armor: '#42224a', trim: '#c9933b', accent: '#48a8c8',
      metal: '#b6a8b8', glow: '#ff6e42', base: '#2d242e', skin: '#b83848'
    },
    chaosknights: {
      body: '#3a342e', armor: '#211e1b', trim: '#9e732e', accent: '#9e2626',
      metal: '#8c9298', glow: '#ff622e', base: '#2c2926', skin: '#9a8e82'
    },
    imperialknights: {
      body: '#1f4782', armor: '#7d1e22', trim: '#cfa23c', accent: '#e8e2d0',
      metal: '#c2ccd4', glow: '#58d4ff', base: '#34363a', skin: '#cfa688'
    },
    sororitas: {
      body: '#222428', armor: '#151619', trim: '#a81e24', accent: '#e6dfd3',
      metal: '#d2dae2', glow: '#ffae42', base: '#343032', skin: '#d8b298'
    },
    admech: {
      body: '#9c2420', armor: '#5c3e36', trim: '#c8a458', accent: '#dfd6c2',
      metal: '#b8c2c8', glow: '#46e2ff', base: '#3d302a', skin: '#b8bcc0'
    },
    imperialagents: {
      body: '#2e2b36', armor: '#1c1a22', trim: '#c2983e', accent: '#9c2026',
      metal: '#c4ccd4', glow: '#64d4ff', base: '#323036', skin: '#d2aa8e'
    },
    necrons: {
      body: '#7d868c', armor: '#3c4448', trim: '#8a6e2f', accent: '#36c948',
      metal: '#b8c4ca', glow: '#44ff58', base: '#28302a', skin: '#8e989e'
    },
    aeldari: {
      body: '#1e6e78', armor: '#144b54', trim: '#e8dfc8', accent: '#c9342b',
      metal: '#d8e0e4', glow: '#5cf2ff', base: '#323638', skin: '#e2c2aa'
    },
    votann: {
      body: '#325e5a', armor: '#243e40', trim: '#d47c2a', accent: '#e2d8c4',
      metal: '#b6c0c6', glow: '#52e0ff', base: '#363430', skin: '#d2a688'
    },
    gsc: {
      body: '#5a4668', armor: '#485258', trim: '#b85c28', accent: '#9c2c48',
      metal: '#9aa4aa', glow: '#b87cff', base: '#34312e', skin: '#b89ec4'
    },
    default: {
      body: '#6f7872', armor: '#464d49', trim: '#9e8856', accent: '#c8c4b4',
      metal: '#b5bdc2', glow: '#7fd4ff', base: '#39362e', skin: '#c9a68a'
    }
  };

  var FACTION_KEY_ALIASES = {
    orks: 'orcs',
    astramilitarum: 'ig',
    astra_militarum: 'ig',
    adeptuscustodes: 'custodes',
    grey_knights: 'greyknights',
    csm: 'chaosspacemarines',
    chaos_space_marines: 'chaosspacemarines',
    daemons: 'chaosdaemons',
    chaos_daemons: 'chaosdaemons',
    thousand_sons: 'thousandsons',
    emperors_children: 'emperorschildren',
    imperial_knights: 'imperialknights',
    chaos_knights: 'chaosknights',
    world_eaters: 'worldeaters',
    adeptasororitas: 'sororitas',
    adepta_sororitas: 'sororitas',
    sisters: 'sororitas',
    adeptusmechanicus: 'admech',
    adeptus_mechanicus: 'admech',
    imperial_agents: 'imperialagents',
    agents: 'imperialagents',
    eldar: 'aeldari',
    leaguesofvotann: 'votann',
    genestealercults: 'gsc',
    genestealer_cults: 'gsc'
  };

  function getPalette(fid) {
    var k = String(fid || '').toLowerCase();
    if (FACTION_KEY_ALIASES[k]) k = FACTION_KEY_ALIASES[k];
    if (PALETTES[k]) return PALETTES[k];
    if (WH.smCombined && WH.smCombined.isChapter && WH.smCombined.isChapter(k)) return PALETTES.spacemarines;
    return PALETTES.default;
  }

  /* ---- 2. Slugify, Archetype & Large/Small Manifest Resolution ---- */

  var _failedUrls = new Set();

  function slugify(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function shortCodeOf(name) {
    var cleaned = String(name || '').replace(/^(the|a|an)\s+/i, '').trim();
    return (cleaned || String(name || 'Un')).slice(0, 2);
  }

  function normFactionKey(fid) {
    var k = String(fid || '').toLowerCase();
    return FACTION_KEY_ALIASES[k] || k;
  }

  function archetypeOf(unit, model) {
    if (!unit) return 'infantry';
    var isLdr = !!(model && model.ld && unit.ldr);
    var nm = isLdr ? unit.ldr : ((model && model.n === 'Makari') ? 'Makari' : (unit.name || ''));
    var kw = isLdr ? (unit.ldk || 'Infantry, Character') : (unit.bgk || unit.kw || '');
    var st = isLdr ? (unit.lst || '') : (unit.stats || '');

    if (nm === 'Makari') return 'character';
    if (/^(Spore Mines|Mucolid Spores)$/.test(nm)) return 'spore';
    if (/\bFortification\b/i.test(kw) || /\bM(-|0)\b/.test(st)) return 'fortification';
    if (/\b(Aircraft|Hover)\b/i.test(kw)) return 'flyer';
    if (/\bArtillery\b/i.test(kw) || /^(Biovores|Mek Gunz|Field Ordnance Battery|Basilisk|Manticore|Deathstrike|Wyvern|Plagueburst Crawler)$/.test(nm)) {
      return /\bVehicle\b/i.test(kw) && !/^(Mek Gunz|Field Ordnance Battery)$/.test(nm) ? 'tank' : 'artillery';
    }
    if (/\bMonster\b/i.test(kw)) {
      return /\bTransport\b/i.test(kw) ? 'transport' : 'monster';
    }
    if (/\bWalker\b/i.test(kw) || /Dreadnought|Dreadknight|Deff Dread|Killa Kans|Gorkanaut|Morkanaut|Stompa|Sentinel|Riptide|Ghostkeel|Broadside|Stormsurge|Ta'unar|Talos|Cronos/i.test(nm)) {
      return 'walker';
    }
    if (/\bTransport\b/i.test(kw) && !/\bTitanic\b/i.test(kw)) return 'transport';
    if (/\bVehicle\b/i.test(kw)) return 'tank';
    if (/\bCharacter\b/i.test(kw)) return 'character';
    if (/\bMounted\b/i.test(kw) || /Bike|Cavalry|Riders|Squighog|Reavers|Hellions|Piranhas|Jetbike|Dawneagle/i.test(nm)) return 'mounted';
    if (/\b(Beast|Swarm)\b/i.test(kw)) return 'beast';
    if (/\b(Elite|Terminator|Battlesuit)\b/i.test(kw) || /Nobz|Meganobz|Custodian|Allarus|Wardens|Paladin|Purifier|Blightlord|Deathshroud|Incubi|Crisis|Stealth|Warriors|Genestealers|Zoanthropes|Lictor|Raveners|Kasrkin|Tempestus/i.test(nm)) {
      return 'elite';
    }
    return 'infantry';
  }

  function lookupManifest(bucket, fid, key) {
    var m = WH.tokenManifest;
    if (!m || !m[bucket]) return null;
    var fk = normFactionKey(fid);
    var altFk = fk === 'orcs' ? 'orks' : fk;
    var isSm = fk === 'spacemarines' || fk === 'sm' || !!(WH.smCombined && WH.smCombined.isChapter && WH.smCombined.isChapter(fk));
    var rel = (m[bucket][fk] && m[bucket][fk][key]) ||
      (m[bucket][altFk] && m[bucket][altFk][key]) ||
      (isSm && ((m[bucket].sm && m[bucket].sm[key]) || (m[bucket].spacemarines && m[bucket].spacemarines[key]))) ||
      null;
    if (!rel) return null;
    var url = rel.indexOf('assets/') === 0 || rel.indexOf('http') === 0 || rel.indexOf('data:') === 0
      ? rel
      : ('assets/tokens/' + bucket + '/' + rel);
    return _failedUrls.has(url) ? null : url;
  }

  function resolveImage(fid, unitName, arch, preferSize) {
    var slug = slugify(unitName);
    var archKey = '_' + arch;
    var altArchKey = arch === 'tank' ? '_vehicle' : (arch === 'spore' ? '_beast' : null);
    var order = preferSize === 'small'
      ? [
          ['small', slug],
          ['large', slug],
          ['small', archKey],
          altArchKey ? ['small', altArchKey] : null,
          ['large', archKey],
          altArchKey ? ['large', altArchKey] : null
        ]
      : [
          ['large', slug],
          ['small', slug],
          ['large', archKey],
          altArchKey ? ['large', altArchKey] : null,
          ['small', archKey],
          altArchKey ? ['small', altArchKey] : null
        ];

    for (var i = 0; i < order.length; i++) {
      var pair = order[i];
      if (!pair) continue;
      var url = lookupManifest(pair[0], fid, pair[1]);
      if (url) {
        return {
          url: url,
          isUnique: pair[1] === slug,
          tier: pair[0],
          visKey: pair[1] === slug ? ('img:' + slug) : ('archimg:' + normFactionKey(fid) + ':' + pair[1])
        };
      }
    }
    return {
      url: null,
      isUnique: false,
      tier: 'svg',
      visKey: 'svg:' + normFactionKey(fid) + ':' + arch
    };
  }

  function markImageFailed(url) {
    if (url) _failedUrls.add(url);
  }

  /* ---- 3. Smart Conditional Unit Badge Algorithm ----
   * Rule:
   *   - 1 unit using a visual sprite/archetype => "" (image only, no tag)
   *   - 2+ units sharing the same sprite/archetype with distinct 2-letter codes => 2-letter code ("Bo", "Gr")
   *   - 2+ units sharing the same 2-letter code => 2-letter code + number ("Bo1", "Bo2", "Ca1", "Ca2")
   */
  function computeUnitBadges(units, arm) {
    var out = {};
    if (!Array.isArray(units) || !units.length) return out;

    [0, 1].forEach(function (pIdx) {
      var fid = (arm && arm[pIdx] && arm[pIdx].f) || '';
      var sideUnits = units.filter(function (u) {
        return u && u.p === pIdx && u.status !== 'destroyed' && (u.models || []).length > 0;
      });

      var visCounts = {};
      var meta = sideUnits.map(function (u) {
        var arch = archetypeOf(u, null);
        var res = resolveImage(fid, u.name, arch, 'large');
        visCounts[res.visKey] = (visCounts[res.visKey] || 0) + 1;
        return { u: u, visKey: res.visKey, code2: shortCodeOf(u.name) };
      });

      var codeCounts = {};
      meta.forEach(function (item) {
        if (visCounts[item.visKey] > 1) {
          var ck = item.code2.toLowerCase();
          codeCounts[ck] = (codeCounts[ck] || 0) + 1;
        }
      });

      var codeSeq = {};
      meta.forEach(function (item) {
        if (visCounts[item.visKey] <= 1) {
          out[item.u.id] = '';
          return;
        }
        var ck = item.code2.toLowerCase();
        if (codeCounts[ck] > 1) {
          codeSeq[ck] = (codeSeq[ck] || 0) + 1;
          out[item.u.id] = item.code2 + codeSeq[ck];
        } else {
          out[item.u.id] = item.code2;
        }
      });
    });

    return out;
  }

  /* ---- 4. Built-in Top-Down SVG Miniature Renderers (Normalized -1..+1 Space) ---- */

  function renderBioMini(arch, pal) {
    // Tyranid bio-organism top-down silhouettes (chitin carapace, clawed limbs, tail)
    if (arch === 'spore') {
      return html`<g>
        <circle cx="0" cy="-0.08" r="0.46" fill=${pal.armor} stroke="#1a121b" strokeWidth="0.09"/>
        <circle cx="-0.15" cy="-0.2" r="0.14" fill=${pal.glow} opacity=".85"/>
        <circle cx="0.16" cy="-0.12" r="0.12" fill=${pal.glow} opacity=".75"/>
        <circle cx="0" cy="0.08" r="0.1" fill=${pal.trim}/>
        <path d="M-0.25 0.34 Q-0.38 0.65 -0.22 0.78 M0 0.38 Q0.04 0.68 -0.05 0.82 M0.24 0.34 Q0.4 0.64 0.25 0.78"
          stroke=${pal.body} strokeWidth="0.11" strokeLinecap="round" fill="none"/>
      </g>`;
    }
    if (arch === 'monster' || arch === 'walker') {
      return html`<g>
        <path d="M0 0.35 Q0.18 0.72 0.04 0.88" stroke=${pal.body} strokeWidth="0.18" strokeLinecap="round" fill="none"/>
        <path d="M-0.42 -0.18 L-0.78 -0.58 L-0.55 -0.78 M0.42 -0.18 L0.78 -0.58 L0.55 -0.78"
          stroke=${pal.accent} strokeWidth="0.15" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        <path d="M-0.5 0.12 L-0.76 0.38 M0.5 0.12 L0.76 0.38"
          stroke=${pal.body} strokeWidth="0.14" strokeLinecap="round" fill="none"/>
        <ellipse cx="0" cy="0.06" rx="0.48" ry="0.58" fill=${pal.armor} stroke="#1c1122" strokeWidth="0.09"/>
        <path d="M-0.38 -0.12 Q0 -0.26 0.38 -0.12 M-0.36 0.14 Q0 0.02 0.36 0.14 M-0.28 0.38 Q0 0.28 0.28 0.38"
          stroke=${pal.trim} strokeWidth="0.08" fill="none"/>
        <ellipse cx="0" cy="-0.46" rx="0.26" ry="0.28" fill=${pal.armor} stroke="#1c1122" strokeWidth="0.08"/>
        <path d="M-0.14 -0.68 L-0.22 -0.84 M0.14 -0.68 L0.22 -0.84" stroke=${pal.accent} strokeWidth="0.09" strokeLinecap="round"/>
      </g>`;
    }
    if (arch === 'beast') {
      return html`<g>
        ${[[-0.3, -0.24, -20], [0.3, -0.18, 25], [0, 0.26, 5]].map(function (q, idx) {
          return html`<g key=${idx} transform=${'translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')'}>
            <ellipse cx="0" cy="0" rx="0.18" ry="0.28" fill=${pal.armor} stroke="#1c1122" strokeWidth="0.06"/>
            <circle cx="0" cy="-0.22" r="0.11" fill=${pal.body}/>
            <path d="M0 0.25 Q0.1 0.42 0 0.5" stroke=${pal.body} strokeWidth="0.07" fill="none"/>
          </g>`;
        })}
      </g>`;
    }
    if (arch === 'flyer') {
      return html`<g>
        <path d="M0 -0.35 L-0.88 -0.05 L-0.68 0.48 L-0.15 0.15 L0 0.72 L0.15 0.15 L0.68 0.48 L0.88 -0.05 Z"
          fill=${pal.trim} stroke="#1c1122" strokeWidth="0.08"/>
        <ellipse cx="0" cy="-0.05" rx="0.24" ry="0.52" fill=${pal.armor} stroke="#1c1122" strokeWidth="0.08"/>
        <circle cx="0" cy="-0.56" r="0.16" fill=${pal.body}/>
      </g>`;
    }
    // Tyranid infantry / elite / character / artillery
    var scale = arch === 'character' ? 1.08 : (arch === 'elite' ? 1.0 : 0.88);
    return html`<g transform=${'scale(' + scale + ')'}>
      <path d="M0 0.36 Q0.18 0.65 0.02 0.82" stroke=${pal.body} strokeWidth="0.14" strokeLinecap="round" fill="none"/>
      <path d="M-0.34 -0.18 L-0.64 -0.58 M0.34 -0.18 L0.64 -0.58"
        stroke=${pal.accent} strokeWidth="0.13" strokeLinecap="round"/>
      <ellipse cx="0" cy="0.05" rx="0.36" ry="0.46" fill=${pal.armor} stroke="#1c1122" strokeWidth="0.08"/>
      <path d="M-0.28 -0.05 Q0 -0.18 0.28 -0.05 M-0.24 0.18 Q0 0.08 0.24 0.18"
        stroke=${pal.trim} strokeWidth="0.07" fill="none"/>
      <ellipse cx="0" cy="-0.42" rx="0.22" ry="0.24" fill=${pal.body} stroke="#1c1122" strokeWidth="0.07"/>
      ${arch === 'character' ? html`<circle cx="0" cy="-0.42" r="0.1" fill=${pal.glow}/>` : null}
    </g>`;
  }

  function renderRoundMiniSvg(fid, arch, pal) {
    if (normFactionKey(fid) === 'tyranids' && arch !== 'fortification') {
      return renderBioMini(arch, pal);
    }

    if (arch === 'character') {
      return html`<g>
        <path d="M-0.5 0.12 Q0 0.88 0.5 0.12 Z" fill=${pal.trim} stroke="#181818" strokeWidth="0.08"/>
        <rect x="-0.62" y="-0.22" width="1.24" height="0.44" rx="0.22" fill=${pal.armor} stroke="#181818" strokeWidth="0.08"/>
        <circle cx="-0.46" cy="0" r="0.24" fill=${pal.body} stroke=${pal.accent} strokeWidth="0.08"/>
        <circle cx="0.46" cy="0" r="0.24" fill=${pal.body} stroke=${pal.accent} strokeWidth="0.08"/>
        <line x1="0.46" y1="-0.15" x2="0.62" y2="-0.82" stroke=${pal.glow} strokeWidth="0.13" strokeLinecap="round"/>
        <line x1="-0.42" y1="-0.16" x2="-0.42" y2="-0.68" stroke=${pal.metal} strokeWidth="0.14" strokeLinecap="round"/>
        <circle cx="0" cy="-0.06" r="0.27" fill=${pal.body} stroke=${pal.accent} strokeWidth="0.09"/>
        <path d="M-0.12 -0.28 L0 -0.44 L0.12 -0.28" fill=${pal.accent}/>
      </g>`;
    }

    if (arch === 'elite') {
      return html`<g>
        <rect x="-0.42" y="0.12" width="0.84" height="0.34" rx="0.1" fill=${pal.armor} stroke="#181818" strokeWidth="0.08"/>
        <rect x="-0.66" y="-0.24" width="1.32" height="0.48" rx="0.24" fill=${pal.body} stroke="#181818" strokeWidth="0.09"/>
        <circle cx="-0.48" cy="-0.02" r="0.26" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.08"/>
        <circle cx="0.48" cy="-0.02" r="0.26" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.08"/>
        <rect x="0.24" y="-0.76" width="0.2" height="0.56" rx="0.05" fill=${pal.metal} stroke="#181818" strokeWidth="0.06"/>
        <line x1="-0.44" y1="-0.2" x2="-0.56" y2="-0.72" stroke=${pal.accent} strokeWidth="0.13" strokeLinecap="round"/>
        <circle cx="0" cy="-0.08" r="0.25" fill=${pal.armor} stroke=${pal.accent} strokeWidth="0.07"/>
      </g>`;
    }

    if (arch === 'walker' || arch === 'monster') {
      return html`<g>
        <rect x="-0.54" y="-0.4" width="1.08" height="0.82" rx="0.16" fill=${pal.armor} stroke="#181818" strokeWidth="0.09"/>
        <rect x="-0.38" y="-0.32" width="0.76" height="0.62" rx="0.1" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.07"/>
        <rect x="-0.82" y="-0.34" width="0.28" height="0.6" rx="0.08" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <rect x="0.54" y="-0.34" width="0.28" height="0.6" rx="0.08" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <rect x="0.58" y="-0.86" width="0.2" height="0.56" rx="0.04" fill=${pal.metal} stroke="#181818" strokeWidth="0.06"/>
        <path d="M-0.78 -0.34 L-0.84 -0.78 M-0.68 -0.34 L-0.68 -0.82 M-0.58 -0.34 L-0.52 -0.76"
          stroke=${pal.accent} strokeWidth="0.09" strokeLinecap="round"/>
        <rect x="-0.22" y="-0.2" width="0.44" height="0.2" rx="0.05" fill=${pal.glow} opacity=".85"/>
      </g>`;
    }

    if (arch === 'mounted') {
      return html`<g>
        <ellipse cx="0" cy="0.02" rx="0.34" ry="0.76" fill=${pal.armor} stroke="#181818" strokeWidth="0.09"/>
        <rect x="-0.18" y="-0.8" width="0.36" height="0.44" rx="0.1" fill=${pal.trim} stroke="#181818" strokeWidth="0.07"/>
        <line x1="-0.44" y1="-0.36" x2="0.44" y2="-0.36" stroke=${pal.metal} strokeWidth="0.12" strokeLinecap="round"/>
        <circle cx="-0.3" cy="0.06" r="0.18" fill=${pal.body} stroke="#181818" strokeWidth="0.07"/>
        <circle cx="0.3" cy="0.06" r="0.18" fill=${pal.body} stroke="#181818" strokeWidth="0.07"/>
        <circle cx="0" cy="0.06" r="0.23" fill=${pal.body} stroke=${pal.accent} strokeWidth="0.07"/>
      </g>`;
    }

    if (arch === 'beast') {
      return html`<g>
        <path d="M0 0.35 Q0.14 0.65 -0.04 0.78" stroke=${pal.trim} strokeWidth="0.11" strokeLinecap="round" fill="none"/>
        <ellipse cx="0" cy="0.04" rx="0.34" ry="0.46" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <ellipse cx="0" cy="-0.42" rx="0.24" ry="0.22" fill=${pal.armor} stroke="#181818" strokeWidth="0.07"/>
        <path d="M-0.3 -0.2 L-0.54 -0.52 M0.3 -0.2 L0.54 -0.52" stroke=${pal.accent} strokeWidth="0.11" strokeLinecap="round"/>
      </g>`;
    }

    if (arch === 'artillery') {
      return html`<g>
        <rect x="-0.68" y="-0.22" width="0.22" height="0.64" rx="0.06" fill=${pal.armor} stroke="#181818" strokeWidth="0.07"/>
        <rect x="0.46" y="-0.22" width="0.22" height="0.64" rx="0.06" fill=${pal.armor} stroke="#181818" strokeWidth="0.07"/>
        <rect x="-0.46" y="-0.14" width="0.92" height="0.46" rx="0.08" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <rect x="-0.16" y="-0.88" width="0.32" height="0.94" rx="0.06" fill=${pal.metal} stroke="#181818" strokeWidth="0.08"/>
        <circle cx="0" cy="-0.84" r="0.1" fill="#181818"/>
      </g>`;
    }

    if (arch === 'flyer') {
      return html`<g>
        <polygon points="0,-0.88 0.24,-0.22 0.88,0.12 0.74,0.38 0.2,0.22 0.28,0.74 0,0.56 -0.28,0.74 -0.2,0.22 -0.74,0.38 -0.88,0.12 -0.24,-0.22"
          fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <ellipse cx="0" cy="-0.25" rx="0.14" ry="0.26" fill=${pal.glow} opacity=".88" stroke="#181818" strokeWidth="0.06"/>
      </g>`;
    }

    if (arch === 'fortification') {
      return html`<g>
        <polygon points="-0.45,-0.72 0.45,-0.72 0.72,-0.45 0.72,0.45 0.45,0.72 -0.45,0.72 -0.72,0.45 -0.72,-0.45"
          fill=${pal.armor} stroke="#181818" strokeWidth="0.1"/>
        <circle cx="0" cy="0" r="0.42" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.08"/>
        <rect x="-0.12" y="-0.72" width="0.24" height="0.4" fill=${pal.metal}/>
      </g>`;
    }

    if (arch === 'tank' || arch === 'transport') {
      return html`<g>
        <rect x="-0.68" y="-0.66" width="0.24" height="1.32" rx="0.06" fill="#2c2d2c" stroke="#141414" strokeWidth="0.07"/>
        <rect x="0.44" y="-0.66" width="0.24" height="1.32" rx="0.06" fill="#2c2d2c" stroke="#141414" strokeWidth="0.07"/>
        <rect x="-0.44" y="-0.58" width="0.88" height="1.16" rx="0.1" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
        <circle cx="0" cy="0.02" r="0.3" fill=${pal.armor} stroke=${pal.trim} strokeWidth="0.07"/>
        ${arch === 'tank' ? html`<rect x="-0.09" y="-0.86" width="0.18" height="0.72" rx="0.04" fill=${pal.metal} stroke="#181818" strokeWidth="0.06"/>` : null}
      </g>`;
    }

    // Default: top-down Infantry trooper (helm, pauldrons, arms + rifle/bolter forward, backpack)
    return html`<g>
      <rect x="-0.32" y="0.16" width="0.64" height="0.28" rx="0.08" fill=${pal.armor} stroke="#181818" strokeWidth="0.07"/>
      <rect x="-0.56" y="-0.18" width="1.12" height="0.4" rx="0.2" fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
      <circle cx="-0.42" cy="0.02" r="0.21" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.07"/>
      <circle cx="0.42" cy="0.02" r="0.21" fill=${pal.body} stroke=${pal.trim} strokeWidth="0.07"/>
      <line x1="-0.32" y1="-0.14" x2="0.12" y2="-0.52" stroke=${pal.skin} strokeWidth="0.15" strokeLinecap="round"/>
      <line x1="0.34" y1="-0.14" x2="0.22" y2="-0.54" stroke=${pal.skin} strokeWidth="0.15" strokeLinecap="round"/>
      <line x1="0.1" y1="-0.34" x2="0.28" y2="-0.82" stroke=${pal.metal} strokeWidth="0.15" strokeLinecap="round"/>
      <circle cx="0" cy="-0.04" r="0.23" fill=${normFactionKey(fid) === 'orcs' ? pal.skin : pal.armor} stroke="#181818" strokeWidth="0.08"/>
      <path d="M-0.1 -0.18 L0.1 -0.18" stroke=${pal.accent} strokeWidth="0.07" strokeLinecap="round"/>
    </g>`;
  }

  function renderRectHullSvg(fid, arch, pal, bw, l) {
    var hw = bw / 2, hl = l / 2;
    var fk = normFactionKey(fid);

    if (fk === 'drukhari') {
      // Sleek pointed skiff / Raider / Venom prow
      return html`<g>
        <polygon points=${'0,' + (-hl + 0.12) + ' ' + (hw - 0.15) + ',' + (-hl * 0.15) + ' ' + (hw - 0.25) + ',' + (hl - 0.15) + ' ' + (-hw + 0.25) + ',' + (hl - 0.15) + ' ' + (-hw + 0.15) + ',' + (-hl * 0.15)}
          fill=${pal.body} stroke="#141418" strokeWidth="0.12"/>
        <polygon points=${'0,' + (-hl + 0.45) + ' ' + (hw * 0.55) + ',' + (hl * 0.55) + ' ' + (-hw * 0.55) + ',' + (hl * 0.55)}
          fill=${pal.armor} stroke=${pal.trim} strokeWidth="0.09"/>
        <line x1="0" y1=${-hl + 0.2} x2="0" y2=${hl - 0.35} stroke=${pal.accent} strokeWidth="0.12"/>
        <circle cx="0" cy=${-hl * 0.15} r=${Math.min(hw, hl) * 0.28} fill=${pal.glow} opacity=".8" stroke="#141418" strokeWidth="0.08"/>
      </g>`;
    }

    if (fk === 'tau') {
      // Curved anti-grav Devilfish / Hammerhead / Sky Ray hull
      return html`<g>
        <rect x=${-hw + 0.12} y=${-hl + 0.18} width=${bw - 0.24} height=${l - 0.36} rx=${Math.min(hw, hl) * 0.55}
          fill=${pal.body} stroke="#1b1f24" strokeWidth="0.12"/>
        <rect x=${-hw + 0.08} y=${hl * 0.15} width=${bw * 0.24} height=${hl * 0.72} rx="0.22"
          fill=${pal.armor} stroke="#1b1f24" strokeWidth="0.09"/>
        <rect x=${hw - 0.08 - bw * 0.24} y=${hl * 0.15} width=${bw * 0.24} height=${hl * 0.72} rx="0.22"
          fill=${pal.armor} stroke="#1b1f24" strokeWidth="0.09"/>
        <ellipse cx="0" cy=${-hl * 0.32} rx=${hw * 0.42} ry=${hl * 0.22} fill=${pal.trim} opacity=".9"/>
        <circle cx="0" cy=${hl * 0.05} r=${Math.min(hw, hl) * 0.32} fill=${pal.armor} stroke=${pal.accent} strokeWidth="0.09"/>
        ${arch === 'tank' ? html`<rect x="-0.18" y=${-hl - 0.1} width="0.36" height=${hl * 1.15} rx="0.08"
          fill=${pal.metal} stroke="#1b1f24" strokeWidth="0.08"/>` : null}
      </g>`;
    }

    // Tracked Imperial / Ork / Death Guard / Grey Knights Tank or Transport
    var trackW = Math.max(0.42, bw * 0.2);
    var deckW = bw - trackW * 2;
    return html`<g>
      <rect x=${-hw + 0.06} y=${-hl + 0.08} width=${trackW} height=${l - 0.16} rx="0.16"
        fill="#2b2d2a" stroke="#141414" strokeWidth="0.1"/>
      <rect x=${hw - 0.06 - trackW} y=${-hl + 0.08} width=${trackW} height=${l - 0.16} rx="0.16"
        fill="#2b2d2a" stroke="#141414" strokeWidth="0.1"/>
      ${[-0.65, -0.35, -0.05, 0.25, 0.55].map(function (f, ti) {
        return html`<g key=${ti}>
          <line x1=${-hw + 0.08} y1=${hl * f} x2=${-hw + 0.04 + trackW} y2=${hl * f} stroke="#4b4e49" strokeWidth="0.07"/>
          <line x1=${hw - 0.04 - trackW} y1=${hl * f} x2=${hw - 0.08} y2=${hl * f} stroke="#4b4e49" strokeWidth="0.07"/>
        </g>`;
      })}
      <rect x=${-deckW / 2} y=${-hl + 0.18} width=${deckW} height=${l - 0.36} rx="0.18"
        fill=${pal.body} stroke="#181818" strokeWidth="0.11"/>
      <rect x=${-deckW * 0.38} y=${hl * 0.28} width=${deckW * 0.76} height=${hl * 0.48} rx="0.12"
        fill=${pal.armor} stroke="#181818" strokeWidth="0.08"/>
      <rect x=${-deckW * 0.34} y=${-hl * 0.72} width=${deckW * 0.68} height=${hl * 0.22} rx="0.08"
        fill=${pal.trim} opacity=".85"/>
      ${arch === 'transport'
        ? html`<g>
            <rect x=${-deckW * 0.34} y=${-hl * 0.35} width=${deckW * 0.68} height=${hl * 0.55} rx="0.1"
              fill=${pal.armor} stroke=${pal.accent} strokeWidth="0.08"/>
            <circle cx="0" cy=${-hl * 0.18} r=${Math.min(deckW, l) * 0.18} fill=${pal.body} stroke="#181818" strokeWidth="0.08"/>
            <line x1="0" y1=${-hl * 0.18} x2="0" y2=${-hl * 0.72} stroke=${pal.metal} strokeWidth="0.14" strokeLinecap="round"/>
          </g>`
        : html`<g>
            <rect x=${-deckW * 0.36} y=${-hl * 0.32} width=${deckW * 0.72} height=${hl * 0.64} rx="0.22"
              fill=${pal.armor} stroke=${pal.accent} strokeWidth="0.09"/>
            <circle cx=${deckW * 0.1} cy="0" r=${Math.min(deckW, l) * 0.12} fill=${pal.body} stroke="#181818" strokeWidth="0.07"/>
            <rect x="-0.18" y=${-hl - 0.16} width="0.36" height=${hl * 1.15} rx="0.08"
              fill=${pal.metal} stroke="#181818" strokeWidth="0.09"/>
            <rect x="-0.24" y=${-hl - 0.2} width="0.48" height="0.22" rx="0.05"
              fill=${pal.armor} stroke="#181818" strokeWidth="0.07"/>
          </g>`}
    </g>`;
  }

  /* ---- 5. Board Token Renderers (Round Bases & Rotated Rectangular Hulls) ---- */

  function renderBadgePill(cx, cy, label, sizeScale) {
    if (!label) return null;
    var fs = Math.max(0.46, Math.min(0.82, sizeScale * 0.58));
    var pw = Math.max(fs * (label.length * 0.68 + 0.7), fs * 1.65);
    var ph = fs * 1.32;
    return html`<g pointerEvents="none">
      <rect x=${cx - pw / 2} y=${cy - ph / 2} width=${pw} height=${ph} rx=${ph * 0.42}
        fill="rgba(18, 22, 20, 0.88)" stroke="#fff" strokeWidth=${Math.max(0.05, fs * 0.1)}/>
      <text x=${cx} y=${cy + fs * 0.36} fontSize=${fs} fontWeight="700"
        fontFamily="Trebuchet MS, Verdana, sans-serif" textAnchor="middle" fill="#fff">
        ${label}
      </text>
    </g>`;
  }

  function renderRoundToken(opts) {
    var m = opts.m, u = opts.u, fid = opts.fid, H = opts.H, r = opts.r;
    var selected = opts.selected, isBad = opts.isBad, badge = opts.badge;
    var pal = getPalette(fid);
    var arch = archetypeOf(u, m);
    var isLdr = !!(m && m.ld && u && u.ldr);
    var spriteName = isLdr ? u.ldr : ((m && m.n === 'Makari') ? 'Makari' : ((u && u.name) || m.n || ''));
    var resolved = resolveImage(fid, spriteName, arch, 'large');
    var cy = H - m.y;
    var rimCol = m.p ? 'var(--p1)' : 'var(--p0)';
    var outerStroke = isBad ? 'var(--bad)' : (selected ? '#fff' : '#181818');
    var outerW = isBad || selected ? 0.24 : 0.1;
    var clipId = 'whc_' + String(m.id || 'x').replace(/[^a-zA-Z0-9_-]/g, '_');

    // Subtle per-model rotation so infantry squads look organic on the tabletop
    var poseAngles = [0, -14, 16, -22, 10, -8, 20, -18, 12, -6];
    var poseDeg = (m.j != null ? poseAngles[m.j % poseAngles.length] : 0) + (m.p ? 180 : 0);
    var innerR = r * 0.84;

    return html`<g>
      <defs>
        <clipPath id=${clipId}>
          <circle cx=${m.x} cy=${cy} r=${innerR}/>
        </clipPath>
      </defs>
      <circle cx=${m.x + 0.08} cy=${cy + 0.1} r=${r} fill="#000" opacity=".28" pointerEvents="none"/>
      <circle cx=${m.x} cy=${cy} r=${r} fill=${rimCol} stroke=${outerStroke} strokeWidth=${outerW}/>
      <circle cx=${m.x} cy=${cy} r=${innerR} fill=${pal.base} stroke="rgba(0,0,0,0.55)" strokeWidth="0.06"/>
      ${resolved.url
        ? html`<image href=${resolved.url} x=${m.x - innerR} y=${cy - innerR}
            width=${innerR * 2} height=${innerR * 2}
            preserveAspectRatio="xMidYMid slice" clipPath=${'url(#' + clipId + ')'}
            onError=${function () { markImageFailed(resolved.url); }}
            pointerEvents="none"/>`
        : html`<g clipPath=${'url(#' + clipId + ')'}
            transform=${'translate(' + m.x + ' ' + cy + ') rotate(' + poseDeg + ') scale(' + (innerR * 0.92) + ')'}
            pointerEvents="none">
            ${renderRoundMiniSvg(fid, arch, pal)}
          </g>`}
      ${isLdr ? html`<circle cx=${m.x + r * 0.62} cy=${cy - r * 0.62} r=${Math.max(0.16, r * 0.22)}
        fill="#f2c94c" stroke="#181818" strokeWidth="0.06" pointerEvents="none"/>` : null}
      ${badge ? renderBadgePill(m.x, cy + r * 0.68, badge, r) : null}
    </g>`;
  }

  function renderRectToken(opts) {
    var m = opts.m, u = opts.u, fid = opts.fid, H = opts.H;
    var selected = opts.selected, isBad = opts.isBad, badge = opts.badge;
    var pal = getPalette(fid);
    var arch = archetypeOf(u, m);
    var resolved = resolveImage(fid, (u && u.name) || m.n || '', arch, 'large');
    var cy = H - m.y;
    var bw = m.bw || 2.4, l = m.l || 4.0, ang = m.a || 0;
    var rimCol = m.p ? 'var(--p1)' : 'var(--p0)';
    var outerStroke = isBad ? 'var(--bad)' : (selected ? '#fff' : rimCol);
    var outerW = isBad || selected ? 0.26 : 0.16;
    var clipId = 'whr_' + String(m.id || 'x').replace(/[^a-zA-Z0-9_-]/g, '_');

    return html`<g>
      <defs>
        <clipPath id=${clipId}>
          <rect x=${-bw / 2 + 0.1} y=${-l / 2 + 0.1} width=${bw - 0.2} height=${l - 0.2} rx="0.28"/>
        </clipPath>
      </defs>
      <g transform=${'translate(' + m.x + ' ' + cy + ') rotate(' + ang + ')'}>
        <rect x=${-bw / 2 + 0.12} y=${-l / 2 + 0.14} width=${bw} height=${l} rx="0.34"
          fill="#000" opacity=".28" pointerEvents="none"/>
        <rect x=${-bw / 2} y=${-l / 2} width=${bw} height=${l} rx="0.34"
          fill=${pal.base} stroke=${outerStroke} strokeWidth=${outerW}/>
        ${resolved.url
          ? html`<image href=${resolved.url} x=${-bw / 2 + 0.1} y=${-l / 2 + 0.1}
              width=${bw - 0.2} height=${l - 0.2}
              preserveAspectRatio="xMidYMid meet" clipPath=${'url(#' + clipId + ')'}
              onError=${function () { markImageFailed(resolved.url); }}
              pointerEvents="none"/>`
          : html`<g pointerEvents="none">${renderRectHullSvg(fid, arch, pal, bw, l)}</g>`}
        <polygon points=${'0,' + (-l / 2 + 0.06) + ' -0.26,' + (-l / 2 + 0.42) + ' 0.26,' + (-l / 2 + 0.42)}
          fill="#fff" opacity=".85" pointerEvents="none"/>
      </g>
      ${badge ? renderBadgePill(m.x, cy + Math.min(bw, l) * 0.35, badge, Math.min(bw, l) * 0.55) : null}
    </g>`;
  }

  /* ---- 6. Roster 26x26 Thumbnail Renderer (Always Prefers small/) ---- */

  function renderRosterThumb(unit, fid) {
    if (!unit) return null;
    var pal = getPalette(fid);
    var arch = archetypeOf(unit, null);
    var resolved = resolveImage(fid, unit.name, arch, 'small');
    var rimCol = unit.p ? 'var(--p1)' : 'var(--p0)';
    var isVeh = arch === 'tank' || arch === 'transport';

    if (resolved.url) {
      return html`<span style=${{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: '24px', height: '24px', flexShrink: 0,
        borderRadius: isVeh ? '4px' : '50%',
        border: '2px solid ' + rimCol, background: pal.base, overflow: 'hidden'
      }}>
        <img src=${resolved.url} alt="" style=${{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError=${function () { markImageFailed(resolved.url); }}/>
      </span>`;
    }

    return html`<svg viewBox="-1.15 -1.15 2.3 2.3" width="24" height="24"
      style=${{ width: '24px', height: '24px', minWidth: '24px', flexShrink: 0, border: 'none', background: 'transparent', cursor: 'inherit' }}
      aria-hidden="true">
      ${isVeh
        ? html`<g>
            <rect x="-1.04" y="-1.04" width="2.08" height="2.08" rx="0.28" fill=${pal.base} stroke=${rimCol} strokeWidth="0.18"/>
            <g transform="scale(0.44)">${renderRectHullSvg(fid, arch, pal, 3.2, 4.0)}</g>
          </g>`
        : html`<g>
            <circle cx="0" cy="0" r="1.04" fill=${rimCol}/>
            <circle cx="0" cy="0" r="0.86" fill=${pal.base}/>
            <g transform="scale(0.84)">${renderRoundMiniSvg(fid, arch, pal)}</g>
          </g>`}
    </svg>`;
  }

  /* ---- 7. Board Mat & Illustrated Terrain Sprites ----
   *   - Ruins (area footprint): broken stone foundation + scattered rubble (3 variants)
   *   - Crumbled Wall (thin L-shaped / cover wall): broken stone teeth + mortar rubble
   *   - Solid Wall (terrain.wall, full LoS block): heavy beveled stone parapet + drop shadow
   *   - Crater: concentric scorched blast rings + debris chunks
   */

  function renderBoardDefs() {
    return html`<defs>
      <pattern id="wh-mat-grain" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--board)"/>
        <circle cx="1.1" cy="1.4" r="0.12" fill="var(--ink)" opacity=".06"/>
        <circle cx="4.3" cy="2.1" r="0.16" fill="var(--ink)" opacity=".05"/>
        <circle cx="2.6" cy="4.8" r="0.14" fill="var(--ink)" opacity=".06"/>
        <circle cx="5.2" cy="5.1" r="0.1" fill="#fff" opacity=".08"/>
        <path d="M0.4 3.2 L1.2 3.4 M3.5 0.8 L4.1 1.1" stroke="var(--ink)" strokeWidth="0.04" opacity=".06"/>
      </pattern>

      <pattern id="wh-ruin-tile-0" width="2" height="2" patternUnits="userSpaceOnUse">
        <rect width="2" height="2" fill="var(--mute)" opacity=".28"/>
        <path d="M0 1 L2 1 M1 0 L1 1 M0.4 1 L0.4 2" stroke="var(--ink)" strokeWidth="0.045" opacity=".26"/>
        <path d="M0.2 0.3 L0.7 0.85 M1.4 1.2 L1.8 1.7" stroke="var(--ink)" strokeWidth="0.035" opacity=".22"/>
      </pattern>

      <pattern id="wh-ruin-tile-1" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
        <rect width="2.4" height="2.4" fill="var(--mute)" opacity=".25"/>
        <path d="M0 0.8 L2.4 0.8 M0 1.6 L2.4 1.6 M1.2 0 L1.2 0.8 M0.5 0.8 L0.5 1.6 M1.8 1.6 L1.8 2.4"
          stroke="var(--ink)" strokeWidth="0.045" opacity=".24"/>
      </pattern>

      <pattern id="wh-ruin-tile-2" width="3" height="3" patternUnits="userSpaceOnUse">
        <rect width="3" height="3" fill="var(--mute)" opacity=".30"/>
        <path d="M0 1.5 L3 1.5 M1.5 0 L1.5 3 M0.3 0.4 L1.1 1.1 M2.6 0.6 L1.8 1.3"
          stroke="var(--ink)" strokeWidth="0.04" opacity=".24"/>
      </pattern>

      <pattern id="wh-crumble-pat" width="1.5" height="1.5" patternUnits="userSpaceOnUse">
        <rect width="1.5" height="1.5" fill="var(--mute)" opacity=".52"/>
        <path d="M0 0.75 L1.5 0.75 M0.75 0 L0.75 0.75 M0.25 0.75 L0.25 1.5" stroke="var(--ink)" strokeWidth="0.07" opacity=".48"/>
        <circle cx="0.45" cy="0.35" r="0.14" fill="var(--board)" opacity=".45"/>
        <circle cx="1.15" cy="1.1" r="0.12" fill="var(--ink)" opacity=".25"/>
      </pattern>

      <pattern id="wh-solid-masonry" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
        <rect width="1.2" height="1.2" fill="#464b48"/>
        <path d="M0 0.6 L1.2 0.6 M0.6 0 L0.6 0.6 M0.15 0.6 L0.15 1.2" stroke="#1e2220" strokeWidth="0.08"/>
        <path d="M0.05 0.06 L0.55 0.06 M0.22 0.66 L1.12 0.66" stroke="#7d8580" strokeWidth="0.05" opacity=".55"/>
      </pattern>
    </defs>`;
  }

  function terrainRotStr(piece, H) {
    var ang = (piece && piece.a) || 0;
    if (!ang || Math.abs(ang % 180) <= 1e-6) return '';
    var cx = (piece.x0 + piece.x1) / 2;
    var cy = H - (piece.y0 + piece.y1) / 2;
    return 'rotate(' + ang + ' ' + cx + ' ' + cy + ')';
  }

  function renderRuinPiece(r, idx, H) {
    var x = r.x0, y = H - r.y1, w = r.x1 - r.x0, h = r.y1 - r.y0;
    var rotTf = terrainRotStr(r, H);
    var variant = idx % 3;
    var isThinCoverWall = Math.min(w, h) < 2.35;

    if (isThinCoverWall) {
      // Crumbled Cover Wall (grants Benefit of Cover + LoS window)
      var horiz = w >= h;
      var steps = Math.max(2, Math.round((horiz ? w : h) / 1.1));
      var rubble = [];
      for (var s = 0; s < steps; s++) {
        var frac = (s + 0.5) / steps;
        var rx = horiz ? (x + w * frac) : (x + w * (s % 2 ? 0.18 : 0.82));
        var ry = horiz ? (y + h * (s % 2 ? 0.16 : 0.84)) : (y + h * frac);
        rubble.push({ x: rx, y: ry, rad: 0.14 + ((s + idx) % 3) * 0.05 });
      }
      var shadowTf = 'translate(0.14 0.16)' + (rotTf ? (' ' + rotTf) : '');
      return html`<g key=${'rcw_' + idx}>
        <rect x=${x} y=${y} width=${w} height=${h} rx="0.15" transform=${shadowTf} fill="#000" opacity=".2"/>
        <g transform=${rotTf || undefined}>
          <rect x=${x} y=${y} width=${w} height=${h} rx="0.15"
            fill="url(#wh-crumble-pat)" stroke="var(--ink)" strokeWidth="0.14" strokeDasharray="0.9 0.22 0.45 0.18"/>
          <rect x=${x + 0.18} y=${y + 0.18} width=${Math.max(0.1, w - 0.36)} height=${Math.max(0.1, h - 0.36)}
            fill="none" stroke="var(--panel)" strokeOpacity=".35" strokeWidth="0.08" strokeDasharray="0.7 0.4"/>
          ${rubble.map(function (rb, ri) {
            return html`<circle key=${ri} cx=${rb.x} cy=${rb.y} r=${rb.rad}
              fill="var(--mute)" stroke="var(--ink)" strokeWidth="0.06" opacity=".82"/>`;
          })}
        </g>
      </g>`;
    }

    // Standard Ruin Area Footprint (cracked stone foundation + corner debris)
    var corners = variant === 0
      ? [[x + 0.45, y + 0.45], [x + w - 0.5, y + h - 0.48], [x + 0.6, y + h - 0.52]]
      : variant === 1
        ? [[x + w - 0.48, y + 0.48], [x + 0.52, y + h - 0.5], [x + w * 0.52, y + h * 0.52]]
        : [[x + 0.5, y + 0.5], [x + w - 0.55, y + 0.52], [x + w - 0.48, y + h - 0.52]];

    return html`<g key=${'ru_' + idx} transform=${rotTf || undefined}>
      <rect x=${x} y=${y} width=${w} height=${h} rx="0.2"
        fill=${'url(#wh-ruin-tile-' + variant + ')'} stroke="var(--ink)" strokeOpacity=".55" strokeWidth="0.12" strokeDasharray="1.1 0.25 0.5 0.2"/>
      <path d=${'M' + (x + 0.15) + ' ' + (y + 1.1) + ' L' + (x + 0.15) + ' ' + (y + 0.15) + ' L' + (x + 1.15) + ' ' + (y + 0.15)}
        fill="none" stroke="var(--ink)" strokeWidth="0.24" strokeOpacity=".45" strokeLinecap="square"/>
      <path d=${'M' + (x + w - 1.15) + ' ' + (y + h - 0.15) + ' L' + (x + w - 0.15) + ' ' + (y + h - 0.15) + ' L' + (x + w - 0.15) + ' ' + (y + h - 1.1)}
        fill="none" stroke="var(--ink)" strokeWidth="0.24" strokeOpacity=".45" strokeLinecap="square"/>
      ${corners.map(function (pt, ci) {
        return html`<g key=${ci} opacity=".72">
          <rect x=${pt[0] - 0.22} y=${pt[1] - 0.16} width="0.44" height="0.32" rx="0.05"
            transform=${'rotate(' + ((ci * 37 + idx * 19) % 70 - 35) + ' ' + pt[0] + ' ' + pt[1] + ')'}
            fill="var(--mute)" stroke="var(--ink)" strokeWidth="0.06"/>
          <circle cx=${pt[0] + 0.3} cy=${pt[1] + 0.18} r="0.12" fill="var(--mute)" stroke="var(--ink)" strokeWidth="0.05"/>
        </g>`;
      })}
    </g>`;
  }

  function renderSolidWallPiece(wObj, idx, H) {
    // Solid LoS-blocking wall (intact heavy masonry parapet + buttresses + screen-space drop shadow)
    var x = wObj.x0, y = H - wObj.y1, w = wObj.x1 - wObj.x0, h = wObj.y1 - wObj.y0;
    var rotTf = terrainRotStr(wObj, H);
    var shadowTf = 'translate(0.2 0.24)' + (rotTf ? (' ' + rotTf) : '');
    var horiz = w >= h;
    var count = Math.max(2, Math.round((horiz ? w : h) / 1.4));
    var seams = [];
    for (var s = 1; s < count; s++) {
      var frac = s / count;
      seams.push(horiz
        ? { x1: x + w * frac, y1: y + 0.08, x2: x + w * frac, y2: y + h - 0.08 }
        : { x1: x + 0.08, y1: y + h * frac, x2: x + w - 0.08, y2: y + h * frac });
    }
    var bevel = Math.min(0.22, Math.min(w, h) * 0.24);
    return html`<g key=${'sw_' + idx}>
      <rect x=${x} y=${y} width=${w} height=${h} rx="0.08" transform=${shadowTf} fill="#000" opacity=".36"/>
      <g transform=${rotTf || undefined}>
        <rect x=${x} y=${y} width=${w} height=${h} rx="0.08"
          fill="url(#wh-solid-masonry)" stroke="#141816" strokeWidth="0.16"/>
        <rect x=${x + bevel} y=${y + bevel} width=${Math.max(0.1, w - bevel * 2)} height=${Math.max(0.1, h - bevel * 2)}
          fill="#666d68" fillOpacity=".45" stroke="#9aa39c" strokeOpacity=".55" strokeWidth="0.08"/>
        ${seams.map(function (ln, si) {
          return html`<line key=${si} x1=${ln.x1} y1=${ln.y1} x2=${ln.x2} y2=${ln.y2}
            stroke="#191d1b" strokeWidth="0.09" opacity=".75"/>`;
        })}
      </g>
    </g>`;
  }

  function renderCraterPiece(r, idx, H) {
    var cx = (r.x0 + r.x1) / 2, cy = H - (r.y0 + r.y1) / 2;
    var rx = (r.x1 - r.x0) / 2, ry = (r.y1 - r.y0) / 2;
    var rotTf = terrainRotStr(r, H);
    var pts = [];
    var nPts = 14;
    for (var i = 0; i < nPts; i++) {
      var ang = (i / nPts) * Math.PI * 2;
      var jag = 0.86 + (((i * 7 + idx * 5) % 5) * 0.035);
      pts.push((cx + Math.cos(ang) * rx * jag).toFixed(2) + ',' + (cy + Math.sin(ang) * ry * jag).toFixed(2));
    }
    return html`<g key=${'cr_' + idx} transform=${rotTf || undefined}>
      <polygon points=${pts.join(' ')} fill="#7a5e44" opacity=".28" stroke="var(--ink)" strokeOpacity=".5" strokeWidth="0.12" strokeDasharray="0.5 0.22"/>
      <ellipse cx=${cx} cy=${cy} rx=${rx * 0.66} ry=${ry * 0.66} fill="#3d3024" opacity=".26" stroke="#2c2218" strokeOpacity=".45" strokeWidth="0.1"/>
      <ellipse cx=${cx} cy=${cy} rx=${rx * 0.34} ry=${ry * 0.34} fill="#1f1914" opacity=".25"/>
      <circle cx=${cx - rx * 0.42} cy=${cy - ry * 0.28} r="0.16" fill="var(--mute)" stroke="var(--ink)" strokeWidth="0.05" opacity=".7"/>
      <circle cx=${cx + rx * 0.46} cy=${cy + ry * 0.24} r="0.14" fill="var(--mute)" stroke="var(--ink)" strokeWidth="0.05" opacity=".7"/>
    </g>`;
  }

  WH.sprites = {
    PALETTES: PALETTES,
    getPalette: getPalette,
    slugify: slugify,
    shortCodeOf: shortCodeOf,
    archetypeOf: archetypeOf,
    resolveImage: resolveImage,
    markImageFailed: markImageFailed,
    computeUnitBadges: computeUnitBadges,
    terrainRotStr: terrainRotStr,
    renderBoardDefs: renderBoardDefs,
    renderRuinPiece: renderRuinPiece,
    renderSolidWallPiece: renderSolidWallPiece,
    renderCraterPiece: renderCraterPiece,
    renderRoundToken: renderRoundToken,
    renderRectToken: renderRectToken,
    renderRosterThumb: renderRosterThumb
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
