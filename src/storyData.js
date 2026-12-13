/**
 * STORY DATA — "THE SAFE HOUSE"
 * ============================================================================
 * Edit or expand this file to rewrite dialogue, add timed choices, swap
 * backgrounds/portraits, or create new endings without touching the game engine.
 *
 * DROP-IN CUSTOM ASSETS:
 * Place your own files in `public/assets/...` matching the `customPath` below
 * (for example `public/assets/backgrounds/safehouse.jpg` or
 * `public/assets/characters/elena_neutral.png`). The stage loader automatically
 * prefers any file found at `customPath`, falls back to the bundled painted art
 * (`fallbackSrc`), and renders a stylized noir silhouette/gradient if neither loads.
 *
 * NODE SCHEMA:
 * - id: string (unique node identifier)
 * - background: key from `assets.backgrounds`
 * - character: { id: 'elena', expression: 'neutral' | 'panicked' | 'angry', position?: 'center' | 'right' | 'left' } | null
 * - speaker: string (empty string or 'Narrator' for stage direction / narration)
 * - text: string (dialogue line displayed with typewriter animation)
 * - screenShake?: boolean (triggers brief camera impact shake + audio sting)
 * - next?: string (linear next node id)
 * - branches?: Array<{ when?: { trustMin?, trustMax?, tensionMin?, tensionMax? }, next: string }>
 * - decision?: {
 *     id: string,
 *     title: string,               // Shown in End Screen flowchart
 *     durationSeconds?: number,    // Optional countdown timer (e.g., 5.5)
 *     choices: Array<{
 *       id: string,
 *       label: string,             // Short button copy
 *       summary: string,           // Concise label for the End Screen flowchart
 *       effects?: { trust?: number, tension?: number },
 *       toast?: string,            // Top-left memory notification ("Elena will remember that.")
 *       toastTone?: 'trust' | 'tension' | 'neutral',
 *       next?: string,
 *       branches?: Array<{ when?: { trustMin?, trustMax?, tensionMin?, tensionMax? }, next: string }>
 *     }>,
 *     timeoutChoice?: { ...same shape as choice (4th hidden fallback on timer expiry)... }
 *   }
 * - endingId?: 'trust_restored' | 'standoff_betrayal' | 'forced_escape'
 */

export const storyData = {
  id: 'the-safe-house',
  title: 'The Safe House',
  subtitle: 'District 9 · 02:14 AM · Forty minutes after the Harbor Vault went bad',
  startNodeId: 'intro_1',

  initialState: {
    trust: 0,
    tension: 3,
  },

  stateBounds: {
    trust: { min: -10, max: 10 },
    tension: { min: 0, max: 10 },
  },

  assets: {
    backgrounds: {
      safehouse_table: {
        label: 'Safe House — Drop Lamp & Table',
        customPath: '/assets/backgrounds/safehouse_table.jpg',
        fallbackSrc: '/src/assets/images/safehouse_bg_1797134642718.jpg',
        motion: 'zoom',
        gradientFallback:
          'radial-gradient(circle at 64% 38%, rgba(180,115,48,0.28) 0%, rgba(16,22,29,0.92) 55%, #07090c 100%)',
      },
      safehouse_window: {
        label: 'Safe House — Venetian Blinds',
        customPath: '/assets/backgrounds/safehouse_window.jpg',
        fallbackSrc: '/src/assets/images/safehouse_window_bg_1797134642888.jpg',
        motion: 'drift',
        strobeOverlay: true,
        gradientFallback:
          'radial-gradient(circle at 62% 45%, rgba(185,38,52,0.24) 0%, rgba(18,32,54,0.88) 46%, #07090c 100%)',
      },
    },
    characters: {
      elena: {
        name: 'Elena Vance',
        role: 'Partner · Inside Operator',
        expressions: {
          neutral: {
            customPath: '/assets/characters/elena_neutral.png',
            fallbackSrc: '/src/assets/images/elena_neutral_1797134644459.jpg',
            accentColor: '#d99a4e',
            moodLabel: 'Guarded',
          },
          panicked: {
            customPath: '/assets/characters/elena_panicked.png',
            fallbackSrc: '/src/assets/images/elena_panicked_1797134645435.jpg',
            accentColor: '#e07a3c',
            moodLabel: 'Shaken',
          },
          angry: {
            customPath: '/assets/characters/elena_angry.png',
            fallbackSrc: '/src/assets/images/elena_angry_1797134643577.jpg',
            accentColor: '#cf3a3a',
            moodLabel: 'Hostile',
          },
        },
      },
    },
  },

  /**
   * Flowchart spine rendered on the Ending Screen.
   * Each entry corresponds to a `decision.id` in `nodes`.
   */
  flowchartSpine: [
    {
      decisionId: 'd1_blood_sleeve',
      stepLabel: '01',
      title: 'The Crimson Cuff',
      prompt: 'Elena slams the locked briefcase onto the oak table with blood drying on her sleeve.',
    },
    {
      decisionId: 'd2_sirens_below',
      stepLabel: '02',
      title: 'Strobes in the Alley',
      prompt: 'Harbor Patrol sweeps the street beneath the shuttered third-floor window.',
    },
    {
      decisionId: 'd3_coat_pocket',
      stepLabel: '03',
      title: 'The Hand in Her Coat',
      prompt: 'Accusations surface over who burned the cipher—and Elena reaches inside her trench coat.',
    },
    {
      decisionId: 'd4_final_call',
      stepLabel: '04',
      title: 'Boots on the Stairwell',
      prompt: 'Heavy footsteps hammer up the third-floor landing. Five seconds to decide how this ends.',
    },
  ],

  endings: {
    trust_restored: {
      id: 'trust_restored',
      title: 'Trust Restored',
      subtitle: 'Out Through the Rain',
      tone: 'trust',
      epilogue:
        'Elena unlocks the titanium cipher and splits the ledger across the scarred oak table. Before the deadbolt splinters, you slip together onto the iron fire escape—bound for Pier 4 to pull Marcus out before dawn.',
    },
    standoff_betrayal: {
      id: 'standoff_betrayal',
      title: 'Standoff & Betrayal',
      subtitle: 'Cold Steel',
      tone: 'tension',
      epilogue:
        'Paranoia snaps tighter than the bolt on the door. Under the swinging tungsten lamp, trust dies on the table—and only one partner walks out of District 9 carrying the briefcase.',
    },
    forced_escape: {
      id: 'forced_escape',
      title: 'Forced Escape',
      subtitle: 'Burn the House',
      tone: 'neutral',
      epilogue:
        'Neither confession nor bullet settles the score before the stairwell gives way. You scatter into the rain-slicked alley separately—alive, uncaptured, and forever haunted by who tipped off Harbor Security.',
    },
  },

  nodes: {
    // ── OPENING ──────────────────────────────────────────────────────────────
    intro_1: {
      id: 'intro_1',
      background: 'safehouse_table',
      character: null,
      speaker: 'Narrator',
      text: 'Rain hammers the tin awning outside District 9. Forty minutes since the Harbor Vault alarm tripped—and ten minutes past the rendezvous window.',
      next: 'intro_2',
    },
    intro_2: {
      id: 'intro_2',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'panicked', position: 'center' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'The steel door slams shut behind Elena. She throws the deadbolt with wet hands and drops a battered black titanium briefcase onto the oak table.',
      next: 'intro_3',
    },
    intro_3: {
      id: 'intro_3',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'Lock the chain. Do not touch the blinds. The harbor perimeter went red two minutes before we even cracked the inner vault.',
      next: 'intro_4',
    },
    intro_4: {
      id: 'intro_4',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Narrator',
      text: 'Under the tungsten drop lamp, you catch the dark crimson smear soaking through her left trench-coat cuff. She came up the stairs alone.',
      decision: {
        id: 'd1_blood_sleeve',
        title: 'The Crimson Cuff',
        durationSeconds: 6.5,
        choices: [
          {
            id: 'd1_hands',
            label: 'Put the case down and show me your hands.',
            summary: 'Demanded she step back from the case',
            effects: { trust: -2, tension: 2 },
            toast: 'Elena feels cornered.',
            toastTone: 'tension',
            next: 'd1_res_hands',
          },
          {
            id: 'd1_wound',
            label: 'Are you hit? Let me see your sleeve.',
            summary: 'Checked on her wound first',
            effects: { trust: 2, tension: -1 },
            toast: 'Elena will remember that.',
            toastTone: 'trust',
            next: 'd1_res_wound',
          },
          {
            id: 'd1_marcus',
            label: 'Where is Marcus, Elena?',
            summary: 'Pressed her about Marcus immediately',
            effects: { trust: 0, tension: 1 },
            toast: 'She is holding something back.',
            toastTone: 'neutral',
            next: 'd1_res_marcus',
          },
        ],
        timeoutChoice: {
          id: 'd1_timeout',
          label: 'Stay silent / Hesitate',
          summary: 'Stayed silent at the table',
          effects: { trust: -1, tension: 2 },
          toast: 'Your silence puts her on edge.',
          toastTone: 'tension',
          next: 'd1_res_timeout',
        },
      },
    },

    // ── DECISION 1 RESPONSES ─────────────────────────────────────────────────
    d1_res_hands: {
      id: 'd1_res_hands',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      screenShake: true,
      text: 'Show you my hands? I just carried three million in bearer keys across six blocks of flooded alleyways while security boxed us in, and you treat me like a suspect?',
      next: 'mid1_sirens',
    },
    d1_res_wound: {
      id: 'd1_res_wound',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'panicked', position: 'center' },
      speaker: 'Elena',
      text: 'It is not mine. Shrapnel caught Marcus on the loading dock when the patrol van cut off the exit ramp. I pulled him behind the dry-dock crates before I ran.',
      next: 'mid1_sirens',
    },
    d1_res_marcus: {
      id: 'd1_res_marcus',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'panicked', position: 'center' },
      speaker: 'Elena',
      text: 'Ditched the sedan under the overpass. A harbor patrol cruiser clipped his bumper—he told me to take the case and move before they sealed the bridge.',
      next: 'mid1_sirens',
    },
    d1_res_timeout: {
      id: 'd1_res_timeout',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      text: 'Stop staring at my cuff like you already wrote my obituary. Say what you are thinking—we do not have time for games.',
      next: 'mid1_sirens',
    },

    // ── BEAT 2: SIRENS IN THE ALLEY ──────────────────────────────────────────
    mid1_sirens: {
      id: 'mid1_sirens',
      background: 'safehouse_window',
      character: { id: 'elena', expression: 'panicked', position: 'right' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'A sharp sweep of red and blue strobes cuts through the slatted Venetian blinds. Tires hiss against wet asphalt in the alley three floors below.',
      next: 'mid1_sirens_2',
    },
    mid1_sirens_2: {
      id: 'mid1_sirens_2',
      background: 'safehouse_window',
      character: { id: 'elena', expression: 'panicked', position: 'right' },
      speaker: 'Elena',
      text: 'They should not be checking District 9 yet. Nobody outside the three of us even knew the fallback street address.',
      decision: {
        id: 'd2_sirens_below',
        title: 'Strobes in the Alley',
        durationSeconds: 6.0,
        choices: [
          {
            id: 'd2_lamp',
            label: 'Kill the lamp. Step back from the glass.',
            summary: 'Killed the light and kept cool',
            effects: { trust: 2, tension: -1 },
            toast: 'Steady under pressure.',
            toastTone: 'trust',
            next: 'd2_res_lamp',
          },
          {
            id: 'd2_followed',
            label: 'They followed your tail straight here, Elena.',
            summary: 'Blamed her for leading patrol here',
            effects: { trust: -2, tension: 2 },
            toast: "She's losing patience.",
            toastTone: 'tension',
            next: 'd2_res_followed',
          },
          {
            id: 'd2_who_burned',
            label: 'Only three people had this address. Who burned us?',
            summary: 'Questioned who leaked the address',
            effects: { trust: 1, tension: 1 },
            toast: 'Elena weighs whether to trust you.',
            toastTone: 'neutral',
            next: 'd2_res_who',
          },
        ],
        timeoutChoice: {
          id: 'd2_timeout',
          label: 'Stay silent / Hesitate',
          summary: 'Froze as the patrol lights swept past',
          effects: { trust: -1, tension: 2 },
          toast: 'Hesitation costs you the room.',
          toastTone: 'tension',
          next: 'd2_res_timeout',
        },
      },
    },

    // ── DECISION 2 RESPONSES ─────────────────────────────────────────────────
    d2_res_lamp: {
      id: 'd2_res_lamp',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'Good call. The cruiser slowed at the corner, then rolled on toward the rail yard. Still—that was too close to be coincidence.',
      next: 'mid2_cipher',
    },
    d2_res_followed: {
      id: 'd2_res_followed',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      screenShake: true,
      text: 'I dumped my jacket tag in the canal and walked the service tunnels on foot! If someone painted a target on this door, look closer to home.',
      next: 'mid2_cipher',
    },
    d2_res_who: {
      id: 'd2_res_who',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'You think I have not been running the math since Pier 4? The silent alarm tripped before I even touched the keypad. Someone handed them our schedule.',
      next: 'mid2_cipher',
    },
    d2_res_timeout: {
      id: 'd2_res_timeout',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      text: 'Move! You stand under an open bulb while harbor units sweep the block? Snap out of it.',
      next: 'mid2_cipher',
    },

    // ── BEAT 3: THE LOCKED BRIEFCASE & HER COAT POCKET ──────────────────────
    mid2_cipher: {
      id: 'mid2_cipher',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Narrator',
      text: 'She steps back to the table. The matte-black case sits between you, its twin brass tumblers sealed shut. Slowly, Elena slips her right hand deep inside her trench coat pocket.',
      next: 'mid2_cipher_2',
    },
    mid2_cipher_2: {
      id: 'mid2_cipher_2',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'One last thing before we open this. The vault cipher was rotated at midnight—by someone with our prep-room credentials. Why were you off comms for six minutes before the breach?',
      decision: {
        id: 'd3_coat_pocket',
        title: 'The Hand in Her Coat',
        durationSeconds: 5.5,
        choices: [
          {
            id: 'd3_split',
            label: 'The tower jammed my relay. Open the case—we split it and vanish.',
            summary: 'Explained the dead relay and offered a clean split',
            effects: { trust: 2, tension: -2 },
            toast: 'Her guard drops—slightly.',
            toastTone: 'trust',
            next: 'd3_branch_eval',
          },
          {
            id: 'd3_hand_out',
            label: 'Take your hand out of your coat right now, Elena.',
            summary: 'Ordered her to take her hand out of her coat',
            effects: { trust: -2, tension: 3 },
            toast: 'Lines have been drawn.',
            toastTone: 'tension',
            next: 'd3_branch_eval',
          },
          {
            id: 'd3_accuse',
            label: 'Nice deflection. You burned Marcus so you could keep the ledger.',
            summary: 'Accused her of setting up Marcus',
            effects: { trust: -3, tension: 3 },
            toast: "Elena won't forgive that accusation.",
            toastTone: 'tension',
            next: 'd3_branch_eval',
          },
        ],
        timeoutChoice: {
          id: 'd3_timeout',
          label: 'Stay silent / Hesitate',
          summary: 'Refused to answer as her grip tightened',
          effects: { trust: -1, tension: 2 },
          toast: 'The room reaches a breaking point.',
          toastTone: 'tension',
          next: 'd3_branch_eval',
        },
      },
    },

    // ── DYNAMIC BRANCHING REVEAL BASED ON HIDDEN TRUST & TENSION ─────────────
    d3_branch_eval: {
      id: 'd3_branch_eval',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Narrator',
      text: 'Rain ticks against the windowpane. Every second stretches across the oak table.',
      branches: [
        { when: { trustMin: 2, tensionMax: 5 }, next: 'climax_trust_1' },
        { when: { tensionMin: 6 }, next: 'climax_hostile_1' },
        { when: { trustMax: -2 }, next: 'climax_hostile_1' },
        { next: 'climax_tense_1' },
      ],
    },

    // High-trust reveal: Marcus's encrypted burner phone
    climax_trust_1: {
      id: 'climax_trust_1',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'Exhaling slowly, she pulls her hand from her coat—not a weapon, just Marcus’s cracked burner phone. A single encrypted green ping blinks on the glass.',
      next: 'climax_trust_2',
    },
    climax_trust_2: {
      id: 'climax_trust_2',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'panicked', position: 'center' },
      speaker: 'Elena',
      text: 'He is alive—holed up two blocks east behind the cannery. Our broker sold the job to Harbor Security, not you. Wait—listen to the hallway.',
      next: 'final_knock',
    },

    // High-tension / low-trust reveal: Pistol drawn across the table
    climax_hostile_1: {
      id: 'climax_hostile_1',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'Elena whips a matte-black compact pistol from her trench coat and levels it across the briefcase. The tungsten lamp swings overhead, throwing jagged shadows across her face.',
      next: 'climax_hostile_2',
    },
    climax_hostile_2: {
      id: 'climax_hostile_2',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      text: 'Do not lie to me! I saw the broker’s payout notice on the vault terminal—one clean exit for the inside informant. And now you want me to hand over the case?',
      next: 'final_knock',
    },

    // Middle-ground reveal: Uncertain truce shattered by footsteps
    climax_tense_1: {
      id: 'climax_tense_1',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'panicked', position: 'center' },
      speaker: 'Elena',
      text: 'Her fingers stay curled around steel inside her coat pocket, knuckles white. "I want to believe you—God knows I do—but somebody in our circle sold us out tonight."',
      next: 'final_knock',
    },

    // ── FINAL TIMED DECISION (5.0 SECONDS) ───────────────────────────────────
    final_knock: {
      id: 'final_knock',
      background: 'safehouse_window',
      character: { id: 'elena', expression: 'panicked', position: 'right' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'THUD. Heavy tactical boots pound up the wooden stairwell outside. The iron deadbolt rattles in its frame. You have seconds left.',
      decision: {
        id: 'd4_final_call',
        title: 'Boots on the Stairwell',
        durationSeconds: 5.0,
        choices: [
          {
            id: 'd4_together',
            label: 'Grab the case—we take the fire escape together.',
            summary: 'Chose to escape with Elena together',
            effects: { trust: 2, tension: -1 },
            toast: 'A final gamble on loyalty.',
            toastTone: 'trust',
            branches: [
              { when: { trustMin: 3, tensionMax: 5 }, next: 'end_trust_1' },
              { when: { tensionMin: 8 }, next: 'end_standoff_1' },
              { next: 'end_escape_1' },
            ],
          },
          {
            id: 'd4_ultimatum',
            label: 'Leave the briefcase on the table and walk away.',
            summary: 'Issued an ultimatum over the briefcase',
            effects: { trust: -3, tension: 3 },
            toast: 'Point of no return.',
            toastTone: 'tension',
            branches: [
              { when: { tensionMin: 5 }, next: 'end_standoff_1' },
              { when: { trustMax: 0 }, next: 'end_standoff_1' },
              { next: 'end_escape_1' },
            ],
          },
          {
            id: 'd4_cover',
            label: 'Take the roof hatch—I will stall the stairwell.',
            summary: 'Offered to cover her escape route',
            effects: { trust: 3, tension: -2 },
            toast: 'Elena sees the truth in your eyes.',
            toastTone: 'trust',
            branches: [
              { when: { trustMin: 1 }, next: 'end_trust_1' },
              { next: 'end_escape_1' },
            ],
          },
        ],
        timeoutChoice: {
          id: 'd4_timeout',
          label: 'Stay silent / Hesitate',
          summary: 'Hesitated as the door splintered inward',
          effects: { trust: -2, tension: 3 },
          toast: 'Out of time.',
          toastTone: 'tension',
          branches: [
            { when: { tensionMin: 6 }, next: 'end_standoff_1' },
            { next: 'end_escape_1' },
          ],
        },
      },
    },

    // ── ENDING 1: TRUST RESTORED ─────────────────────────────────────────────
    end_trust_1: {
      id: 'end_trust_1',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'neutral', position: 'center' },
      speaker: 'Elena',
      text: 'For the first time all night, the tension breaks from her shoulders. She clicks the brass tumblers open, slides half the encrypted ledger into your coat, and slings the case tight.',
      next: 'end_trust_2',
    },
    end_trust_2: {
      id: 'end_trust_2',
      background: 'safehouse_window',
      character: { id: 'elena', expression: 'neutral', position: 'right' },
      speaker: 'Elena',
      text: '"Fire escape. Now. We grab Marcus at the cannery, and tomorrow we pay our broker a visit." She throws the rain-soaked sash upward and reaches back for your hand.',
      endingId: 'trust_restored',
    },

    // ── ENDING 2: STANDOFF / BETRAYAL ────────────────────────────────────────
    end_standoff_1: {
      id: 'end_standoff_1',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Elena',
      screenShake: true,
      text: '"I knew you would fold the second the sirens hit." Her finger tightens on the steel trigger as the deadbolt groans under a breaching ram behind you.',
      next: 'end_standoff_2',
    },
    end_standoff_2: {
      id: 'end_standoff_2',
      background: 'safehouse_table',
      character: { id: 'elena', expression: 'angry', position: 'center' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'A single muzzle flash bleaches the room white—shattering the tungsten bulb overhead. In the sudden blinding dark, the table flips, the door bursts inward, and only one shadow clears the alley with the case.',
      endingId: 'standoff_betrayal',
    },

    // ── ENDING 3: FORCED ESCAPE ──────────────────────────────────────────────
    end_escape_1: {
      id: 'end_escape_1',
      background: 'safehouse_window',
      character: { id: 'elena', expression: 'panicked', position: 'right' },
      speaker: 'Narrator',
      screenShake: true,
      text: 'Steel splinters wood as the hallway lock shears off its hinges! Elena snatches the briefcase by its handle and kicks the rear skylight latch open without looking back.',
      next: 'end_escape_2',
    },
    end_escape_2: {
      id: 'end_escape_2',
      background: 'safehouse_window',
      character: null,
      speaker: 'Narrator',
      text: '"Find your own way out!" she shouts over the downpour. You dive down the iron service stairs into the black rain of District 9—free for tonight, with the truth still locked inside her titanium case.',
      endingId: 'forced_escape',
    },
  },
};
