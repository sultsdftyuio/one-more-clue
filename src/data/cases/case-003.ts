import type { CaseFile } from "@/lib/game/types";
import { case003World } from "./case-003.world.ts";

/**
 * Case 003: The Last Course.
 *
 * Truth: Ruth Vale, the pastry chef, laced the owner's gold-leaf chocolate
 * plate with peanut oil. Bertrand Carré is deadly allergic and tastes the
 * chocolate course at Table 9 every night. He was selling Maison Lune and
 * closing her section. At the pass, Olu the sommelier saw a smudge on the
 * critic's plate and sent the clean gold-leaf plate to Table 1 instead. The
 * critic, Celeste Hart, who is also allergic, ate the poison meant for
 * Bertrand.
 *
 * What makes it different: four chapters, a victim who wasn't the target,
 * and the most cross-checking of any case.
 *
 * Hand-offs: the critic's plate shows gold leaf (Photographer) → the house
 * rules say only the owner's plate gets gold leaf (Archivist); the pass camera
 * shows the swap; Olu mentions the storeroom → the Tech searches it. The Tech
 * also has a proof of their own in chapters 1 and 3: the kitchen's allergen
 * sheet (against the paramedics' note) and the first-aid book. Searches for
 * things the records don't hold answer with a pointer (`searchNotes`).
 */
export const case003: CaseFile = {
  id: "case-003",
  code: "Case 003",
  title: "The Last Course",
  tagline: "The most feared critic in the country collapses after dessert. Four people touched that dinner.",
  theme: "bistro",
  // Rendered by one-more-clue-videos/omc_cinema/case003_film.py. Hidden clue: half a second of two plates on the pass, one with gold leaf.
  cinematic: {
    video: "/cinematics/case-003.mp4",
    poster: "/cinematics/case-003.jpg",
    wide: { video: "/cinematics/case-003-wide.mp4", poster: "/cinematics/case-003-wide.jpg" },
  },
  deadline: {
    what: "The kitchen is scrubbed clean at midnight",
    start: "10:15 PM",
    end: "12:00 AM",
    lost: "Midnight. The kitchen is scrubbed and the pass is spotless. Whatever was on that plate is gone, and so is your case.",
  },
  // The map of the night, for the Archivist: the two desserts and the peanut oil, and everyone around them, from
  // 9:10 to 11:30. The house rules send the gold-leaf plate to the owner, yet it's the plate on Celeste's table.
  // And Ruth's "no nuts near my section" sits against the oil she signed out of the storeroom.
  nightMap: {
    from: "9:10 PM",
    to: "11:30 PM",
    moment: 3,
    height: 56,
    rooms: [
      { id: "pastry", name: "Pastry", x: 3, y: 4, w: 28, h: 26, note: "Gold leaf" },
      { id: "store", name: "Storeroom", x: 3, y: 32, w: 28, h: 20, note: "Staff canteen stock" },
      { id: "pass", name: "The pass", x: 33, y: 4, w: 20, h: 48, note: "Camera 1" },
      { id: "table9", name: "Table 9", x: 55, y: 4, w: 24, h: 23, note: "The owner" },
      { id: "table1", name: "Table 1", x: 55, y: 29, w: 24, h: 23, note: "The critic" },
      { id: "never", name: "No nuts, ever", x: 81, y: 4, w: 17, h: 48, away: true, note: "Ruth's word" },
    ],
    things: [
      { id: "gold", name: "The gold-leaf plate", icon: "gold-plate" },
      { id: "smudge", name: "The smudged plate", icon: "plate" },
      { id: "oil", name: "The peanut oil", icon: "bottle" },
    ],
    sightings: [
      // The gold-leaf plate: ready on the pass at 9:46, the owner's by the house rules, carried to Table 1 by Jo.
      { evidence: "pass-log", who: "gold", room: "pass", at: "9:46 PM" },
      { evidence: "detail-gold", who: "gold", room: "pass", at: "9:46 PM" },
      { evidence: "house-rules", who: "gold", room: "table9", at: "9:47 PM", until: "11:30 PM", says: true },
      { evidence: "question-olu-swap", who: "gold", room: "table1", at: "9:47 PM", says: true },
      { evidence: "question-jo-plate", who: "gold", room: "table1", at: "9:47 PM" },
      { evidence: "detail-plate-gold", who: "gold", room: "table1", at: "10:05 PM" },
      // The smudged plate: Table 1's ticket on the pass, still waiting at 9:47, wiped and sent to the owner.
      { evidence: "pass-log", who: "smudge", room: "pass", at: "9:46 PM" },
      { evidence: "detail-smudge", who: "smudge", room: "pass", at: "9:46 PM" },
      { evidence: "detail-gone", who: "smudge", room: "pass", at: "9:47 PM" },
      { evidence: "question-olu-swap", who: "smudge", room: "table9", at: "9:48 PM", says: true },
      { evidence: "detail-clean-plate", who: "smudge", room: "table9", at: "10:10 PM" },
      // The peanut oil: out of the storeroom at 9:15 on Ruth's signature, behind the flour in pastry by 11:20.
      { evidence: "question-ruth-nuts", who: "oil", room: "never", at: "9:10 PM", until: "11:30 PM", says: true },
      { evidence: "storeroom-log", who: "oil", room: "store", at: "9:15 PM" },
      { evidence: "detail-bottle", who: "oil", room: "pastry", at: "11:20 PM" },
      // Ruth: the storeroom at quarter past nine, plating the owner's dessert herself.
      { evidence: "question-olu-storeroom", who: "rectangle", room: "store", at: "9:15 PM" },
      { evidence: "question-amelie-gold", who: "rectangle", room: "pastry", at: "9:44 PM", says: true },
      // Olu: at the pass, pointing the runner at the left plate.
      { evidence: "detail-olu-points", who: "circle", room: "pass", at: "9:46 PM" },
      { evidence: "question-olu-swap", who: "circle", room: "pass", at: "9:47 PM", says: true },
      // Amélie: checking plates at the pass, then photographing Table 9 at 10:10.
      { evidence: "question-amelie-who", who: "triangle", room: "pass", at: "9:46 PM", says: true },
      { evidence: "photo-table9", who: "triangle", room: "table9", at: "10:10 PM" },
      // Bertrand: at Table 9 for his tasting, as every night.
      { evidence: "bertrand-calendar", who: "square", room: "table9", at: "9:45 PM", says: true },
      { evidence: "detail-bracelet", who: "square", room: "table9", at: "10:10 PM" },
    ],
  },
  minPlayers: 2,
  maxPlayers: 4,
  story: [
    { kind: "effect", effect: "candles", text: "Course seven." },
    { kind: "title", text: "Maison Lune", sub: "Course seven · 9:52 PM" },
    { kind: "narration", text: "Tonight the most feared critic in the country, Celeste Hart, ate the seven-course tasting menu." },
    { kind: "message", from: "Celeste Hart (draft review)", time: "9:50 PM", text: "Course seven: chocolate, salt and smoke. Finally, a reason to—" },
    { kind: "narration", text: "Two minutes later she couldn't breathe. A severe allergic reaction. She's in hospital, and she'll recover." },
    { kind: "line", who: "triangle", text: "There isn't a single nut in my kitchen. There CAN'T be.", shocked: true },
    { kind: "narration", text: "Four people touched that dinner. One of them knew exactly what they were doing." },
  ],
  briefing:
    "At 9:52 PM the food critic Celeste Hart collapsed at Table 1 of Maison Lune, minutes after the seventh course, a chocolate dessert. Paramedics say it was a severe allergic reaction. The kitchen swears it's nut-free. Four people handled that dinner. Find out what she ate, who it was really meant for, and who did it.",
  suspects: [
    { id: "triangle", art: "triangle", name: "Amélie Duret", role: "Head chef", look: "c003-amelie", blurb: "A perfectionist. Tonight's review could make or break her." },
    { id: "square", art: "square", name: "Bertrand Carré", role: "Owner", look: "c003-bertrand", blurb: "Owns Maison Lune. Tastes the chocolate course every night." },
    { id: "circle", art: "circle", name: "Olu Bello", role: "Sommelier", look: "c003-olu", blurb: "Wine, charm and a habit of tidying other people's work." },
    { id: "rectangle", art: "rectangle", name: "Ruth Vale", role: "Pastry chef", look: "c003-ruth", blurb: "Twelve years of desserts. Every chocolate course is hers." },
  ],
  roles: [
    { id: "tech", core: true, ability: "search", name: "Tech", blurb: "You're in the restaurant's systems: bookings, kitchen tickets, the storeroom, emails. Type a name or thing to pull its records. Tap words in any evidence to search them. Locked files need a password from a teammate." },
    { id: "interviewer", core: true, ability: "interview", name: "Interviewer", blurb: "You run the interrogation room. Ask questions, then show suspects something from the board to crack their story. Questions take time; leads are free." },
    { id: "photographer", core: true, ability: "inspect", name: "Photographer", blurb: "You have the camera. Zoom into any photo or camera still and shoot what looks off. Only you can, even on photos others pin." },
    { id: "archivist", core: true, ability: "crosscheck", name: "Archivist", blurb: "You keep the wall. Tie two pieces with red string: if they can't both be true, you've caught a lie. Arrange the wall, and present proof when the team is ready." },
    { id: "lookout", core: false, ability: "none", name: "Lookout", blurb: "You were front of house tonight. Diners notice things." },
    { id: "profiler", core: false, ability: "none", name: "Profiler", blurb: "You know this kitchen, and the people in it." },
  ],
  chapters: [
    {
      title: "Course seven",
      intro: "The kitchen swears it's nut-free. Find out what actually made Celeste collapse.",
      story: [],
      checkpoint: {
        question: "The kitchen swears the chocolate course was nut-free. What proves something got through?",
        proves: ["paramedic-note", "insight-nutfree", "insight-allergens"],
        reveal: "The paramedics found peanut, within minutes of course seven. The wine was barely touched. The 'nut-free' kitchen wasn't.",
        replay: {
          moments: [
            { at: "9:44 PM", evidence: "ticket-log", quote: "9:44 PM · Table 1 · course 7 fired · pastry" },
            { at: "9:52 PM", evidence: "paramedic-note", quote: "Trigger: PEANUT." },
            { at: "10:05 PM", evidence: "detail-wine" },
            { at: "10:05 PM", evidence: "detail-menu" },
          ],
          say: "Peanut, in a nut-free kitchen.",
        },
      },
      hints: [
        "The paramedics wrote down exactly what she reacted to.",
        "The Archivist can hold the paramedics' note up against what the chef says about her kitchen.",
        "The Tech can pull the kitchen's allergen sheet. What does it say is in course seven?",
      ],
    },
    {
      title: "The pass",
      intro: "Course seven left the kitchen as two plates, a minute apart. Find out which one Celeste ate.",
      story: [
        { kind: "narration", text: "Peanut, in a nut-free kitchen. And course seven left the pass as two plates, a minute apart." },
        { kind: "line", who: "circle", text: "I keep that pass immaculate. Im-mac-u-late. Check the camera if you like." },
      ],
      checkpoint: {
        question: "Whose plate did Celeste actually eat? Show what proves it.",
        proves: ["detail-gone", "question-jo-plate", "question-olu-swap", "insight-gold"],
        reveal: "Olu sent the clean gold-leaf plate, the owner's, to Table 1, and wiped the smudged one for Bertrand. Celeste ate the owner's dessert.",
        replay: {
          moments: [
            { at: "9:46 PM", evidence: "pass-log", quote: "9:46 PM · Course 7 · TABLE 9 (owner) · ready · gold leaf" },
            { at: "9:46 PM", evidence: "detail-gold" },
            { at: "9:46 PM", evidence: "detail-smudge" },
            { at: "9:46 PM", evidence: "detail-olu-points" },
            { at: "9:47 PM", evidence: "question-jo-plate", quote: "The one with the little gold leaf." },
            { at: "10:05 PM", evidence: "detail-plate-gold" },
          ],
          say: "Celeste ate the owner's dessert.",
        },
      },
      hints: [
        "Look for gold leaf. Who is it meant for?",
        "The pass camera shows both plates. Ask the person who decided which went where.",
      ],
    },
    {
      title: "The target",
      intro: "Celeste ate a plate that was never meant for her. So who was it meant for?",
      story: [
        { kind: "narration", text: "The critic ate a plate that was never meant for her. So whose plate was it?" },
        { kind: "line", who: "square", text: "I don't see why I'm being kept here. I have a restaurant to run. And a buyer to meet." },
      ],
      checkpoint: {
        question: "Who was the peanut really meant for? Show what proves it.",
        proves: ["detail-bracelet", "staff-medical", "question-bertrand-allergy", "insight-target", "first-aid"],
        reveal: "The poisoned plate was the owner's gold-leaf plate, and Bertrand is deadly allergic to peanuts. Celeste was an accident.",
        replay: {
          moments: [
            { at: "9:46 PM", evidence: "detail-gold" },
            { at: "10:10 PM", evidence: "detail-bracelet" },
          ],
          say: "The peanut was meant for the owner.",
        },
      },
      hints: [
        "Someone at this restaurant shares the critic's allergy.",
        "Ask the owner about allergies, or look closely at his wrist.",
        "The restaurant keeps a first-aid book. The Tech can search it.",
      ],
    },
    {
      title: "Sweet revenge",
      intro: "Someone tried to kill the owner with his own dessert. Find the peanut, and find out why.",
      story: [
        { kind: "line", who: "square", text: "Someone tried to poison ME? In my own restaurant?", shocked: true },
        { kind: "effect", effect: "flash", text: "The police photographer is in the kitchen." },
        { kind: "narration", text: "Only one section of the kitchen makes the gold-leaf plate. Find the peanut, and find out why." },
      ],
      hints: [
        "Ask who went to the storeroom tonight, then have the Tech look.",
        "Look closely at the pastry station photo.",
        "Bertrand has been emailing someone about the restaurant's future.",
      ],
    },
  ],
  searchNotes: [
    { terms: ["ruth", "vale", "pastry", "pastrychef"], text: "R. Vale: twelve years of rotas and nothing else. What would she have signed for?" },
    { terms: ["olu", "bello", "sommelier", "wine"], text: "O. Bello: wine orders only. One glass of Pinot to Table 1 tonight." },
    { terms: ["amelie", "duret", "chef", "headchef"], text: "A. Duret signs off every course. Her allergen sheet says what's in each one." },
    { terms: ["bertrand", "carre", "owner"], text: "Nothing logged for B. Carré yet tonight." },
    { terms: ["peanut", "peanuts", "nut", "nuts"], text: "Nothing with nuts goes out to service. The allergen sheet swears it." },
    { terms: ["storeroom", "stock", "oil", "peanutoil"], text: "The storeroom sheet is long. What went missing? Find that first." },
    { terms: ["gastro", "gastrogroup", "sale", "buyer"], text: "Bertrand's sent mail stays locked until the police arrive." },
    { terms: ["camera", "cameras", "cctv", "footage"], text: "The only camera in the building watches the kitchen pass." },
  ],
  interrogation: {
    suspect: "rectangle",
    strikes: 3,
    opening: "Twelve years in that kitchen, and this is what I get? Fine. Quickly, I have a mousse setting.",
    claims: [
      { id: "twelve", text: "I've run the pastry section here for twelve years." },
      {
        id: "butter",
        text: "I went to the storeroom for butter. That's all.",
        lie: { breaks: ["storeroom-log", "insight-oil", "crack-ruth-oil"], crack: "Peanut oil, butter. They're both fats." },
      },
      {
        id: "nuts",
        text: "No nut has ever been near my section. I would never take that risk.",
        lie: { breaks: ["detail-bottle", "insight-oil", "crack-ruth-oil"], crack: "Anyone could hide a bottle behind my flour." },
      },
      {
        id: "plate",
        text: "Anyone in that kitchen could have touched the owner's plate.",
        lie: { breaks: ["question-amelie-gold", "detail-leaf", "house-rules"], crack: "Yes, the leaf is mine. The plate is mine. That isn't a crime." },
      },
      { id: "critic", text: "I never meant any harm to Celeste Hart." },
      {
        id: "allergy",
        text: "I had no idea Bertrand was allergic to anything.",
        lie: { breaks: ["staff-medical", "question-bertrand-allergy", "detail-bracelet"], crack: "Fine. Everybody knows. It's on his wrist." },
      },
      {
        id: "sale",
        text: "What sale? I make desserts. I don't read his emails.",
        lie: { breaks: ["detail-note", "ruth-letter", "sale-email", "crack-ruth-email"], crack: "Twelve years, and he told me with a form letter." },
      },
    ],
    walkout: "My mousse is splitting. We're finished here.",
  },
  evidence: [
    // ----- Chapter 1: course seven --------------------------------------------
    {
      id: "paramedic-note",
      role: "archivist",
      chapter: 1,
      access: { kind: "desk" },
      title: "Paramedics' note",
      body: {
        type: "document",
        text: "Patient: Celeste Hart.\nSevere allergic reaction (anaphylaxis). Trigger: PEANUT.\nOnset about five minutes after eating. Adrenaline given. Stable.",
      },
    },
    {
      id: "ticket-log",
      role: "tech",
      chapter: 1,
      access: { kind: "desk" },
      title: "Kitchen ticket screen",
      body: {
        type: "log",
        source: "Maison Lune · kitchen tickets",
        rows: [
          { time: "7:02 PM", text: "Table 1 · CRITIC · ⚠ NUT ALLERGY (severe)" },
          { time: "9:44 PM", text: "Table 1 · course 7 fired · pastry" },
          { time: "9:44 PM", text: "Table 9 · OWNER · course 7 fired · pastry" },
        ],
      },
    },
    {
      id: "statement-amelie",
      role: "interviewer",
      chapter: 1,
      access: { kind: "desk" },
      title: "Chef Amélie's statement",
      body: {
        type: "statement",
        speaker: "Amélie Duret",
        text: "This kitchen is nut-free. Completely. I banned them five years ago. Every plate passes my eyes. There is no way a peanut came out of my kitchen.",
      },
    },
    {
      id: "photo-table1",
      role: "photographer",
      chapter: 1,
      access: { kind: "desk" },
      title: "Table 1, after",
      body: {
        type: "scene",
        caption: "Taken by the paramedics · 10:05 PM · Table 1",
        look: "cafe",
        // Painted by one-more-clue-videos/omc_cinema/case003_photos.py, which keeps the same tap areas.
        image: "/evidence/case003-table1.webp",
        items: [
          { kind: "area", x: 10, y: 48, w: 42, h: 28, hotspot: "plate" },
          { kind: "area", x: 57, y: 40, w: 13, h: 30, hotspot: "wine" },
          { kind: "area", x: 73, y: 48, w: 19, h: 26, hotspot: "card" },
        ],
      },
    },
    {
      id: "detail-plate-gold",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-table1", hotspot: "plate" },
      title: "Celeste's dessert",
      body: { type: "finding", text: "A half-eaten chocolate dome, a flake of gold leaf on top." },
    },
    {
      id: "detail-wine",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-table1", hotspot: "wine" },
      title: "The wine glass",
      body: { type: "finding", text: "Her glass of Pinot, still almost full." },
    },
    {
      id: "detail-menu",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-table1", hotspot: "card" },
      title: "The menu card",
      body: { type: "finding", text: "The menu card: VII, Midnight chocolate, 'nut-free, as ever'." },
    },
    {
      id: "booking",
      role: "tech",
      chapter: 1,
      access: { kind: "search", terms: ["celeste", "hart", "critic", "booking", "table1"] },
      title: "Booking: Celeste Hart",
      body: {
        type: "log",
        source: "Reservations · Table 1",
        rows: [
          { time: "8:00 PM", text: "Celeste Hart · party of one · tasting menu" },
          { time: "", text: "Note: SEVERE PEANUT ALLERGY · carries EpiPen" },
        ],
      },
    },
    {
      id: "allergen-sheet",
      role: "tech",
      chapter: 1,
      access: { kind: "search", terms: ["allergen", "allergens", "allergensheet", "allergy", "allergies", "course7", "coursevii", "dessert", "chocolate"] },
      title: "Allergen sheet",
      body: {
        type: "document",
        text: "Allergen sheet · tonight's tasting menu.\nCourse 7, Midnight chocolate: milk, egg, gluten.\nNuts: NONE. Service kitchen nut-free.\nSigned off: A. Duret",
      },
    },
    {
      id: "insight-allergens",
      role: "archivist",
      chapter: 1,
      access: { kind: "crosscheck", pair: ["allergen-sheet", "paramedic-note"], quotes: ["Nuts: NONE.", "Trigger: PEANUT."] },
      title: "Not on the sheet",
      body: { type: "finding", text: "Allergen sheet: no nuts in course seven. Paramedics: peanut." },
    },
    {
      id: "question-olu-wine",
      role: "interviewer",
      chapter: 1,
      access: { kind: "interview", suspect: "Olu Bello", question: "What did the critic drink?" },
      title: "Olu: the wine",
      body: { type: "statement", speaker: "Olu Bello", text: "One glass of Pinot. She barely touched it. It wasn't the wine, I promise you that." },
    },
    {
      id: "question-amelie-who",
      role: "interviewer",
      chapter: 1,
      after: ["detail-menu"],
      access: { kind: "interview", suspect: "Amélie Duret", question: "Who made course seven?" },
      title: "Amélie: who made it",
      body: { type: "statement", speaker: "Amélie Duret", text: "Pastry. Ruth makes every chocolate course, start to finish. I only check the plates at the pass." },
    },
    {
      id: "insight-nutfree",
      role: "archivist",
      chapter: 1,
      access: { kind: "crosscheck", pair: ["detail-menu", "paramedic-note"], quotes: [null, "Trigger: PEANUT."] },
      title: "Not so nut-free",
      body: { type: "finding", text: "Menu: nut-free, as ever. Paramedics: peanut." },
    },
    {
      id: "crack-amelie-outside",
      role: "interviewer",
      chapter: 1,
      access: { kind: "press", suspect: "Amélie Duret", against: "statement-amelie", breaks: ["paramedic-note", "insight-nutfree", "insight-allergens"] },
      title: "Amélie: from outside",
      body: { type: "statement", speaker: "Amélie Duret", text: "Then it didn't come from my kitchen. It came in from outside, or somebody brought it in on purpose." },
    },
    {
      id: "kitchen-notes",
      role: "profiler",
      chapter: 1,
      access: { kind: "desk" },
      title: "Notes on the kitchen",
      body: {
        type: "document",
        text: "Amélie: a perfectionist, terrified of tonight's review.\nBertrand: owner. Talks about 'exciting news' a lot lately.\nOlu: can't leave a plate alone.\nRuth: twelve years here. Bertrand calls her desserts 'his'.",
      },
    },

    // ----- Chapter 2: the pass ------------------------------------------------
    {
      id: "pass-camera",
      role: "photographer",
      chapter: 2,
      access: { kind: "desk" },
      title: "Pass camera",
      body: {
        type: "footage",
        caption: "Kitchen pass · camera 1 · scrub through it",
        look: "cctv",
        // Painted by one-more-clue-videos/omc_cinema/case003_photos.py, which keeps the same tap areas.
        frames: [
          {
            time: "21:46:20",
            image: "/evidence/case003-pass-1.webp",
            items: [
              { kind: "area", x: 13, y: 27, w: 24, h: 44, hotspot: "gold" },
              { kind: "area", x: 53, y: 27, w: 24, h: 44, hotspot: "smudge" },
            ],
          },
          {
            time: "21:46:48",
            image: "/evidence/case003-pass-2.webp",
            items: [{ kind: "area", x: 34, y: 26, w: 56, h: 28, hotspot: "olu" }],
          },
          {
            time: "21:47:05",
            image: "/evidence/case003-pass-3.webp",
            items: [{ kind: "area", x: 13, y: 54, w: 24, h: 18, hotspot: "gone" }],
          },
        ],
      },
    },
    {
      id: "detail-gold",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "pass-camera", hotspot: "gold" },
      title: "The left plate",
      body: { type: "finding", text: "The left plate: a gold leaf, and the ticket TABLE 9 · OWNER." },
    },
    {
      id: "detail-smudge",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "pass-camera", hotspot: "smudge" },
      title: "The right plate",
      body: { type: "finding", text: "The right plate: ticket TABLE 1, a smudge on the rim, no gold leaf." },
    },
    {
      id: "detail-olu-points",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "pass-camera", hotspot: "olu" },
      title: "Olu at the pass",
      body: { type: "finding", text: "Olu, pointing at the left plate." },
    },
    {
      id: "detail-gone",
      role: "photographer",
      chapter: 2,
      after: ["pass-log"],
      access: { kind: "inspect", scene: "pass-camera", hotspot: "gone" },
      title: "21:47:05",
      body: { type: "finding", text: "21:47:05: the gold-leaf plate gone, the smudged one still waiting." },
    },
    {
      id: "house-rules",
      role: "archivist",
      chapter: 2,
      access: { kind: "desk" },
      title: "House rules",
      body: {
        type: "document",
        text: "The owner tastes every chocolate course at Table 9.\nHis plate carries a gold leaf, so nobody mixes it up.\nGold leaf is kept and placed by the pastry section only.",
      },
    },
    {
      id: "pass-log",
      role: "tech",
      chapter: 2,
      access: { kind: "search", terms: ["pass", "runner", "table9", "plates", "jo"] },
      title: "Pass log",
      body: {
        type: "log",
        source: "Kitchen pass · plate log",
        rows: [
          { time: "9:46 PM", text: "Course 7 · TABLE 9 (owner) · ready · gold leaf" },
          { time: "9:46 PM", text: "Course 7 · TABLE 1 · ready" },
          { time: "9:47 PM", text: "Both collected · runner: Jo" },
        ],
      },
    },
    {
      id: "question-olu-swap",
      role: "interviewer",
      chapter: 2,
      access: { kind: "interview", suspect: "Olu Bello", question: "Did you touch the plates at the pass?" },
      title: "Olu: the plates",
      body: {
        type: "statement",
        speaker: "Olu Bello",
        text: "Yes. Table 1's plate had a smudge. You don't send a smudge to Celeste Hart. I sent her the clean one and wiped the other for Bertrand. He never looks.",
      },
    },
    {
      id: "question-jo-plate",
      role: "interviewer",
      chapter: 2,
      after: ["pass-log"],
      access: { kind: "interview", suspect: "Jo (runner)", question: "Which plate did you take to Table 1?" },
      title: "Jo: which plate",
      body: { type: "statement", speaker: "Jo (runner)", text: "The left one. Olu said so. The one with the little gold leaf." },
    },
    {
      id: "insight-gold",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["detail-plate-gold", "house-rules"], quotes: [null, "His plate carries a gold leaf, so nobody mixes it up."] },
      title: "The wrong plate",
      body: { type: "finding", text: "Celeste's dessert: gold leaf. House rules: the gold leaf marks the owner's plate." },
    },
    {
      id: "diner-message",
      role: "lookout",
      chapter: 2,
      access: { kind: "desk" },
      title: "A diner at Table 4",
      body: {
        type: "chat",
        title: "Feedback form",
        messages: [{ from: "Table 4", time: "10:30 PM", text: "Saw the sommelier fussing with two desserts at the pass right before the drama. Just saying." }],
      },
    },

    // ----- Chapter 3: the target ----------------------------------------------
    {
      id: "staff-medical",
      role: "archivist",
      chapter: 3,
      access: { kind: "desk" },
      title: "Staff medical sheet",
      body: {
        type: "document",
        text: "Kept in the office for emergencies.\nB. Carré (owner): SEVERE PEANUT ALLERGY. Carries an EpiPen, with a spare in the top desk drawer.\nNo other staff allergies recorded.",
      },
    },
    {
      id: "photo-table9",
      role: "photographer",
      chapter: 3,
      access: { kind: "desk" },
      title: "Table 9",
      body: {
        type: "scene",
        caption: "Taken by Amélie · 10:10 PM · Table 9",
        look: "cafe",
        // Painted by one-more-clue-videos/omc_cinema/case003_photos.py, which keeps the same tap areas.
        image: "/evidence/case003-table9.webp",
        items: [
          { kind: "area", x: 57, y: 56, w: 16, h: 12, hotspot: "bracelet" },
          { kind: "area", x: 9, y: 65, w: 33, h: 18, hotspot: "plate" },
        ],
      },
    },
    {
      id: "detail-bracelet",
      role: "photographer",
      chapter: 3,
      access: { kind: "inspect", scene: "photo-table9", hotspot: "bracelet" },
      title: "Bertrand's wrist",
      body: { type: "finding", text: "Bertrand's medical bracelet: PEANUT ALLERGY, CARRIES EPIPEN." },
    },
    {
      id: "detail-clean-plate",
      role: "photographer",
      chapter: 3,
      after: ["bertrand-calendar"],
      access: { kind: "inspect", scene: "photo-table9", hotspot: "plate" },
      title: "Bertrand's plate",
      body: { type: "finding", text: "Bertrand's plate, scraped clean." },
    },
    {
      id: "bertrand-calendar",
      role: "tech",
      chapter: 3,
      access: { kind: "search", terms: ["bertrand", "carre", "owner", "calendar"] },
      title: "Bertrand's calendar",
      body: {
        type: "log",
        source: "Calendar · B. Carré",
        rows: [
          { time: "Every night", text: "9:45 PM · Taste course 7 at Table 9" },
          { time: "Monday", text: "Sign the sale · Gastro Group" },
        ],
      },
    },
    {
      id: "first-aid",
      role: "tech",
      chapter: 3,
      access: { kind: "search", terms: ["firstaid", "firstaidbook", "firstaidlog", "epipen", "adrenaline", "incident", "incidents", "satay"] },
      title: "The first-aid book",
      body: {
        type: "log",
        source: "Maison Lune · first-aid book",
        rows: [
          { time: "3 March", text: "B. Carré · reaction to a satay canapé at a supplier tasting" },
          { time: "", text: "EpiPen used · ambulance called · PEANUT, severe" },
        ],
      },
    },
    {
      id: "question-bertrand-allergy",
      role: "interviewer",
      chapter: 3,
      access: { kind: "interview", suspect: "Bertrand Carré", question: "Do you have any allergies?" },
      title: "Bertrand: allergies",
      body: { type: "statement", speaker: "Bertrand Carré", text: "Peanuts. Deadly. Everyone here knows. Why do you ask?" },
    },
    {
      id: "question-amelie-gold",
      role: "interviewer",
      chapter: 3,
      after: ["insight-gold"],
      access: { kind: "interview", suspect: "Amélie Duret", question: "Who places the gold leaf?" },
      title: "Amélie: the gold leaf",
      body: { type: "statement", speaker: "Amélie Duret", text: "Ruth. Only Ruth. She plates the owner's dessert herself, every night." },
    },
    {
      id: "question-bertrand-buyer",
      role: "interviewer",
      chapter: 3,
      access: { kind: "interview", suspect: "Bertrand Carré", question: "Who's the buyer you're meeting?" },
      title: "Bertrand: the buyer",
      body: { type: "statement", speaker: "Bertrand Carré", text: "Suppliers. Wine people. Terribly dull, I promise you." },
    },
    {
      id: "crack-bertrand-sale",
      role: "interviewer",
      chapter: 3,
      access: { kind: "press", suspect: "Bertrand Carré", against: "question-bertrand-buyer", breaks: ["bertrand-calendar"] },
      title: "Bertrand: the sale",
      body: { type: "statement", speaker: "Bertrand Carré", text: "Gastro Group. I'm selling Maison Lune on Monday. Nobody here knows yet, and I'd like to keep it that way." },
    },
    {
      id: "insight-target",
      role: "archivist",
      chapter: 3,
      access: { kind: "crosscheck", pair: ["insight-gold", "detail-bracelet"], quotes: ["House rules: the gold leaf marks the owner's plate.", null] },
      title: "Meant for the owner",
      body: { type: "finding", text: "The poisoned plate: the owner's. The owner: deadly allergic to peanuts." },
    },

    // ----- Chapter 4: sweet revenge -------------------------------------------
    {
      id: "photo-pastry",
      role: "photographer",
      chapter: 4,
      access: { kind: "desk" },
      title: "The pastry station",
      body: {
        type: "scene",
        caption: "Taken by the police · 11:20 PM · pastry station",
        look: "kitchen",
        // Painted by one-more-clue-videos/omc_cinema/case003_photos.py, which keeps the same tap areas.
        image: "/evidence/case003-pastry.webp",
        items: [
          { kind: "area", x: 29, y: 29, w: 7, h: 25, hotspot: "bottle" },
          { kind: "area", x: 37, y: 58, w: 24, h: 14, hotspot: "leaf" },
          { kind: "area", x: 67, y: 69, w: 15, h: 9, hotspot: "note" },
        ],
      },
    },
    {
      id: "detail-bottle",
      role: "photographer",
      chapter: 4,
      access: { kind: "inspect", scene: "photo-pastry", hotspot: "bottle" },
      title: "Behind the flour",
      body: { type: "finding", text: "Behind the flour bins: a bottle of peanut oil, a quarter gone." },
    },
    {
      id: "detail-leaf",
      role: "photographer",
      chapter: 4,
      access: { kind: "inspect", scene: "photo-pastry", hotspot: "leaf" },
      title: "Gold leaf",
      body: { type: "finding", text: "Booklets of 24K gold leaf." },
    },
    {
      id: "detail-note",
      role: "photographer",
      chapter: 4,
      access: { kind: "inspect", scene: "photo-pastry", hotspot: "note" },
      title: "Under the scale",
      body: { type: "finding", text: "A printed email, folded small: 'After the sale, pastry goes.'" },
    },
    {
      id: "storeroom-log",
      role: "tech",
      chapter: 4,
      after: ["detail-bottle"],
      access: { kind: "search", terms: ["storeroom", "stock", "peanutoil", "oil", "peanut"] },
      title: "Storeroom log",
      body: {
        type: "log",
        source: "Storeroom · sign-out sheet",
        rows: [
          { time: "9:15 PM", text: "Peanut oil, 250 ml · out · signed R. Vale" },
          { time: "", text: "Reason given: 'staff snacks'" },
          { time: "", text: "(Kept for the staff canteen, never for service)" },
        ],
      },
    },
    {
      id: "sale-email",
      role: "tech",
      chapter: 4,
      access: { kind: "search", terms: ["gastro", "gastrogroup", "sale", "buyer"] },
      // Locked: the house rules say where the owner tastes every chocolate course.
      lock: { hint: "Bertrand's mail. Password hint: where I taste dessert every night.", answers: ["Table 9", "Table nine"] },
      title: "Email to Gastro Group",
      body: {
        type: "chat",
        title: "Sent · B. Carré → Gastro Group",
        messages: [
          { from: "Bertrand", time: "Tuesday", text: "After the sale, pastry goes. Keep Ruth's chocolate dome on the menu, we'll buy it in. Cheaper." },
        ],
      },
    },
    {
      id: "ruth-letter",
      role: "archivist",
      chapter: 4,
      access: { kind: "desk" },
      title: "A letter to Ruth",
      body: { type: "document", text: "To R. Vale, Pastry Chef.\nNotice: your position ends 31 March, following the change of ownership.\nB. Carré" },
    },
    {
      id: "question-ruth-nuts",
      role: "interviewer",
      chapter: 4,
      access: { kind: "interview", suspect: "Ruth Vale", question: "Is there anything with nuts in your section?" },
      title: "Ruth: nuts",
      body: { type: "statement", speaker: "Ruth Vale", text: "Never. This kitchen is nut-free. I would never take that risk." },
    },
    {
      id: "question-ruth-sale",
      role: "interviewer",
      chapter: 4,
      after: ["sale-email"],
      access: { kind: "interview", suspect: "Ruth Vale", question: "Did you know about the sale?" },
      title: "Ruth: the sale",
      body: { type: "statement", speaker: "Ruth Vale", text: "What sale? I make desserts. I don't read his emails." },
    },
    {
      id: "question-olu-storeroom",
      role: "interviewer",
      chapter: 4,
      after: ["storeroom-log"],
      access: { kind: "interview", suspect: "Olu Bello", question: "Did anyone go to the storeroom tonight?" },
      title: "Olu: the storeroom",
      body: { type: "statement", speaker: "Olu Bello", text: "Ruth, around quarter past nine. Said she was out of butter. Odd, mid-service." },
    },
    {
      id: "crack-ruth-oil",
      role: "interviewer",
      chapter: 4,
      access: { kind: "press", suspect: "Ruth Vale", against: "question-ruth-nuts", breaks: ["storeroom-log", "detail-bottle", "insight-oil", "question-olu-storeroom"] },
      title: "Ruth: the oil",
      body: { type: "statement", speaker: "Ruth Vale", text: "The oil is for the staff stir-fry. Ask anyone. It never goes near service." },
    },
    {
      id: "crack-ruth-email",
      role: "interviewer",
      chapter: 4,
      access: { kind: "press", suspect: "Ruth Vale", against: "question-ruth-sale", breaks: ["detail-note", "sale-email"] },
      title: "Ruth: the email",
      body: { type: "statement", speaker: "Ruth Vale", text: "Fine. I read it. Everyone reads everything in a kitchen. It doesn't mean I did anything." },
    },
    {
      id: "insight-oil",
      role: "archivist",
      chapter: 4,
      access: { kind: "crosscheck", pair: ["question-ruth-nuts", "storeroom-log"], quotes: ["I would never take that risk.", "9:15 PM · Peanut oil, 250 ml · out · signed R. Vale"] },
      title: "Nut-free, apart from the oil",
      body: { type: "finding", text: "Ruth: no nuts near her section, ever. Storeroom: peanut oil signed out by her at 9:15." },
    },
  ],
  solution: {
    culprit: "rectangle",
    motives: [
      { id: "revenge", label: "He was selling the place and closing her section" },
      { id: "review", label: "To ruin the review, and the head chef with it" },
      { id: "critic", label: "An old grudge against the critic, Celeste Hart" },
      { id: "accident", label: "An accident with the oil kept for staff snacks" },
    ],
    motive: "revenge",
    keyEvidence: [
      "storeroom-log",
      "insight-oil",
      "detail-bottle",
      "detail-note",
      "sale-email",
      "ruth-letter",
      "insight-target",
      "staff-medical",
      "detail-bracelet",
      "question-amelie-gold",
      "detail-leaf",
      "house-rules",
      "insight-gold",
      "question-olu-storeroom",
      "detail-gone",
    ],
    explanation:
      "Ruth laced the owner's gold-leaf dessert with peanut oil she'd signed out at 9:15. Bertrand, deadly allergic, tastes it every night, and he was selling Maison Lune and closing her section. At the pass Olu swapped the plates over a smudge, so the critic, also allergic, ate the owner's plate. Bertrand ate hers and was fine.",
    timeline: [
      { time: "Tuesday", text: "Bertrand emails the buyer: pastry goes after the sale." },
      { time: "8:00 PM", text: "Celeste Hart sits at Table 1. Her booking flags a severe peanut allergy." },
      { time: "9:15 PM", text: "Ruth signs out peanut oil from the storeroom: 'staff snacks'." },
      { time: "9:44 PM", text: "Course seven is fired for Table 1 and for the owner at Table 9." },
      { time: "9:46 PM", text: "Ruth puts the gold-leaf plate, laced with oil, on the pass for Bertrand." },
      { time: "9:47 PM", text: "Olu spots a smudge on Table 1's plate and sends the clean gold-leaf plate to the critic." },
      { time: "9:52 PM", text: "Celeste collapses. Across the room, Bertrand finishes the smudged plate." },
    ],
    confession: [
      { kind: "line", who: "rectangle", text: "Twelve years of desserts. And he was going to sell the place and 'buy them in'." },
      { kind: "line", who: "rectangle", text: "One plate. His plate. I never meant the critic to touch it." },
      { kind: "line", who: "circle", text: "So my little smudge saved Bertrand's life. You're welcome." },
    ],
  },
  world: case003World,
};
