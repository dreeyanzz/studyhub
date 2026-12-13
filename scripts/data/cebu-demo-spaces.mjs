// 60-space real Metro Cebu demo catalog + synthetic users, zones, units, tags,
// photos, avatars, rate packages, space_events, reservations, payments, reviews,
// and moderation fixtures for local + cloud parity (D-097, amends D-013 for demo
// Space names/locations).
//
// Deterministic UUID namespaces (never collide with supabase/seed.sql):
//   Spaces:        50000000-0000-4000-8000-000000000001..060
//   Zones:         51000000-0000-4000-8000-000000000001..NNN
//   Units:         52000000-0000-4000-8000-000000000001..NNN
//   Reservations:  53000000-0000-4000-8000-000000000001..NNN
//   Payments:      54000000-0000-4000-8000-000000000001..NNN
//   Reviews:       55000000-0000-4000-8000-000000000001..NNN
//   Reports:       56000000-0000-4000-8000-000000000001..NNN
//   Mod events:    57000000-0000-4000-8000-000000000001..NNN
//   Space events:  58000000-0000-4000-8000-000000000001..NNN
//   Packages:      59000000-0000-4000-8000-000000000001..NNN

const pad = (n, len = 12) => String(n).padStart(len, '0')
export const demoUuid = (prefix, n) => `${prefix}-0000-4000-8000-${pad(n)}`

export const DEMO_PHOTO_FILES = [
  'cebu-cowork-1.jpg',
  'cebu-cowork-2.jpg',
  'cebu-cowork-3.jpg',
  'cebu-cowork-4.jpg',
  'cebu-cowork-5.jpg',
  'cebu-cowork-6.jpg',
  'cebu-cowork-7.jpg',
  'cebu-cowork-8.jpg',
  'cebu-cowork-9.jpg',
  'cebu-cowork-10.jpg',
  'cebu-cowork-11.jpg',
  'cebu-cowork-12.jpg',
  'coworking-lounge.jpg',
  'dothework-3.jpg',
  'dothework-4.jpg',
  'dothework-5.jpg',
  'dothework-6.jpg',
  'dothework-mandaue-1.jpg',
  'dothework-mandaue-2.jpg',
  'enspace-3.jpg',
  'enspace-4.jpg',
  'enspace-5.jpg',
  'enspace-cebu-2.jpg',
  'from-here-1.jpg',
  'from-here-2.jpg',
  'from-here-3.jpg',
  'from-here-4.jpg',
  'from-here-5.jpg',
  'from-here-6.jpg',
  'gosocial-5.jpg',
  'gosocial-6.jpg',
  'gosocial-desks-1.jpg',
  'gosocial-desks-2.jpg',
  'gosocial-meeting-room.jpg',
  'gosocial-reception.jpg',
  'library-hall-3.jpg',
  'silent-study-hall.jpg',
  'study-cafe.jpg',
  'study-cafe-3.jpg',
  'study-desk-1.jpg',
  'the-company-itpark-1.jpg',
  'the-company-itpark-2.jpg',
  'the-company-mandaue-1.jpg',
  'the-company-mandaue-2.jpg',
  'tropical-cowork-lounge.jpg',
]

// Dedicated unique primary cover & avatar photo per verified space (45 verified spaces with photos).
// Matches flagship Metro Cebu hubs to their own official venue photos and guarantees zero duplicates.
const UNIQUE_PRIMARY_PHOTO_BY_SPACE_INDEX = {
  1: 'study-cafe.jpg', // Workplace Cafe - Ramos
  2: 'study-cafe-3.jpg', // Workplace Cafe - Banawa
  3: 'dothework-3.jpg', // Workplace Cafe - Mandaue
  4: 'tropical-cowork-lounge.jpg', // Workplace Cafe - IT Park
  5: 'the-company-itpark-2.jpg', // The Company Cebu - IT Park
  6: 'the-company-mandaue-1.jpg', // The Company Cebu - Mandaue
  7: 'silent-study-hall.jpg', // Mindspace Study Hub - CIT-U
  8: 'cebu-cowork-1.jpg', // Espacio Co-Working - Talisay
  9: 'cebu-cowork-2.jpg', // Nomad's Hub - Lahug
  10: 'dothework-4.jpg', // Sync Work + Study Hub - Talamban
  11: 'from-here-1.jpg', // From Here Coworking - IT Park
  12: 'enspace-cebu-2.jpg', // Enspace Cebu - IT Park
  13: 'dothework-5.jpg', // Desko Study Lounge - P. del Rosario
  14: 'from-here-2.jpg', // Productive Spaces - Banilad
  15: 'from-here-3.jpg', // The Mill Lifestyle & Coworking - Ayala
  16: 'dothework-6.jpg', // Study Nook - Urgello
  17: 'library-hall-3.jpg', // Cebu City Public Library
  18: 'study-desk-1.jpg', // USC Talamban Learning Commons
  19: 'from-here-4.jpg', // UP Cebu Library Annex
  20: 'cebu-cowork-3.jpg', // 24/7 Study Lounge - Banilad
  21: 'cebu-cowork-4.jpg', // KMC Solutions - Skyrise 4B
  22: 'cebu-cowork-5.jpg', // Regus - AppleOne Equicom Tower
  23: 'from-here-5.jpg', // A Space Cebu - Crossroads Banilad
  24: 'cebu-cowork-6.jpg', // Workstation 24 - Colon
  25: 'cebu-cowork-7.jpg', // The Study Hub - N. Bacalso
  26: 'cebu-cowork-8.jpg', // Focus Pod Cebu - Talamban
  27: 'cebu-cowork-9.jpg', // Brainbox Study Center - Labangon
  28: 'cebu-cowork-10.jpg', // CoLab Cebu - Mandaue North
  29: 'from-here-6.jpg', // Loom Coworking - CDU Reclamation
  32: 'coworking-lounge.jpg', // Breeze Open-Air Study Garden - Busay Rd
  33: 'gosocial-5.jpg', // Sanciangko Desk Club
  34: 'gosocial-6.jpg', // Magallanes Co-Study
  35: 'cebu-cowork-11.jpg', // Basak Tech Study Lounge
  36: 'cebu-cowork-12.jpg', // Mactan Bridge Workhub - UCLM
  38: 'enspace-3.jpg', // Cebu IT Park Night Owl Desk
  51: 'dothework-mandaue-1.jpg', // DOTHEWORK.PH - Mandaue
  52: 'gosocial-desks-2.jpg', // Shift Working Space - Canduman
  53: 'gosocial-desks-1.jpg', // Go|Social Coworking Space - ADG IT Center
  54: 'dothework-mandaue-2.jpg', // Desko Work Space & Study Lounge - Mandaue
  55: 'enspace-4.jpg', // Sync Work + Study Hub - St. Patrick's Square
  56: 'gosocial-reception.jpg', // KITA Spaces - Capitol Square
  57: 'enspace-5.jpg', // Enspace Cebu - Park Centrale IT Park
  58: 'the-company-itpark-1.jpg', // KMC Solutions - Lexmark Plaza
  59: 'the-company-mandaue-2.jpg', // Regus - Island Central Mactan
  60: 'gosocial-meeting-room.jpg', // Thinking Cap Coworking & Study Hub - Mactan
}

export const CURATED_TAG_IDS = [
  'wifi_basic',
  'wifi_fast',
  'wifi_ultrafast',
  'outlets_all',
  'outlets_some',
  'noise_silent',
  'noise_quiet',
  'noise_moderate',
  'ac_full',
  'ac_natural',
]

/**
 * Synthetic user accounts covering every role, profile completeness,
 * onboarding confirmation, host inventory, and seeker hold/review substate (D-013, D-097).
 */
export const DEMO_USERS = [
  // Administrator (uses CLOUD_DEV_ADMIN_PASSWORD on cloud, Worq-demo-2026 locally)
  {
    key: 'admin',
    email: 'admin@example.test',
    role: 'admin',
    fullName: 'Alma Reyes',
    phoneNumber: '+63 917 500 0001',
    roleConfirmed: true,
    isAdminPassword: true,
  },
  // Hosts (6 total, including 1 brand-new host with 0 spaces)
  {
    key: 'host1',
    email: 'host@example.test',
    role: 'host',
    fullName: 'Hugo Santos',
    phoneNumber: '+63 917 500 0101',
    roleConfirmed: true,
  },
  {
    key: 'host2',
    email: 'host2@example.test',
    role: 'host',
    fullName: 'Hana Villanueva',
    phoneNumber: '+63 917 500 0102',
    roleConfirmed: true,
  },
  {
    key: 'host3',
    email: 'host3@example.test',
    role: 'host',
    fullName: 'Marco Tan',
    phoneNumber: '+63 917 500 0103',
    roleConfirmed: true,
  },
  {
    key: 'host4',
    email: 'host4@example.test',
    role: 'host',
    fullName: 'Clarissa Lim',
    phoneNumber: '+63 917 500 0104',
    roleConfirmed: true,
  },
  {
    key: 'host5',
    email: 'host5@example.test',
    role: 'host',
    fullName: 'Rafael Soriano',
    phoneNumber: null, // tests host profile without phone number
    roleConfirmed: true,
  },
  {
    key: 'host6',
    email: 'host6@example.test',
    role: 'host',
    fullName: 'Bianca Navarro',
    phoneNumber: '+63 917 500 0106',
    roleConfirmed: true, // 0 spaces -> empty /host dashboard state
  },
  // Seekers (8 total across every hold/history/review/onboarding substate)
  {
    key: 'seeker1',
    email: 'seeker@example.test',
    role: 'seeker',
    fullName: 'Sam Dela Cruz',
    phoneNumber: '+63 917 500 0201',
    roleConfirmed: true, // FREE (no active hold) + rich history + reviews + filed report
  },
  {
    key: 'seeker2',
    email: 'seeker2@example.test',
    role: 'seeker',
    fullName: 'Rina Bautista',
    phoneNumber: '+63 917 500 0202',
    roleConfirmed: true, // Active `reserved` paid hold (QR check-in ready)
  },
  {
    key: 'seeker3',
    email: 'seeker3@example.test',
    role: 'seeker',
    fullName: 'Miguel Abad',
    phoneNumber: '+63 917 500 0203',
    roleConfirmed: true, // Active `occupied` checked-in hold
  },
  {
    key: 'seeker4',
    email: 'seeker4@example.test',
    role: 'seeker',
    fullName: 'Tricia Go',
    phoneNumber: null, // Active `pending_payment` hold + no phone number
    roleConfirmed: true,
  },
  {
    key: 'seeker5',
    email: 'seeker5@example.test',
    role: 'seeker',
    fullName: 'Paolo Enriquez',
    phoneNumber: '+63 917 500 0205',
    roleConfirmed: true, // Past cancelled / take-down / expired / no_show + hidden/removed reviews
  },
  {
    key: 'seeker6',
    email: 'seeker6@example.test',
    role: 'seeker',
    fullName: 'Denise Uy',
    phoneNumber: '+63 917 500 0206',
    roleConfirmed: true, // Frequent reviewer including edited review (version = 2)
  },
  {
    key: 'seeker7',
    email: 'seeker7@example.test',
    role: 'seeker',
    fullName: 'Kevin Ocampo',
    phoneNumber: '+63 917 500 0207',
    roleConfirmed: true, // Brand-new seeker with 0 reservations & 0 reviews
  },
  {
    key: 'seeker8',
    email: 'seeker8@example.test',
    role: 'seeker',
    fullName: 'Camille Dizon',
    phoneNumber: null,
    roleConfirmed: false, // Unconfirmed role -> /choose-role onboarding state
  },
  // Expanded Cebu Seeker community (seeker9..seeker33) so 200 reviews come from a realistic userbase
  ...[
    ['Katrina Velasco', '+63 917 500 0209'],
    ['Jerick Mendoza', '+63 917 500 0210'],
    ['Aileen Cortes', null],
    ['Carlo Abella', '+63 917 500 0212'],
    ['Patricia Yu', '+63 917 500 0213'],
    ['Noel Panganiban', '+63 917 500 0214'],
    ['Shiela Ramos', null],
    ['Bong Espinoza', '+63 917 500 0216'],
    ['Clarisse Ong', '+63 917 500 0217'],
    ['Daryl Bacalso', '+63 917 500 0218'],
    ['Mikaela Caballes', '+63 917 500 0219'],
    ['Jomar Alcantara', null],
    ['Bea Escano', '+63 917 500 0221'],
    ['Francis Borromeo', '+63 917 500 0222'],
    ['Hannah Quijano', '+63 917 500 0223'],
    ['Leo Cabahug', '+63 917 500 0224'],
    ['Danica Sotto', null],
    ['Vince Ybanez', '+63 917 500 0226'],
    ['Giselle Aznar', '+63 917 500 0227'],
    ['Kenji Lim', '+63 917 500 0228'],
    ['Maricar Duterte', '+63 917 500 0229'],
    ['Nathaniel Sy', null],
    ['Erika Cabatingan', '+63 917 500 0231'],
    ['Renz Pogoy', '+63 917 500 0232'],
    ['Tessa Villamor', '+63 917 500 0233'],
  ].map(([fullName, phoneNumber], idx) => {
    const n = idx + 9
    return {
      key: `seeker${n}`,
      email: `seeker${n}@example.test`,
      role: 'seeker',
      fullName,
      phoneNumber,
      roleConfirmed: true,
    }
  }),
]

// Compact seat-map presets so every space has realistic, non-overlapping grids.
// Each unit: { type: 'seat'|'standing_desk'|'room', label, cap, row, col, span, hostState }
function buildPresetLayout(preset, occupancyProfile) {
  if (preset === 'empty') return []

  const layouts = {
    hybrid: [
      {
        name: 'Quiet Study Zone',
        units: [
          { type: 'seat', label: 'S1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'seat', label: 'S2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'seat', label: 'S3', cap: null, row: 0, col: 2, span: 1 },
          { type: 'seat', label: 'S4', cap: null, row: 0, col: 3, span: 1 },
          { type: 'seat', label: 'S5', cap: null, row: 1, col: 0, span: 1 },
          { type: 'seat', label: 'S6', cap: null, row: 1, col: 1, span: 1 },
        ],
      },
      {
        name: 'Standing Desk Bar',
        units: [
          { type: 'standing_desk', label: 'D1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'standing_desk', label: 'D2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'standing_desk', label: 'D3', cap: null, row: 0, col: 2, span: 1 },
        ],
      },
      {
        name: 'Private Study Rooms',
        units: [
          { type: 'room', label: 'Room A', cap: 6, row: 0, col: 0, span: 3 },
          { type: 'room', label: 'Room B', cap: 4, row: 0, col: 3, span: 2 },
        ],
      },
    ],
    seat_room: [
      {
        name: 'Main Study Hall',
        units: [
          { type: 'seat', label: 'S1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'seat', label: 'S2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'seat', label: 'S3', cap: null, row: 0, col: 2, span: 1 },
          { type: 'seat', label: 'S4', cap: null, row: 0, col: 3, span: 1 },
          { type: 'seat', label: 'S5', cap: null, row: 1, col: 0, span: 1 },
          { type: 'seat', label: 'S6', cap: null, row: 1, col: 1, span: 1 },
        ],
      },
      {
        name: 'Group Rooms',
        units: [
          { type: 'room', label: 'Pod 1', cap: 4, row: 0, col: 0, span: 2 },
          { type: 'room', label: 'Pod 2', cap: 6, row: 0, col: 2, span: 3 },
        ],
      },
    ],
    seat_standing: [
      {
        name: 'Focus Desks',
        units: [
          { type: 'seat', label: 'A1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'seat', label: 'A2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'seat', label: 'A3', cap: null, row: 0, col: 2, span: 1 },
          { type: 'seat', label: 'A4', cap: null, row: 0, col: 3, span: 1 },
        ],
      },
      {
        name: 'Window Counter',
        units: [
          { type: 'standing_desk', label: 'W1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'standing_desk', label: 'W2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'standing_desk', label: 'W3', cap: null, row: 0, col: 2, span: 1 },
        ],
      },
    ],
    seats_only: [
      {
        name: 'Reading Tables',
        units: [
          { type: 'seat', label: 'T1', cap: null, row: 0, col: 0, span: 1 },
          { type: 'seat', label: 'T2', cap: null, row: 0, col: 1, span: 1 },
          { type: 'seat', label: 'T3', cap: null, row: 0, col: 2, span: 1 },
          { type: 'seat', label: 'T4', cap: null, row: 0, col: 3, span: 1 },
          { type: 'seat', label: 'T5', cap: null, row: 1, col: 0, span: 1 },
          { type: 'seat', label: 'T6', cap: null, row: 1, col: 1, span: 1 },
        ],
      },
    ],
    rooms_only: [
      {
        name: 'Meeting & Focus Suites',
        units: [
          { type: 'room', label: 'Suite 1', cap: 4, row: 0, col: 0, span: 2 },
          { type: 'room', label: 'Suite 2', cap: 6, row: 0, col: 2, span: 3 },
          { type: 'room', label: 'Suite 3', cap: 8, row: 1, col: 0, span: 3 },
        ],
      },
    ],
  }

  const zones = layouts[preset] ?? layouts.seats_only
  let flatIdx = 0
  const totalUnits = zones.reduce((sum, z) => sum + z.units.length, 0)

  return zones.map((zone, zIdx) => ({
    name: zone.name,
    position: zIdx,
    units: zone.units.map((u) => {
      const idx = flatIdx++
      let hostState = 'available'
      if (occupancyProfile === 'full') {
        hostState = idx % 3 === 0 ? 'reserved' : 'occupied'
      } else if (occupancyProfile === 'busy') {
        // Leave last 1–2 units available
        if (idx < totalUnits - 2) {
          hostState = idx % 4 === 0 ? 'reserved' : 'occupied'
        }
      } else if (occupancyProfile === 'moderate') {
        if (idx % 2 === 1) hostState = 'occupied'
      } else if (occupancyProfile === 'light') {
        if (idx === 1) hostState = 'occupied'
      }
      return { ...u, hostState }
    }),
  }))
}

/**
 * 50 real Metro Cebu study & co-working hubs covering:
 * - 38 verified, 6 pending, 3 rejected, 3 taken_down
 * - All 4 price tiers (free, budget, standard, premium)
 * - 24/7, daytime, and overnight past-midnight operating hours
 * - Wait windows: 15, 30, 45, 60 minutes
 * - All 13 Metro Cebu campus clusters from lib/geo/campuses.ts
 * - Fresh (<10m), aging (~2h), stale (>2d) occupancy timestamps
 * - Multi-photo, single-photo, and no-photo spaces
 * - All 10 curated tags + custom tags + untagged spaces
 */
const RAW_SPACES = [
  // ── VERIFIED (1–38) ────────────────────────────────────────────────────────
  {
    index: 1,
    hostKey: 'host1',
    name: 'Workplace Cafe - Ramos',
    description:
      'Flagship 24-hour Cebu study cafe along F. Ramos St. with quiet booths, fast fiber Wi-Fi, bottomless brewed coffee, and power outlets at every desk.',
    address: 'F. Ramos St., Sta. Cruz, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3071,
    longitude: 123.8965,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['bottomless-coffee', '24-7', 'student-friendly'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 5,
    photos: ['study-cafe.jpg', 'silent-study-hall.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 2,
    hostKey: 'host1',
    name: 'Workplace Cafe - Banawa',
    description:
      'Late-night study hub in Banawa popular with SWU and med students, featuring individual lamp-lit desks and bookable review rooms.',
    address: 'V. Rama Ave., Banawa, Cebu City',
    opensAt: '08:00',
    closesAt: '02:00',
    latitude: 10.3125,
    longitude: 123.8842,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['med-review', 'late-night'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 12,
    photos: ['study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 3,
    hostKey: 'host5',
    name: 'Workplace Cafe - Mandaue',
    description:
      'Spacious Mandaue study and co-working branch near CDU and UCLM with ergonomic chairs, pantry snacks, and dual-ISP fiber.',
    address: 'A.S. Fortuna St., Bakilid, Mandaue City',
    opensAt: '08:00',
    closesAt: '23:59',
    latitude: 10.3358,
    longitude: 123.9268,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['dual-isp', 'parking'],
    layout: 'seat_standing',
    occupancy: 'moderate',
    freshnessMinutesAgo: 135, // aging
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 4,
    hostKey: 'host3',
    name: 'Workplace Cafe - IT Park',
    description:
      '24/7 IT Park branch built for night-shift remote workers and UP Cebu / USPF students needing high-speed internet and private pods.',
    address: '2F The Walk, Cebu IT Park, Apas, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3304,
    longitude: 123.9064,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['24-7', 'call-booths', 'it-park'],
    layout: 'hybrid',
    occupancy: 'light', // holds active reservations for seeker2 & seeker3
    freshnessMinutesAgo: 3,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 5,
    hostKey: 'host3',
    name: 'The Company Cebu - IT Park',
    description:
      'Premier Japanese-styled co-working space in Cebu IT Park with gigabit fiber, acoustic meeting suites, standing desks, and skyline views.',
    address: '6F Mabuhay Tower, Cebu IT Park, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3316,
    longitude: 123.9073,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['skyline-view', 'enterprise-fiber', 'boardrooms'],
    layout: 'hybrid',
    occupancy: 'busy',
    freshnessMinutesAgo: 8,
    photos: [
      'the-company-itpark-2.jpg',
      'the-company-itpark-1.jpg',
      'coworking-lounge.jpg',
    ],
  },
  {
    index: 6,
    hostKey: 'host3',
    name: 'The Company Cebu - Mandaue',
    description:
      'Bright, spacious co-working floor in Mandaue designed for creative teams, founders, and quiet solo deep work.',
    address: 'JDN Square, P. Remedio St., Banilad, Mandaue City',
    opensAt: '08:00',
    closesAt: '21:00',
    latitude: 10.3418,
    longitude: 123.9225,
    priceTier: 'premium',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['team-suites', 'free-coffee'],
    layout: 'seat_room',
    occupancy: 'moderate',
    freshnessMinutesAgo: 10,
    photos: [
      'the-company-mandaue-1.jpg',
      'the-company-mandaue-2.jpg',
      'coworking-lounge.jpg',
    ],
  },
  {
    index: 7,
    hostKey: 'host4',
    name: 'Mindspace Study Hub - CIT-U',
    description:
      'Student-favorite study hub right across CIT-University along N. Bacalso Ave. with dedicated quiet cubicles, group rooms, and affordable hourly rates.',
    address: 'N. Bacalso Ave. (across CIT-U), Cebu City',
    opensAt: '08:00',
    closesAt: '02:00',
    latitude: 10.2946,
    longitude: 123.8805,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['cit-u', 'engineering-study', 'quiet-cubicles'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 4,
    photos: ['silent-study-hall.jpg', 'study-cafe.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 8,
    hostKey: 'host4',
    name: 'Espacio Co-Working - Talisay',
    description:
      'South Cebu co-working and study lounge in San Isidro, Talisay City serving USJ-R Basak students and south-side remote professionals.',
    address: 'Zone 3 Siba St., San Isidro, Talisay City, Cebu',
    opensAt: '09:00',
    closesAt: '23:00',
    latitude: 10.2598,
    longitude: 123.8492,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['south-cebu', 'talisay', 'printing'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 7,
    photos: ['study-cafe.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 9,
    hostKey: 'host2',
    name: "Nomad's Hub - Lahug",
    description:
      'Round-the-clock co-working and study hub in Lahug minutes from UP Cebu and IT Park. Frequently packed during finals week.',
    address: 'Salinas Drive, Lahug, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3269,
    longitude: 123.9022,
    priceTier: 'standard',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['24-7', 'backup-generator'],
    layout: 'hybrid',
    occupancy: 'full', // 100% full state!
    freshnessMinutesAgo: 6,
    photos: ['coworking-lounge.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 10,
    hostKey: 'host5',
    name: 'Sync Work + Study Hub - Talamban',
    description:
      'Modern study lounge just outside USC Talamban Campus with individual desk lamps, standing counters, and late-night thesis sprint passes.',
    address: 'Gov. M. Cuenco Ave., Talamban, Cebu City',
    opensAt: '08:00',
    closesAt: '02:00',
    latitude: 10.3558,
    longitude: 123.9126,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['usc-tc', 'thesis-friendly', 'desk-lamps'],
    layout: 'seat_standing',
    occupancy: 'moderate',
    freshnessMinutesAgo: 9,
    photos: ['silent-study-hall.jpg', 'study-cafe.jpg'],
  },
  {
    index: 11,
    hostKey: 'host3',
    name: 'From Here Coworking - IT Park',
    description:
      'Design-forward co-working studio inside Crossroads / IT Park corridor offering ergonomic workstations, podcast-grade booths, and specialty coffee.',
    address: '8F Filinvest Cyberzone, Cebu IT Park, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3292,
    longitude: 123.9052,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['specialty-coffee', 'phone-booths'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 11,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 12,
    hostKey: 'host3',
    name: 'Enspace Cebu - IT Park',
    description:
      'Tech-community co-working floor in Cebu IT Park with 24-hour keycard access, standing desk bays, and conference rooms.',
    address: '11F Latitude Corporate Center, Cebu Business Park, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3176,
    longitude: 123.9058,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['startup-hub', '24-7'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 140, // aging
    photos: ['enspace-cebu-2.jpg', 'coworking-lounge.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 13,
    hostKey: 'host4',
    name: 'Desko Study Lounge - P. del Rosario',
    description:
      'No-frills, ultra-quiet study desks a 2-minute walk from USC Downtown and UC Main with strong air-conditioning and reliable fiber.',
    address: 'P. del Rosario St., Kamagayan, Cebu City',
    opensAt: '07:00',
    closesAt: '23:00',
    latitude: 10.3001,
    longitude: 123.8986,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['usc-main', 'board-exam'],
    layout: 'seats_only',
    occupancy: 'busy',
    freshnessMinutesAgo: 5,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 14,
    hostKey: 'host5',
    name: 'Productive Spaces - Banilad',
    description:
      'Well-lit Banilad study and work studio near UC Banilad with private study rooms, standing desks, and complimentary iced tea.',
    address: 'Gov. M. Cuenco Ave., Banilad, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3401,
    longitude: 123.9122,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['uc-banilad', 'free-drinks'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 14,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 15,
    hostKey: 'host3',
    name: 'The Mill Lifestyle & Coworking - Ayala',
    description:
      'Executive co-working lounge steps from Ayala Center Cebu with acoustic glass meeting suites and barista-grade espresso.',
    address: 'Mindanao Ave., Cebu Business Park, Cebu City',
    opensAt: '08:00',
    closesAt: '20:00',
    latitude: 10.3189,
    longitude: 123.9044,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['ayala', 'meeting-suites'],
    layout: 'rooms_only',
    occupancy: 'light',
    freshnessMinutesAgo: 6,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 16,
    hostKey: 'host4',
    name: 'Study Nook - Urgello',
    description:
      'Cozy late-night review nook on Urgello St. tailored for SWU medical and nursing students pulling pre-exam all-nighters.',
    address: 'Urgello St., Sambag I, Cebu City',
    opensAt: '08:00',
    closesAt: '04:00',
    latitude: 10.3068,
    longitude: 123.8919,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_basic', 'outlets_some', 'noise_silent', 'ac_full'],
    customTags: ['swu', 'all-nighter'],
    layout: 'seats_only',
    occupancy: 'moderate',
    freshnessMinutesAgo: 3200, // stale (> 2 days)
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 17,
    hostKey: 'host1',
    name: 'Cebu City Public Library',
    description:
      'Historic public reading hall on Osmena Blvd. offering free air-conditioned study tables, reference shelves, and silent study zones.',
    address: 'Rizal Memorial Library, Osmena Blvd., Cebu City',
    opensAt: '08:00',
    closesAt: '17:00',
    latitude: 10.3082,
    longitude: 123.8938,
    priceTier: 'free',
    maxWaitWindowMinutes: 15,
    status: 'verified',
    curatedTags: ['wifi_basic', 'outlets_some', 'noise_silent', 'ac_full'],
    customTags: ['public-library', 'free-entry'],
    layout: 'seats_only',
    occupancy: 'moderate',
    freshnessMinutesAgo: 10,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 18,
    hostKey: 'host5',
    name: 'USC Talamban Learning Commons',
    description:
      'Open-access campus study commons near the Bunzel and LRC corridor with quiet desks and collaborative group tables.',
    address: 'Nasipit, Talamban, Cebu City',
    opensAt: '07:30',
    closesAt: '20:00',
    latitude: 10.3536,
    longitude: 123.9108,
    priceTier: 'free',
    maxWaitWindowMinutes: 15,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_some', 'noise_quiet', 'ac_full'],
    customTags: ['campus-commons', 'usc-tc'],
    layout: 'seat_room',
    occupancy: 'busy',
    freshnessMinutesAgo: 9,
    photos: ['silent-study-hall.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 19,
    hostKey: 'host2',
    name: 'UP Cebu Library Annex',
    description:
      'Quiet daytime reading wing in Lahug with generous table space, reference access, and cool study rooms.',
    address: 'Gorordo Ave., Lahug, Cebu City',
    opensAt: '08:00',
    closesAt: '19:00',
    latitude: 10.3229,
    longitude: 123.8982,
    priceTier: 'free',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_some', 'noise_silent', 'ac_full'],
    customTags: ['up-cebu', 'quiet-reading'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 150, // aging
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 20,
    hostKey: 'host5',
    name: '24/7 Study Lounge - Banilad',
    description:
      'Always-open Banilad study room with individual reading lamps, fast Wi-Fi, and unlimited brewed coffee for night owls.',
    address: 'Maria Luisa Rd., Banilad, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3435,
    longitude: 123.9134,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['24-7', 'banilad'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 7,
    photos: ['study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 21,
    hostKey: 'host3',
    name: 'KMC Solutions - Skyrise 4B',
    description:
      'Enterprise-grade flexible workspace in Cebu IT Park featuring dual-redundant fiber, ergonomic Herman Miller seating, and conference suites.',
    address: '17F Skyrise 4B, W. Geonzon St., Cebu IT Park, Cebu City',
    opensAt: '08:00',
    closesAt: '19:00',
    latitude: 10.3311,
    longitude: 123.9082,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['enterprise', 'ergonomic'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 8,
    photos: ['coworking-lounge.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 22,
    hostKey: 'host3',
    name: 'Regus - AppleOne Equicom Tower',
    description:
      'Quiet corporate day offices and meeting suites right in Cebu Business Park for client calls and distraction-free workdays.',
    address: '14F AppleOne Equicom Tower, Cebu Business Park, Cebu City',
    opensAt: '08:30',
    closesAt: '18:00',
    latitude: 10.3168,
    longitude: 123.9049,
    priceTier: 'premium',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['private-offices', 'business-park'],
    layout: 'rooms_only',
    occupancy: 'light',
    freshnessMinutesAgo: 15,
    photos: ['coworking-lounge.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 23,
    hostKey: 'host5',
    name: 'A Space Cebu - Crossroads Banilad',
    description:
      'Creative community co-working hub inside Crossroads Banilad surrounded by coffee shops and restaurants.',
    address: 'Crossroads Mall, Gov. M. Cuenco Ave., Banilad, Cebu City',
    opensAt: '09:00',
    closesAt: '21:00',
    latitude: 10.3366,
    longitude: 123.9112,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['creative-hub', 'crossroads'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 165, // aging
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 24,
    hostKey: 'host4',
    name: 'Workstation 24 - Colon',
    description:
      'Budget-friendly 24-hour study center near UV Main, UC Main, and USJ-R with clean desks and steady fiber.',
    address: 'Colon St., Kalubihan, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.2969,
    longitude: 123.9011,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['downtown', '24-7'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 11,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 25,
    hostKey: 'host4',
    name: 'The Study Hub - N. Bacalso',
    description:
      'Spacious student study hall along N. Bacalso Ave. with whiteboards in group rooms and individual power strips.',
    address: 'N. Bacalso Ave., Duljo Fatima, Cebu City',
    opensAt: '07:00',
    closesAt: '23:00',
    latitude: 10.2932,
    longitude: 123.8789,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['cit-u', 'whiteboards'],
    layout: 'seat_room',
    occupancy: 'moderate',
    freshnessMinutesAgo: 6,
    photos: ['silent-study-hall.jpg', 'study-cafe.jpg'],
  },
  {
    index: 26,
    hostKey: 'host5',
    name: 'Focus Pod Cebu - Talamban',
    description:
      'Acoustic solo pods and group study booths near USC-TC designed for online classes, interviews, and deep coding sessions.',
    address: 'Miñoza St., Talamban, Cebu City',
    opensAt: '09:00',
    closesAt: '01:00',
    latitude: 10.3574,
    longitude: 123.9135,
    priceTier: 'standard',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['acoustic-pods', 'online-classes'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 9,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 27,
    hostKey: 'host4',
    name: 'Brainbox Study Center - Labangon',
    description:
      'Compact neighborhood study hall in Labangon serving CIT-U and SWU reviewees on a tight budget.',
    address: 'Katipunan St., Labangon, Cebu City',
    opensAt: '08:00',
    closesAt: '23:00',
    latitude: 10.2995,
    longitude: 123.8774,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_basic', 'outlets_some', 'noise_quiet', 'ac_full'],
    customTags: ['budget-pick'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 18,
    photos: ['study-cafe.jpg'],
  },
  {
    index: 28,
    hostKey: 'host5',
    name: 'CoLab Cebu - Mandaue North',
    description:
      'Collaborative study and startup space near UCLM with fast fiber, standing bars, and team rooms.',
    address: 'A.C. Cortes Ave., Alang-Alang, Mandaue City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3315,
    longitude: 123.9412,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['uclm', 'group-study'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 7,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 29,
    hostKey: 'host5',
    name: 'Loom Coworking - CDU Reclamation',
    description:
      'Calm sunlit workspace near Cebu Doctors University with sound-softened study desks and healthy cafe bites.',
    address: 'North Reclamation Area, Mandaue City',
    opensAt: '07:00',
    closesAt: '22:00',
    latitude: 10.3249,
    longitude: 123.9309,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['cdu', 'sunlit'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 12,
    photos: ['coworking-lounge.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 30,
    hostKey: 'host2',
    name: 'The Quiet Loft - USPF Lahug',
    description:
      'Newly opened silent reading loft across USPF Lahug with strict no-call policy and desk lamps at every seat.',
    address: 'Salinas Drive, Lahug, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3296,
    longitude: 123.9005,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['uspf', 'strict-silence'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 5,
    photos: [], // no-photo placeholder state!
  },
  {
    index: 31,
    hostKey: 'host4',
    name: 'Talisay Community Study Hall',
    description:
      'Free breezy municipal reading pavilion near Basak and Talisay with open windows, ceiling fans, and shared charging stations.',
    address: 'Poblacion, Talisay City, Cebu',
    opensAt: '08:00',
    closesAt: '18:00',
    latitude: 10.2449,
    longitude: 123.8485,
    priceTier: 'free',
    maxWaitWindowMinutes: 15,
    status: 'verified',
    curatedTags: ['wifi_basic', 'outlets_some', 'noise_quiet', 'ac_natural'],
    customTags: ['free-entry', 'open-air'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 4500, // stale (> 3 days)
    photos: [], // no-photo + New (0 reviews)
  },
  {
    index: 32,
    hostKey: 'host2',
    name: 'Breeze Open-Air Study Garden - Busay Rd',
    description:
      'Shaded garden study patio along Cebu Transcentral Highway with cool mountain air, standing counters, and specialty pour-overs.',
    address: 'Nivel Hills, Lahug, Cebu City',
    opensAt: '09:00',
    closesAt: '21:00',
    latitude: 10.3352,
    longitude: 123.8962,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_some', 'noise_moderate', 'ac_natural'],
    customTags: ['garden-patio', 'pour-over'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 10,
    photos: ['study-cafe.jpg'],
  },
  {
    index: 33,
    hostKey: 'host4',
    name: 'Sanciangko Desk Club',
    description:
      'Simple, clean student study room right beside UC Main on Sanciangko Street.',
    address: 'Sanciangko St., Kalubihan, Cebu City',
    opensAt: '07:00',
    closesAt: '23:59',
    latitude: 10.2986,
    longitude: 123.8994,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: [], // untagged state!
    customTags: [],
    layout: 'seats_only',
    occupancy: 'moderate',
    freshnessMinutesAgo: 15,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 34,
    hostKey: 'host4',
    name: 'Magallanes Co-Study',
    description:
      'Freshly verified downtown study space near USJ-R Main; seat map layout is currently being finalized by the host.',
    address: 'Magallanes St., Ermita, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.2936,
    longitude: 123.8996,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['usjr-main'],
    layout: 'empty', // empty seat map state!
    occupancy: 'light',
    freshnessMinutesAgo: 5,
    photos: ['study-cafe.jpg'],
  },
  {
    index: 35,
    hostKey: 'host4',
    name: 'Basak Tech Study Lounge',
    description:
      'Quiet neighborhood study hub near USJ-R Basak Campus with dual-screen standing desks and fast fiber.',
    address: 'N. Bacalso Ave., Basak Pardo, Cebu City',
    opensAt: '08:00',
    closesAt: '23:00',
    latitude: 10.2889,
    longitude: 123.8654,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['usjr-basak', 'fast-fiber'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 8,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 36,
    hostKey: 'host5',
    name: 'Mactan Bridge Workhub - UCLM',
    description:
      'Modern riverfront co-working space minutes from UCLM and Mactan Bridge with private pods and spacious study tables.',
    address: 'A.C. Cortes Ave., Looc, Mandaue City',
    opensAt: '07:00',
    closesAt: '23:00',
    latitude: 10.3302,
    longitude: 123.9438,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['uclm', 'riverfront'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 6,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 37,
    hostKey: 'host1',
    name: 'Jones Avenue Study Commons',
    description:
      '24-hour Osmena Blvd. study space midway between SWU and USC Main. Seat map coming soon.',
    address: 'Osmena Blvd., Sambag II, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3059,
    longitude: 123.8947,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['24-7', 'jones-ave'],
    layout: 'empty', // empty seat map + no photo + New
    occupancy: 'light',
    freshnessMinutesAgo: 5,
    photos: [],
  },
  {
    index: 38,
    hostKey: 'host3',
    name: 'Cebu IT Park Night Owl Desk',
    description:
      'Dedicated graveyard-shift study and co-working room open strictly from 6 PM to 6 AM for remote engineers and night reviewees.',
    address: '3F Garden Bloc, Cebu IT Park, Cebu City',
    opensAt: '18:00',
    closesAt: '06:00',
    latitude: 10.3308,
    longitude: 123.9056,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['overnight', 'graveyard-shift'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 4,
    photos: ['silent-study-hall.jpg', 'coworking-lounge.jpg'],
  },

  // ── PENDING (39–44 — visible in /admin Verification Queue) ─────────────────
  {
    index: 39,
    hostKey: 'host4',
    name: 'Pardo Study Corner',
    description:
      'Brand-new study cafe in Pardo with quiet cubicles, fast fiber, and complimentary brewed coffee awaiting initial verification.',
    address: 'N. Bacalso Ave., Pardo, Cebu City',
    opensAt: '08:00',
    closesAt: '23:00',
    latitude: 10.2815,
    longitude: 123.8594,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'pending',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['pardo', 'new-opening'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 15,
    photos: ['study-cafe.jpg', 'silent-study-hall.jpg'],
  },
  {
    index: 40,
    hostKey: 'host1',
    name: 'Capitol Site Focus Studio',
    description:
      'Bright study studio near Cebu Provincial Capitol with standing desks, quiet booths, and group rooms.',
    address: 'Escario St., Capitol Site, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3161,
    longitude: 123.8907,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'pending',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['capitol', 'ergonomic'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 20,
    photos: ['coworking-lounge.jpg'],
  },
  {
    index: 41,
    hostKey: 'host5',
    name: 'A.S. Fortuna Cowork Hub',
    description:
      'Relocated Mandaue co-working hub awaiting re-verification after moving to a larger floor on A.S. Fortuna St.',
    address: '3F Oakridge Annex, A.S. Fortuna St., Banilad, Mandaue City',
    opensAt: '08:00',
    closesAt: '21:00',
    latitude: 10.3372,
    longitude: 123.9209,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'pending',
    reverifyIdentityEdit: {
      oldName: 'AS Fortuna Desk Loft',
      oldAddress: '2F A.S. Fortuna St., Banilad, Mandaue City',
      oldLatitude: 10.3365,
      oldLongitude: 123.9201,
    },
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['oakridge', 'relocated'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 25,
    photos: ['coworking-lounge.jpg', 'study-cafe.jpg'],
  },
  {
    index: 42,
    hostKey: 'host2',
    name: 'Guadalupe Quiet Desk',
    description:
      'Minimal neighborhood study room submission in Guadalupe — host has not built the seat map or uploaded photos yet.',
    address: 'V. Rama Ave., Guadalupe, Cebu City',
    opensAt: '09:00',
    closesAt: '21:00',
    latitude: 10.3198,
    longitude: 123.8825,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'pending',
    curatedTags: ['wifi_basic', 'outlets_some'],
    customTags: [],
    layout: 'empty',
    occupancy: 'light',
    freshnessMinutesAgo: 30,
    photos: [],
  },
  {
    index: 43,
    hostKey: 'host2',
    name: 'Mabolo Study Spot',
    description:
      'Cozy Mabolo study nook near Cebu Business Park; submitted without map coordinates yet.',
    address: 'Pope John Paul II Ave., Mabolo, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: null,
    longitude: null,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'pending',
    curatedTags: ['wifi_fast', 'ac_full'],
    customTags: ['mabolo'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 35,
    photos: ['study-cafe.jpg'],
  },
  {
    index: 44,
    hostKey: 'host5',
    name: 'Talamban Night Study Hub',
    description:
      'Overnight study space near USC-TC open from 7 PM to 5 AM for engineering and architecture students.',
    address: 'Cabancalan-Talamban Rd., Cebu City',
    opensAt: '19:00',
    closesAt: '05:00',
    latitude: 10.3522,
    longitude: 123.9141,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'pending',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['overnight', 'usc-tc'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 18,
    photos: ['silent-study-hall.jpg'],
  },

  // ── REJECTED (45–47 — with status_reason for Host resubmission) ────────────
  {
    index: 45,
    hostKey: 'host4',
    name: 'Colon Express Desk',
    description: 'Compact daytime study desks in downtown Colon.',
    address: 'Colon St., Cebu City',
    opensAt: '08:00',
    closesAt: '20:00',
    latitude: 10.2962,
    longitude: 123.9004,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'rejected',
    statusReason:
      'Street address is too vague; please include building name and floor number.',
    curatedTags: ['wifi_basic', 'ac_full'],
    customTags: [],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 200,
    photos: [],
  },
  {
    index: 46,
    hostKey: 'host1',
    name: 'Urgello 24H Study Room',
    description: '24-hour review room near SWU PHINMA.',
    address: 'Urgello St., Sambag I, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3075,
    longitude: 123.8906,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'rejected',
    statusReason:
      'Uploaded venue photos are too dark to verify seating; please upload clear interior photos.',
    curatedTags: ['wifi_fast', 'outlets_all', 'ac_full'],
    customTags: ['swu'],
    layout: 'seats_only',
    occupancy: 'light',
    freshnessMinutesAgo: 300,
    photos: [],
  },
  {
    index: 47,
    hostKey: 'host5',
    name: 'Mandaue Loft Desk',
    description: 'Second-floor study loft near Mandaue Centro.',
    address: 'Plaridel St., Centro, Mandaue City',
    opensAt: '09:00',
    closesAt: '21:00',
    latitude: 10.3274,
    longitude: 123.9419,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'rejected',
    statusReason:
      'Operating hours and business signage could not be confirmed; please update description and resubmit.',
    curatedTags: ['wifi_fast', 'outlets_some', 'noise_quiet', 'ac_full'],
    customTags: [],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 400,
    photos: ['study-cafe.jpg'],
  },

  // ── TAKEN DOWN (48–50 — admin take-down & reinstatement flows) ─────────────
  {
    index: 48,
    hostKey: 'host1',
    name: 'Fuente Circle Study Hub',
    description:
      'Central study hub overlooking Fuente Osmena Circle; temporarily taken down during electrical upgrades.',
    address: 'Fuente Osmena Cir., Sta. Cruz, Cebu City',
    opensAt: '07:00',
    closesAt: '23:00',
    latitude: 10.3102,
    longitude: 123.8935,
    priceTier: 'standard',
    maxWaitWindowMinutes: 45,
    status: 'taken_down',
    statusReason:
      'Temporarily closed for electrical rewiring; reinstate once safety inspection passes.',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['fuente'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 1440,
    photos: ['silent-study-hall.jpg'],
  },
  {
    index: 49,
    hostKey: 'host2',
    name: 'Lahug Plaza Desk Bar',
    description: 'Evening desk bar in Lahug suspended pending occupancy accuracy review.',
    address: 'Gorordo Ave., Lahug, Cebu City',
    opensAt: '10:00',
    closesAt: '02:00',
    latitude: 10.3248,
    longitude: 123.8999,
    priceTier: 'budget',
    maxWaitWindowMinutes: 30,
    status: 'taken_down',
    statusReason:
      'Multiple Seeker reports of inaccurate seat availability and unannounced closures.',
    curatedTags: ['wifi_fast', 'outlets_some', 'ac_full'],
    customTags: ['lahug'],
    layout: 'seat_standing',
    occupancy: 'light',
    freshnessMinutesAgo: 2880,
    photos: ['study-cafe.jpg'],
  },
  {
    index: 50,
    hostKey: 'host3',
    name: 'Banilad Annex Pods',
    description:
      'Private focus pods in Banilad temporarily suspended at host request during floor renovation.',
    address: 'Gov. M. Cuenco Ave., Banilad, Cebu City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3388,
    longitude: 123.9125,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'taken_down',
    statusReason: 'Host requested temporary suspension during floor renovation.',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['pods'],
    layout: 'rooms_only',
    occupancy: 'light',
    freshnessMinutesAgo: 1500,
    photos: ['coworking-lounge.jpg'],
  },
  // ── VERIFIED EXPANSION (51–60): Full detailed Metro Cebu host postings ─────
  {
    index: 51,
    hostKey: 'host2',
    name: 'DOTHEWORK.PH - Mandaue',
    description:
      '24/7 work, study, and coffee hub in Mandaue built for heavy internet users and midnight oil burners with 1Gbps fiber, mezzanine study loft, free printing, and generous student discounts.',
    address: 'A.S. Fortuna St., Banilad, Mandaue City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3389,
    longitude: 123.9204,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['1gbps-fiber', 'free-printing', 'student-discount', '24-7'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 4,
    photos: ['dothework-mandaue-1.jpg', 'dothework-mandaue-2.jpg', 'study-cafe.jpg'],
  },
  {
    index: 52,
    hostKey: 'host5',
    name: 'Shift Working Space - Canduman',
    description:
      'Quiet neighborhood coworking loft in Canduman, Mandaue City away from central traffic, featuring multi-ISP fiber internet, ergonomic mesh chairs, projector conference rooms, and adjacent specialty coffee.',
    address: 'H. Abellana St., Canduman, Mandaue City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3624,
    longitude: 123.9308,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['multi-isp', 'airy-loft', 'specialty-coffee'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 6,
    photos: ['gosocial-desks-2.jpg', 'gosocial-meeting-room.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 53,
    hostKey: 'host3',
    name: 'Go|Social Coworking Space - ADG IT Center',
    description:
      'Modern coworking floor at ADG IT Center on the Mandaue–Cebu City border near SM City Cebu and IT Park, offering bright perimeter desks, bookable glass meeting rooms, and complimentary brewed coffee.',
    address: 'ADG IT Center, Lopez Jaena St., Subangdaku, Mandaue City',
    opensAt: '08:00',
    closesAt: '22:00',
    latitude: 10.3212,
    longitude: 123.9221,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['meeting-rooms', 'free-coffee', 'parking'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 3,
    photos: [
      'gosocial-desks-1.jpg',
      'gosocial-desks-2.jpg',
      'gosocial-meeting-room.jpg',
      'gosocial-reception.jpg',
    ],
  },
  {
    index: 54,
    hostKey: 'host4',
    name: 'Desko Work Space & Study Lounge - Mandaue',
    description:
      'Straightforward, budget-friendly study and work lounge along F. Cabahug St. in Mandaue with cold AC, dedicated power outlets, reliable fiber Wi-Fi, and affordable hourly and day-pass bundles.',
    address: 'F. Cabahug St., Kasambagan / Mandaue Border, Mandaue City',
    opensAt: '08:00',
    closesAt: '02:00',
    latitude: 10.3274,
    longitude: 123.9163,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['budget-friendly', 'student-hub', 'unlimited-coffee'],
    layout: 'seat_room',
    occupancy: 'moderate',
    freshnessMinutesAgo: 7,
    photos: [
      'dothework-mandaue-1.jpg',
      'silent-study-hall.jpg',
      'dothework-mandaue-2.jpg',
    ],
  },
  {
    index: 55,
    hostKey: 'host1',
    name: "Sync Work + Study Hub - St. Patrick's Square",
    description:
      "Cozy 24/7 uptown Cebu study hub at St. Patrick's Square along R. Aboitiz St. near Ramos and Baseline, beloved by board exam reviewees and students for its quiet desks and economical day passes.",
    address: "St. Patrick's Square, R. Aboitiz St., Sta. Cruz, Cebu City",
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3094,
    longitude: 123.8938,
    priceTier: 'budget',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_silent', 'ac_full'],
    customTags: ['24-7', 'board-review', 'uptown'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 5,
    photos: ['silent-study-hall.jpg', 'dothework-mandaue-2.jpg', 'study-cafe.jpg'],
  },
  {
    index: 56,
    hostKey: 'host2',
    name: 'KITA Spaces - Capitol Square',
    description:
      'Design-forward study and coworking sanctuary at Capitol Square along N. Escario St. with specialty coffee bar, dedicated boardtaker focus desks, acoustic pods, and bright natural lighting.',
    address: 'Capitol Square, N. Escario St., Capitol Site, Cebu City',
    opensAt: '08:00',
    closesAt: '23:00',
    latitude: 10.3168,
    longitude: 123.8919,
    priceTier: 'standard',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['boardtaker-desks', 'specialty-coffee', 'natural-light'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 8,
    photos: ['study-cafe.jpg', 'gosocial-desks-1.jpg', 'coworking-lounge.jpg'],
  },
  {
    index: 57,
    hostKey: 'host3',
    name: 'Enspace Cebu - Park Centrale IT Park',
    description:
      'Japanese-managed coworking floor on the 11th floor of Park Centrale in Cebu IT Park featuring panoramic floor-to-ceiling skyline views, ergonomic seating, gigabit fiber, and 3 private meeting rooms.',
    address: '11F Park Centrale Bldg., J.M. Del Mar St., Cebu IT Park, Lahug, Cebu City',
    opensAt: '00:00',
    closesAt: '00:00',
    latitude: 10.3309,
    longitude: 123.9069,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['skyline-view', '24-7', 'japanese-managed'],
    layout: 'hybrid',
    occupancy: 'light',
    freshnessMinutesAgo: 6,
    photos: [
      'enspace-cebu-2.jpg',
      'the-company-itpark-1.jpg',
      'gosocial-meeting-room.jpg',
    ],
  },
  {
    index: 58,
    hostKey: 'host3',
    name: 'KMC Solutions - Lexmark Plaza',
    description:
      'Enterprise-grade flexible workspace inside Lexmark Plaza at Cebu Business Park with dual-redundant fiber, ergonomic workstations, soundproof call booths, and executive conference suites.',
    address: 'Lexmark Plaza 3, Samar Loop, Cebu Business Park, Cebu City',
    opensAt: '08:00',
    closesAt: '20:00',
    latitude: 10.3162,
    longitude: 123.9041,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_moderate', 'ac_full'],
    customTags: ['ayala-cbp', 'enterprise-fiber', 'call-booths'],
    layout: 'hybrid',
    occupancy: 'moderate',
    freshnessMinutesAgo: 10,
    photos: [
      'the-company-itpark-2.jpg',
      'gosocial-meeting-room.jpg',
      'coworking-lounge.jpg',
    ],
  },
  {
    index: 59,
    hostKey: 'host5',
    name: 'Regus - Island Central Mactan',
    description:
      'Business-ready coworking lounge and private day offices minutes from Mactan-Cebu International Airport with high-speed Wi-Fi, reception support, and quiet focus suites.',
    address: 'Island Central Mactan, M.L. Quezon National Hwy, Lapu-Lapu City, Cebu',
    opensAt: '08:30',
    closesAt: '18:00',
    latitude: 10.3236,
    longitude: 123.9788,
    priceTier: 'premium',
    maxWaitWindowMinutes: 60,
    status: 'verified',
    curatedTags: ['wifi_ultrafast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['near-airport', 'mactan', 'day-offices'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 12,
    photos: [
      'the-company-mandaue-2.jpg',
      'gosocial-reception.jpg',
      'coworking-lounge.jpg',
    ],
  },
  {
    index: 60,
    hostKey: 'host4',
    name: 'Thinking Cap Coworking & Study Hub - Mactan',
    description:
      'Friendly Lapu-Lapu neighborhood study and remote-work hub serving Mactan students and freelancers with affordable hourly rates, strong air-conditioning, and quiet study booths.',
    address: 'Pajo, Lapu-Lapu City, Mactan, Cebu',
    opensAt: '08:00',
    closesAt: '23:00',
    latitude: 10.3145,
    longitude: 123.9612,
    priceTier: 'budget',
    maxWaitWindowMinutes: 45,
    status: 'verified',
    curatedTags: ['wifi_fast', 'outlets_all', 'noise_quiet', 'ac_full'],
    customTags: ['mactan', 'student-friendly', 'quiet-booths'],
    layout: 'seat_room',
    occupancy: 'light',
    freshnessMinutesAgo: 9,
    photos: ['dothework-mandaue-1.jpg', 'study-cafe.jpg', 'silent-study-hall.jpg'],
  },
]

function buildPackagesForSpace(raw) {
  const is24hOrOvernight = raw.opensAt === raw.closesAt || raw.opensAt > raw.closesAt
  const hasRooms =
    raw.layout === 'hybrid' || raw.layout === 'seat_room' || raw.layout === 'rooms_only'
  const isRoomsOnly = raw.layout === 'rooms_only'

  // Free public & university libraries
  if (raw.priceTier === 'free') {
    return {
      overtimeRatePhp: 0,
      allowsOpenTime: true,
      openTimeRatePhp: 0,
      packages: [
        {
          category: 'Reading Seat',
          name: 'Reading Pass (2h)',
          durationMinutes: 120,
          pricePhp: 0,
          subtitle: 'Free 2-hour reading hall access with valid ID',
        },
        {
          category: 'Reading Seat',
          name: 'Extended Study (4h)',
          durationMinutes: 240,
          pricePhp: 0,
          subtitle: 'Free 4-hour quiet desk block',
        },
        {
          category: 'Reading Seat',
          name: 'Full Day Pass',
          durationMinutes: 480,
          pricePhp: 0,
          subtitle: 'Free full-day library seating during operating hours',
        },
      ],
    }
  }

  // Brand-faithful custom rate cards for flagship Metro Cebu hubs
  if (raw.name.startsWith('Workplace Cafe - IT Park')) {
    return {
      overtimeRatePhp: 65,
      allowsOpenTime: true,
      openTimeRatePhp: 65,
      packages: [
        {
          category: 'Standard Desk',
          name: 'Study Sprint (3h)',
          durationMinutes: 180,
          pricePhp: 130,
          subtitle: '3-hour desk access with 1 brewed coffee or iced tea',
        },
        {
          category: 'Standard Desk',
          name: 'Lite Pass (6h)',
          durationMinutes: 360,
          pricePhp: 300,
          subtitle: '6-hour access + unlimited brewed coffee & iced tea',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 720,
          pricePhp: 420,
          subtitle: '12-hour access + unlimited brewed coffee & iced tea',
        },
        {
          category: 'Standard Desk',
          name: 'Night Owl',
          durationMinutes: 720,
          pricePhp: 350,
          subtitle: 'Overnight pass (7 PM – 7 AM) with unlimited drinks',
        },
        {
          category: 'Meeting Room',
          name: 'Huddle Room (2h)',
          durationMinutes: 120,
          pricePhp: 600,
          subtitle: 'Enclosed group room for up to 6 people',
        },
      ],
    }
  }

  if (raw.name.startsWith('Workplace Cafe')) {
    const pkgs = [
      {
        category: 'Standard Desk',
        name: 'Study Sprint (3h)',
        durationMinutes: 180,
        pricePhp: 99,
        subtitle: 'Student-friendly 3-hour study block',
      },
      {
        category: 'Standard Desk',
        name: 'Lite Pass (6h)',
        durationMinutes: 360,
        pricePhp: 260,
        subtitle: '6-hour access with brewed coffee or iced tea',
      },
      {
        category: 'Standard Desk',
        name: 'Day Pass',
        durationMinutes: 720,
        pricePhp: 360,
        subtitle: '12-hour access + unlimited brewed coffee & iced tea',
      },
    ]
    if (is24hOrOvernight) {
      pkgs.push({
        category: 'Standard Desk',
        name: 'Night Owl',
        durationMinutes: 720,
        pricePhp: 300,
        subtitle: 'Overnight pass (7 PM – 7 AM) with unlimited drinks',
      })
    }
    if (hasRooms) {
      pkgs.push({
        category: 'Meeting Room',
        name: 'Huddle Room (2h)',
        durationMinutes: 120,
        pricePhp: 550,
        subtitle: 'Private study room for up to 6 people',
      })
    }
    return {
      overtimeRatePhp: 59,
      allowsOpenTime: true,
      openTimeRatePhp: 59,
      packages: pkgs,
    }
  }

  if (raw.name.startsWith('DOTHEWORK.PH')) {
    return {
      overtimeRatePhp: 45,
      allowsOpenTime: true,
      openTimeRatePhp: 45,
      packages: [
        {
          category: 'Standard Desk',
          name: 'Student Sprint (3h)',
          durationMinutes: 180,
          pricePhp: 85,
          subtitle: '3-hour access on 1Gbps fiber + free printing',
        },
        {
          category: 'Standard Desk',
          name: 'Half Day (6h)',
          durationMinutes: 360,
          pricePhp: 190,
          subtitle: '6-hour access with complimentary coffee',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 720,
          pricePhp: 290,
          subtitle: '12-hour full access + free parking',
        },
        {
          category: 'Standard Desk',
          name: 'Night Owl',
          durationMinutes: 720,
          pricePhp: 250,
          subtitle: 'Overnight grind pass (7 PM – 7 AM)',
        },
        {
          category: 'Meeting Room',
          name: 'Loft Study Room (2h)',
          durationMinutes: 120,
          pricePhp: 500,
          subtitle: 'Private group space for up to 6 people',
        },
      ],
    }
  }

  if (raw.name.startsWith('Desko')) {
    return {
      overtimeRatePhp: 25,
      allowsOpenTime: true,
      openTimeRatePhp: 35,
      packages: [
        {
          category: 'Standard Desk',
          name: 'First-Hour Pass',
          durationMinutes: 60,
          pricePhp: 50,
          subtitle: '1-hour desk access (₱25/hr succeeding)',
        },
        {
          category: 'Standard Desk',
          name: 'Half Day (4h)',
          durationMinutes: 240,
          pricePhp: 140,
          subtitle: '4-hour quiet study pass',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 720,
          pricePhp: 250,
          subtitle: '12-hour pass with unlimited brewed coffee',
        },
      ],
    }
  }

  if (raw.name.startsWith('Sync Work + Study Hub')) {
    return {
      overtimeRatePhp: 45,
      allowsOpenTime: false,
      openTimeRatePhp: null,
      packages: [
        {
          category: 'Standard Desk',
          name: 'Study Sprint (3h)',
          durationMinutes: 180,
          pricePhp: 110,
          subtitle: '3-hour quiet desk access with warm desk lamp',
        },
        {
          category: 'Standard Desk',
          name: 'Half Day (6h)',
          durationMinutes: 360,
          pricePhp: 180,
          subtitle: '6-hour study block with fiber Wi-Fi',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 720,
          pricePhp: 270,
          subtitle: '12-hour full-day study pass',
        },
        {
          category: 'Standard Desk',
          name: 'Night Owl',
          durationMinutes: 720,
          pricePhp: 240,
          subtitle: 'From 7 PM to 7 AM for late-night thesis sprints',
        },
      ],
    }
  }

  if (raw.name.startsWith('KITA Spaces')) {
    return {
      overtimeRatePhp: 80,
      allowsOpenTime: true,
      openTimeRatePhp: 80,
      packages: [
        {
          category: 'Standard Desk',
          name: 'Hourly Pass',
          durationMinutes: 60,
          pricePhp: 80,
          subtitle: '1-hour access to open coworking lounge',
        },
        {
          category: 'Standard Desk',
          name: 'Half Day (4h)',
          durationMinutes: 240,
          pricePhp: 220,
          subtitle: '4-hour focus session with fiber Wi-Fi',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 720,
          pricePhp: 350,
          subtitle: 'Full-day access to Capitol Square lounge',
        },
        {
          category: 'Study Cubicle',
          name: 'Boardtaker Focus Desk (8h)',
          durationMinutes: 480,
          pricePhp: 320,
          subtitle: 'Dedicated quiet study desk for reviewees',
        },
      ],
    }
  }

  if (raw.name.startsWith('The Company Cebu')) {
    return {
      overtimeRatePhp: 90,
      allowsOpenTime: true,
      openTimeRatePhp: 90,
      packages: [
        {
          category: 'Standard Desk',
          name: 'Hourly Flex',
          durationMinutes: 60,
          pricePhp: 90,
          subtitle: '1-hour hot desk or phone booth access',
        },
        {
          category: 'Standard Desk',
          name: 'Half Day (4h)',
          durationMinutes: 240,
          pricePhp: 260,
          subtitle: '4-hour coworking pass + complimentary coffee',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 600,
          pricePhp: 400,
          subtitle: 'Full-day hot desk + gigabit fiber & unlimited coffee',
        },
        {
          category: 'Meeting Room',
          name: 'Boardroom (2h)',
          durationMinutes: 120,
          pricePhp: 900,
          subtitle: 'Private glass-walled meeting room with display',
        },
      ],
    }
  }

  // Tiered defaults for all other budget, standard, and premium Cebu spaces
  const allowsOpenTime = raw.index % 3 !== 0

  if (raw.priceTier === 'budget') {
    const pkgs = [
      {
        category: 'Standard Desk',
        name: 'Hourly',
        durationMinutes: 60,
        pricePhp: 45,
        subtitle: '1-hour desk access with Wi-Fi & power outlet',
      },
      {
        category: 'Standard Desk',
        name: 'Half Day (4h)',
        durationMinutes: 240,
        pricePhp: 150,
        subtitle: '4-hour study session, anytime',
      },
      {
        category: 'Standard Desk',
        name: 'Day Pass',
        durationMinutes: 720,
        pricePhp: 260,
        subtitle: '12-hour full-day study pass',
      },
    ]
    if (is24hOrOvernight) {
      pkgs.push({
        category: 'Standard Desk',
        name: 'Night Owl',
        durationMinutes: 720,
        pricePhp: 230,
        subtitle: 'Overnight study pass (7 PM – 7 AM)',
      })
    }
    if (hasRooms) {
      pkgs.push({
        category: 'Private Pod',
        name: 'Group Study Pod (2h)',
        durationMinutes: 120,
        pricePhp: 380,
        subtitle: 'Quiet enclosed pod for 2–4 students',
      })
    }
    return {
      overtimeRatePhp: 40,
      allowsOpenTime,
      openTimeRatePhp: allowsOpenTime ? 45 : null,
      packages: pkgs,
    }
  }

  if (raw.priceTier === 'standard') {
    const pkgs = [
      {
        category: 'Standard Desk',
        name: 'Hourly',
        durationMinutes: 60,
        pricePhp: 65,
        subtitle: '1-hour coworking access with fiber Wi-Fi',
      },
      {
        category: 'Standard Desk',
        name: 'Half Day (4h)',
        durationMinutes: 240,
        pricePhp: 210,
        subtitle: '4-hour pass with complimentary coffee or tea',
      },
      {
        category: 'Standard Desk',
        name: 'Day Pass',
        durationMinutes: 720,
        pricePhp: 350,
        subtitle: '12-hour coworking pass + pantry access',
      },
    ]
    if (is24hOrOvernight) {
      pkgs.push({
        category: 'Standard Desk',
        name: 'Night Owl',
        durationMinutes: 720,
        pricePhp: 300,
        subtitle: 'Overnight pass (7 PM – 7 AM) for remote work',
      })
    }
    if (hasRooms) {
      pkgs.push({
        category: 'Meeting Room',
        name: 'Huddle Room (2h)',
        durationMinutes: 120,
        pricePhp: 650,
        subtitle: 'Private meeting room for up to 6 people',
      })
    }
    return {
      overtimeRatePhp: 60,
      allowsOpenTime,
      openTimeRatePhp: allowsOpenTime ? 65 : null,
      packages: pkgs,
    }
  }

  // Premium tier
  const pkgs = isRoomsOnly
    ? [
        {
          category: 'Meeting Room',
          name: 'Focus Suite (2h)',
          durationMinutes: 120,
          pricePhp: 850,
          subtitle: 'Private soundproof suite with display & fiber',
        },
        {
          category: 'Meeting Room',
          name: 'Half-Day Suite (4h)',
          durationMinutes: 240,
          pricePhp: 1500,
          subtitle: '4-hour private office suite for small teams',
        },
        {
          category: 'Meeting Room',
          name: 'Full-Day Office (8h)',
          durationMinutes: 480,
          pricePhp: 2600,
          subtitle: 'All-day executive suite with unlimited coffee',
        },
      ]
    : [
        {
          category: 'Standard Desk',
          name: 'Half Day (4h)',
          durationMinutes: 240,
          pricePhp: 290,
          subtitle: '4-hour executive lounge pass + unlimited coffee',
        },
        {
          category: 'Standard Desk',
          name: 'Day Pass',
          durationMinutes: 600,
          pricePhp: 450,
          subtitle: 'Full-day hot desk with gigabit fiber & phone booths',
        },
        ...(is24hOrOvernight
          ? [
              {
                category: 'Standard Desk',
                name: 'Night Owl',
                durationMinutes: 720,
                pricePhp: 400,
                subtitle: '24/7 overnight shift pass (7 PM – 7 AM)',
              },
            ]
          : []),
        {
          category: 'Meeting Room',
          name: 'Conference Room (2h)',
          durationMinutes: 120,
          pricePhp: 1100,
          subtitle: 'Executive boardroom for 6–8 attendees',
        },
      ]

  return {
    overtimeRatePhp: 95,
    allowsOpenTime,
    openTimeRatePhp: allowsOpenTime ? 95 : null,
    packages: pkgs,
  }
}

export function buildDemoCatalog() {
  let zoneSeq = 1
  let unitSeq = 1
  let packageSeq = 1

  const spaces = RAW_SPACES.map((raw) => {
    const id = demoUuid('50000000', raw.index)
    const zones = buildPresetLayout(raw.layout, raw.occupancy).map((z) => {
      const zoneId = demoUuid('51000000', zoneSeq++)
      const units = z.units.map((u) => ({
        id: demoUuid('52000000', unitSeq++),
        spaceId: id,
        zoneId,
        unitType: u.type,
        label: u.label,
        capacity: u.cap,
        gridRow: u.row,
        gridCol: u.col,
        colSpan: u.span,
        hostState: u.hostState,
      }))
      return {
        id: zoneId,
        spaceId: id,
        name: z.name,
        position: z.position,
        units,
      }
    })

    const pricing = buildPackagesForSpace(raw)
    const packages = pricing.packages.map((pkg, idx) => ({
      id: demoUuid('59000000', packageSeq++),
      spaceId: id,
      category: pkg.category,
      name: pkg.name,
      durationMinutes: pkg.durationMinutes,
      pricePhp: pkg.pricePhp,
      subtitle: pkg.subtitle ?? null,
      position: idx,
    }))

    const uniquePrimary = UNIQUE_PRIMARY_PHOTO_BY_SPACE_INDEX[raw.index]
    const photos =
      uniquePrimary && raw.photos.length > 0
        ? [uniquePrimary, ...raw.photos.filter((p) => p !== uniquePrimary)].slice(
            0,
            Math.max(raw.photos.length, 1),
          )
        : raw.photos
    const avatarPhoto = photos[0] ?? null

    return {
      ...raw,
      id,
      zones,
      photos,
      avatarPhoto,
      overtimeRatePhp: pricing.overtimeRatePhp,
      allowsOpenTime: pricing.allowsOpenTime,
      openTimeRatePhp: pricing.openTimeRatePhp,
      packages,
    }
  })

  return {
    users: DEMO_USERS,
    spaces,
  }
}

/**
 * Curated reservation, payment, review, report, and moderation scenarios
 * covering every enum value and substate across the 50 spaces.
 */
export const DEMO_SCENARIOS = {
  // Active holds (note: seeker1 = seeker@example.test is kept FREE for live demo booking!)
  activeHolds: [
    {
      // seeker2 has a paid `reserved` hold ready for Host Check-in Desk scan/entry!
      index: 1,
      seekerKey: 'seeker2',
      spaceIndex: 4, // Workplace Cafe - IT Park (24h)
      unitLabel: 'S1',
      status: 'reserved',
      bookingToken: 'WRQ202600001',
      waitWindowMinutes: 60,
      paymentStatus: 'paid',
    },
    {
      // seeker3 is currently `occupied` (checked-in) ready for Host Check-out/Release!
      index: 2,
      seekerKey: 'seeker3',
      spaceIndex: 4, // Workplace Cafe - IT Park (24h)
      unitLabel: 'S2',
      status: 'occupied',
      bookingToken: 'WRQ202600002',
      waitWindowMinutes: 60,
      paymentStatus: 'paid',
    },
    {
      // seeker4 has an in-flight `pending_payment` hold
      index: 3,
      seekerKey: 'seeker4',
      spaceIndex: 1, // Workplace Cafe - Ramos (24h)
      unitLabel: 'S1',
      status: 'pending_payment',
      bookingToken: null,
      waitWindowMinutes: 30,
      paymentStatus: 'pending',
    },
  ],

  // Non-completed historical reservations (cancelled, take-down cancelled, expired, no_show)
  historicalNonCompleted: [
    {
      index: 4,
      seekerKey: 'seeker5',
      spaceIndex: 48, // Fuente Circle Study Hub (taken_down!)
      unitLabel: 'S1',
      status: 'cancelled',
      cancelledByTakeDown: true,
      bookingToken: 'WRQ202600004',
      waitWindowMinutes: 45,
      daysAgo: 3,
      paymentStatus: 'refunded',
      refundReason: 'Space taken down by Administrator before check-in.',
    },
    {
      index: 5,
      seekerKey: 'seeker5',
      spaceIndex: 5, // The Company Cebu - IT Park
      unitLabel: 'S1',
      status: 'cancelled',
      cancelledByTakeDown: false,
      bookingToken: 'WRQ202600005',
      waitWindowMinutes: 60,
      daysAgo: 6,
      paymentStatus: 'paid', // refundable/paid cancelled record for /admin/payments
    },
    {
      index: 6,
      seekerKey: 'seeker5',
      spaceIndex: 7, // Mindspace Study Hub - CIT-U
      unitLabel: 'S1',
      status: 'no_show',
      cancelledByTakeDown: false,
      bookingToken: 'WRQ202600006',
      waitWindowMinutes: 30,
      daysAgo: 8,
      paymentStatus: 'forfeited',
    },
    {
      index: 7,
      seekerKey: 'seeker5',
      spaceIndex: 10, // Sync Work + Study Hub - Talamban
      unitLabel: 'A1',
      status: 'expired',
      cancelledByTakeDown: false,
      bookingToken: null,
      waitWindowMinutes: 45,
      daysAgo: 10,
      paymentStatus: 'pending',
    },
    {
      index: 8,
      seekerKey: 'seeker1',
      spaceIndex: 14, // Productive Spaces - Banilad
      unitLabel: 'S1',
      status: 'cancelled',
      cancelledByTakeDown: false,
      bookingToken: 'WRQ202600008',
      waitWindowMinutes: 45,
      daysAgo: 5,
      paymentStatus: 'refunded',
      refundReason: 'Duplicate sandbox hold refunded at Seeker request.',
    },
  ],

  // Completed visits with paid payments and reviews (high/mid/low, edited, hidden, removed, reported)
  completedVisitsWithReviews: [
    // High-rated spaces (4.5–5.0)
    {
      index: 10,
      seekerKey: 'seeker1',
      spaceIndex: 1, // Workplace Cafe - Ramos
      unitLabel: 'S3',
      daysAgo: 9,
      review: {
        quietness: 5,
        wifi: 5,
        cleanliness: 5,
        comfort: 5,
        comment:
          'Best 24/7 spot on Ramos. Bottomless coffee kept me alive during finals and the fiber never dropped once.',
        status: 'visible',
      },
    },
    {
      index: 11,
      seekerKey: 'seeker6',
      spaceIndex: 1,
      unitLabel: 'S4',
      daysAgo: 4,
      review: {
        quietness: 4,
        wifi: 5,
        cleanliness: 5,
        comfort: 5,
        comment:
          'Updated after my second visit: they added even more outlets near the back booths.',
        status: 'visible',
        edited: true, // version = 2, edited_at set
      },
    },
    {
      index: 12,
      seekerKey: 'seeker2',
      spaceIndex: 4, // Workplace Cafe - IT Park
      unitLabel: 'S3',
      daysAgo: 7,
      review: {
        quietness: 5,
        wifi: 5,
        cleanliness: 4,
        comfort: 5,
        comment:
          'Super fast check-in with the QR code and plenty of quiet desks even at 11 PM.',
        status: 'visible',
      },
    },
    {
      index: 13,
      seekerKey: 'seeker3',
      spaceIndex: 5, // The Company Cebu - IT Park
      unitLabel: 'D1',
      daysAgo: 6,
      review: {
        quietness: 4,
        wifi: 5,
        cleanliness: 5,
        comfort: 5,
        comment: 'Premium feel, great chairs, and crisp gigabit Wi-Fi for Zoom calls.',
        status: 'visible',
      },
    },
    {
      index: 14,
      seekerKey: 'seeker1',
      spaceIndex: 7, // Mindspace Study Hub - CIT-U
      unitLabel: 'S2',
      daysAgo: 5,
      review: {
        quietness: 5,
        wifi: 5,
        cleanliness: 5,
        comfort: 4,
        comment: 'Right across CIT-U! Super quiet cubicles and student-friendly rates.',
        status: 'visible',
      },
    },
    {
      index: 15,
      seekerKey: 'seeker6',
      spaceIndex: 7,
      unitLabel: 'D1',
      daysAgo: 2,
      review: {
        quietness: 5,
        wifi: 4,
        cleanliness: 5,
        comfort: 5,
        comment: null, // rating-only review
        status: 'visible',
      },
    },
    {
      index: 16,
      seekerKey: 'seeker2',
      spaceIndex: 8, // Espacio Co-Working - Talisay
      unitLabel: 'S1',
      daysAgo: 4,
      review: {
        quietness: 5,
        wifi: 4,
        cleanliness: 5,
        comfort: 5,
        comment:
          'Finally a proper quiet study hub in Talisay so I do not have to commute to downtown.',
        status: 'visible',
      },
    },
    {
      index: 17,
      seekerKey: 'seeker3',
      spaceIndex: 10, // Sync Work + Study Hub - Talamban
      unitLabel: 'A2',
      daysAgo: 3,
      review: {
        quietness: 5,
        wifi: 5,
        cleanliness: 4,
        comfort: 5,
        comment: 'Lifesaver for USC-TC thesis nights. Warm desk lamps and cold AC.',
        status: 'visible',
      },
    },
    {
      index: 18,
      seekerKey: 'seeker1',
      spaceIndex: 11, // From Here Coworking - IT Park
      unitLabel: 'S2',
      daysAgo: 8,
      review: {
        quietness: 4,
        wifi: 5,
        cleanliness: 5,
        comfort: 5,
        comment: 'Love the interiors and phone booths. Worth the premium tier.',
        status: 'visible',
      },
    },
    {
      index: 19,
      seekerKey: 'seeker6',
      spaceIndex: 17, // Cebu City Public Library
      unitLabel: 'T1',
      daysAgo: 11,
      review: {
        quietness: 5,
        wifi: 3,
        cleanliness: 4,
        comfort: 4,
        comment:
          'Free entry and genuinely silent reading hall. Bring mobile data as backup.',
        status: 'visible',
      },
    },
    // Mid-rated spaces (3.5–4.2)
    {
      index: 20,
      seekerKey: 'seeker2',
      spaceIndex: 9, // Nomad's Hub - Lahug
      unitLabel: 'S2',
      daysAgo: 6,
      review: {
        quietness: 4,
        wifi: 4,
        cleanliness: 4,
        comfort: 4,
        comment: 'Solid 24/7 Lahug hub, just gets crowded fast after 7 PM.',
        status: 'visible',
      },
    },
    {
      index: 21,
      seekerKey: 'seeker4',
      spaceIndex: 13, // Desko Study Lounge - P. del Rosario
      unitLabel: 'T2',
      daysAgo: 5,
      review: {
        quietness: 4,
        wifi: 4,
        cleanliness: 4,
        comfort: 3,
        comment:
          'Very convenient from USC Main. Chairs are basic but the AC is freezing.',
        status: 'visible',
      },
    },
    {
      index: 22,
      seekerKey: 'seeker3',
      spaceIndex: 23, // A Space Cebu - Crossroads Banilad
      unitLabel: 'S3',
      daysAgo: 7,
      review: {
        quietness: 3,
        wifi: 4,
        cleanliness: 5,
        comfort: 4,
        comment: 'Great vibe and food nearby, though a bit lively during lunch hours.',
        status: 'visible',
      },
    },
    // Low-rated space (2.5)
    {
      index: 23,
      seekerKey: 'seeker6',
      spaceIndex: 27, // Brainbox Study Center - Labangon
      unitLabel: 'T1',
      daysAgo: 9,
      review: {
        quietness: 3,
        wifi: 2,
        cleanliness: 3,
        comfort: 2,
        comment:
          'Wi-Fi slowed down around 6 PM and only a few extension cords were available.',
        status: 'visible',
      },
    },
    // Moderated / reported reviews (populates /admin/moderation!)
    {
      index: 24,
      seekerKey: 'seeker5',
      spaceIndex: 1, // Workplace Cafe - Ramos — OPEN report (reason: spam)
      unitLabel: 'S5',
      daysAgo: 2,
      review: {
        quietness: 5,
        wifi: 5,
        cleanliness: 5,
        comfort: 5,
        comment:
          'Check out my cheap textbook resale page on social media, DM for discounts!',
        status: 'visible',
        openReport: {
          reporterKey: 'seeker1',
          reason: 'spam',
          note: 'Promotional spam unrelated to studying at the venue.',
        },
      },
    },
    {
      index: 25,
      seekerKey: 'seeker5',
      spaceIndex: 4, // Workplace Cafe - IT Park — OPEN report (reason: not_about_space)
      unitLabel: 'S4',
      daysAgo: 1,
      review: {
        quietness: 2,
        wifi: 2,
        cleanliness: 2,
        comfort: 2,
        comment: 'Traffic along Salinas Drive was terrible today so I am giving 2 stars.',
        status: 'visible',
        openReport: {
          reporterKey: 'seeker6',
          reason: 'not_about_space',
          note: 'Complains about street traffic rather than the space itself.',
        },
      },
    },
    {
      index: 26,
      seekerKey: 'seeker5',
      spaceIndex: 5, // The Company Cebu - IT Park — HIDDEN by admin (closed report: hidden)
      unitLabel: 'S2',
      daysAgo: 12,
      review: {
        quietness: 1,
        wifi: 1,
        cleanliness: 1,
        comfort: 1,
        comment: 'Unverified rant that violated community guidelines.',
        status: 'hidden',
        closedReport: {
          reporterKey: 'seeker3',
          reason: 'offensive',
          note: 'Contains abusive language toward staff.',
          outcome: 'hidden',
          modAction: 'hide',
        },
      },
    },
    {
      index: 27,
      seekerKey: 'seeker5',
      spaceIndex: 11, // From Here Coworking — REMOVED by admin (closed report: removed)
      unitLabel: 'S3',
      daysAgo: 14,
      review: {
        quietness: 1,
        wifi: 1,
        cleanliness: 1,
        comfort: 1,
        comment: 'Repeated spam link posted across multiple venues.',
        status: 'removed',
        closedReport: {
          reporterKey: 'seeker1',
          reason: 'spam',
          note: 'Duplicate spam posting.',
          outcome: 'removed',
          modAction: 'remove',
        },
      },
    },
    {
      index: 28,
      seekerKey: 'seeker4',
      spaceIndex: 20, // 24/7 Study Lounge - Banilad — DISMISSED report (kept visible)
      unitLabel: 'A1',
      daysAgo: 10,
      review: {
        quietness: 4,
        wifi: 4,
        cleanliness: 4,
        comfort: 4,
        comment: 'Good late-night desks; brings a jacket because the AC is strong.',
        status: 'visible',
        closedReport: {
          reporterKey: 'seeker5',
          reason: 'other',
          note: 'Disagreed with the temperature comment.',
          outcome: 'dismissed',
          modAction: 'dismiss',
        },
      },
    },
    // Completed visit WITHOUT a review yet (lets seeker1 write a new review in live demo!)
    {
      index: 29,
      seekerKey: 'seeker1',
      spaceIndex: 10, // Sync Work + Study Hub - Talamban
      unitLabel: 'A3',
      daysAgo: 1,
      review: null,
    },
    ...buildExpandedReviews(),
  ],
}

/**
 * Generates 181 additional realistic Cebu reviews (19 hand-crafted + 181 = 200 total)
 * spread across 31 verified spaces (leaving 7 verified spaces intentionally unreviewed / "New"),
 * authored by 31 active seekers (seeker1..seeker6, seeker9..seeker33) who review multiple spaces.
 */
function buildExpandedReviews() {
  // Exact 181 extra reviews across 31 verified spaces
  const distribution = [
    { spaceIndex: 1, count: 9, tier: 'high' }, // Workplace Cafe - Ramos (12 total)
    { spaceIndex: 2, count: 7, tier: 'high' }, // Workplace Cafe - Banawa
    { spaceIndex: 3, count: 6, tier: 'mid' }, // Workplace Cafe - Mandaue
    { spaceIndex: 4, count: 9, tier: 'high' }, // Workplace Cafe - IT Park (11 total)
    { spaceIndex: 5, count: 8, tier: 'high' }, // The Company Cebu - IT Park (10 total)
    { spaceIndex: 6, count: 6, tier: 'high' }, // The Company Cebu - Mandaue
    { spaceIndex: 7, count: 9, tier: 'high' }, // Mindspace Study Hub - CIT-U (11 total)
    { spaceIndex: 8, count: 7, tier: 'high' }, // Espacio Co-Working - Talisay (8 total)
    { spaceIndex: 9, count: 7, tier: 'mid' }, // Nomad's Hub - Lahug (8 total)
    { spaceIndex: 10, count: 7, tier: 'high' }, // Sync Work + Study Hub - Talamban (8 total)
    { spaceIndex: 11, count: 8, tier: 'high' }, // From Here Coworking - IT Park (10 total)
    { spaceIndex: 12, count: 6, tier: 'high' }, // Enspace Cebu - IT Park
    { spaceIndex: 13, count: 6, tier: 'mid' }, // Desko Study Lounge - P. del Rosario (7 total)
    { spaceIndex: 14, count: 7, tier: 'high' }, // Productive Spaces - Banilad
    { spaceIndex: 15, count: 6, tier: 'high' }, // The Mill Lifestyle & Coworking - Ayala
    { spaceIndex: 16, count: 4, tier: 'low' }, // Study Nook - Urgello
    { spaceIndex: 17, count: 6, tier: 'mid' }, // Cebu City Public Library (7 total)
    { spaceIndex: 18, count: 7, tier: 'high' }, // USC Talamban Learning Commons
    { spaceIndex: 19, count: 5, tier: 'mid' }, // UP Cebu Library Annex
    { spaceIndex: 20, count: 6, tier: 'mid' }, // 24/7 Study Lounge - Banilad (7 total)
    { spaceIndex: 21, count: 5, tier: 'high' }, // KMC Solutions - Skyrise 4B
    { spaceIndex: 22, count: 4, tier: 'high' }, // Regus - AppleOne Equicom Tower
    { spaceIndex: 23, count: 5, tier: 'mid' }, // A Space Cebu - Crossroads Banilad (6 total)
    { spaceIndex: 24, count: 4, tier: 'mid' }, // Workstation 24 - Colon
    { spaceIndex: 25, count: 5, tier: 'high' }, // The Study Hub - N. Bacalso
    { spaceIndex: 26, count: 4, tier: 'high' }, // Focus Pod Cebu - Talamban
    { spaceIndex: 27, count: 3, tier: 'low' }, // Brainbox Study Center - Labangon (4 total)
    { spaceIndex: 28, count: 4, tier: 'high' }, // CoLab Cebu - Mandaue North
    { spaceIndex: 29, count: 4, tier: 'high' }, // Loom Coworking - CDU Reclamation
    { spaceIndex: 33, count: 3, tier: 'low' }, // Sanciangko Desk Club
    { spaceIndex: 38, count: 4, tier: 'high' }, // Cebu IT Park Night Owl Desk
    { spaceIndex: 51, count: 3, tier: 'high' }, // DOTHEWORK.PH - Mandaue
    { spaceIndex: 52, count: 2, tier: 'high' }, // Shift Working Space - Canduman
    { spaceIndex: 53, count: 3, tier: 'high' }, // Go|Social Coworking Space - ADG IT Center
    { spaceIndex: 54, count: 2, tier: 'mid' }, // Desko Work Space & Study Lounge - Mandaue
    { spaceIndex: 55, count: 3, tier: 'high' }, // Sync Work + Study Hub - St. Patrick's Square
    { spaceIndex: 56, count: 3, tier: 'high' }, // KITA Spaces - Capitol Square
    { spaceIndex: 57, count: 2, tier: 'high' }, // Enspace Cebu - Park Centrale IT Park
    { spaceIndex: 58, count: 2, tier: 'high' }, // KMC Solutions - Lexmark Plaza
    { spaceIndex: 59, count: 2, tier: 'high' }, // Regus - Island Central Mactan
    { spaceIndex: 60, count: 2, tier: 'mid' }, // Thinking Cap Coworking & Study Hub - Mactan
  ]

  const unitLabelsByLayout = {
    hybrid: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'D1', 'D2', 'Room A'],
    seat_room: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'Pod 1', 'Pod 2'],
    seat_standing: ['A1', 'A2', 'A3', 'A4', 'W1', 'W2', 'W3'],
    seats_only: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    rooms_only: ['Suite 1', 'Suite 2', 'Suite 3'],
  }

  const spaceByIndex = new Map(RAW_SPACES.map((s) => [s.index, s]))

  // 31 active reviewers (seeker7 stays 0 reviews/visits; seeker8 stays unconfirmed onboarding)
  const reviewerKeys = [
    'seeker1',
    'seeker2',
    'seeker3',
    'seeker4',
    'seeker5',
    'seeker6',
    ...Array.from({ length: 25 }, (_, i) => `seeker${i + 9}`),
  ]

  const highComments = [
    'Super reliable fiber Wi-Fi and cold AC all afternoon. Easy QR check-in at the front desk.',
    'Quiet atmosphere, plenty of outlets, and comfortable chairs for a 5-hour study block.',
    'My go-to spot in Cebu before major exams. Clean restrooms and helpful staff.',
    'Desk lamps are warm and easy on the eyes. Zero lag during my evening online class.',
    'Great lighting and well-spaced desks so you never feel cramped even when busy.',
    'Worth every peso — fast connection, spotless tables, and peaceful focus vibe.',
    'Held a seat on Worq before leaving campus and it was waiting for me right on arrival.',
    'Super accommodating host and crisp AC. Finished my entire capstone chapter here.',
    'Clean, calm, and consistent internet speed even during peak evening hours.',
    'Love the ergonomic seating and dedicated power strip at every workstation.',
    'Best place around the area for deep work and uninterrupted coding sessions.',
    'Stayed past midnight without any issues. Safe location and steady Wi-Fi.',
  ]

  const midComments = [
    'Good value for students. Wi-Fi is steady for browsing and docs, though slightly slower at peak.',
    'Decent desks and cold AC. Gets a bit lively near the entrance around 5 PM.',
    'Solid backup spot when my usual hub is full. Clean enough and friendly staff.',
    'Chairs are fine for 2–3 hours and outlets are easy to reach if you pick a wall seat.',
    'Convenient commute from campus and fair pricing. Bring headphones if you need total silence.',
    'Reliable enough for group review sessions; lighting is bright and comfortable.',
    'Clean tables and quick check-in, though parking can be tight in the evening.',
    'Good everyday study spot. Aircon is strong so bring a light jacket.',
  ]

  const lowComments = [
    'Affordable rates, but Wi-Fi dipped twice during my video call and outlets were limited.',
    'Space was a bit cramped and noisy near the counter; okay for quick reading only.',
    'AC took a while to cool down and a couple of chairs were wobbly.',
    'Fine in a pinch if you just need a desk near campus, but needs better Wi-Fi maintenance.',
  ]

  const ratingProfiles = {
    high: [
      [5, 5, 5, 5],
      [5, 5, 4, 5],
      [4, 5, 5, 5],
      [5, 4, 5, 5],
      [5, 5, 5, 4],
      [4, 5, 5, 4],
    ],
    mid: [
      [4, 4, 4, 4],
      [4, 3, 4, 4],
      [3, 4, 4, 4],
      [4, 4, 5, 3],
      [4, 4, 3, 4],
    ],
    low: [
      [3, 2, 3, 3],
      [2, 2, 3, 2],
      [3, 3, 2, 2],
      [2, 3, 3, 2],
    ],
  }

  const visits = []
  let seq = 30
  let globalReviewNum = 0

  for (const entry of distribution) {
    const space = spaceByIndex.get(entry.spaceIndex)
    const unitPool = unitLabelsByLayout[space.layout]
    const commentPool =
      entry.tier === 'high'
        ? highComments
        : entry.tier === 'mid'
          ? midComments
          : lowComments
    const scorePool = ratingProfiles[entry.tier]

    for (let i = 0; i < entry.count; i++) {
      const idx = seq++
      const rNum = globalReviewNum++
      const reviewerIdx = (entry.spaceIndex * 7 + i * 3 + rNum) % reviewerKeys.length
      const seekerKey = reviewerKeys[reviewerIdx]
      const unitLabel = unitPool[(entry.spaceIndex + i) % unitPool.length]
      const [quietness, wifi, cleanliness, comfort] = scorePool[rNum % scorePool.length]

      // ~18% rating-only (comment: null), ~4% edited (version = 2)
      const isRatingOnly = rNum % 6 === 5
      const isEdited = !isRatingOnly && rNum % 25 === 7
      const comment = isRatingOnly ? null : commentPool[(rNum + i) % commentPool.length]

      // Add 3 extra open reports, 2 hidden, 2 removed, and 3 dismissed across the 181 reviews
      const review = {
        quietness,
        wifi,
        cleanliness,
        comfort,
        comment,
        status: 'visible',
        ...(isEdited ? { edited: true } : {}),
      }

      const reporterKey = reviewerKeys[(reviewerIdx + 5) % reviewerKeys.length]
      if (rNum === 22) {
        review.openReport = {
          reporterKey,
          reason: 'offensive',
          note: 'Contains rude remarks directed at other students.',
        }
      } else if (rNum === 64) {
        review.openReport = {
          reporterKey,
          reason: 'other',
          note: 'Mentions an old address from before the venue renovated.',
        }
      } else if (rNum === 115) {
        review.openReport = {
          reporterKey,
          reason: 'spam',
          note: 'Suspected duplicate promotional post.',
        }
      } else if (rNum === 41 || rNum === 132) {
        review.status = 'hidden'
        review.closedReport = {
          reporterKey,
          reason: 'offensive',
          note: 'Flagged for personal attacks; hidden by Administrator.',
          outcome: 'hidden',
          modAction: 'hide',
        }
      } else if (rNum === 83 || rNum === 158) {
        review.status = 'removed'
        review.closedReport = {
          reporterKey,
          reason: 'spam',
          note: 'Promotional link spam; removed by Administrator.',
          outcome: 'removed',
          modAction: 'remove',
        }
      } else if (rNum === 50 || rNum === 99 || rNum === 144) {
        review.closedReport = {
          reporterKey,
          reason: 'not_about_space',
          note: 'Reported as off-topic, but review accurately describes the venue.',
          outcome: 'dismissed',
          modAction: 'dismiss',
        }
      }

      visits.push({
        index: idx,
        seekerKey,
        spaceIndex: entry.spaceIndex,
        unitLabel,
        daysAgo: 2 + ((rNum * 3 + i) % 45),
        review,
      })
    }
  }

  return visits
}
