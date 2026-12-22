import type { Course, TrainerProfile } from '../types';

export const HERO_IMAGE = '/src/assets/images/hero_sace_campus_1797862051409.jpg';
export const IMG_GENERAL = '/src/assets/images/course_general_english_1797862052324.jpg';
export const IMG_IELTS = '/src/assets/images/course_ielts_prep_1797862051931.jpg';
export const IMG_PTE = '/src/assets/images/course_pte_prep_1797862053744.jpg';
export const IMG_BUSINESS = '/src/assets/images/course_business_english_1797862054155.jpg';
export const IMG_PRONUNCIATION = '/src/assets/images/course_pronunciation_lab_1797862054472.jpg';

export const SACE_TRAINERS: TrainerProfile[] = [
  {
    trainerId: 'sace-faculty-helen',
    ownerUid: 'sace_institutional',
    displayName: 'Dr Helen Gallagher',
    title: 'Director of Studies · SACE Faculty',
    bio: 'Over 18 years leading General English and academic pathway programs in Adelaide. Specialises in communicative fluency and teacher mentoring under Cambridge CELTA standards.',
    specialties: 'General English, Academic Pathways, CELTA',
    experienceYears: 18,
    qualifications: 'PhD Applied Linguistics, Cambridge DELTA',
    verificationStatus: 'approved',
    isInstitutional: true,
    avatarInitials: 'HG',
    rating: 4.9,
  },
  {
    trainerId: 'sace-faculty-david',
    ownerUid: 'sace_institutional',
    displayName: 'David Kowalski',
    title: 'Senior Exam Preparation Lead · SACE Faculty',
    bio: 'Former academic writing tutor focused on IELTS Task 2 structure, PTE integrated tasks, and evidence-based rubric coaching for university entry.',
    specialties: 'IELTS Academic, PTE Academic, Academic Writing',
    experienceYears: 13,
    qualifications: 'MA TESOL, University of Adelaide',
    verificationStatus: 'approved',
    isInstitutional: true,
    avatarInitials: 'DK',
    rating: 4.9,
  },
  {
    trainerId: 'trainer-priya-nair',
    ownerUid: 'trainer_seed_priya',
    displayName: 'Priya Nair',
    title: 'Approved Independent Trainer · Business English',
    bio: 'Corporate communication coach supporting international graduates and professionals in Australian workplace meetings, presentations, and stakeholder emails.',
    specialties: 'Workplace English, Presentations, Interview Skills',
    experienceYears: 10,
    qualifications: 'M.Ed TESOL, Graduate Certificate in Business',
    verificationStatus: 'approved',
    isInstitutional: false,
    avatarInitials: 'PN',
    rating: 4.8,
  },
  {
    trainerId: 'trainer-liam-oconnor',
    ownerUid: 'trainer_seed_liam',
    displayName: "Liam O'Connor",
    title: 'Approved Independent Trainer · Pronunciation',
    bio: 'Speech clarity specialist working with adult learners on connected speech, word stress, intonation patterns, and confident spoken rhythm.',
    specialties: 'Pronunciation, Fluency, Intonation',
    experienceYears: 9,
    qualifications: 'BA Linguistics, Cambridge CELTA',
    verificationStatus: 'approved',
    isInstitutional: false,
    avatarInitials: 'LO',
    rating: 4.8,
  },
];

export const INITIAL_COURSES: Course[] = [
  {
    courseId: 'sace-general-english',
    title: 'General English Foundations',
    subtitle: 'Practical everyday communication across speaking, listening, reading and writing',
    description:
      'Designed by the South Australian College of English faculty in Adelaide, this core programme builds confident daily communication for study, travel, and life in Australia. Progress through six structured parts combining recorded classes, guided notes, classwork, and comprehension checks.',
    source: 'sace',
    ownerUid: 'sace_institutional',
    trainerName: 'Dr Helen Gallagher · SACE Faculty',
    category: 'General English',
    level: 'A2 – B2',
    durationWeeks: 10,
    lessonCount: 12,
    priceAud: 0,
    isFree: true,
    thumbnailUrl: IMG_GENERAL,
    approvalStatus: 'approved',
    completionThresholdPct: 80,
    outcomes:
      'Hold natural everyday conversations with confidence\nApply core tenses and sentence structures accurately\nUnderstand clear Australian workplace and campus audio\nWrite structured personal and formal emails',
    rating: 4.9,
    modules: [
      {
        id: 'ge-p1',
        partLabel: 'Part 1',
        title: 'Introduction & Orientation',
        lessons: [
          {
            id: 'ge-l1',
            title: 'Welcome to SACE & Goal Setting',
            durationMinutes: 14,
            type: 'video',
            isPreview: true,
            summary: 'Meet your faculty lead and map out your 10-week study rhythm.',
            notes:
              'Successful language learners pair short daily practice (25–45 minutes) with active speaking output. Use the Daily Planner to schedule one listening and one speaking block every weekday.\n\nKey focus areas in this programme:\n1. Clear everyday phrasing\n2. Accurate present, past, and future verb forms\n3. Practical vocabulary for Adelaide life and study',
            resources: [
              {
                label: 'SACE Study Rhythm Checklist',
                kind: 'Worksheet',
                content:
                  'Week 1 Study Checklist:\n- Complete initial proficiency assessment\n- Write 3 personal speaking goals\n- Introduce yourself aloud for 60 seconds\n- Log 5 new phrases in your notebook',
              },
            ],
            classworkPrompt:
              'Write a short 4-sentence introduction covering where you are from, why you are learning English, and one specific speaking goal for the next month.',
            quiz: [
              {
                id: 'ge-q1',
                question: 'Which weekly habit produces the fastest improvement in spoken English?',
                options: [
                  'Studying grammar rules once a month for 5 hours',
                  'Short daily practice combining listening, reading, and speaking aloud',
                  'Memorising isolated dictionary words without context',
                ],
                correctIndex: 1,
                explanation: 'Consistent daily active practice builds automatic phrasing and recall.',
              },
            ],
            mediaTranscript:
              'Welcome to the South Australian College of English. In this course, we focus on practical communication you can use from day one in Adelaide or anywhere in the English-speaking world.',
          },
          {
            id: 'ge-l2',
            title: 'Self-Introductions & Small Talk',
            durationMinutes: 18,
            type: 'audio',
            isPreview: true,
            summary: 'Natural greetings, follow-up questions, and polite conversation starters.',
            notes:
              'In Australian English, natural greetings often feel warm and direct: "How are you going?", "Nice to meet you — what brings you to Adelaide?" Follow up with open questions beginning with What, Where, or How rather than yes/no questions.',
            resources: [
              {
                label: 'Small Talk Phrase Sheet',
                kind: 'Guide',
                content:
                  'Conversation Starters:\n- "How has your week been so far?"\n- "Are you studying or working here in Adelaide?"\n- "What do you enjoy doing on the weekend?"\nNatural Replies:\n- "Pretty good, thanks! How about you?"',
              },
            ],
            classworkPrompt:
              'Draft a short dialogue (6 lines) introducing yourself to a new classmate on your first day at Waymouth Street.',
            quiz: [
              {
                id: 'ge-q2',
                question: 'Which reply sounds most natural to "How are you going?"',
                options: [
                  'I am going to the library by bus.',
                  'Pretty good, thanks! How about you?',
                  'Yes, I go every morning.',
                ],
                correctIndex: 1,
                explanation: '"How are you going?" is a standard Australian greeting meaning "How are you?"',
              },
            ],
            mediaTranscript:
              'Hi there, I am Sam. Is this your first week at SACE? Yes, I just arrived from Osaka on Sunday! How are you finding Adelaide so far?',
          },
        ],
      },
      {
        id: 'ge-p2',
        partLabel: 'Part 2',
        title: 'Core Grammar',
        lessons: [
          {
            id: 'ge-l3',
            title: 'Present Simple vs Present Continuous',
            durationMinutes: 22,
            type: 'video',
            summary: 'Distinguish routines and facts from actions happening right now.',
            notes:
              'Use Present Simple for habits, timetables, and permanent facts ("I take the tram to Waymouth Street"). Use Present Continuous for temporary situations or actions in progress ("I am preparing for my IELTS exam this term").',
            resources: [
              {
                label: 'Tense Signal Words',
                kind: 'Summary',
                content:
                  'Present Simple: always, usually, every morning, on Mondays.\nPresent Continuous: right now, currently, this week, at the moment.',
              },
            ],
            classworkPrompt:
              'Write 3 sentences describing your daily routine (Present Simple) and 3 describing temporary projects you are working on this month (Present Continuous).',
            quiz: [
              {
                id: 'ge-q3',
                question: 'Choose the correct option: "She usually ___ coffee, but today she ___ tea."',
                options: ['drinks / drinks', 'is drinking / drinks', 'drinks / is drinking'],
                correctIndex: 2,
                explanation: 'Routine = Present Simple ("drinks"); temporary exception today = Present Continuous ("is drinking").',
              },
            ],
          },
          {
            id: 'ge-l4',
            title: 'Past Simple & Present Perfect in Stories',
            durationMinutes: 24,
            type: 'activity',
            summary: 'Connect past experiences to present results cleanly.',
            notes:
              'Use Past Simple when the time is finished ("I moved to Adelaide in February"). Use Present Perfect when time connects to now or is unspecified ("I have lived in Adelaide for ten months").',
            resources: [
              {
                label: 'Time Expression Chart',
                kind: 'Reference',
                content: 'Finished past: yesterday, last year, in 2024.\nConnected to now: since, for, already, yet, ever.',
              },
            ],
            classworkPrompt:
              'Write a short paragraph describing one achievement from the past year and how it has helped you today.',
          },
        ],
      },
      {
        id: 'ge-p3',
        partLabel: 'Part 3',
        title: 'Everyday Vocabulary',
        lessons: [
          {
            id: 'ge-l5',
            title: 'Housing, Transport & City Life',
            durationMinutes: 19,
            type: 'reading',
            summary: 'Essential collocations for renting, commuting, and navigating Adelaide.',
            notes:
              'Key collocations: sign a lease, pay a bond, top up a MetroCard, transfer at Victoria Square, inspect an apartment, split utility bills.',
            resources: [
              {
                label: 'Adelaide Living Glossary',
                kind: 'Glossary',
                content:
                  'Bond: refundable security deposit paid before moving in.\nInspection: scheduled viewing of a rental property.\nOff-peak: quieter travel hours with lower fares.',
              },
            ],
            classworkPrompt:
              'Write a polite message to a landlord asking three questions about inspecting a room near the CBD.',
          },
          {
            id: 'ge-l6',
            title: 'Collocations for Work & Study',
            durationMinutes: 20,
            type: 'activity',
            summary: 'Replace vague verbs with crisp natural word partnerships.',
            notes:
              'Prefer "meet a deadline" over "finish a deadline", "make progress" over "do progress", and "submit an assignment" over "give an assignment".',
            resources: [
              {
                label: 'Top 20 Academic Collocations',
                kind: 'Sheet',
                content: 'meet a deadline · take notes · attend a seminar · raise a question · conduct research',
              },
            ],
            classworkPrompt:
              'Rewrite five simple sentences replacing "do" or "make" with stronger collocations from the lesson notes.',
          },
        ],
      },
      {
        id: 'ge-p4',
        partLabel: 'Part 4',
        title: 'Speaking & Confidence',
        lessons: [
          {
            id: 'ge-l7',
            title: 'Structuring a 1-Minute Opinion',
            durationMinutes: 21,
            type: 'video',
            summary: 'Use the Point–Reason–Example–Wrap framework to sound organised.',
            notes:
              'When asked an unexpected question, structure your answer smoothly:\n1. Point: Give a clear answer.\n2. Reason: Explain why.\n3. Example: Share a short concrete detail.\n4. Wrap: Summarise in one line.',
            resources: [
              {
                label: 'Speaking Connectors',
                kind: 'Guide',
                content: 'To begin with · What matters most is · For instance · Overall, I feel that...',
              },
            ],
            classworkPrompt:
              'Answer this prompt in 4–6 spoken or written sentences using Point–Reason–Example: "Should cities invest more in public transport than extra roads?"',
          },
          {
            id: 'ge-l8',
            title: 'Polite Requests & Clarification',
            durationMinutes: 16,
            type: 'audio',
            summary: 'Soften requests and ask speakers to clarify without hesitation.',
            notes:
              'Softening patterns: "Would you mind repeating that?", "Could you clarify what you meant by…?", "I was wondering if I could…" ',
            resources: [],
            classworkPrompt:
              'Turn three direct commands into polite Australian workplace requests.',
          },
        ],
      },
      {
        id: 'ge-p5',
        partLabel: 'Part 5',
        title: 'Reading & Listening Skills',
        lessons: [
          {
            id: 'ge-l9',
            title: 'Skimming & Scanning Practical Texts',
            durationMinutes: 20,
            type: 'reading',
            summary: 'Locate dates, policies, and main ideas quickly without reading every word.',
            notes:
              'Skimming reads headings and topic sentences for the overall purpose. Scanning sweeps for specific numbers, names, times, or keywords.',
            resources: [],
            classworkPrompt:
              'List two situations where skimming is more effective than scanning, and vice versa.',
          },
          {
            id: 'ge-l10',
            title: 'Listening for Detail in Announcements',
            durationMinutes: 18,
            type: 'audio',
            summary: 'Catch platform changes, deadlines, and key conditions in spoken updates.',
            notes:
              'Pay close attention to contrast words ("however", "instead", "rather than") — the corrected final detail almost always follows them.',
            resources: [],
            classworkPrompt:
              'Write a 3-bullet summary of a short campus announcement you heard or read today.',
          },
        ],
      },
      {
        id: 'ge-p6',
        partLabel: 'Part 6',
        title: 'Final Assessment',
        lessons: [
          {
            id: 'ge-l11',
            title: 'Integrated Review Quiz',
            durationMinutes: 25,
            type: 'assessment',
            summary: 'Check grammar, vocabulary, and functional language from Parts 1–5.',
            notes: 'Score at least 60% and complete lessons across the course to unlock your completion certificate.',
            resources: [],
            classworkPrompt: 'Reflect on your strongest improvement area across this course.',
            quiz: [
              {
                id: 'ge-fq1',
                question: 'Which sentence correctly uses Present Perfect?',
                options: [
                  'I have arrived in Adelaide last week.',
                  'I have lived in Adelaide for four months.',
                  'I lived in Adelaide since March.',
                ],
                correctIndex: 1,
                explanation: 'Present Perfect pairs naturally with "for + duration".',
              },
              {
                id: 'ge-fq2',
                question: 'In a spoken announcement, which word signals that information is about to change?',
                options: ['Firstly', 'For example', 'However'],
                correctIndex: 2,
                explanation: 'Contrast markers like "however" introduce updates or exceptions.',
              },
            ],
          },
          {
            id: 'ge-l12',
            title: 'Capstone Email & Reflection',
            durationMinutes: 20,
            type: 'assessment',
            summary: 'Write a clear formal email demonstrating accuracy, tone, and structure.',
            notes: 'Submit your capstone email below to finalise course completion.',
            resources: [],
            classworkPrompt:
              'Write a polite 100-word email to the SACE Student Services team requesting a change to your afternoon speaking workshop schedule.',
          },
        ],
      },
    ],
  },
  {
    courseId: 'sace-ielts-academic',
    title: 'IELTS Academic Preparation',
    subtitle: 'Structured Band 6.5–8.0 preparation across Listening, Reading, Writing & Speaking',
    description:
      'Built around official IELTS Academic task formats, this SACE programme develops essay organisation, graph description, timed reading accuracy, and natural Part 2/3 speaking fluency with targeted examiner-style feedback.',
    source: 'sace',
    ownerUid: 'sace_institutional',
    trainerName: 'David Kowalski · SACE Faculty',
    category: 'Exam Preparation',
    level: 'B1 – C1',
    durationWeeks: 8,
    lessonCount: 6,
    priceAud: 290,
    isFree: false,
    thumbnailUrl: IMG_IELTS,
    approvalStatus: 'approved',
    completionThresholdPct: 80,
    outcomes:
      'Structure Task 1 overview paragraphs with accurate trend language\nBuild coherent Task 2 essays addressing every prompt element\nAvoid True/False/Not Given traps in timed reading\nExtend Speaking Part 3 answers with balanced justification',
    rating: 4.9,
    modules: [
      {
        id: 'ie-p1',
        partLabel: 'Part 1',
        title: 'Task Overview & Band Descriptors',
        lessons: [
          {
            id: 'ie-l1',
            title: 'Understanding IELTS Marking Criteria',
            durationMinutes: 25,
            type: 'video',
            isPreview: true,
            summary: 'Decode the four equal-weighted writing and speaking band descriptors.',
            notes:
              'Writing is scored on: Task Achievement/Response (25%), Coherence & Cohesion (25%), Lexical Resource (25%), and Grammatical Range & Accuracy (25%). Never rely on memorised templates — examiners actively penalise formulaic phrasing.',
            resources: [
              {
                label: 'Band 7 Self-Audit Sheet',
                kind: 'Rubric',
                content:
                  'Checklist: Clear position throughout · Logical paragraph progression · Natural collocations · Mix of simple and complex sentences with rare errors.',
              },
            ],
            classworkPrompt: 'Identify which of the four writing criteria feels most challenging for you today and explain why.',
            quiz: [
              {
                id: 'ie-q1',
                question: 'What percentage of your IELTS Writing Task 2 score comes from Task Response?',
                options: ['15%', '25%', '40%'],
                correctIndex: 1,
                explanation: 'All four official rubric criteria carry equal 25% weight.',
              },
            ],
          },
          {
            id: 'ie-l2',
            title: 'Academic Task 1: Writing Strong Overviews',
            durationMinutes: 28,
            type: 'activity',
            summary: 'Summarise the main trend without listing every number.',
            notes:
              'Place a crisp 2-sentence overview immediately after your paraphrase. Highlight the biggest rise/fall, highest/lowest category, or overall contrast.',
            resources: [],
            classworkPrompt:
              'Write a 2-sentence overview comparing solar energy growth (12% to 41%) with coal use (58% to 29%) between 2015 and 2025.',
          },
        ],
      },
      {
        id: 'ie-p2',
        partLabel: 'Part 2',
        title: 'Task 2 Essays & Reading Accuracy',
        lessons: [
          {
            id: 'ie-l3',
            title: 'Building Coherent Body Paragraphs',
            durationMinutes: 30,
            type: 'video',
            summary: 'Move smoothly from topic sentence to explanation and concrete example.',
            notes:
              'One central idea per paragraph. Avoid overusing "Furthermore", "Moreover", and "In addition" at the start of every sentence — use referencing ("this shift", "these measures") instead.',
            resources: [],
            classworkPrompt:
              'Write one 90-word body paragraph arguing for or against remote university lectures.',
          },
          {
            id: 'ie-l4',
            title: 'True, False, Not Given Strategy',
            durationMinutes: 26,
            type: 'reading',
            summary: 'Separate contradiction from missing information under time pressure.',
            notes:
              'TRUE: matches meaning exactly. FALSE: directly contradicts the passage. NOT GIVEN: cannot be confirmed or denied from the text alone — stop overthinking external knowledge.',
            resources: [],
            classworkPrompt: 'Summarise in one sentence the exact difference between FALSE and NOT GIVEN.',
          },
        ],
      },
      {
        id: 'ie-p3',
        partLabel: 'Part 3',
        title: 'Listening & Speaking Fluency',
        lessons: [
          {
            id: 'ie-l5',
            title: 'Listening Section 4 Note Completion',
            durationMinutes: 24,
            type: 'audio',
            summary: 'Predict grammar forms and follow academic signposting.',
            notes:
              'Before audio starts, inspect word limits ("NO MORE THAN TWO WORDS") and predict whether each gap needs a noun, verb, adjective, or number.',
            resources: [],
            classworkPrompt: 'List five signposting phrases lecturers use before introducing an important example.',
          },
          {
            id: 'ie-l6',
            title: 'Speaking Part 2 Cue Card Timing',
            durationMinutes: 22,
            type: 'assessment',
            summary: 'Sustain a coherent 2-minute narrative using 1-minute notes.',
            notes: 'Write 6–8 trigger keywords (not full sentences) during your 1-minute preparation.',
            resources: [],
            classworkPrompt: 'Write bullet notes and a 120-word draft response for: "Describe a place in your city where you like to relax."',
          },
        ],
      },
    ],
  },
  {
    courseId: 'sace-pte-academic',
    title: 'PTE Academic Intensive',
    subtitle: 'Computer-based fluency, integrated tasks, and automated scoring readiness',
    description:
      'Master Pearson PTE Academic task timing and strategy with guided practice across Read Aloud, Repeat Sentence, Describe Image, Summarise Written Text, and Reading Fill in the Blanks.',
    source: 'sace',
    ownerUid: 'sace_institutional',
    trainerName: 'David Kowalski · SACE Faculty',
    category: 'Exam Preparation',
    level: 'B1 – C1',
    durationWeeks: 6,
    lessonCount: 4,
    priceAud: 240,
    isFree: false,
    thumbnailUrl: IMG_PTE,
    approvalStatus: 'approved',
    completionThresholdPct: 80,
    outcomes:
      'Maintain smooth natural pacing during Read Aloud & Describe Image\nCondense academic passages into one grammatical sentence\nStrengthen high-value Reading & Listening Fill in the Blanks\nManage strict computer-based timers calmly',
    rating: 4.8,
    modules: [
      {
        id: 'pte-p1',
        partLabel: 'Part 1',
        title: 'Speaking & Writing Integrated Tasks',
        lessons: [
          {
            id: 'pte-l1',
            title: 'Read Aloud Rhythm & Phrasing',
            durationMinutes: 20,
            type: 'audio',
            isPreview: true,
            summary: 'Group words into natural meaning chunks with steady pace.',
            notes: 'Read punctuation pauses gently, keep volume consistent, and avoid hesitating to self-correct minor slips.',
            resources: [],
            classworkPrompt: 'Mark natural pause breaks (/) across a 40-word news sentence.',
          },
          {
            id: 'pte-l2',
            title: 'Summarise Written Text (One Sentence)',
            durationMinutes: 24,
            type: 'activity',
            summary: 'Capture key points in 5–75 words ending with a single full stop.',
            notes: 'Link two core ideas using "while", "although", "whereas", or a clean relative clause. Check word count before submitting.',
            resources: [],
            classworkPrompt: 'Summarise in one 35–55 word sentence why urban tree canopies reduce summer heat stress.',
          },
        ],
      },
      {
        id: 'pte-p2',
        partLabel: 'Part 2',
        title: 'Reading & Listening High-Weight Items',
        lessons: [
          {
            id: 'pte-l3',
            title: 'Collocations for Reading Fill in the Blanks',
            durationMinutes: 26,
            type: 'reading',
            summary: 'Use grammatical clues and preposition patterns to eliminate distractors.',
            notes: 'Check the word immediately before and after each blank (e.g. "associated with", "capable of", "significant impact on").',
            resources: [],
            classworkPrompt: 'Create 5 example sentences using common academic adjective-preposition pairs.',
          },
          {
            id: 'pte-l4',
            title: 'Write from Dictation Precision',
            durationMinutes: 20,
            type: 'assessment',
            summary: 'Capture every content word and check plurals, articles, and spelling.',
            notes: 'Write from Dictation contributes strongly to both Listening and Writing scores. Focus on sentence meaning first, then grammar check.',
            resources: [],
            classworkPrompt: 'Explain your proofreading steps for the final 10 seconds after typing a dictated sentence.',
          },
        ],
      },
    ],
  },
  {
    courseId: 'trainer-business-english',
    title: 'Australian Workplace & Business English',
    subtitle: 'Confident emails, meetings, and job interviews for international professionals',
    description:
      'Created by SACE-approved trainer Priya Nair, this practical course prepares graduates and working professionals for Australian office culture, collaborative meetings, concise email etiquette, and behavioural interviews.',
    source: 'trainer',
    ownerUid: 'trainer_seed_priya',
    trainerName: 'Priya Nair · Approved Trainer',
    category: 'Business English',
    level: 'B1 – C1',
    durationWeeks: 5,
    lessonCount: 4,
    priceAud: 149,
    isFree: false,
    thumbnailUrl: IMG_BUSINESS,
    approvalStatus: 'approved',
    completionThresholdPct: 75,
    outcomes:
      'Write concise action-oriented workplace emails\nContribute persuasively in project meetings\nAnswer behavioural interview prompts using STAR\nNavigate polite Australian workplace feedback',
    rating: 4.8,
    modules: [
      {
        id: 'be-p1',
        partLabel: 'Part 1',
        title: 'Professional Emails & Tone',
        lessons: [
          {
            id: 'be-l1',
            title: 'Writing Clear Action-Oriented Emails',
            durationMinutes: 18,
            type: 'video',
            isPreview: true,
            summary: 'Lead with the purpose, keep paragraphs short, and make deadlines unmistakable.',
            notes: 'Australian workplace emails favor friendly directness over stiff archaic phrases ("Kindly revert at the earliest"). Use clear subjects and explicit next steps.',
            resources: [],
            classworkPrompt: 'Draft a concise 75-word follow-up email after a project meeting.',
          },
          {
            id: 'be-l2',
            title: 'Participating in Team Meetings',
            durationMinutes: 20,
            type: 'audio',
            summary: 'Interrupt politely, summarise options, and express constructive disagreement.',
            notes: 'Useful stems: "Could I jump in briefly?", "That makes sense — one extra angle to consider is…"',
            resources: [],
            classworkPrompt: 'Write three polite phrases to disagree with a proposal while keeping collaboration strong.',
          },
        ],
      },
      {
        id: 'be-p2',
        partLabel: 'Part 2',
        title: 'Job Interviews & Career Clarity',
        lessons: [
          {
            id: 'be-l3',
            title: 'STAR Method Storytelling',
            durationMinutes: 24,
            type: 'activity',
            summary: 'Structure Situation, Task, Action, and measurable Result smoothly.',
            notes: 'Spend 60% of your answer on the Actions YOU took and the concrete Result achieved.',
            resources: [],
            classworkPrompt: 'Write one STAR story demonstrating teamwork or problem-solving.',
          },
          {
            id: 'be-l4',
            title: 'Presentations & Signposting',
            durationMinutes: 22,
            type: 'assessment',
            summary: 'Open strongly, transition cleanly, and handle Q&A calmly.',
            notes: 'End Q&A answers by confirming you answered the question: "Does that address what you had in mind?"',
            resources: [],
            classworkPrompt: 'Draft a 60-second opening for a team update presentation.',
          },
        ],
      },
    ],
  },
  {
    courseId: 'trainer-pronunciation-clarity',
    title: 'Clear Speech & Pronunciation Clinic',
    subtitle: 'Free starter workshop on stress, rhythm, and natural connected speech',
    description:
      'Led by approved trainer Liam O’Connor, this focused clinic helps English learners reduce hesitation and speak with clearer word stress, vowel contrast, and natural intonation.',
    source: 'trainer',
    ownerUid: 'trainer_seed_liam',
    trainerName: "Liam O'Connor · Approved Trainer",
    category: 'Pronunciation',
    level: 'A2 – C1',
    durationWeeks: 4,
    lessonCount: 4,
    priceAud: 0,
    isFree: true,
    thumbnailUrl: IMG_PRONUNCIATION,
    approvalStatus: 'approved',
    completionThresholdPct: 75,
    outcomes:
      'Apply accurate syllable stress in multi-syllable words\nLink consonant-to-vowel boundaries smoothly\nUse rising and falling intonation for clear meaning\nSelf-monitor speaking pace with recorded feedback',
    rating: 4.8,
    modules: [
      {
        id: 'pr-p1',
        partLabel: 'Part 1',
        title: 'Stress & Intonation Foundations',
        lessons: [
          {
            id: 'pr-l1',
            title: 'Word Stress Patterns in Academic Words',
            durationMinutes: 16,
            type: 'audio',
            isPreview: true,
            summary: 'Hear how stressed syllables carry length, pitch, and clarity.',
            notes: 'Notice stress shifts: PHO-to-graph → pho-TOG-ra-phy → pho-to-GRAPH-ic. Unstressed vowels frequently relax into the schwa /ə/.',
            resources: [],
            classworkPrompt: 'Mark the stressed syllable in: development, opportunity, university, comfortable, environment.',
          },
          {
            id: 'pr-l2',
            title: 'Sentence Stress & Meaning Focus',
            durationMinutes: 18,
            type: 'video',
            summary: 'Stress content words while reducing helper words like to, for, and of.',
            notes: 'Content words (nouns, main verbs, adjectives) carry meaning. Function words stay light and quick.',
            resources: [],
            classworkPrompt: 'Underline the 4–5 content words you would stress in: "I am going to submit the report by Friday morning."',
          },
        ],
      },
      {
        id: 'pr-p2',
        partLabel: 'Part 2',
        title: 'Connected Speech Practice',
        lessons: [
          {
            id: 'pr-l3',
            title: 'Linking Sounds Naturally',
            durationMinutes: 17,
            type: 'audio',
            summary: 'Blend final consonants smoothly into following vowel sounds.',
            notes: 'Practice reading "pick it up" as "pi-ki-tup" and "an apple" as "a-napple".',
            resources: [],
            classworkPrompt: 'Write three short phrases from your day where consonant-to-vowel linking applies.',
          },
          {
            id: 'pr-l4',
            title: 'Intonation for Questions & Lists',
            durationMinutes: 16,
            type: 'assessment',
            summary: 'Signal completion vs continuation clearly to your listener.',
            notes: 'Yes/no questions generally rise at the end; information (Wh-) questions and statements generally fall.',
            resources: [],
            classworkPrompt: 'Record yourself in the Practice Lab Pronunciation tab and note two phrases to rehearse again.',
          },
        ],
      },
    ],
  },
];

export const ALL_INITIAL_LESSONS_COUNT = INITIAL_COURSES.reduce((acc, c) => acc + c.lessonCount, 0);

export function getCourseFlatLessons(course: Course) {
  return course.modules.flatMap((m) =>
    m.lessons.map((lesson) => ({ ...lesson, moduleId: m.id, partLabel: m.partLabel, moduleTitle: m.title }))
  );
}
