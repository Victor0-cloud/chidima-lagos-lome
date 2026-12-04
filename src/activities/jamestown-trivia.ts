export type TriviaCategory = 'history' | 'travel';

export interface TriviaQuestion {
  id: string;
  category: TriviaCategory;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  points: number;
  explanation: string;
}

export interface TriviaSession {
  category: TriviaCategory;
  questions: TriviaQuestion[];
  currentIndex: number;
  correctCount: number;
  totalPoints: number;
  lastSelected: number | null;
  lastCorrect: boolean | null;
  lastExplanation: string;
  completed: boolean;
}

export const JAMESTOWN_TRIVIA_BANK: TriviaQuestion[] = [
  {
    id: 'gh-james-fort-origin',
    category: 'history',
    prompt: 'When and by whom was James Fort originally built in Jamestown, Accra?',
    options: [
      '1673 by the English Royal African Company',
      '1482 by Portuguese navigators at Elmina',
      '1957 at Ghana Independence Square',
      '1890 as a cocoa railway depot',
    ],
    correctIndex: 0,
    points: 120,
    explanation:
      'James Fort was built in 1673 by the Royal African Company of England beside Ga fishing neighbourhoods in Accra. (Historic accuracy note: James Fort is an Accra fortified trading post and colonial-era prison—not Ouidah’s Porte du Non-Retour.)',
  },
  {
    id: 'gh-lighthouse-bands',
    category: 'history',
    prompt: 'What makes the 1932 Jamestown Lighthouse immediately recognizable along Accra’s Atlantic cliff?',
    options: [
      'Tall cylindrical stone tower painted in bold red and white horizontal bands',
      'Floating wooden barge anchored in Korle Lagoon',
      'Blue mud-brick minaret tower',
      'Glass geodesic observatory dome',
    ],
    correctIndex: 0,
    points: 110,
    explanation:
      'Standing roughly 28 metres high, the 1932 Jamestown Lighthouse replaced an 1871 beacon and guides ships with its crisp red-and-white maritime stripes.',
  },
  {
    id: 'gh-ga-mashie-fishing',
    category: 'history',
    prompt: 'Directly below James Fort and the lighthouse terrace, what daily Ga Mashie community life lines the cove?',
    options: [
      'Hand-carved wooden fishing canoes (pirogues) landing along the surf shore',
      'Snow-capped alpine cable cars',
      'Deep-water container mega-cranes only',
      'Desert camel caravans arriving at noon',
    ],
    correctIndex: 0,
    points: 100,
    explanation:
      'Jamestown’s historic shoreline remains one of Accra’s liveliest artisanal fishing harbours, with painted wooden boats and coastal smokehouses below the bluff.',
  },
  {
    id: 'gh-distinct-monuments',
    category: 'history',
    prompt: 'Which architectural note keeps James Fort historically distinct from Ouidah, Benin landmarks?',
    options: [
      'Ouidah hosts the Door of No Return beach arch; James Fort is Accra’s 17th-century bastion fort beside the lighthouse',
      'James Fort is located inland in Burkina Faso',
      'James Fort is a 1990s shopping mall',
      'They are the same building moved between cities',
    ],
    correctIndex: 0,
    points: 130,
    explanation:
      'Keeping each landmark distinct respects West African heritage: Ouidah features La Porte du Non-Retour in Benin, while Jamestown combines 1673 bastioned James Fort and the 1932 lighthouse in Accra.',
  },
  {
    id: 'tr-ecowas-coast',
    category: 'travel',
    prompt: 'Driving overland west from Lagos toward Accra crosses which three West African coastal & Sahel neighbours in order on this route?',
    options: [
      'Benin, Togo, and Burkina Faso into Paga, northern Ghana',
      'Kenya, Uganda, and Rwanda',
      'Morocco, Algeria, and Tunisia',
      'Namibia, Botswana, and Zimbabwe',
    ],
    correctIndex: 0,
    points: 100,
    explanation:
      'Chidima’s route heads through Benin (Seme to Hillacondji), Togo (Lomé north to Cinkassé), and Burkina Faso (Ouagadougou south to Paga) into Ghana.',
  },
  {
    id: 'tr-ouaga-monument',
    category: 'travel',
    prompt: 'In Ouagadougou, Burkina Faso, what traditional vessel inspires the top and base shapes of Monument aux Héros Nationaux?',
    options: [
      'The African calabash gourd, symbolizing peace and remembrance',
      'An ancient Roman aqueduct',
      'A Venetian gondola',
      'A Swiss clock pendulum',
    ],
    correctIndex: 0,
    points: 120,
    explanation:
      'Architect Pierre Goudiaby Atepa incorporated an overturned calabash at the base and an upright calabash of peace at the summit of the 55-metre monument.',
  },
  {
    id: 'tr-grand-bassam',
    category: 'travel',
    prompt: 'Why is Grand-Bassam east of Abidjan celebrated by travellers along the Côte d’Ivoire coast?',
    options: [
      'Historic coastal town architecture, UNESCO heritage district, golden beaches, and lagoon-front restaurants',
      'Highest volcanic glaciers in Africa',
      'World’s northernmost fjord harbour',
      'Underground bullet-train hub',
    ],
    correctIndex: 0,
    points: 110,
    explanation:
      'Grand-Bassam blends historic coastal avenues with lively golden beaches along Route d’Azuretti—including Assoyam Beach overlooking Atlantic surf.',
  },
  {
    id: 'tr-dakar-corniche',
    category: 'travel',
    prompt: 'Which coastal lighthouse and hillside monument welcome overlanders arriving at the western tip of Senegal?',
    options: [
      'Phare des Mamelles and the African Renaissance Monument in Dakar',
      'Table Mountain and Cape Agulhas',
      'Mount Kilimanjaro and Zanzibar Stone Town',
      'Aswan High Dam and Luxor Temple',
    ],
    correctIndex: 0,
    points: 120,
    explanation:
      'Dakar’s Corniche Ouest curves beneath the twin volcanic Mamelles hills crowned by the 1864 Phare des Mamelles lighthouse and the bronze Renaissance Monument.',
  },
];

export class TriviaManager {
  static start(category: TriviaCategory): TriviaSession {
    const questions = JAMESTOWN_TRIVIA_BANK.filter((q) => q.category === category);
    return {
      category,
      questions,
      currentIndex: 0,
      correctCount: 0,
      totalPoints: 0,
      lastSelected: null,
      lastCorrect: null,
      lastExplanation: '',
      completed: false,
    };
  }

  static submitAnswer(session: TriviaSession, optionIndex: number): TriviaSession {
    if (session.completed || session.lastSelected !== null) return session;
    const q = session.questions[session.currentIndex];
    if (!q) return { ...session, completed: true };
    const isCorrect = optionIndex === q.correctIndex;
    const earned = isCorrect ? q.points : 25;
    return {
      ...session,
      correctCount: session.correctCount + (isCorrect ? 1 : 0),
      totalPoints: session.totalPoints + earned,
      lastSelected: optionIndex,
      lastCorrect: isCorrect,
      lastExplanation: q.explanation,
    };
  }

  static advance(session: TriviaSession): TriviaSession {
    if (session.currentIndex + 1 >= session.questions.length) {
      return { ...session, completed: true };
    }
    return {
      ...session,
      currentIndex: session.currentIndex + 1,
      lastSelected: null,
      lastCorrect: null,
      lastExplanation: '',
    };
  }
}
