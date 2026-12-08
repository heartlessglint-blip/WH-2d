R.registerFactionRules('chaosdaemons', {
    standaloneUnits: [
      "Be'lakor", 'Skarbrand', 'Bloodthirster', 'Rotigus', 'Great Unclean One',
      'Kairos Fateweaver', 'Lord of Change', 'Shalaxi Helbane', 'Keeper of Secrets',
      'Daemon Prince of Chaos', 'Daemon Prince of Chaos with Wings',
      'Rendmaster on Blood Throne', 'The Changeling', 'The Masque of Slaanesh'
    ],
    configureWargear: function (u, mult, dets, profile, ctx) {
      var A = ctx.alt;
      if (u.name === 'Soul Grinder' && ctx.preferAT) {
        return { loadout: hasSqOpt(A, 'Warp gaze (Anti-Vehicle / Monster beam)') };
      }
      if (u.name === 'Daemon Prince of Chaos' || u.name === 'Daemon Prince of Chaos with Wings') {
        if (dets.indexOf('Legion of Excess') >= 0) return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Slaanesh ([Sustained Hits 1] melee)') };
        if (dets.indexOf('Scintillating Legion') >= 0) return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Tzeentch (+3 Infernal cannon attacks)') };
        return { loadout: hasSqOpt(A, 'Daemonic Allegiance: Khorne (+2 S on Hellforged weapons)') };
      }
      return null;
    }
  });

  /* ============================================================================
   * 9. CHAOS DAEMONS TOURNAMENT PRESETS (500 / 1000 / 2000 pts)
   * ============================================================================ */

  registerFactionPresets('chaosdaemons', 'daemonic-incursion', {
    'daemonic-incursion': {
      label: 'Daemonic Incursion & Shadow Legion (Greater Daemons & 6" Warp Rifts)',
      dets: ['Daemonic Incursion', 'Shadow Legion', 'Warptide', 'Lords of the Warp'],
      priority: ["Be'lakor", 'Bloodthirster', 'Great Unclean One', 'Lord of Change', 'Bloodletters', 'Skulltaker', 'Plaguebearers', 'Pink Horrors', 'Bloodcrushers', 'Flamers', 'Flesh Hounds', 'Nurglings'],
      tiers: {
        500: [
          { name: 'Bloodletters', lead: 'Bloodmaster' },
          'Plaguebearers',
          'Flamers',
          'Screamers',
          'Nurglings'
        ],
        1000: [
          { name: "Be'lakor", solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Plaguebearers',
          'Pink Horrors',
          'Flamers',
          'Flesh Hounds',
          'Nurglings'
        ],
        2000: [
          { name: "Be'lakor", solo: true },
          { name: 'Bloodthirster', solo: true },
          { name: 'Great Unclean One', solo: true },
          { name: 'Lord of Change', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Plaguebearers',
          'Pink Horrors',
          { name: 'Bloodcrushers', mult: 2 },
          'Flamers',
          'Flesh Hounds',
          'Nurglings'
        ]
      }
    },
    'blood-legion': {
      label: 'Blood Legion (Khorne Murdercall & Brass Stampede)',
      dets: ['Blood Legion', 'Warptide', 'Cavalcade of Chaos'],
      priority: ['Skarbrand', 'Bloodthirster', 'Rendmaster on Blood Throne', 'Bloodcrushers', 'Skullmaster', 'Bloodletters', 'Skulltaker', 'Bloodmaster', 'Flesh Hounds', 'Karanak', 'Skull Cannon'],
      tiers: {
        500: [
          { name: 'Bloodletters', lead: 'Skulltaker' },
          { name: 'Bloodcrushers', lead: 'Skullmaster' },
          'Flesh Hounds'
        ],
        1000: [
          { name: 'Bloodthirster', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          { name: 'Bloodcrushers', mult: 2, lead: 'Skullmaster' },
          'Flesh Hounds',
          'Skull Cannon'
        ],
        2000: [
          { name: 'Skarbrand', solo: true },
          { name: 'Bloodthirster', solo: true },
          { name: 'Rendmaster on Blood Throne', solo: true },
          { name: 'Bloodletters', lead: 'Skulltaker' },
          'Bloodletters',
          { name: 'Bloodcrushers', mult: 2, lead: 'Skullmaster' },
          { name: 'Bloodcrushers', mult: 2 },
          { name: 'Flesh Hounds', mult: 2 },
          'Flesh Hounds',
          'Skull Cannon',
          'Skull Cannon'
        ]
      }
    },
    'plague-legion': {
      label: 'Plague Legion (Nurgle Tally Wall & Melancholic Miasma)',
      dets: ['Plague Legion', 'Lords of the Warp', 'Warptide'],
      priority: ['Rotigus', 'Great Unclean One', 'Horticulous Slimux', 'Beasts of Nurgle', 'Plaguebearers', 'Epidemius', 'Spoilpox Scrivener', 'Poxbringer', 'Plague Drones', 'Soul Grinder', 'Nurglings'],
      tiers: {
        500: [
          { name: 'Plaguebearers', lead: 'Spoilpox Scrivener' },
          'Plague Drones',
          { name: 'Beasts of Nurgle', mult: 2 },
          'Nurglings'
        ],
        1000: [
          { name: 'Great Unclean One', solo: true },
          { name: 'Plaguebearers', lead: 'Epidemius' },
          { name: 'Plaguebearers', lead: 'Poxbringer' },
          { name: 'Beasts of Nurgle', mult: 2 },
          'Plague Drones',
          { name: 'Nurglings', mult: 2 }
        ],
        2000: [
          { name: 'Rotigus', solo: true },
          { name: 'Great Unclean One', solo: true },
          { name: 'Plaguebearers', mult: 2, lead: 'Epidemius' },
          { name: 'Plaguebearers', mult: 2, lead: 'Spoilpox Scrivener' },
          { name: 'Beasts of Nurgle', mult: 2, lead: 'Horticulous Slimux' },
          { name: 'Plague Drones', mult: 2 },
          { name: 'Soul Grinder', loadout: 'Warp gaze (Anti-Vehicle / Monster beam)' },
          { name: 'Beasts of Nurgle', mult: 2 },
          'Nurglings'
        ]
      }
    },
    'scintillating-legion': {
      label: 'Scintillating Legion (Tzeentch Fates in Flux & Warpfire)',
      dets: ['Scintillating Legion', 'Warptide', 'Lords of the Warp'],
      priority: ['Kairos Fateweaver', 'Lord of Change', 'The Changeling', 'Pink Horrors', 'Fluxmaster', 'Changecaster', 'Blue Horrors', 'Flamers', 'Exalted Flamer', 'Screamers', 'Fateskimmer', 'Burning Chariot'],
      tiers: {
        500: [
          { name: 'Pink Horrors', lead: 'Changecaster' },
          { name: 'Flamers', mult: 2 },
          'Screamers',
          'Exalted Flamer'
        ],
        1000: [
          { name: 'Lord of Change', solo: true },
          { name: 'Pink Horrors', lead: 'Changecaster' },
          'Blue Horrors',
          { name: 'Flamers', mult: 2 },
          { name: 'Screamers', mult: 2 },
          { name: 'The Changeling', solo: true }
        ],
        2000: [
          { name: 'Kairos Fateweaver', solo: true },
          { name: 'Lord of Change', solo: true },
          { name: 'The Changeling', solo: true },
          { name: 'Pink Horrors', mult: 2, lead: 'Fluxmaster' },
          { name: 'Pink Horrors', lead: 'Changecaster' },
          'Blue Horrors',
          { name: 'Flamers', mult: 2 },
          { name: 'Flamers', mult: 2 },
          { name: 'Screamers', mult: 2 },
          'Burning Chariot',
          'Burning Chariot'
        ]
      }
    },
    'legion-of-excess': {
      label: 'Legion of Excess & Cavalcade (Slaanesh Seductive Gambit Blitz)',
      dets: ['Legion of Excess', 'Cavalcade of Chaos', 'Lords of the Warp'],
      priority: ['Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'The Masque of Slaanesh', 'Contorted Epitome', 'Tranceweaver', 'Tormentbringer', 'Daemonettes', 'Fiends', 'Seekers', 'Hellflayer', 'Seeker Chariot'],
      tiers: {
        500: [
          { name: 'Daemonettes', lead: 'Tranceweaver' },
          'Fiends',
          'Seekers',
          'Hellflayer',
          'Seeker Chariot'
        ],
        1000: [
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Daemonettes', lead: "Syll'Esske" },
          { name: 'The Masque of Slaanesh', solo: true },
          { name: 'Fiends', mult: 2 },
          'Seekers',
          'Hellflayer'
        ],
        2000: [
          { name: 'Shalaxi Helbane', solo: true },
          { name: 'Keeper of Secrets', solo: true },
          { name: 'Daemonettes', mult: 2, lead: "Syll'Esske" },
          { name: 'Daemonettes', lead: 'Contorted Epitome' },
          { name: 'The Masque of Slaanesh', solo: true },
          { name: 'Fiends', mult: 2 },
          { name: 'Fiends', mult: 2 },
          { name: 'Seekers', mult: 2 },
          'Hellflayer',
          'Seeker Chariot'
        ]
      }
    }
  });