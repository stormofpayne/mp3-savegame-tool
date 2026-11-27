// Facts about Max Payne 3 that the saves refer to but do not spell out. Everything here was
// copied from the game's own data (Steam release, update.rpf), so it can be checked again:
//
//   STORY_LEVELS           common/data/levels.xml, story ("sp") levels in the order listed.
//                          title, chapter and chapterName are the texts behind the keys
//                          <title>, CH_<title>_P or CH_<title>, and DESC_<title> in
//                          common/text/american.gxt. checkpoints come from
//                          common/data/levels/<name>/checkpoints.xml (debug entries left out).
//   DIFFICULTIES           CGameLogic::GAMEDIFFICULTY_* in MaxPayne3.exe, in enum order.
//   CLUE_STATS,            every *_EXPLORE_* and SP_STAT_CL_*_GG_* stat defined in
//   GOLDEN_GUN_PART_STATS  common/data/profilestats_mp3.csv. A save sets one to 1 when the
//                          clue or golden gun part is found.

// A save stores its current level as joaat(name), and SP_STORY_PROGRESS_FINISHED as the
// position in this list counting from 1.
export const STORY_LEVELS = [
  { name: 's_booze', title: 'BOOZE AND PILLS', checkpoints: [] },
  { name: 's_intro', title: 'AIRPORT INTRO', checkpoints: [] },
  {
    name: 's_fashion', title: 'ROOFTOP PARTY',
    chapter: 'CHAPTER I', chapterName: 'Something rotten in the air',
    checkpoints: ['Mission Start', 'Penthouse Hallways', 'Rooftop Party MPM', 'Main Lobby', 'Parking Level 2A',
      'Parking Level 2B', 'Parking Level 1', 'Parking Exit'],
  },
  { name: 's_clubride', title: 'NIGHTCLUB INTRO', checkpoints: ['Mission Start'] },
  {
    name: 's_club', title: 'NIGHTCLUB',
    chapter: 'CHAPTER II', chapterName: 'Nothing but the second best',
    checkpoints: ['Mission Start', 'Nightclub MPM', 'VIP Room', 'The Lounge', 'Kitchen', 'Restaurant', 'RS 01 Helipad',
      'RS 02A Giovanna Falls', 'RS 02B Giovanna Hides', 'RS 02C Giovanna Runs', 'RS 03 Letter Run',
      'RS 04 Door Banging', 'Rocket MPM', 'Hotel Rooftop', 'Booze and Pills Part 2'],
  },
  {
    name: 's_stad', title: 'STADIUM',
    chapter: 'CHAPTER III', chapterName: 'Just another day at the office',
    checkpoints: ['Mission Start', 'Pitch and Basement', 'Practice Room', 'Media Room', 'Stairwell', 'Stores',
      'Concession Run', 'Broadcast Booth', 'First Bleachers 1', 'First Bleachers 2', 'Trophy Room',
      'Second Bleachers', 'Sniping Part 1', 'Sniping Part 2', 'Tech Tower', 'Stadium MPM'],
  },
  {
    name: 's_nyc', title: 'NY BAR',
    chapter: 'CHAPTER IV PART I', chapterName: 'Anybody can buy me a drink',
    checkpoints: ['Mission Start', 'Killing Tony', 'Dingy Hoboken Bar', 'Bar Basement', 'Bar Parking Lot', 'Alley Fight'],
  },
  {
    name: 's_nyc2', title: 'NY APARTMENT',
    chapter: 'CHAPTER IV PART II', chapterName: 'Anybody can buy me a drink',
    checkpoints: ['Mission Start', "Max's Apartment", 'Rooftops', 'Rooftops MPM', 'Rooftops 2', 'Abandoned Building',
      'Abandoned Building 2', 'Chop Shop', 'Back Yards'],
  },
  {
    name: 's_marina', title: 'THE DOCKS',
    chapter: 'CHAPTER V PART I', chapterName: 'Alive if not exactly well',
    checkpoints: ['Mission Start', 'Jungle', 'Slipway', 'Slipway Warehouse', 'Container Yard', 'Boathouse',
      'Boathouse MPM', 'Dry Docks Warehouse', 'Dry Dock Slipway', 'Wet Docks 1', 'Wet Docks 2'],
  },
  {
    name: 's_boat', title: 'THE DOCKS RAILSHOOTER',
    chapter: 'CHAPTER V PART II', chapterName: 'Alive if not exactly well',
    checkpoints: ['Mission Start', 'Driving By The Docks', 'Molotov Throwers', 'The Village', 'Truck Chase', 'Mangrove',
      'Under The Pier', 'Boat Chase MPM'],
  },
  {
    name: 's_office', title: 'OFFICE',
    chapter: 'CHAPTER VI PART I', chapterName: 'A dame, a dork, and a drunk',
    checkpoints: ['Mission Start', "Outside Rod's Office", 'Boardroom', 'Cubicles', 'Cubicles 2', 'Atrium',
      'Front Lobby MPM', 'Front Lobby Fight'],
  },
  {
    name: 's_fire', title: 'OFFICE FIRE',
    chapter: 'CHAPTER VI PART II', chapterName: 'A dame, a dork, and a drunk',
    checkpoints: ['Mission Start', 'Fire Atrium', 'Fire Cubicles', 'Fire Boardroom', 'Fire Offices'],
  },
  {
    name: 's_fav0', title: 'FAVELA 1 WALK',
    chapter: 'CHAPTER VII PROLOGUE', chapterName: 'A hangover sent direct from mother nature',
    checkpoints: ['Mission Start', 'Party', 'Favela Sewer', 'Strip Club Alley'],
  },
  {
    name: 's_fav1', title: 'FAVELA 1',
    chapter: 'CHAPTER VII', chapterName: 'A hangover sent direct from mother nature',
    checkpoints: ['Mission Start', 'Strip Club Fight', 'Lower Favela', 'Lower Favela 2', 'Warehouse MPM',
      'Warehouse Fight', 'Middle Favela', 'Bridge', 'Fountain', 'Drug Den', 'Upper Favela', 'Molotov Fight',
      'CS Compound', 'RPG'],
  },
  {
    name: 's_cemet', title: 'CEMETERY',
    chapter: 'CHAPTER VIII', chapterName: "Ain't no reprievement gonna be found",
    checkpoints: ['Mission Start', "Michelle's Grave", 'Bridge Van Showdown', 'Two Stair Hill', 'Tree Garden',
      'Small Rotunda', 'The Large Rotunda', 'The Mausoleum Sniper', 'Grave Digging', 'The Morgue', 'The Chapel'],
  },
  {
    name: 's_fav2', title: 'FAVELA 2',
    chapter: 'CHAPTER IX', chapterName: 'Here I was again, halfway down the world',
    checkpoints: ['Mission Start', 'The Start', 'Deep Into The Favela', 'UFE Raid', 'Old Lady Apt', 'UFE Run',
      'Helicopter MPM', 'Caveirao Intro', 'The Round Up', 'Final Fight', 'Milo Rego MPM'],
  },
  {
    name: 's_busdep', title: 'BUS DEPOT',
    chapter: 'CHAPTER X', chapterName: "It's drive or shoot, sister",
    checkpoints: ['Mission Start', 'Junk Yard', 'Junk Yard Snipers', 'Fuel Depot', 'Garage Paint Room',
      'Garage Repair Room', 'Garage Catwalk', 'Garage Wash Bay', 'Office', 'Office Lobby', 'Railshooter', 'Standoff'],
  },
  {
    name: 's_pana', title: 'PANAMA',
    chapter: 'CHAPTER XI', chapterName: 'Sun tan oil, stale margaritas and greed',
    checkpoints: ['Mission Start', 'Lower Deck', 'Engine Room', 'Main Deck', 'Main Deck 2', 'Second Deck', 'Top Deck',
      'Helipad', 'Operations Building', 'Operations Building 2', 'Panama MPM', 'Visitor Center'],
  },
  {
    name: 's_hotel', title: 'HOTEL',
    chapter: 'CHAPTER XII', chapterName: 'The great American savior of the poor',
    checkpoints: ['Mission Start', 'Basement', '2nd Floor', '2nd Floor - Pit', '3rd Floor - Prison Cells',
      '4th Floor - Rec Facilities', '5th Floor - Construction', '5th Floor - Demolition', '5th Floor - Fight',
      '6th Floor - Battle', 'Roof / Neves Finale', 'Rooftop 2'],
  },
  {
    name: 's_police', title: 'POLICE PRECINCT',
    chapter: 'CHAPTER XIII', chapterName: 'A fat bald dude with a bad temper',
    checkpoints: ['Mission Start', 'Interrogation Room', 'Holding Cells', 'Prisoner Exchange Room',
      'Precinct Parking Lot', 'Upper Parking Lot', 'Gym Locker Room', 'Atrium', 'Second Floor', 'Evidence Room',
      'Stairwell', 'IT Room', 'Forensics Lab', 'Precinct MPM', 'Armory', 'Kill House', 'Firing Range', 'Final Floor',
      'Bachmeyer Boss Fight'],
  },
  {
    name: 's_air', title: 'FINALE',
    chapter: 'CHAPTER XIV', chapterName: 'One card left to play',
    checkpoints: ['Mission Start', 'Baggage Processing Area', 'Deserted Hallways', 'Departures Waiting Area',
      'Tram Concessions', 'Tram Platform', 'Tram Fight - Part I', 'Tram Fight - Part II', 'Finale MPM',
      'Becker Boss Fight', 'Becker MPM', 'Kill Becker', 'Runway 1', 'Runway 2'],
  },
  { name: 's_beach', title: 'BEACH', checkpoints: ['Mission Start'] },
];

// Indexed by the CAMERA_DIFFICULTY setting.
export const DIFFICULTIES = ['Super Easy', 'Easy', 'Medium', 'Hard', 'Hardcore', 'Old School'];

export const CLUE_STATS = [
  'SP_SAIR_EXPLORE_01', 'SP_SBUS_EXPLORE_01', 'SP_SBUS_EXPLORE_02', 'SP_SCEM_EXPLORE_01', 'SP_SCEM_EXPLORE_02',
  'SP_SCEM_EXPLORE_03', 'SP_SCLB_EXPLORE_01', 'SP_SCLB_EXPLORE_02', 'SP_SCLB_EXPLORE_03', 'SP_SCLB_EXPLORE_04',
  'SP_SCLB_EXPLORE_05', 'SP_SCLB_EXPLORE_06', 'SP_SFAS_EXPLORE_01', 'SP_SFAS_EXPLORE_02', 'SP_SFAV0_EXPLORE_01',
  'SP_SFAV0_EXPLORE_08', 'SP_SFAV1_EXPLORE_01', 'SP_SFAV1_EXPLORE_02', 'SP_SFAV1_EXPLORE_03', 'SP_SFAV1_EXPLORE_04',
  'SP_SFAV1_EXPLORE_05', 'SP_SFAV1_EXPLORE_06', 'SP_SFAV1_EXPLORE_07', 'SP_SFAV2_EXPLORE_01', 'SP_SFAV2_EXPLORE_02',
  'SP_SFAV2_EXPLORE_03', 'SP_SHOT_EXPLORE_01', 'SP_SHOT_EXPLORE_02', 'SP_SHOT_EXPLORE_03', 'SP_SHOT_EXPLORE_04',
  'SP_SHOT_EXPLORE_05', 'SP_SHOT_EXPLORE_06', 'SP_SMAR_EXPLORE_01', 'SP_SMAR_EXPLORE_02', 'SP_SMAR_EXPLORE_03',
  'SP_SMAR_EXPLORE_04', 'SP_SMAR_EXPLORE_05', 'SP_SMAR_EXPLORE_06', 'SP_SNYC2_EXPLORE_01', 'SP_SNYC2_EXPLORE_02',
  'SP_SNYC2_EXPLORE_03', 'SP_SOFF_EXPLORE_01', 'SP_SOFF_EXPLORE_06', 'SP_SOFF_EXPLORE_07', 'SP_SOFF_EXPLORE_08',
  'SP_SOFF_EXPLORE_09', 'SP_SPAN_EXPLORE_01', 'SP_SPAN_EXPLORE_02', 'SP_SPAN_EXPLORE_03', 'SP_SPAN_EXPLORE_04',
  'SP_SPAN_EXPLORE_05', 'SP_SPAN_EXPLORE_06', 'SP_SPAN_EXPLORE_07', 'SP_SPAN_EXPLORE_08', 'SP_SPOL_EXPLORE_01',
  'SP_SPOL_EXPLORE_02', 'SP_SPOL_EXPLORE_03', 'SP_SPOL_EXPLORE_04', 'SP_SPOL_EXPLORE_05', 'SP_SPOL_EXPLORE_06',
  'SP_SPOL_EXPLORE_07', 'SP_SSTA_EXPLORE_01', 'SP_SSTA_EXPLORE_02', 'SP_SSTA_EXPLORE_03', 'SP_SSTA_EXPLORE_04',
];

// Three parts per golden gun.
export const GOLDEN_GUN_PART_STATS = [
  'AIR_GG_PD', 'AIR_GG_RG', 'BUS_GG_FN', 'BUS_GG_M4', 'CLB_GG_M3', 'FAS_GG_PT', 'FV1_GG_SA', 'FV1_GG_SP', 'FV2_GG_97',
  'FV2_GG_D5', 'HOT_GG_G3', 'HOT_GG_LA', 'MAR_GG_9M', 'MAR_GG_LM', 'NY1_GG_19', 'NY2_GG_40', 'NY2_GG_M5', 'NYC_GG_6M',
  'NYC_GG_A9', 'OFF_GG_MD', 'PAN_GG_AK', 'PAN_GG_SS', 'POL_GG_G6', 'POL_GG_MP', 'POL_GG_RP', 'STA_GG_M1', 'STA_GG_M8',
].flatMap((gun) => ['01', '02', '03'].map((part) => `SP_STAT_CL_S_${gun}_${part}`));
