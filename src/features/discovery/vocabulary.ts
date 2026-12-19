export const prompts = [
  'A love that never quite happened',
  'Stories about finding yourself',
  'Films that feel like a dream',
  'Beautifully photographed Indian cinema',
  'Loneliness in crowded cities',
  'Quiet films about ordinary people',
  'An adventure beyond our world',
  'Something that feels like nostalgia',
]

// Editorial associations reference museum records, never separate copies of the films.
export const concepts = {
  Nostalgia: [
    'nostalgic|looking back|childhood memories',
    [11216, 105, 441717, 455470, 253533, 459713],
  ],
  Longing: [
    'yearning|unrequited|missed connections|never quite happened|unfulfilled love',
    [843, 191714, 666277, 441717, 205017, 894803, 455470, 11104, 76, 851],
  ],
  Melancholy: [
    'melancholic|bittersweet|wistful|sad',
    [843, 191714, 205017, 441717, 455470, 894803, 666277, 334541, 18148, 491584],
  ],
  Grief: ['bereavement|loss|mourning', [334541, 12477, 592898, 38, 5801]],
  Hope: ['hopeful|uplifting|inspiring|feel good', [278, 1402, 489, 191714, 26910]],
  Identity: [
    'finding yourself|self discovery|finding myself|find myself|self knowledge',
    [45316, 489, 207, 129, 116745, 603, 545611, 147],
  ],
  Family: [
    'families|parents|father|mother|siblings',
    [5801, 18148, 253533, 45316, 592898, 545611, 60243, 12477, 238],
  ],
  Friendship: ['friends|buddy|companionship', [12259, 26910, 579974, 489, 278, 207]],
  Isolation: [
    'loneliness|lonely|alone|alienation',
    [191714, 11104, 11220, 843, 103, 78, 334541, 491584],
  ],
  'City life': [
    'urban|crowded cities|city streets|metropolis',
    [11104, 11220, 191714, 843, 103, 78, 19, 147],
  ],
  'Coming of age': [
    'growing up|adolescence|teenage|youth',
    [45316, 207, 5801, 147, 129, 71, 11798],
  ],
  Memory: [
    'memories|remembering|remembrance',
    [38, 11216, 441717, 455470, 253533, 426426, 843, 459713],
  ],
  Existentialism: ['existential|meaning of life|human existence', [62, 78, 603, 335984, 30020]],
  'Moral ambiguity': [
    'morally ambiguous|moral dilemma|ethical',
    [60243, 29971, 238, 496243, 11423, 10775, 548],
  ],
  Wonder: [
    'awe|beyond our world|outer space|magical|cosmic',
    [157336, 62, 11, 775, 129, 87827, 158023, 14784],
  ],
  Surrealism: ['surreal|dream|dreamlike|dreamy|dreams', [129, 422, 234, 38, 14784, 545611, 62]],
  Atmospheric: [
    'atmosphere|moody|atmospheric storytelling',
    [843, 78, 335984, 491584, 11220, 205017, 29971],
  ],
  'Visual experimentation': [
    'experimental|unconventional visuals|experimental editing',
    [26317, 19, 234, 422, 11220, 27205, 545611],
  ],
  'Visual poetry': [
    'beautifully photographed|cinematography|visually stunning|painterly|beautiful visuals',
    [5801, 158023, 205017, 894803, 29971, 843, 87827, 335984, 14784, 120467],
  ],
  'Ordinary life': [
    'quiet|ordinary people|everyday|slice of life|gentle|understated',
    [5801, 18148, 191714, 5156, 426426, 43984, 499],
  ],
} satisfies Record<string, [string, number[]]>
export type Concept = keyof typeof concepts
export const pathways: [string, Concept, string, number][] = [
  [
    'The Art of Longing',
    'Longing',
    'The distance between two people, measured in glances and missed meetings.',
    843,
  ],
  [
    'Finding Yourself',
    'Identity',
    'A classroom, a factory, a strange new town. Who might you become there?',
    45316,
  ],
  ['Worlds Beyond Our Own', 'Wonder', 'Follow a journey past the limits of the familiar.', 62],
  [
    'The Beauty of Ordinary Life',
    'Ordinary life',
    'Watch a small gesture become the centre of a story.',
    5801,
  ],
  [
    'Memories That Remain',
    'Memory',
    'How a place, a face or a song can bring an entire life back into focus.',
    253533,
  ],
  [
    'Cinema as Visual Poetry',
    'Visual poetry',
    'Read a frame through its colours, light and rhythms.',
    158023,
  ],
]
export const countries: Record<string, string> = {
  IN: 'india|indian',
  JP: 'japan|japanese',
  KR: 'south korea|korean',
  HK: 'hong kong',
  CN: 'china|chinese',
  TW: 'taiwan|taiwanese',
  FR: 'france|french',
  IT: 'italy|italian',
  GB: 'british|united kingdom|uk',
  US: 'american|usa|united states',
  DE: 'germany|german',
  IR: 'iran|iranian',
  MX: 'mexico|mexican',
  BR: 'brazil|brazilian',
  AR: 'argentina|argentine',
  ES: 'spain',
}
export const languages: Record<string, string> = {
  en: 'English',
  te: 'Telugu',
  ta: 'Tamil',
  hi: 'Hindi',
  bn: 'Bengali',
  ml: 'Malayalam',
  kn: 'Kannada',
  mr: 'Marathi',
  ja: 'Japanese',
  ko: 'Korean',
  fr: 'French',
  it: 'Italian',
  es: 'Spanish',
  de: 'German',
  fa: 'Persian',
  zh: 'Mandarin',
  cn: 'Cantonese',
  pt: 'Portuguese',
}
export const genreWords: Record<string, string> = {
  Romance: 'romance|romances|romantic|love story|love stories',
  Drama: 'drama|dramas|dramatic',
  Comedy: 'comedy|comedies|funny',
  Adventure: 'adventure|adventures',
  Action: 'action',
  Crime: 'crime|gangster',
  Thriller: 'thriller|thrillers|suspense',
  Horror: 'horror|scary',
  Animation: 'animated|animation|anime',
  Fantasy: 'fantasy',
  Mystery: 'mystery|mysteries',
  Documentary: 'documentary|documentaries',
  'Science Fiction': 'science fiction|sci fi|scifi',
  War: 'war',
  Music: 'musical|music',
  Western: 'western',
  History: 'historical|history',
  Family: 'family friendly',
}
export const genreHints: Record<string, number[]> = {
  Romance: [843, 191714, 441717, 205017, 455470, 894803, 666277, 76, 38, 192558, 313369, 851],
  Adventure: [157336, 11, 775, 87827, 129, 14784, 116745, 105],
  'Science Fiction': [62, 157336, 11, 78, 335984, 603, 105, 27205],
  Drama: [45316, 5801, 18148, 489, 334541, 207, 592898, 60243],
  Comedy: [26910, 545611, 105],
  Animation: [129, 12477],
  Crime: [29971, 238, 103, 10775],
  Action: [579974, 12259, 603],
  Fantasy: [129, 158023, 14784],
}

// Retrieval leads only. A film must still supply evidence when ranked.
export const leads: Record<Concept, string[]> = {
  'Ordinary life': ['slice of life', 'everyday life'],
  Nostalgia: ['nostalgia', 'childhood', 'memory', 'returning home', 'past relationships'],
  Longing: ['unrequited love', 'separation', 'missed opportunity', 'lost love'],
  Melancholy: ['melancholy', 'sadness'],
  Grief: ['grief', 'bereavement'],
  Hope: ['hope', 'second chance'],
  Identity: ['self-discovery', 'belonging', 'personal transformation', 'identity'],
  Family: ['family relationships', 'family'],
  Friendship: ['friendship', 'best friend'],
  Isolation: ['loneliness', 'alienation', 'emotional distance', 'isolation'],
  'City life': ['urban life', 'city life'],
  'Coming of age': ['coming of age', 'adolescence'],
  Memory: ['memory', 'reminiscence'],
  Existentialism: ['existentialism', 'existential crisis'],
  'Moral ambiguity': ['moral dilemma', 'moral ambiguity'],
  Wonder: ['outer space', 'magical realism'],
  Surrealism: ['surrealism', 'dream'],
  Atmospheric: ['atmospheric', 'noir'],
  'Visual experimentation': ['experimental film', 'nonlinear timeline'],
  'Visual poetry': ['poetic', 'visual poetry'],
}
