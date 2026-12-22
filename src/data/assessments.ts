import type { ExamDifficulty, TaskActionTarget } from '../types';

export interface McqItem {
  id: string;
  skill: 'grammar' | 'vocabulary' | 'reading' | 'listening';
  prompt: string;
  passage?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ASSESSMENT_QUESTIONS: McqItem[] = [
  // ── Grammar (6 items: B1 → C2) ───────────────────────────────────────────
  {
    id: 'a-g1',
    skill: 'grammar',
    prompt: 'If the admissions committee ___ the revised transcript earlier, your scholarship decision would already be finalised.',
    options: ['has received', 'had received', 'would receive', 'received'],
    correctIndex: 1,
    explanation: 'Mixed conditional (past cause → present result): "If + past perfect (had received), would + base/passive".',
  },
  {
    id: 'a-g2',
    skill: 'grammar',
    prompt: 'By the time the coastal rail upgrade opens next April, engineers ___ on the viaduct foundations for nearly four years.',
    options: ['will work', 'have worked', 'will have been working', 'are working'],
    correctIndex: 2,
    explanation: 'Future perfect continuous highlights continuous duration leading up to a specified future milestone.',
  },
  {
    id: 'a-g3',
    skill: 'grammar',
    prompt: 'Not until the final quarterly audit was published ___ the true scale of the budget overrun.',
    options: ['the board recognised', 'did the board recognise', 'the board had recognised', 'has the board recognised'],
    correctIndex: 1,
    explanation: 'Opening with the negative adverbial "Not until..." forces subject-auxiliary inversion in the main clause ("did the board recognise").',
  },
  {
    id: 'a-g4',
    skill: 'grammar',
    prompt: 'The faculty chair insisted that every postgraduate candidate ___ their ethics declaration prior to commencing fieldwork.',
    options: ['submits', 'submitted', 'submit', 'is submitting'],
    correctIndex: 2,
    explanation: 'Formal mandative subjunctive after verbs like "insist / recommend / require" uses the bare infinitive ("submit").',
  },
  {
    id: 'a-g5',
    skill: 'grammar',
    prompt: '___ hindered the pilot project was not a lack of funding, but inconsistent data collection across regional clinics.',
    options: ['That', 'Which', 'What', 'Whether'],
    correctIndex: 2,
    explanation: 'A nominal wh-cleft clause ("What hindered...") acts cleanly as the singular subject of "was".',
  },
  {
    id: 'a-g6',
    skill: 'grammar',
    prompt: 'Having reviewed the peer-reviewers’ extensive comments, ___ to restructure the methodology section completely.',
    options: [
      'the methodology needed rewriting',
      'the authors decided',
      'it was decided by the dataset',
      'rewriting followed naturally',
    ],
    correctIndex: 1,
    explanation: 'The implied subject of the introductory participle clause ("Having reviewed...") must be the logical actor ("the authors").',
  },

  // ── Vocabulary & Collocations (5 items: B2 → C2) ─────────────────────────
  {
    id: 'a-v1',
    skill: 'vocabulary',
    prompt: 'In academic prose, which word best replaces the phrase "strongly back up with independent evidence"?',
    options: ['corroborate', 'exaggerate', 'ameliorate', 'concede'],
    correctIndex: 0,
    explanation: '"Corroborate" means to confirm or lend independent support to a claim, finding, or testimony.',
  },
  {
    id: 'a-v2',
    skill: 'vocabulary',
    prompt: 'The researchers attributed the sudden drop in tram ridership ___ prolonged roadworks along King William Street.',
    options: ['for', 'to', 'with', 'against'],
    correctIndex: 1,
    explanation: 'The exact academic collocation is "attribute [effect] to [cause]".',
  },
  {
    id: 'a-v3',
    skill: 'vocabulary',
    prompt: 'Solar capacity has expanded rapidly across South Australia, ___ dispatchable storage remains vital to manage evening peaks.',
    options: ['despite', 'whereas', 'albeit', 'due to'],
    correctIndex: 1,
    explanation: '"Whereas" accurately introduces a contrasting independent clause ("dispatchable storage remains...").',
  },
  {
    id: 'a-v4',
    skill: 'vocabulary',
    prompt: 'Choose the closest meaning to "tenuous" in: "The report drew only a tenuous link between screen glare and reading fatigue."',
    options: ['indisputable and proven', 'weak and insufficiently supported', 'deliberately humorous', 'rapidly accelerating'],
    correctIndex: 1,
    explanation: '"Tenuous" denotes a weak, flimsy, or poorly substantiated connection.',
  },
  {
    id: 'a-v5',
    skill: 'vocabulary',
    prompt: 'Which verb forms the most natural formal collocation with "persistent inequality"?',
    options: ['exacerbate', 'complicate with', 'undergo', 'fabricate'],
    correctIndex: 0,
    explanation: '"Exacerbate" means to make a problem or negative condition noticeably worse.',
  },

  // ── Reading Comprehension (5 items: dense academic passages) ─────────────
  {
    id: 'a-r1',
    skill: 'reading',
    passage:
      'Over the past decade, Adelaide’s inner-city mobility strategy has sought to rebalance street space between private vehicles, micro-mobility, and frequent electric transit. Although the free tram corridor connecting South Terrace to the Entertainment Centre eased lunchtime congestion, subsequent audits revealed a sharper trade-off: kerbside parking reductions briefly depressed foot traffic at niche retail outlets located more than 400 metres from a tram stop. Planners concluded that fare-free zones yield their strongest economic dividend only when paired with sheltered pedestrian feeders and reliable cross-suburb bus links.',
    prompt: 'What caveat did subsequent audits reveal about the inner-city transit strategy?',
    options: [
      'Free tram services eliminated every bus route across South Australia',
      'Smaller shops further from tram stops experienced a temporary drop in foot traffic',
      'Commuters refused to walk more than fifty metres from any bus stop',
      'Parking fees doubled immediately along the Entertainment Centre corridor',
    ],
    correctIndex: 1,
    explanation: 'The passage notes kerbside parking cuts briefly depressed foot traffic at niche outlets over 400 metres from a stop.',
  },
  {
    id: 'a-r2',
    skill: 'reading',
    passage:
      'Over the past decade, Adelaide’s inner-city mobility strategy has sought to rebalance street space between private vehicles, micro-mobility, and frequent electric transit. Although the free tram corridor connecting South Terrace to the Entertainment Centre eased lunchtime congestion, subsequent audits revealed a sharper trade-off: kerbside parking reductions briefly depressed foot traffic at niche retail outlets located more than 400 metres from a tram stop. Planners concluded that fare-free zones yield their strongest economic dividend only when paired with sheltered pedestrian feeders and reliable cross-suburb bus links.',
    prompt: 'Which statement best reflects the planners’ conclusion?',
    options: [
      'Fare-free transit works best in isolation without complementary transport links',
      'Pedestrian infrastructure and connecting buses amplify the economic gains of free transit',
      'Micro-mobility should replace all light rail infrastructure permanently',
      'Inner-city retailers benefit most when all transit zones are closed',
    ],
    correctIndex: 1,
    explanation: 'Planners conclude economic dividends peak when paired with sheltered pedestrian feeders and cross-suburb buses.',
  },
  {
    id: 'a-r3',
    skill: 'reading',
    passage:
      'In second-language pedagogy, the contrast between explicit grammatical mastery and spontaneous communicative fluency remains central. Longitudinal classroom studies indicate that learners subjected solely to deductive rule memorisation frequently produce hesitant, hyper-monitored speech during real-time exchanges. Conversely, immersion programmes devoid of structured error feedback risk stabilising fossilised inaccuracies — habitual errors that persist despite years of exposure. Most applied linguists therefore endorse a dual focus: task-based communicative interaction punctuated by brief, form-focused recasts.',
    prompt: 'What is the primary risk of immersion programmes that exclude structured feedback?',
    options: [
      'Students immediately forget all spoken vocabulary',
      'Habitual mistakes may become permanently entrenched despite exposure',
      'Learners become overly obsessed with deductive grammar tables',
      'Speaking speed automatically doubles beyond intelligible limits',
    ],
    correctIndex: 1,
    explanation: 'The passage explains that lacking structured feedback risks "stabilising fossilised inaccuracies".',
  },
  {
    id: 'a-r4',
    skill: 'reading',
    passage:
      'In second-language pedagogy, the contrast between explicit grammatical mastery and spontaneous communicative fluency remains central. Longitudinal classroom studies indicate that learners subjected solely to deductive rule memorisation frequently produce hesitant, hyper-monitored speech during real-time exchanges. Conversely, immersion programmes devoid of structured error feedback risk stabilising fossilised inaccuracies — habitual errors that persist despite years of exposure. Most applied linguists therefore endorse a dual focus: task-based communicative interaction punctuated by brief, form-focused recasts.',
    prompt: 'As used in the final sentence, the word "punctuated" is closest in meaning to:',
    options: ['abruptly cancelled', 'periodically interrupted with', 'secretly replaced by', 'permanently outlawed'],
    correctIndex: 1,
    explanation: '"Punctuated by brief, form-focused recasts" means communicative tasks are periodically interspersed with targeted feedback.',
  },
  {
    id: 'a-r5',
    skill: 'reading',
    passage:
      'In second-language pedagogy, the contrast between explicit grammatical mastery and spontaneous communicative fluency remains central. Longitudinal classroom studies indicate that learners subjected solely to deductive rule memorisation frequently produce hesitant, hyper-monitored speech during real-time exchanges. Conversely, immersion programmes devoid of structured error feedback risk stabilising fossilised inaccuracies — habitual errors that persist despite years of exposure. Most applied linguists therefore endorse a dual focus: task-based communicative interaction punctuated by brief, form-focused recasts.',
    prompt: 'Evaluate: "The passage argues that deductive rule memorisation alone guarantees effortless conversation."',
    options: ['TRUE', 'FALSE', 'NOT GIVEN', 'UNVERIFIABLE'],
    correctIndex: 1,
    explanation: 'It directly contradicts the claim: deductive memorisation alone yields hesitant, hyper-monitored speech.',
  },

  // ── Listening Comprehension (4 items: traps & corrections) ───────────────
  {
    id: 'a-l1',
    skill: 'listening',
    audioText:
      'Good morning everyone. Please disregard last Friday’s email listing the IELTS academic writing seminar in Room 204. Due to projector maintenance, we have shifted temporarily to the Waymouth Street library seminar room on Level 3. The session still begins promptly at 10:30 AM — not 11:00 as the outdated hallway poster suggests — and please upload your annotated draft before nine o’clock.',
    prompt: 'Which detail is accurate regarding tomorrow’s writing seminar?',
    options: [
      'It starts at 11:00 AM in Room 204',
      'It starts at 10:30 AM on Level 3 of the library',
      'It has been postponed until Friday afternoon',
      'Draft essays are collected only after the workshop ends',
    ],
    correctIndex: 1,
    explanation: 'The speaker corrects both Room 204 → Level 3 library seminar room and the poster’s wrong 11:00 time → 10:30 AM.',
  },
  {
    id: 'a-l2',
    skill: 'listening',
    audioText:
      'Hi Maya, this is Tom from Student Services following up on your timetable change. Good news first: your Tuesday General English block is confirmed. Unfortunately, both the Wednesday morning pronunciation clinic and Friday academic reading workshop are at capacity. However, one seat opened in Thursday’s pronunciation clinic at 2:15 PM, though you must reply by five today to hold it.',
    prompt: 'Which action must Maya take to secure the available pronunciation clinic seat?',
    options: [
      'Attend the Friday workshop instead',
      'Reply by 5:00 PM today to claim the Thursday 2:15 PM slot',
      'Re-enrol in Wednesday morning General English',
      'Visit campus next Monday without notifying staff',
    ],
    correctIndex: 1,
    explanation: 'Tom says one seat opened Thursday at 2:15 PM and requires a reply before 5:00 PM today.',
  },
  {
    id: 'a-l3',
    skill: 'listening',
    audioText:
      'During this week’s urban heat tutorial, remember that our baseline temperature readings weren’t captured inside Adelaide’s parklands as originally proposed. Because the portable sensors arrived forty-eight hours behind schedule, we sampled unshaded bitumen corridors near Franklin Street instead. When drafting your methodology critique, explain clearly how that substitution may skew your daytime averages upward.',
    prompt: 'Why might the team’s daytime temperature averages be skewed upward?',
    options: [
      'Sensors were calibrated incorrectly for winter humidity',
      'Delayed equipment forced sampling on unshaded asphalt rather than inside parklands',
      'The students excluded midday measurements entirely',
      'Parkland trees released excessive heat during night hours',
    ],
    correctIndex: 1,
    explanation: 'Sampling switched from shaded parklands to unshaded bitumen streets near Franklin Street due to delayed sensors.',
  },
  {
    id: 'a-l4',
    skill: 'listening',
    audioText:
      'Let me clarify the scholarship reimbursement rule. While international students assume the grant automatically waives tuition fees up front, payment is actually released in two instalments — sixty percent upon census-date confirmation and the remaining forty percent only after achieving at least an eighty percent attendance record.',
    prompt: 'What triggers release of the remaining forty percent instalment?',
    options: [
      'Submitting the initial application form online',
      'Passing the census date without withdrawing',
      'Maintaining at least eighty percent attendance',
      'Completing an optional campus volunteer shift',
    ],
    correctIndex: 2,
    explanation: 'The final 40% instalment is strictly conditional on achieving at least 80% attendance.',
  },
];

// ─── Practice Lab Banks (Expanded Multi-Level Precision Sets) ──────────────
export const PRACTICE_TALK_SCENARIOS = [
  {
    id: 'cafe-adelaide',
    title: 'Ordering at an Adelaide Cafe',
    difficulty: 'Easy' as ExamDifficulty,
    level: 'A2 – B1',
    goal: 'Order politely, clarify dietary needs, ask for receipt, and confirm takeaway timing.',
    starter: "Morning! Bit brisk out today, isn't it? What can I grab for you — coffee, or something from the pastry cabinet?",
    keyPhrases: ['Could I please grab a...', 'Is the oat milk sweetened?', 'Could I get a receipt as well?'],
  },
  {
    id: 'clinic-booking',
    title: 'Medical Clinic Appointment',
    difficulty: 'Easy' as ExamDifficulty,
    level: 'A2 – B1',
    goal: 'Describe mild symptoms, ask about bulk-billing or OSHC cover, and confirm an appointment slot.',
    starter: "Good afternoon, Waymouth Family Clinic speaking. How can I help you today?",
    keyPhrases: ['Do you accept OSHC insurance?', 'I have had a mild fever since...', 'Is there an afternoon slot free?'],
  },
  {
    id: 'rental-inspection',
    title: 'Negotiating a Rental Lease',
    difficulty: 'Medium' as ExamDifficulty,
    level: 'B1 – B2',
    goal: 'Clarify bond, break-lease clauses, utility billing, and minor maintenance timelines professionally.',
    starter: "Thanks for coming to the Waymouth Street inspection. Do you have any questions about the lease agreement or move-in conditions?",
    keyPhrases: ['Could you clarify the break-lease clause?', 'Are water usage charges metered separately?', 'What is the typical turnaround for repairs?'],
  },
  {
    id: 'workplace-deadline',
    title: 'Negotiating a Project Deadline',
    difficulty: 'Medium' as ExamDifficulty,
    level: 'B2',
    goal: 'Explain an unexpected blocker diplomatically and propose a realistic revised delivery schedule.',
    starter: "Hi, I noticed your draft market report is due tomorrow at noon. Are we still on track to send it to the client?",
    keyPhrases: ['We encountered an unforeseen delay with...', 'To avoid compromising quality, I propose...', 'I can share a preliminary executive summary by...'],
  },
  {
    id: 'job-interview',
    title: 'Graduate Behavioural Interview',
    difficulty: 'High' as ExamDifficulty,
    level: 'B2 – C1',
    goal: 'Deliver concise STAR responses (Situation, Task, Action, Result) quantifying outcomes and reflection.',
    starter: "Thanks for joining the panel today. Describe a time you disagreed with a senior colleague’s approach — how did you navigate that tension?",
    keyPhrases: ['Drawing on the baseline metrics...', 'Rather than escalating prematurely, I proposed...', 'In hindsight, that experience underscored...'],
  },
  {
    id: 'academic-tutorial',
    title: 'Honours Seminar Policy Debate',
    difficulty: 'High' as ExamDifficulty,
    level: 'C1 – C2',
    goal: 'Critique empirical assumptions using academic hedging, concessions, and precise synthesis.',
    starter: "This week's paper asserts congestion pricing regresses on lower-income commuters. To what extent do you buy that critique?",
    keyPhrases: ['While that concern is ostensibly valid...', 'Empirical data from Stockholm suggests otherwise...', 'The caveat hinges on how revenue is redistributed...'],
  },
];

export const PRACTICE_SPEAK_PROMPTS = [
  {
    id: 'sp-easy',
    difficulty: 'Easy' as ExamDifficulty,
    title: 'A Memorable Journey or Weekend',
    prompt: 'Describe a short trip or weekend outing you remember clearly. Where did you go, who joined you, what happened unexpectedly, and why do you still think about it?',
    seconds: 60,
    targetWords: 85,
    checklist: ['Use consistent past simple/continuous tenses', 'Describe one unexpected detail clearly', 'Avoid long pauses or repeating "very good"'],
  },
  {
    id: 'sp-med',
    difficulty: 'Medium' as ExamDifficulty,
    title: 'Balancing Technology & Deep Focus',
    prompt: 'Explain how smartphones and notifications affect study productivity for university students. Suggest two realistic strategies colleges or students could adopt to sustain deeper concentration.',
    seconds: 90,
    targetWords: 140,
    checklist: ['Contrast problem vs measurable solution', 'Include one concrete personal example', 'Use discourse markers (consequently, admittedly, nevertheless)'],
  },
  {
    id: 'sp-high',
    difficulty: 'High' as ExamDifficulty,
    title: 'Automation, Equity & Tertiary Education',
    prompt: 'As generative tools automate routine analytical tasks, should universities radically redesign assessments away from take-home essays toward live oral defences? Argue a nuanced position addressing counterarguments.',
    seconds: 120,
    targetWords: 200,
    checklist: ['Establish a clear thesis + concession paragraph', 'Deploy C1–C2 collocations accurately', 'Address equity & assessment validity explicitly'],
  },
];

export const PRONUNCIATION_DRILLS = [
  {
    id: 'pd-easy',
    difficulty: 'Easy' as ExamDifficulty,
    label: 'Final Consonants & Vowel Length',
    focus: 'Distinguish ship/sheep, live/leave, and crisp final -ed / -s endings',
    text: 'Please leave the thick physics sheets on my desk before the three o’clock lecture finishes.',
  },
  {
    id: 'pd-med',
    difficulty: 'Medium' as ExamDifficulty,
    label: 'Connected Speech & Weak Forms',
    focus: 'Natural linking, schwa reduction, and contrasting intonation curves',
    text: 'Had I known that the accommodation office closed earlier on Fridays, I would have submitted my application yesterday afternoon.',
  },
  {
    id: 'pd-high',
    difficulty: 'High' as ExamDifficulty,
    label: 'Academic Stress & Consonant Clusters',
    focus: 'TH precision (/θ/ /ð/), /r/-/l/ clarity, and multisyllabic stress shifts',
    text: 'Thorough methodological scrutiny throughout three longitudinal trials ultimately strengthened the credibility of the theoretical framework.',
  },
];

export const PRACTICE_READINGS = [
  {
    id: 'rd-easy',
    difficulty: 'Easy' as ExamDifficulty,
    title: 'Adelaide Central Market & Community English',
    level: 'A2 – B1',
    passage:
      'Operating since 1869, the Adelaide Central Market remains one of the largest undercover fresh-produce markets in the Southern Hemisphere. While tourists often visit solely for artisan cheeses and warm pastries, many newly arrived students discover that regular Friday evening shopping doubles as practical English immersion. Stallholders rarely use scripted textbook phrases; instead, shoppers practise polite bargaining, clarify unfamiliar ingredients, and interpret fast casual idioms amid lively weekend crowds. Nevertheless, beginners occasionally struggle with peak noise levels between 5:30 and 7:00 PM, so tutors often advise arriving earlier in the afternoon for unhurried conversations.',
    vocabulary: [
      { word: 'undercover', meaning: 'situated beneath a roof rather than exposed outdoors' },
      { word: 'scripted', meaning: 'planned or written in advance rather than spoken naturally' },
      { word: 'unhurried', meaning: 'relaxed and performed without rushing' },
    ],
    questions: [
      {
        q: 'Why is the market particularly useful for English learners compared with textbooks?',
        options: [
          'Stallholders read aloud from official grammar guides',
          'Learners hear natural, unscripted expressions and local idioms',
          'Customers are required to write essays before purchasing fruit',
        ],
        correct: 1,
        explanation: 'The passage explains stallholders avoid scripted textbook phrases, giving authentic listening exposure.',
      },
      {
        q: 'Why do tutors sometimes advise arriving before 5:30 PM?',
        options: [
          'The entire market closes permanently at 5:30 PM',
          'Noise levels peak between 5:30 and 7:00 PM, challenging beginners',
          'Pastries are illegal to purchase after sunset',
        ],
        correct: 1,
        explanation: 'Peak noise between 5:30 and 7:00 PM can overwhelm beginner listeners.',
      },
      {
        q: 'What does "doubles as" imply in the second sentence?',
        options: [
          'Costs twice as much for international students',
          'Serves a second practical purpose simultaneously',
          'Requires visiting twice on the same evening',
        ],
        correct: 1,
        explanation: 'Shopping simultaneously functions as practical English immersion.',
      },
      {
        q: 'TRUE / FALSE / NOT GIVEN: Only international tourists are allowed to shop on Friday evenings.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correct: 1,
        explanation: 'Both tourists and newly arrived students shop there, so "only tourists" is false.',
      },
    ],
  },
  {
    id: 'rd-med',
    difficulty: 'Medium' as ExamDifficulty,
    title: 'Urban Heat Islands & Drought-Resilient Canopies',
    level: 'B2',
    passage:
      'As heatwaves intensify across Australian metropolitan centres, planners increasingly confront the urban heat island effect — the measurable tendency for bitumen-heavy precincts to retain substantially more thermal energy than surrounding rural land. Expanding tree canopies along pedestrian corridors mitigates street-level heat through both direct shading and evapotranspiration, while encouraging active commuting. Yet ecological studies caution against planting exotic ornamental species purely for rapid shade. Such trees frequently demand unsustainable irrigation volumes during multi-year El Niño droughts, ultimately undermining municipal budgets and failing just when shade matters most. Resilient streetscapes instead prioritise regionally adapted natives paired with permeable paving that channels stormwater straight to subsurface roots.',
    vocabulary: [
      { word: 'evapotranspiration', meaning: 'water released into the air by soil evaporation and plant leaves' },
      { word: 'ornamental', meaning: 'chosen primarily for decorative visual appeal' },
      { word: 'permeable', meaning: 'allowing liquids such as rainwater to pass through' },
    ],
    questions: [
      {
        q: 'Which two mechanisms allow urban tree canopies to cool pedestrian streets?',
        options: [
          'Air conditioning vents and reflective paint',
          'Direct shading and evapotranspiration',
          'Heavy irrigation fountains and asphalt sealing',
        ],
        correct: 1,
        explanation: 'The passage specifies both direct shading and evapotranspiration.',
      },
      {
        q: 'What flaw do researchers identify in selecting fast-growing exotic ornamentals?',
        options: [
          'They attract dangerous wildlife immediately',
          'They require unsustainable water during droughts and may fail when needed most',
          'They block underground stormwater pipes completely',
        ],
        correct: 1,
        explanation: 'High irrigation needs during El Niño droughts erode budgets and threaten tree survival.',
      },
      {
        q: 'What role does permeable paving serve in resilient streetscapes?',
        options: [
          'It prevents pedestrians from cycling too quickly',
          'It redirects rainwater downward toward tree roots',
          'It reflects sunlight directly onto surrounding office windows',
        ],
        correct: 1,
        explanation: 'Permeable paving channels stormwater straight to subsurface root zones.',
      },
      {
        q: 'What is the author’s overall tone regarding urban tree planting?',
        options: [
          'Dismissive of all environmental planning',
          'Supportive, provided species and drainage are chosen strategically',
          'Sceptical that trees reduce temperatures at all',
        ],
        correct: 1,
        explanation: 'The author endorses canopies when paired with drought-tolerant natives and smart drainage.',
      },
    ],
  },
  {
    id: 'rd-high',
    difficulty: 'High' as ExamDifficulty,
    title: 'Illusions of Competence in Self-Directed Study',
    level: 'C1 – C2',
    passage:
      'Cognitive psychologists consistently observe a striking divergence between learners’ subjective confidence and their objective retention. Techniques prized for effortless fluency — notably repeated re-reading and colour-coded highlighting — artificially elevate processing ease, inducing what researchers term an "illusion of competence". Conversely, "desirable difficulties" such as closed-book retrieval, interleaved problem sets, and delayed spacing feel markedly slower and more frustrating during initial practice; nevertheless, longitudinal trials confirm they substantially fortify transfer to unfamiliar exam scenarios. Paradoxically, students often abandon the very study regimens proven most durable precisely because immediate discomfort feels like failure.',
    vocabulary: [
      { word: 'divergence', meaning: 'a noticeable gap or separation between two things' },
      { word: 'interleaved', meaning: 'alternating between different topics or problem types' },
      { word: 'fortify', meaning: 'strengthen or make significantly more resilient' },
    ],
    questions: [
      {
        q: 'Why do re-reading and highlighting create an "illusion of competence"?',
        options: [
          'They permanently erase long-term memory traces',
          'They raise processing ease, mimicking deep mastery without testing recall',
          'They force learners to switch topics every two minutes',
        ],
        correct: 1,
        explanation: 'Fluency during re-reading feels effortless and tricks learners into overestimating true retention.',
      },
      {
        q: 'Why does the author call the abandonment of durable strategies "paradoxical"?',
        options: [
          'Students reject methods that work best precisely because productive effort feels uncomfortable',
          'Longitudinal trials never produce statistically valid results',
          'Highlighting takes significantly longer than closed-book recall',
        ],
        correct: 0,
        explanation: 'Learners misinterpret productive difficulty as lack of progress and drop the most effective tools.',
      },
      {
        q: 'Which practice would qualify as a "desirable difficulty" based on the text?',
        options: [
          'Re-highlighting lecture slides the night before an exam',
          'Spacing closed-book recall quizzes mixed across several units',
          'Listening passively to a recorded summary while browsing social media',
        ],
        correct: 1,
        explanation: 'Spaced, interleaved closed-book retrieval matches the cited desirable difficulties.',
      },
      {
        q: 'Evaluate: "All psychologists agree that fast, comfortable study sessions transfer best to novel exam questions."',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        correct: 1,
        explanation: 'Directly contradicted: uncomfortable retrieval and interleaving strengthen transfer to novel contexts.',
      },
    ],
  },
];

export const PRACTICE_LISTENINGS = [
  {
    id: 'ls-easy',
    difficulty: 'Easy' as ExamDifficulty,
    title: 'Weekend Excursion Logistics Update',
    level: 'A2 – B1',
    transcript:
      'Hello everyone, quick update about Saturday’s excursion to Victor Harbor. Our coach originally showed a departure time of 8:30 AM from Woodards House, but due to city marathon road closures we are leaving twenty minutes earlier at 8:10 AM sharp. Please bring your student ID for the museum discount, lunch money or a packed meal, and a light rain jacket. Anyone arriving after 8:15 will unfortunately have to catch the next public bus.',
    questions: [
      {
        q: 'Why has the coach departure moved earlier?',
        options: ['The driver lives further away', 'City marathon road closures', 'Museum tickets expired'],
        correct: 1,
        explanation: 'Road closures for the city marathon require leaving 20 minutes earlier.',
      },
      {
        q: 'What is the revised departure time?',
        options: ['8:10 AM', '8:15 AM', '8:30 AM'],
        correct: 0,
        explanation: 'Departure moved from 8:30 AM to 8:10 AM sharp.',
      },
      {
        q: 'Why should students pack their student ID?',
        options: ['To board the public marathon bus', 'To receive a museum discount', 'To unlock their hotel room'],
        correct: 1,
        explanation: 'Student ID entitles them to the museum discount.',
      },
      {
        q: 'What happens if a student arrives at 8:20 AM?',
        options: ['The coach waits thirty minutes', 'They must take the next public bus', 'They receive a full refund immediately'],
        correct: 1,
        explanation: 'Arriving after 8:15 means taking the next public bus.',
      },
    ],
  },
  {
    id: 'ls-med',
    difficulty: 'Medium' as ExamDifficulty,
    title: 'Academic Commons & Referencing Policy',
    level: 'B1 – B2',
    transcript:
      'Welcome to the Adelaide Study Commons orientation. Standard borrowing limits allow six printed titles for fourteen days — though high-demand exam texts marked with a yellow spine are capped at forty-eight hours and cannot be renewed online. Individual quiet booths on Level 2 may be reserved up to seventy-two hours ahead, capped at two consecutive hours daily. Please note our APA referencing clinics moved from Mondays to Tuesdays and Thursdays between 1:30 and 4:00 PM starting this week.',
    questions: [
      {
        q: 'What distinguishes books with a yellow spine sticker?',
        options: ['They are free to keep permanently', '48-hour loan cap with no online renewal', 'Available exclusively to academic staff'],
        correct: 1,
        explanation: 'Yellow-spine high-demand texts have a 48-hour limit and cannot be renewed online.',
      },
      {
        q: 'How far in advance can Level 2 quiet booths be booked?',
        options: ['Two hours ahead', 'Seventy-two hours ahead', 'One month ahead'],
        correct: 1,
        explanation: 'Reservations open up to 72 hours in advance.',
      },
      {
        q: 'When are APA referencing clinics currently held?',
        options: ['Monday mornings only', 'Tuesdays and Thursdays, 1:30–4:00 PM', 'Friday evenings'],
        correct: 1,
        explanation: 'They shifted from Mondays to Tuesdays and Thursdays, 1:30–4:00 PM.',
      },
      {
        q: 'What is the daily consecutive limit per quiet booth booking?',
        options: ['Two hours', 'Six hours', 'Unlimited'],
        correct: 0,
        explanation: 'Bookings are capped at two consecutive hours per day.',
      },
    ],
  },
  {
    id: 'ls-high',
    difficulty: 'High' as ExamDifficulty,
    title: 'Lecture Extract: Grid Storage & Curtailment',
    level: 'C1',
    transcript:
      'South Australia routinely generates over seventy percent of annual electricity from variable wind and rooftop solar — an enviable milestone, yet one that introduces acute negative-pricing events during mild spring middays. When supply exceeds transmission export capacity, grid operators curtail turbines entirely, forfeiting zero-carbon output. Pairing multi-hour pumped hydro or grid-scale batteries with dynamic industrial tariffs resolves both sides of the equation: factories deliberately run energy-intensive desalination or refrigeration cycles while wholesale prices dip near zero, flattening evening gas-peaker reliance without sacrificing frequency stability.',
    questions: [
      {
        q: 'What causes negative-pricing events during mild spring middays?',
        options: [
          'Lack of residential solar installations',
          'Excess renewable supply outstripping transmission export capacity',
          'Sudden spikes in evening gas prices',
        ],
        correct: 1,
        explanation: 'Oversupply exceeding export capacity triggers negative pricing and curtailment.',
      },
      {
        q: 'What does "curtail turbines" mean in this lecture?',
        options: [
          'Intentionally restrict or shut down turbine output',
          'Install taller turbine blades overnight',
          'Sell surplus energy to overseas airlines',
        ],
        correct: 0,
        explanation: 'Curtailment means deliberately throttling wind/solar output to keep the grid balanced.',
      },
      {
        q: 'How do dynamic industrial tariffs help flatten evening demand?',
        options: [
          'By imposing blackout penalties on hospitals',
          'By motivating factories to run heavy loads during cheap midday surpluses',
          'By outlawing rooftop solar panels on commercial warehouses',
        ],
        correct: 1,
        explanation: 'Cheap midday tariffs pull flexible industrial loads into solar/wind peaks.',
      },
      {
        q: 'Which secondary risk must remain protected during load shifting?',
        options: ['Grid frequency stability', 'Exporting coal contracts', 'Domestic petrol taxes'],
        correct: 0,
        explanation: 'The speaker notes solutions work "without sacrificing frequency stability".',
      },
    ],
  },
];

export const PRACTICE_GRAMMAR_VOCAB = [
  // Easy (6 items)
  {
    id: 'gv-e1',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Articles',
    question: 'She won ___ unanimous vote from the student committee after her presentation.',
    options: ['a', 'an', 'the'],
    correct: 0,
    tip: '"Unanimous" starts with a /j/ consonant sound ("yoo"), so use "a".',
  },
  {
    id: 'gv-e2',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Prepositions',
    question: 'Orientation begins promptly ___ Monday morning ___ 9:00 AM.',
    options: ['in / at', 'on / at', 'at / on'],
    correct: 1,
    tip: 'Use "on" for days/dates and "at" for exact clock times.',
  },
  {
    id: 'gv-e3',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Present Perfect vs Past Simple',
    question: 'I ___ in Adelaide since February, and I really enjoy the tram system.',
    options: ['lived', 'have lived', 'am live'],
    correct: 1,
    tip: 'Use present perfect ("have lived") with "since + past point" for unfinished states.',
  },
  {
    id: 'gv-e4',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Subject-Verb Agreement',
    question: 'Neither the coach nor the players ___ happy with the delayed schedule.',
    options: ['was', 'were', 'is'],
    correct: 1,
    tip: 'With "neither... nor...", the verb agrees with the nearest noun ("players" → "were").',
  },
  {
    id: 'gv-e5',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Gerund vs Infinitive',
    question: 'Would you mind ___ the seminar window slightly? It is quite warm inside.',
    options: ['to open', 'opening', 'open'],
    correct: 1,
    tip: 'Always follow "mind" with a verb-ing gerund ("opening").',
  },
  {
    id: 'gv-e6',
    difficulty: 'Easy' as ExamDifficulty,
    topic: 'Common Collocations',
    question: 'Please ___ an effort to review your speaking recording before Friday.',
    options: ['do', 'make', 'take'],
    correct: 1,
    tip: 'The fixed English collocation is "make an effort".',
  },

  // Medium (6 items)
  {
    id: 'gv-m1',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Conditionals',
    question: 'Provided that the courier ___ before noon, we can distribute all booklets today.',
    options: ['arrives', 'will arrive', 'would arrive'],
    correct: 0,
    tip: '"Provided that" introduces a real conditional clause and takes the present simple, not "will".',
  },
  {
    id: 'gv-m2',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Prepositional Collocation',
    question: 'Applicants must demonstrate proficiency ___ both written and spoken academic English.',
    options: ['at', 'in', 'with'],
    correct: 1,
    tip: 'Standard collocation: "proficiency in [a language / skill]".',
  },
  {
    id: 'gv-m3',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Wish & Regret',
    question: 'Many graduates wish they ___ more spoken networking practice before interviewing.',
    options: ['get', 'had got', 'will get'],
    correct: 1,
    tip: 'Use "wish + past perfect" to express regret about a missed past action.',
  },
  {
    id: 'gv-m4',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Modal Deduction',
    question: 'Room 302 is completely dark and locked; the workshop ___ moved upstairs.',
    options: ['must have', 'must have been', 'should be'],
    correct: 1,
    tip: 'Past passive deduction uses "must have been + past participle".',
  },
  {
    id: 'gv-m5',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Discourse Contrast',
    question: '___ the steep initial cost, rooftop batteries typically recoup expenses within six years.',
    options: ['Although', 'Despite', 'Whereas'],
    correct: 1,
    tip: '"Despite" takes a noun phrase ("the steep initial cost"), unlike "Although / Whereas".',
  },
  {
    id: 'gv-m6',
    difficulty: 'Medium' as ExamDifficulty,
    topic: 'Relative Clauses',
    question: 'The economist ___ paper sparked last month’s debate will lecture tomorrow.',
    options: ['who’s', 'whose', 'which'],
    correct: 1,
    tip: '"Whose" indicates possession ("the economist’s paper"); "who’s" means "who is".',
  },

  // High (6 items — C1 / C2)
  {
    id: 'gv-h1',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Negative Inversion',
    question: 'Seldom ___ a policy transition yield measurable gains without sustained local consultation.',
    options: ['a policy does', 'does', 'it does'],
    correct: 1,
    tip: 'Negative/limiting adverbs ("Seldom / Rarely / Never") trigger auxiliary inversion before the subject.',
  },
  {
    id: 'gv-h2',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Subjunctive Mood',
    question: 'It is imperative that the oversight panel ___ impartial throughout the tribunal.',
    options: ['remains', 'remain', 'remained'],
    correct: 1,
    tip: 'After "It is imperative/essential/vital that", formal academic English uses bare infinitive "remain".',
  },
  {
    id: 'gv-h3',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Inverted Conditional',
    question: '___ the coastal storm intensified overnight, port operations would have halted entirely.',
    options: ['If had', 'Had', 'Should'],
    correct: 1,
    tip: 'Formal Type-3 conditional omits "if" and inverts "had": "Had the storm intensified...".',
  },
  {
    id: 'gv-h4',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Precision Vocabulary',
    question: 'Which term best describes "making an already severe housing shortage worse"?',
    options: ['ameliorate', 'exacerbate', 'vindicate'],
    correct: 1,
    tip: '"Exacerbate" means worsen; "ameliorate" means improve/ease; "vindicate" means clear of blame.',
  },
  {
    id: 'gv-h5',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Hedging & Concessives',
    question: 'The trial demonstrated clear gains, ___ across a relatively modest metropolitan sample.',
    options: ['albeit', 'whereas', 'unless'],
    correct: 0,
    tip: '"Albeit" introduces a concise concessive phrase without repeating the verb ("albeit across...").',
  },
  {
    id: 'gv-h6',
    difficulty: 'High' as ExamDifficulty,
    topic: 'Dangling Modifier Control',
    question: 'Select the sentence free of a dangling modifier:',
    options: [
      'Scrutinising the survey results, several anomalies became obvious.',
      'Scrutinising the survey results, the analyst spotted several anomalies.',
      'Written hurriedly, the reader struggled with the methodology.',
    ],
    correct: 1,
    tip: 'The subject directly following the comma ("the analyst") must perform the action of "Scrutinising".',
  },
];

// ─── IELTS Academic Mock Tests (3 Rigorous Tiers: Easy / Medium / High) ────
export interface IeltsMockSet {
  difficulty: ExamDifficulty;
  title: string;
  targetBand: string;
  durationMinutes: number;
  baseBand: number;
  bandSpan: number;
  listening: {
    audioText: string;
    questions: { id: string; prompt: string; options: string[]; correct: number; explanation: string }[];
  };
  reading: {
    passage: string;
    questions: { id: string; prompt: string; options: string[]; correct: number; explanation: string }[];
  };
  writingPrompt: string;
  writingMinWords: number;
  speakingPrompt: string;
  rubricHint: string;
}

export const IELTS_MOCK_LEVELS: Record<ExamDifficulty, IeltsMockSet> = {
  Easy: {
    difficulty: 'Easy',
    title: 'IELTS Academic Mock — Foundation (Easy)',
    targetBand: 'Band 5.0 – 5.5',
    durationMinutes: 40,
    baseBand: 3.5,
    bandSpan: 3.0,
    listening: {
      audioText:
        'Thank you for calling the South Australian Community Learning Centre. Our weekday conversation club originally ran on Tuesdays, but starting next month it moves to Wednesdays from 6:00 to 7:45 PM in the West Wing Seminar Room — please enter via Waymouth Street, not the rear lane. Standard membership is forty-five dollars per term, though full-time students pay thirty-five dollars on presentation of a valid ID card. Tea, biscuits, and printed vocabulary sheets are included. New attendees are asked to arrive fifteen minutes early for a short level check.',
      questions: [
        {
          id: 'ie-l1',
          prompt: 'Which evening will the conversation club meet starting next month?',
          options: ['Tuesday', 'Wednesday', 'Thursday'],
          correct: 1,
          explanation: 'It moved from Tuesday to Wednesday evenings.',
        },
        {
          id: 'ie-l2',
          prompt: 'Which entrance should attendees use?',
          options: ['The rear lane', 'Waymouth Street entrance', 'South Terrace courtyard'],
          correct: 1,
          explanation: 'Attendees are told to enter via Waymouth Street, not the rear lane.',
        },
        {
          id: 'ie-l3',
          prompt: 'How much does a full-time student pay per term?',
          options: ['$35', '$45', '$60'],
          correct: 0,
          explanation: 'Full-time students receive the $35 concession rate with valid ID.',
        },
        {
          id: 'ie-l4',
          prompt: 'What is included in the term membership fee?',
          options: ['Bus tickets and lunch', 'Tea, biscuits, and printed vocabulary sheets', 'Private home tutoring'],
          correct: 1,
          explanation: 'The recording explicitly lists tea, biscuits, and printed vocabulary sheets.',
        },
        {
          id: 'ie-l5',
          prompt: 'Why should new attendees arrive fifteen minutes early?',
          options: ['To help lock the building', 'For a short level check', 'To pay a late penalty'],
          correct: 1,
          explanation: 'New attendees complete a brief level check before the session begins.',
        },
      ],
    },
    reading: {
      passage:
        'Many newly arrived students in Adelaide choose homestay accommodation during their initial term rather than renting privately. Sharing meals and daily routines with a host family creates consistent low-stress opportunities to practise colloquial Australian English, clarify local transport routes, and understand workplace etiquette. Nevertheless, homestays are rarely suited to every learner. Students seeking complete schedule autonomy, late-night cooking flexibility, or shared living alongside classmates often transition into student residences after twelve weeks. Educational advisers generally recommend evaluating commute duration, meal preferences, and house-rule boundaries thoroughly before committing to either arrangement.',
      questions: [
        {
          id: 'ie-r1',
          prompt: 'Homestay residents receive regular practice with everyday Australian English during shared routines.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 0,
          explanation: 'Confirmed in sentence two regarding colloquial English and shared meals.',
        },
        {
          id: 'ie-r2',
          prompt: 'Homestay accommodation is ideal for students who prefer complete schedule autonomy and late-night cooking.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 1,
          explanation: 'Those preferences are linked to student residences rather than homestays.',
        },
        {
          id: 'ie-r3',
          prompt: 'Australian law forces every international student to stay in a homestay for at least twelve weeks.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 2,
          explanation: 'No legal mandate is stated anywhere in the passage.',
        },
        {
          id: 'ie-r4',
          prompt: 'Which factor is NOT listed as something advisers tell students to evaluate before deciding?',
          options: ['Commute duration', 'House-rule boundaries', 'Gym membership discounts'],
          correct: 2,
          explanation: 'Gym discounts are never mentioned; commute, meals, and house rules are listed.',
        },
        {
          id: 'ie-r5',
          prompt: 'What does "transition into" mean in the fourth sentence?',
          options: ['Move gradually or switch to', 'Avoid completely', 'Build from scratch'],
          correct: 0,
          explanation: 'Students switch from homestays into student residences after twelve weeks.',
        },
      ],
    },
    writingPrompt:
      'Task 2 (Foundation): Some learners believe daily online English apps are more effective than attending live classroom lessons with a teacher. To what extent do you agree or disagree? Support your view with clear examples (minimum 150 words).',
    writingMinWords: 150,
    speakingPrompt:
      'Part 2 & 3: Describe a place in your hometown where people enjoy meeting friends. Say what it looks like, what people do there, and explain whether modern technology makes face-to-face community spaces more or less important.',
    rubricHint: 'Use clear paragraph structure (Intro, 2 Body paragraphs, Conclusion), accurate past/present tense control, and cohesive links.',
  },
  Medium: {
    difficulty: 'Medium',
    title: 'IELTS Academic Mock — Standard (Medium)',
    targetBand: 'Band 6.0 – 6.5',
    durationMinutes: 50,
    baseBand: 4.0,
    bandSpan: 3.8,
    listening: {
      audioText:
        'Welcome to the Waymouth Residence postgraduate orientation. Quiet study hours run from 10:00 PM until 7:00 AM Sunday through Thursday, and start one hour later at 11:00 PM on Fridays and Saturdays. Shared kitchen cleanliness inspections take place on the first Monday of each month — note that previously they ran fortnightly, which residents found disruptive. Please lodge all plumbing or lighting faults through the online Maintenance Portal rather than telephoning reception, because the portal stamps each request with a priority tracking ID. Finally, bicycle cages on Basement Level 1 require an updated swipe pass, which you must collect before 4:30 PM on Friday.',
      questions: [
        {
          id: 'im-l1',
          prompt: 'When do quiet hours start on Friday and Saturday nights?',
          options: ['10:00 PM', '11:00 PM', 'Midnight'],
          correct: 1,
          explanation: 'They begin one hour later than weekdays — at 11:00 PM.',
        },
        {
          id: 'im-l2',
          prompt: 'Why were shared kitchen inspections reduced to once a month?',
          options: ['Technicians went on strike', 'Fortnightly checks were considered disruptive', 'Kitchens were permanently closed'],
          correct: 1,
          explanation: 'Residents found the previous fortnightly inspections disruptive.',
        },
        {
          id: 'im-l3',
          prompt: 'Why is the Maintenance Portal preferred over phoning reception?',
          options: ['Reception no longer employs staff', 'It assigns a priority tracking ID to each request', 'It automatically waives accommodation fees'],
          correct: 1,
          explanation: 'The portal stamps every request with a priority tracking ID.',
        },
        {
          id: 'im-l4',
          prompt: 'Where are the secure bicycle cages located?',
          options: ['Ground floor courtyard', 'Basement Level 1', 'Rooftop terrace'],
          correct: 1,
          explanation: 'Bicycle cages are situated on Basement Level 1.',
        },
        {
          id: 'im-l5',
          prompt: 'By when must students collect their updated swipe pass?',
          options: ['4:30 PM Friday', '9:00 AM Monday', 'Midnight Sunday'],
          correct: 0,
          explanation: 'The deadline stated is Friday at 4:30 PM.',
        },
      ],
    },
    reading: {
      passage:
        'Over the past two decades, municipal libraries across Australia have quietly redefined their civic purpose. Rather than functioning purely as silent repositories of printed fiction, contemporary branches increasingly serve as social and digital equity infrastructure — hosting conversation circles for newly arrived migrants, digital-literacy clinics for older residents, tool-lending shelves, and sound-insulated study booths for remote tertiary students. Yet this diversification has provoked funding friction. Local councils argue that libraries absorb social-support burdens traditionally financed by state welfare agencies, leaving scant budget to renew specialist academic databases. Advocates counter that consolidating civic services under one trusted roof produces substantial downstream savings by reducing social isolation and widening workforce participation.',
      questions: [
        {
          id: 'im-r1',
          prompt: 'Contemporary Australian libraries have abandoned all printed books in favour of digital tools.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 1,
          explanation: 'The passage says they moved beyond functioning "purely" as book repositories, not that books were abandoned.',
        },
        {
          id: 'im-r2',
          prompt: 'Councils claim expanded social programmes strain library budgets reserved for academic databases.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 0,
          explanation: 'Directly confirmed: absorbing social burdens leaves scant budget for renewing specialist databases.',
        },
        {
          id: 'im-r3',
          prompt: 'State governments doubled all municipal library grants in 2024.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 2,
          explanation: 'No specific 2024 grant doubling is discussed in the text.',
        },
        {
          id: 'im-r4',
          prompt: 'What counterargument do library advocates put forward?',
          options: [
            'Remote students should pay commercial co-working rents instead',
            'Centralised civic services save money long-term by reducing isolation and boosting employment',
            'Libraries should restrict entry exclusively to tax-paying homeowners',
          ],
          correct: 1,
          explanation: 'Advocates cite downstream savings from lower isolation and higher workforce participation.',
        },
        {
          id: 'im-r5',
          prompt: 'The phrase "scant budget" is closest in meaning to:',
          options: ['generous surplus', 'severely limited funding', 'fraudulent expense'],
          correct: 1,
          explanation: '"Scant" means barely sufficient or very limited.',
        },
      ],
    },
    writingPrompt:
      'Task 2 (Standard): Universities increasingly deliver lectures online while reserving campus rooms for small workshops. Do the advantages of this hybrid model outweigh its drawbacks for academic performance and student wellbeing? Write at least 220 words with balanced critical reasoning.',
    writingMinWords: 220,
    speakingPrompt:
      'Part 2 & 3: Describe a public service or community facility that makes city life noticeably fairer. Analyse why public funding matters for such institutions, even when private digital alternatives exist.',
    rubricHint: 'Aim for 4 coherent paragraphs, complex relative/subordinate clauses, hedging ("tend to", "arguably"), and precise lexical choices.',
  },
  High: {
    difficulty: 'High',
    title: 'IELTS Academic Mock — Intensive (High)',
    targetBand: 'Band 7.5 – 8.5',
    durationMinutes: 55,
    baseBand: 4.5,
    bandSpan: 4.3,
    listening: {
      audioText:
        'In today’s transport economics seminar, we examine why metropolitan congestion charging routinely outperforms highway widening over ten-year horizons. Longitudinal evaluations from Stockholm and London demonstrate that adding extra lanes initially trims commute times, yet within three to five years stimulates dormant car trips — a rebound mechanism economists label induced demand. Conversely, ring-fencing toll revenue for high-frequency rail corridors cements durable modal shifts away from private vehicles. Still, critics correctly warn that poorly calibrated flat charges risk acting regressively on night-shift hospital and hospitality personnel lacking viable off-peak transit. Mitigation therefore hinges on capped exemptions, real-time off-peak rebates, and reliable outer-suburb feeder buses.',
      questions: [
        {
          id: 'ih-l1',
          prompt: 'How quickly does induced demand typically erode the gains of widened highways?',
          options: ['Within six months', 'Within three to five years', 'Only after twenty-five years'],
          correct: 1,
          explanation: 'The lecturer cites three to five years for latent trips to rebound.',
        },
        {
          id: 'ih-l2',
          prompt: 'What does "ring-fencing toll revenue" signify?',
          options: [
            'Diverting tolls strictly into a dedicated transit investment fund',
            'Installing physical fences around every suburban carpark',
            'Refunding toll proceeds equally to petrol retailers',
          ],
          correct: 0,
          explanation: 'Ring-fencing reserves revenue exclusively for frequent rail corridors.',
        },
        {
          id: 'ih-l3',
          prompt: 'Why are flat congestion charges criticised as potentially regressive?',
          options: [
            'They disproportionately burden night-shift workers who lack flexible off-peak transit',
            'They prevent freight trains from delivering goods overnight',
            'They lower fuel efficiency inside suburban tunnels',
          ],
          correct: 0,
          explanation: 'Hospital and hospitality shift workers have fewer transit alternatives.',
        },
        {
          id: 'ih-l4',
          prompt: 'Which combination of remedies does the lecturer recommend?',
          options: [
            'Removing all tolls and building extra parking towers',
            'Capped exemptions, off-peak rebates, and outer-suburb feeder buses',
            'Banning public buses from central streets during rush hour',
          ],
          correct: 1,
          explanation: 'All three mitigation measures are named in the final sentence.',
        },
        {
          id: 'ih-l5',
          prompt: 'What is the speaker’s overall stance on congestion charging?',
          options: [
            'Unconditionally supportive without any equity modifications',
            'Favourable relative to road widening, provided equity safeguards accompany rollout',
            'Strongly opposed due to Stockholm’s economic collapse',
          ],
          correct: 1,
          explanation: 'The lecturer endorses it over road widening when paired with targeted equity safeguards.',
        },
      ],
    },
    reading: {
      passage:
        'Empirical evaluations of automated grading platforms in tertiary education paint a remarkably nuanced portrait. Although algorithmic parsers excel at flagging surface-level mechanical lapses — tense drift, subject-verb discord, and comma splices — while delivering instantaneous turnaround, they remain strikingly obtuse when asked to evaluate rhetorical originality, subtle irony, or disciplinary appropriateness. Worse still, excessive reliance on automated rubrics incentivises formulaic prose engineered purely to satisfy lexical-diversity heuristics rather than genuine analytical depth. Leading faculties therefore increasingly pursue a bifurcated pedagogy: offloading mechanical proofreading to software while reallocating scarce tutorial hours toward live Socratic interrogation, epistemic humility, and nuanced source synthesis.',
      questions: [
        {
          id: 'ih-r1',
          prompt: 'Algorithmic grading platforms accurately judge rhetorical originality and subtle irony.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 1,
          explanation: 'They are described as "strikingly obtuse" on rhetorical originality and irony.',
        },
        {
          id: 'ih-r2',
          prompt: 'Over-reliance on automated rubrics can encourage formulaic writing aimed at gaming scoring algorithms.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 0,
          explanation: 'Explicitly confirmed: students engineer prose to satisfy lexical-diversity heuristics.',
        },
        {
          id: 'ih-r3',
          prompt: 'Most Australian universities expect to abolish human lecturers entirely within five years.',
          options: ['TRUE', 'FALSE', 'NOT GIVEN'],
          correct: 2,
          explanation: 'No five-year timeline or abolition plan is stated.',
        },
        {
          id: 'ih-r4',
          prompt: 'What best paraphrases "bifurcated pedagogy"?',
          options: [
            'A divided two-track teaching model assigning distinct roles to software and human tutors',
            'Eliminating essay writing from first-year degrees',
            'Doubling tuition fees for humanities seminars',
          ],
          correct: 0,
          explanation: 'Bifurcated splits mechanical checks (software) from higher-order critique (human tutors).',
        },
        {
          id: 'ih-r5',
          prompt: 'Which word is closest in meaning to "obtuse" in this context?',
          options: ['exceptionally sharp', 'slow or insensitive to subtle meaning', 'economically profitable'],
          correct: 1,
          explanation: '"Obtuse" here means lacking sensitivity/comprehension for nuanced rhetoric.',
        },
      ],
    },
    writingPrompt:
      'Task 2 (Intensive): As cognitive automation displaces mid-level analytical employment, should governments prioritise universal retraining vouchers, shorter statutory working weeks, or steeper automation levies to preserve equitable prosperity? Critically evaluate trade-offs and justify a prioritised policy mix (minimum 260 words).',
    writingMinWords: 260,
    speakingPrompt:
      'Part 3 Analytical Defence: To what extent should publicly funded universities resist market-driven vocationalisation in order to safeguard open-ended humanities inquiry? Defend your position against strong economic counterarguments.',
    rubricHint: 'Band 8+ requires effortless cohesion, idiomatic C1–C2 collocation control, inversion/cleft syntax, and sharp evaluation of policy trade-offs.',
  },
};

// ─── PTE Academic Mock Tests (Expanded Multi-Blank & Multi-Question Tiers) ──
export interface PteBlankItem {
  id: string;
  label: string;
  options: string[];
  correct: number;
}

export interface PteMockSet {
  difficulty: ExamDifficulty;
  title: string;
  targetScore: string;
  durationMinutes: number;
  baseScore: number;
  speakingReadAloud: string;
  writingSummaryPassage: string;
  readingBlanks: {
    text: string;
    blanks: PteBlankItem[];
  };
  listening: {
    audioText: string;
    questions: { id: string; prompt: string; options: string[]; correct: number; explanation: string }[];
  };
}

export const PTE_MOCK_LEVELS: Record<ExamDifficulty, PteMockSet> = {
  Easy: {
    difficulty: 'Easy',
    title: 'PTE Academic Mock — Foundation (Easy)',
    targetScore: 'Score 42 – 50 / 90',
    durationMinutes: 35,
    baseScore: 28,
    speakingReadAloud:
      'Students who dedicate fifteen uninterrupted minutes each morning to reading aloud typically notice steadier pacing, clearer final consonants, and stronger confidence during seminar discussions.',
    writingSummaryPassage:
      'Local sports clubs play an unexpectedly valuable role in helping international students settle into Australian cities. While classrooms teach formal grammar and essay conventions, joining a weekend running group or social futsal league exposes newcomers to casual slang, teamwork cues, and long-term friendships outside campus boundaries.',
    readingBlanks: {
      text: 'Consistent daily practice is [1] for building speaking fluency. Learners who review short notes every evening [2] new expressions far more easily than those who study only once a month. Pairing listening audio with brief spoken summaries also [3] pronunciation clarity and builds [4] during unscripted conversations.',
      blanks: [
        { id: 'b1', label: 'Blank [1]', options: ['essential', 'accidental', 'invisible', 'temporary'], correct: 0 },
        { id: 'b2', label: 'Blank [2]', options: ['neglect', 'retain', 'avoid', 'confuse'], correct: 1 },
        { id: 'b3', label: 'Blank [3]', options: ['weakens', 'reduces', 'sharpens', 'ignores'], correct: 2 },
        { id: 'b4', label: 'Blank [4]', options: ['hesitation', 'confidence', 'confusion', 'boredom'], correct: 1 },
      ],
    },
    listening: {
      audioText:
        'Effective study routines begin long before you open a textbook. Clearing phone notifications from your desk and listing three concrete targets — for instance, twenty vocabulary cards, one short reading, and ten minutes of shadowing audio — prevents wandering attention. Research confirms students completing focused forty-minute blocks retain significantly more detail than those studying passively for three distracted hours.',
      questions: [
        {
          id: 'pe-l1',
          prompt: 'How many concrete targets does the speaker advise writing down first?',
          options: ['One broad goal', 'Three concrete targets', 'Ten unrelated chapters'],
          correct: 1,
          explanation: 'The speaker explicitly recommends three concrete targets.',
        },
        {
          id: 'pe-l2',
          prompt: 'Which study pattern produces better retention according to the recording?',
          options: ['Three hours of distracted reading', 'Focused forty-minute blocks', 'Reading while checking notifications'],
          correct: 1,
          explanation: 'Focused 40-minute blocks outperform three distracted hours.',
        },
        {
          id: 'pe-l3',
          prompt: 'What is "shadowing audio" an example of in the talk?',
          options: ['A concrete daily study target', 'A phone distraction', 'A classroom seating rule'],
          correct: 0,
          explanation: 'Ten minutes of shadowing audio is listed among the three concrete study targets.',
        },
      ],
    },
  },
  Medium: {
    difficulty: 'Medium',
    title: 'PTE Academic Mock — Standard (Medium)',
    targetScore: 'Score 58 – 68 / 90',
    durationMinutes: 45,
    baseScore: 34,
    speakingReadAloud:
      'Accelerated renewable energy deployment across South Australia demonstrates how grid stability, falling battery costs, and dynamic commercial demand can operate harmoniously — provided regulators invest early in resilient regional transmission corridors.',
    writingSummaryPassage:
      'Hybrid workplace arrangements adopted rapidly in recent years have compelled employers to redesign traditional office footprints. While flexible remote schedules demonstrably curb commuting fatigue and lift retention among mid-career staff, executives emphasise that spontaneous problem-solving, tacit mentoring, and cross-team cohesion still flourish most reliably during shared in-person anchor days. Consequently, leading organisations treat the office less as a mandatory attendance checkpoint and more as an intentional collaboration hub.',
    readingBlanks: {
      text: 'Building reliable academic fluency demands [1] active output rather than passive rereading. Students who deliberately retrieve vocabulary from memory tend to [2] nuanced collocations more accurately under timed exam pressure. Equally, soliciting targeted feedback prevents minor grammatical slips from becoming [3] habits, ensuring written arguments remain [4] and persuasive.',
      blanks: [
        { id: 'b1', label: 'Blank [1]', options: ['sustained', 'arbitrary', 'redundant', 'sporadic'], correct: 0 },
        { id: 'b2', label: 'Blank [2]', options: ['obscure', 'deploy', 'abandon', 'misquote'], correct: 1 },
        { id: 'b3', label: 'Blank [3]', options: ['entrenched', 'fleeting', 'optional', 'rewarding'], correct: 0 },
        { id: 'b4', label: 'Blank [4]', options: ['ambiguous', 'incoherent', 'lucid', 'fragile'], correct: 2 },
      ],
    },
    listening: {
      audioText:
        'Effective time management hinges on separating genuinely important deep work from reactive administrative noise. Front-loading cognitively demanding tasks — such as structuring an analytical essay — during your first ninety alert minutes prevents urgent email requests from derailing progress. Meanwhile, batching routine messages into two brief afternoon windows keeps responsiveness high without fragmenting working memory across constant context switches.',
      questions: [
        {
          id: 'pm-l1',
          prompt: 'Which activity should be front-loaded into the first ninety alert minutes?',
          options: ['Replying to routine messages', 'Structuring demanding analytical work', 'Clearing spam folders'],
          correct: 1,
          explanation: 'Complex tasks like analytical essays belong in the peak alert morning window.',
        },
        {
          id: 'pm-l2',
          prompt: 'Why does the speaker recommend batching emails twice in the afternoon?',
          options: [
            'To maintain responsiveness while avoiding constant context switching',
            'Because email servers shut down each morning',
            'To ignore every urgent stakeholder forever',
          ],
          correct: 0,
          explanation: 'Batching preserves working memory while remaining reasonably responsive.',
        },
        {
          id: 'pm-l3',
          prompt: 'What cognitive risk arises from constant notification checks?',
          options: ['Improved memory encoding', 'Fragmented working memory', 'Longer sleeping cycles'],
          correct: 1,
          explanation: 'Frequent context switches fragment working memory.',
        },
      ],
    },
  },
  High: {
    difficulty: 'High',
    title: 'PTE Academic Mock — Intensive (High)',
    targetScore: 'Score 76 – 88 / 90',
    durationMinutes: 50,
    baseScore: 40,
    speakingReadAloud:
      'Interdisciplinary collaboration among coastal engineers, hydrologists, and municipal economists is increasingly indispensable for mitigating accelerating shoreline erosion while safeguarding fragile estuarine biodiversity across rapidly warming metropolitan deltas.',
    writingSummaryPassage:
      'Empirical investigations into metropolitan densification expose delicate trade-offs between fiscal infrastructure efficiency and lived resident equity. Transit-oriented compact precincts unequivocally depress per-capita transport emissions and sustain vibrant street-level commerce; nevertheless, absent enforceable standards for acoustic insulation, tree-lined public corridors, and non-market family housing, unchecked high-density zoning risks entrenching heat-island vulnerability and pricing lower-income households toward poorly serviced urban fringes. Durable urban policy therefore couples ambitious density targets with binding liveability safeguards.',
    readingBlanks: {
      text: 'Rigorous policy evaluation necessitates [1] short-term anecdotal observations against verifiable longitudinal datasets so that public allocations remain [2] under legislative scrutiny. Otherwise, well-intentioned subsidies risk [3] structural inequities they were expressly designed to [4] across underserved regional communities.',
      blanks: [
        { id: 'b1', label: 'Blank [1]', options: ['calibrating', 'discarding', 'imitating', 'evading'], correct: 0 },
        { id: 'b2', label: 'Blank [2]', options: ['indefensible', 'defensible', 'obscured', 'arbitrary'], correct: 1 },
        { id: 'b3', label: 'Blank [3]', options: ['exacerbating', 'resolving', 'mitigating', 'celebrating'], correct: 0 },
        { id: 'b4', label: 'Blank [4]', options: ['perpetuate', 'ameliorate', 'fabricate', 'escalate'], correct: 1 },
      ],
    },
    listening: {
      audioText:
        'Macroeconomists rigorously differentiate cyclical unemployment — triggered by transient contractions in aggregate demand — from structural unemployment rooted in durable mismatches between displaced worker credentials and emerging industrial requirements. Accordingly, blunt monetary easing alone seldom resolves structural displacement: slashing interest rates may stimulate consumer borrowing yet cannot swiftly retrain mid-career manufacturing technicians for software-adjacent grid roles. Bridging that gap demands co-funded vocational apprenticeships, portable micro-credentials, and regionally targeted placement partnerships.',
      questions: [
        {
          id: 'ph-l1',
          prompt: 'What fundamentally drives structural unemployment according to the lecture?',
          options: [
            'Brief dips in seasonal tourism',
            'Lasting mismatches between worker credentials and emerging industry needs',
            'Overly generous apprenticeship grants',
          ],
          correct: 1,
          explanation: 'Structural unemployment stems from enduring skill/credential mismatches.',
        },
        {
          id: 'ph-l2',
          prompt: 'Why is blunt monetary easing insufficient on its own?',
          options: [
            'Lower interest rates boost borrowing without swiftly retraining displaced workers',
            'Central banks cannot adjust borrowing costs during recessions',
            'Interest-rate cuts eliminate every software role nationwide',
          ],
          correct: 0,
          explanation: 'Rate cuts stimulate demand but cannot solve targeted retraining needs.',
        },
        {
          id: 'ph-l3',
          prompt: 'Which mechanism is explicitly proposed to bridge structural mismatches?',
          options: [
            'Higher consumer import tariffs',
            'Co-funded vocational apprenticeships and portable micro-credentials',
            'Suspending all regional placement partnerships',
          ],
          correct: 1,
          explanation: 'Apprenticeships, portable micro-credentials, and regional placement partnerships are cited.',
        },
      ],
    },
  },
};

// Backwards-compatible defaults
export const IELTS_MOCK_DATA = IELTS_MOCK_LEVELS.Medium;
export const PTE_MOCK_DATA = PTE_MOCK_LEVELS.Medium;

export function scoreToCefr(pct: number): 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' {
  if (pct >= 92) return 'C2';
  if (pct >= 80) return 'C1';
  if (pct >= 66) return 'B2';
  if (pct >= 50) return 'B1';
  if (pct >= 34) return 'A2';
  return 'A1';
}

export function generateStarterPlannerTasks(examInterest?: string, cefrLevel?: string) {
  const today = new Date().toISOString().slice(0, 10);
  const addDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const examTask: {
    title: string;
    category: 'Exam Prep' | 'Reading';
    durationMinutes: number;
    actionTarget: TaskActionTarget;
    actionModule?: string;
  } =
    examInterest === 'PTE'
      ? {
          title: 'Practise PTE Read Aloud, Blanks & Summary',
          category: 'Exam Prep',
          durationMinutes: 30,
          actionTarget: 'exams',
        }
      : examInterest === 'IELTS'
      ? {
          title: 'Attempt a full IELTS Academic Mock Test',
          category: 'Exam Prep',
          durationMinutes: 45,
          actionTarget: 'exams',
        }
      : {
          title: 'Complete one rigorous Reading comprehension drill',
          category: 'Reading',
          durationMinutes: 25,
          actionTarget: 'practice',
          actionModule: 'Read',
        };

  return [
    {
      title: 'Browse & continue your enrolled course lesson',
      category: 'Lesson' as const,
      dueDate: today,
      durationMinutes: 25,
      notes: 'Take 3 analytical bullet notes in the lesson panel.',
      actionTarget: 'courses' as TaskActionTarget,
    },
    {
      title: 'Practise structured speaking aloud (timed)',
      category: 'Speaking' as const,
      dueDate: today,
      durationMinutes: 15,
      notes:
        cefrLevel && cefrLevel !== 'Unassessed'
          ? `Tailored for CEFR ${cefrLevel} fluency and lexical range.`
          : 'Focus on clear natural pacing and discourse markers.',
      actionTarget: 'practice' as TaskActionTarget,
      actionModule: 'Speak',
    },
    {
      title: 'Complete 3 pronunciation stress & cluster drills',
      category: 'Pronunciation' as const,
      dueDate: today,
      durationMinutes: 15,
      notes: 'Compare your recorded transcript word-by-word against the target sentence.',
      actionTarget: 'practice' as TaskActionTarget,
      actionModule: 'Pronunciation',
    },
    {
      ...examTask,
      dueDate: addDays(1),
      notes: 'Use the Mock Exam centre and review every answer explanation.',
    },
    {
      title: 'Complete 6-item Grammar & Collocation precision quiz',
      category: 'Grammar' as const,
      dueDate: addDays(2),
      durationMinutes: 20,
      notes: 'Log inversion, subjunctive, and collocation traps for review.',
      actionTarget: 'practice' as TaskActionTarget,
      actionModule: 'Grammar',
    },
  ];
}
