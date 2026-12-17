import registry from './registry.json'
import type { Profile } from '../../types/films'

interface Milestone {
  year: number
  title: string
  milestone: string
  id?: number
}

interface Reading {
  events?: Milestone[]
  landmark?: { filmId: number; era: string; label: string }
  subtitle: string
  intro: string
  essay: string
  traits: string[]
  reflection: string
  // Each entry pairs a release milestone with a viewing note, keyed by TMDB film ID.
  films: Record<number, [string, string]>
}
const writings: Record<string, Reading> = {
  'christopher-nolan': {
    subtitle: 'Time, Memory and Perception',
    intro:
      'A man studies a photograph for clues to his own life. Somewhere else a father watches his children grow old in a few minutes. Who gets to decide how long a moment lasts?',
    essay:
      'A cut between two rooms usually reassures us that the people in them share a present. Nolan takes that little agreement apart. In one room there is time for an entire adventure while in the other a van has barely begun to fall. The pleasure of keeping these clocks straight can sneak up on us as grief. By the time we understand the arithmetic of the water planet in Interstellar, somebody has already spent the years.',
    traits: ['Parallel clocks', 'Memory held in objects', 'The sound of a deadline'],
    films: {
      77: [
        'A story read backwards',
        'Each new scene makes us revise a judgement we made in good faith a minute earlier. Leonard has company in his confusion.',
      ],
      1124: [
        'Rivalry on the stage',
        'Two magicians read each other’s accounts. Watch how readily we trust a diary even when we know who was meant to find it.',
      ],
      155: [
        'A city under pressure',
        'The crosscutting turns a city into a set of simultaneous moral decisions. A long wait on a ferry carries the weight of an action sequence.',
      ],
      27205: [
        'Dreams inside a heist',
        'A falling van gives us a wonderfully simple clock against which to measure several impossible stretches of time.',
      ],
      157336: [
        'A family across time',
        'An inbox of messages makes relativity painfully domestic. Watch the face of the man who cannot interrupt the recording.',
      ],
      872585: [
        'History in fragments',
        'A question in a hearing can summon an entire landscape. The distance between private recollection and public testimony keeps shifting.',
      ],
    },
    reflection: 'Which minute would you ask to see again, knowing now what it cost somebody else?',
  },
  'denis-villeneuve': {
    subtitle: 'Silence, Scale and Atmosphere',
    intro:
      'Often the first thing we learn about a place is how very small a person looks trying to cross it.',
    essay:
      'There is a curious interval in a Villeneuve film between seeing something and learning how to look at it. A shape hangs above a field. People in protective clothing advance towards it with the solemnity of a procession. For a while we have only their pace and the sound of their breathing to suggest how afraid we ought to be. The landscape has borrowed the pulse of a body.',
    traits: [
      'Figures at the horizon',
      'Sound before explanation',
      'Thresholds and slow approaches',
    ],
    films: {
      46738: [
        'A family history in two journeys',
        'A swimming pool and a stretch of road belong to different chapters of a family history. A cut can bring those chapters startlingly close.',
      ],
      146233: [
        'Suspicion in suburbia',
        'Rain on a windscreen makes an ordinary street hard to read. The urge to see more clearly begins to feel dangerous.',
      ],
      273481: [
        'A border crossing',
        'Count the cars in the queue and then count the exits. Almost without noticing, we have adopted the anxious habits of the convoy.',
      ],
      329865: [
        'Learning a language',
        'The pause before a mark appears on glass lets us feel the vulnerability of waiting for an answer.',
      ],
      335984: [
        'A city of projections',
        'A giant advertisement bends towards a solitary figure. For an instant an industrial change of scale resembles a tender gesture.',
      ],
      693134: [
        'Power in the desert',
        'A voice reaches the far edges of an assembly. Watch how the arrangement of bodies turns an individual into a public image.',
      ],
    },
    reflection:
      'How long did you spend looking at the horizon before you thought to look behind you?',
  },
  'wong-kar-wai': {
    subtitle: 'Longing and Fleeting Moments',
    intro:
      'A date printed on a tin, a tune from the next flat, a clock above a counter. Love keeps unexpectedly precise records here.',
    essay:
      'We meet people in passing and come to recognise the routes they take. A stairway becomes familiar enough that we can begin to hope for an encounter before anyone has appeared. Wong lets the same music accompany several such journeys. It takes a change of dress to tell us how much time has gone by while we were waiting for two people to stop and speak.',
    traits: ['Repeated walks', 'Pop songs as private calendars', 'Glances through doorways'],
    films: {
      18311: [
        'A minute by the clock',
        'A young man asks a woman to remember one minute with him. A whole way of measuring affection fits inside that request.',
      ],
      11104: [
        'Two city romances',
        'At a snack counter the same song plays again. Repetition gives a stranger time to become part of somebody’s daily routine.',
      ],
      11220: [
        'Night work in Hong Kong',
        'Faces come almost close enough to touch the lens. The streets behind them seem to recede by several blocks.',
      ],
      18329: [
        'Lovers far from home',
        'A lamp projects a waterfall into a cramped room. An imagined journey becomes one more possession the couple must share.',
      ],
      843: [
        'A neighbourhood of witnesses',
        'Listen to the neighbours beyond the frame. Even a conversation between two people seems to require the cooperation of an entire building.',
      ],
      844: [
        'Memory becomes fiction',
        'A room number travels into a story about the future. Listen for the old attachments that have survived the change of tense.',
      ],
    },
    reflection:
      'If you walked down that stairway tomorrow, whose footsteps would you expect to hear?',
  },
  'wes-anderson': {
    subtitle: 'Order Within Chaos',
    intro:
      'Everything appears to have a place. Consider the effort it takes a family to keep returning to theirs.',
    essay:
      'The front of a house comes off and suddenly we can see everyone at once. We might expect this privileged view to settle a family argument. Instead we see how easy it is to live just above or below somebody for years and miss the essential business of their life. Anderson gives us a good long look at the arrangement before one unruly person steps across a dividing line.',
    traits: ['Frontal rooms', 'Inventories of belongings', 'Grief in a comic pause'],
    films: {
      9428: [
        'The family house',
        'Childhood rooms remain ready for their grown occupants. Each immaculate display is a slightly cruel reminder of an earlier promise.',
      ],
      421: [
        'A ship in cross section',
        'A tour of the ship lays out the crew like specimens. Soon everybody seems to need more privacy than the vessel can offer.',
      ],
      10315: [
        'A stop-motion household',
        'The animals sit down to eat with impeccable manners. Watch how quickly a mouthful undoes the distinction between dinner guest and wild creature.',
      ],
      83666: [
        'An island mapped by children',
        'A pair of fugitives packs with extraordinary care. Their luggage gives us an inventory of what they think adulthood will require.',
      ],
      120467: [
        'A hotel remembered',
        'The measured intervals between a bell, a door and an attendant’s arrival turn hospitality into choreography.',
      ],
      542178: [
        'A magazine on screen',
        'A change of page can change the whole shape of a picture. Each contributor seems to have brought a different set of margins.',
      ],
    },
    reflection: 'Which object would you have to move to make this perfect room feel like home?',
  },
  'martin-scorsese': {
    subtitle: 'Morality and Human Contradiction',
    intro:
      'Some of the most persuasive guides in cinema are people we would hesitate to follow out of the theatre.',
    essay:
      'A voice takes us into its confidence. Doors open, tables appear and we enjoy the ease of being recognised in a room where we know nobody. Scorsese gives that invitation real duration. It takes time to walk through the kitchen of a nightclub, time enough to enjoy the privilege and forget to ask who else has to work to make the entrance possible. The question tends to catch up with us later.',
    traits: ['Complicit narration', 'Movement through social worlds', 'Violence and its aftermath'],
    films: {
      103: [
        'A driver’s diary',
        'The windscreen gives Travis a moving picture of the city. His diary steadily narrows the range of things he is prepared to see.',
      ],
      1578: [
        'The ring and the apartment',
        'Listen for the difference between the roar around a fight and the dreadful quiet before a question at home.',
      ],
      769: [
        'An education in belonging',
        'Follow the entrance through the kitchen. The thrill of the unbroken passage is a small education in the appeal of influence.',
      ],
      1422: [
        'Two lives undercover',
        'A ringing phone can expose either side of the story. Suspense gathers around the effort of keeping a voice ordinary.',
      ],
      106646: [
        'Selling to the audience',
        'Jordan addresses us with the patience of a salesman. At what point do we begin to feel like prospective customers?',
      ],
      398978: [
        'Looking back from old age',
        'An old man takes his time telling a story. The long pauses give the people missing from his account a peculiar presence.',
      ],
    },
    reflection: 'When did you first think to question the person showing you around?',
  },
  'quentin-tarantino': {
    subtitle: 'Dialogue and Reinvention',
    intro:
      'A table, several chairs and a subject everyone thinks is safe. Listen for the moment the conversation changes hands.',
    essay:
      'In a Tarantino scene there is often one person who can afford to waste time. They can order another drink, ask about a turn of phrase or begin an anecdote from the very beginning. The others have to listen. That imbalance gives even a leisurely exchange a physical charge. Knowing the conventions of a western or a war film offers little protection when the person who controls the pace decides to change the genre.',
    traits: ['Conversation as leverage', 'Chapters out of sequence', 'Old genres in new company'],
    films: {
      500: [
        'A robbery in retrospect',
        'An argument about tipping gives each man a place at the table well before we understand his part in the robbery.',
      ],
      680: [
        'Intersecting crime stories',
        'Meeting a character again at an earlier hour makes an inconsequential breakfast feel like an unexpected reprieve.',
      ],
      184: [
        'A handover seen again',
        'A shopping centre exchange plays out from several positions. Each return gives another person the dignity of a plan.',
      ],
      16869: [
        'A war of accents',
        'In a cellar, the pronunciation of a word can command as much attention as a weapon. Notice who is permitted to ask questions.',
      ],
      68718: [
        'Performance in the western',
        'A rehearsed identity must survive an extended dinner. Listen to the effort of keeping an invented voice steady.',
      ],
      466272: [
        'A day in Hollywood',
        'The long drives leave room for radio jingles and stray glimpses of signs. A city returns through its least monumental sounds.',
      ],
    },
    reflection: 'Who had the power to leave the table first?',
  },
  'mani-ratnam': {
    subtitle: 'Love, Politics and Humanity',
    intro:
      'A public event enters a household. Listen for the first small change in the way two people address each other.',
    essay:
      'Ratnam is especially attentive to the distance between a declaration and the person meant to hear it. A speech travels across a crowd with ease. A few words between lovers may have to compete with a train. Songs open up a third kind of space, one in which a private feeling can occupy a whole landscape. Returning to the street afterwards, we carry some of that intimacy into the noise of public life.',
    traits: [
      'Private lives in political upheaval',
      'Songs that change the scale of feeling',
      'Crowds and intimate gestures',
    ],
    films: {
      29971: [
        'A neighbourhood and its protector',
        'The people who come to Velu for help also give him his authority. Watch how a room rearranges itself around a request.',
      ],
      29811: [
        'Friendship and divided loyalties',
        'The warmth of a friendship makes an ancient dilemma of loyalty feel immediate. A glance between the men can outweigh a public obligation.',
      ],
      21463: [
        'A marriage across languages',
        'A woman trying to make herself understood far from home gives a political conflict the very practical urgency of finding a translator.',
      ],
      26247: [
        'A family in a divided city',
        'The children move between two family traditions with an ease that makes the divisions outside their door especially painful.',
      ],
      49032: [
        'Cinema meets electoral politics',
        'A performer faces a crowd and the occasion changes almost imperceptibly. Where does the film audience end and the electorate begin?',
      ],
      49035: [
        'Marriage after courtship',
        'A passing train allows only seconds for recognition. The rush of those encounters lingers over the slower negotiations of married life.',
      ],
    },
    reflection: 'Which sounds from the street would still reach this room with the windows shut?',
  },
  'imtiaz-ali': {
    subtitle: 'Journeys of Self-Discovery',
    intro:
      'A stranger on a train can ask a question that nobody at home thinks to ask. The answer may last much longer than the journey.',
    essay:
      'Travel offers Ali’s characters a temporary freedom from being recognised. They can try out a story about themselves and watch a stranger respond to it. The more difficult experiment comes when the trip is over. Back in an office or at a family table, a familiar gesture can feel like a part learned years ago. Listen for the strain of returning to an old voice.',
    traits: [
      'Accidental travelling companions',
      'Stories people tell about themselves',
      'Songs as changes of direction',
    ],
    films: {
      11807: [
        'A missed train',
        'Geet talks enough for two travellers. As the journey continues, the ability to listen becomes a form of care that can pass between them.',
      ],
      19663: [
        'Courtship across generations',
        'Two accounts of modern love keep interrupting each other. The confidence of each generation in its own originality becomes a gentle joke.',
      ],
      79464: [
        'The making of a public voice',
        'A young musician imagines sorrow as a professional qualification. Listen to the distance between the applause and the feeling that produced the song.',
      ],
      252841: [
        'A road through open country',
        'The widening landscape makes a troubling counterpoint to captivity. The relief of open air raises difficult questions about the home left behind.',
      ],
      339274: [
        'A holiday identity',
        'Two strangers agree to invent themselves. Later, a routine day at work begins to look like the more elaborate performance.',
      ],
      1086729: [
        'A singer and his listeners',
        'Different witnesses try to account for the same singer. The audience becomes a complicated participant in the making of a reputation.',
      ],
    },
    reflection: 'What would you tell a travelling companion who would never meet your family?',
  },
  's-s-rajamouli': {
    subtitle: 'Myth, Spectacle and Emotion',
    intro:
      'Before a body can fly across an impossible distance, we have to know who is waiting on the other side.',
    essay:
      'Rajamouli often lets us rehearse a movement with our eyes. We see the drop, the length of a rope, the distance between two outstretched hands. Then comes a pause in which we can almost feel the weight of the task. The leap itself may cheerfully disregard physics. Its emotional force depends on how precisely we have been allowed to measure the separation.',
    traits: [
      'Action with legible geography',
      'Mythic repetitions',
      'Friendship expressed through movement',
    ],
    films: {
      79210: [
        'Exile and kinship',
        'A displaced community looks for protection while its strongest member looks for his mother. The difference in scale keeps the hero vulnerable.',
      ],
      23790: [
        'A bond across lifetimes',
        'A gesture of recognition has to travel between centuries. Repetition turns a physical sensation into evidence of a shared past.',
      ],
      148265: [
        'An insect’s point of view',
        'A familiar household object becomes formidable at the height of a fly. Revenge has to be imagined afresh at this tiny scale.',
      ],
      256040: [
        'A kingdom above a waterfall',
        'Repeated attempts to climb give the waterfall a history. By the time we look up again, the height has become a measure of desire.',
      ],
      350312: [
        'The past of a kingdom',
        'A royal decision passes through the faces of a crowd. Public allegiance becomes visible in the direction people turn.',
      ],
      579974: [
        'Two heroes in motion',
        'The bridge rescue gives two strangers a common rhythm before they have a shared language. Follow the instant each trusts the other to move.',
      ],
    },
    reflection: 'How much of the leap had you completed in your imagination before anyone moved?',
  },
  'bong-joon-ho': {
    subtitle: 'Class, Chaos and Human Contradiction',
    intro:
      'Who gets to stand at the window, and whose feet go past it? In a film by Bong Joon-ho, a floor plan can tell us a great deal about a social order.',
    essay:
      'Follow the rain downhill in Parasite. What passes for a change of weekend plans at one address becomes a question of shelter at another. Bong gives inequality a route we can walk. He also lets us laugh along the way, often at some embarrassingly familiar piece of human ingenuity. A change of tone can leave us wondering whose discomfort made the joke possible. In Mickey 17 the same dry logic reaches the body itself. If a worker can be replaced down to his memories, what exactly has the employer bought?',
    traits: [
      'Architecture as social evidence',
      'Comedy on the brink of dread',
      'Ordinary appetites in impossible situations',
      'The cost of being replaceable',
    ],
    films: {
      11423: [
        'A provincial investigation',
        'At a crime scene everyone seems to be standing in somebody else’s way. An almost comic failure to organise a field grows into a terrifying uncertainty about evidence.',
      ],
      30018: [
        'A mother investigates',
        'The camera stays close to a woman determined to protect her son. That proximity makes it surprisingly hard to judge what she is prepared to do.',
      ],
      110415: [
        'Class aboard a train',
        'Every door opens on a different social arrangement. Walking the length of a train becomes a remarkably literal way of reading an economy.',
      ],
      387426: [
        'A friendship enters the market',
        'A child knows an animal by its habits. A corporation knows it by its yield. The film keeps asking which vocabulary will decide its fate.',
      ],
      496243: [
        'Two homes in one city',
        'A staircase is an efficient way to get a laugh until we understand how many flights separate the two families. Watch what happens to the joke in the rain.',
      ],
      696506: [
        'Labour and the replaceable body',
        'The extraordinary business of printing another human being acquires the dreary familiarity of a shift change. Who owns the experience of the previous worker?',
      ],
    },
    reflection:
      'On your way out, look for the door through which the people who keep this building running arrive.',
  },
  'david-fincher': {
    subtitle: 'Precision and Obsession',
    intro:
      'A file lands squarely on a desk. The promise that everything in it can be put in order is enormously seductive.',
    essay:
      'Fincher gives the act of looking for evidence a rhythm of its own. A page turns, a photograph slides across a table, a cursor finds a name. It feels good to make progress at this steady rate. Only gradually do we notice how much of a life can disappear into the intervals between discoveries. The more exact the procedure, the harder it can be to recognise when it has ceased to help.',
    traits: ['The choreography of work', 'Unreliable accounts', 'Control slipping by degrees'],
    films: {
      807: [
        'Reading a crime scene',
        'A visit to a library briefly slows a pursuit. The quiet pleasure of sorting references sits uneasily beside the uses to which learning has been put.',
      ],
      550: [
        'A catalogue of possessions',
        'Labels appear beside the furniture as though a room could be read like a catalogue. The voice describing it seems just as carefully assembled.',
      ],
      1949: [
        'Years inside a case',
        'Watch what changes around the desks as the investigation continues. The case can stand still while an entire working life goes by.',
      ],
      37799: [
        'Friendship under examination',
        'An exchange that once passed in seconds can occupy hours of testimony. Speed and hindsight offer competing accounts of the same injury.',
      ],
      210577: [
        'A marriage in public',
        'A husband has to decide what expression belongs beside a photograph of his missing wife. A fraction of a smile becomes public evidence.',
      ],
      800158: [
        'A professional routine',
        'A voice lays out the rules of a job with absolute confidence. Keep a quiet count of the occasions when the body has other ideas.',
      ],
    },
    reflection: 'At what point would you close the file?',
  },
  'steven-spielberg': {
    subtitle: 'Wonder and Human Connection',
    intro:
      'We see someone looking up. For a few seconds their face is our only evidence of the extraordinary thing just outside the frame.',
    essay:
      'Spielberg is willing to spend precious time on the witness. A head turns, a pair of glasses comes off, another person is invited to look. By the time the view opens out we have already imagined its scale through the movements of a body. This exchange works for terror as well as delight. It also makes looking a social act. Almost immediately we want to know who else has seen what we have seen.',
    traits: [
      'The reaction before the spectacle',
      'A child’s height in an adult world',
      'Families assembled under pressure',
    ],
    films: {
      578: [
        'Watching the water',
        'A crowded beach supplies dozens of distractions. Trying to watch the water over other people’s shoulders makes us share the police chief’s exhausting vigilance.',
      ],
      601: [
        'A visitor in the suburbs',
        'From a child’s height, an adult can be a jangling set of keys. The strange visitor is often easier to read than the people looking for him.',
      ],
      329: [
        'A first encounter with dinosaurs',
        'A scientist gently turns a colleague’s head towards a sight he cannot describe. The small kindness of sharing a discovery precedes the spectacle.',
      ],
      424: [
        'Witnessing persecution',
        'From a hill overlooking the liquidation of the ghetto, a witness struggles to follow one child through a crowd. Distance offers no moral shelter.',
      ],
      857: [
        'A landing and a search',
        'Amid the noise of the landing, a sudden withdrawal of sound confines us to one man’s disorientation. The scale of the battle contracts to a body.',
      ],
      804095: [
        'A family behind the camera',
        'A boy editing family footage discovers that a picture can tell him more than he saw while taking it. The power to show it becomes a responsibility.',
      ],
    },
    reflection: 'Who would you turn to first if you saw something you could scarcely believe?',
  },
  'satyajit-ray': {
    subtitle: 'The Poetry of Ordinary Life',
    intro:
      'A boy is impatient to leave home. His mother listens for the sound of his return. How can a film give each of them all the time in the world?',
    essay: `In Aparajito, Apu has a timetable. There are trains to catch, classes to attend, books to get through. Sarbajaya, his mother, measures a visit by how little of it remains. Watch Karuna Banerjee listening to her son. She can let a question die away almost before we hear it. For a moment we may wish the boy would look up. We remember, too, the exhilaration of being young and wanted elsewhere.

Ray’s humanism makes room for that small failure of attention. It matters that we have already been children with Apu and Durga, walking through tall grass in Pather Panchali. From their height the countryside is full of possible discoveries. For the woman who must feed them, the same sky holds a threat of rain. A change of viewpoint can carry the weight of a family argument.

An illustrator learns how much of a life will fit inside a border. Adapting Rabindranath Tagore for Charulata, Ray gives a lonely reader a pair of opera glasses. A street becomes a succession of little pictures she can select for herself. When she trains the lenses on her husband inside the house, the distance between them is suddenly very funny. Then he passes out of sight. Ray the screenwriter has told us how this marriage feels before the couple have exchanged a word.

Look at the care with which these interiors are furnished. In The Music Room a chandelier needs a gathering beneath it to justify its splendour. In The Big City a household has to find space for the unfamiliar authority of a woman’s pay packet. Across two very different Bengali families, an inherited idea of who belongs at the centre of the room is coming under pressure.

Listen, too, to who gets to make music. A landlord can summon performers to his home. In the fantasy The Adventures of Goopy and Bagha, two wandering musicians can bring an army to a halt. Ray composed the songs himself. The comic pleasure of seeing an entire world keep time with a pair of outsiders is as much a part of his art as the silence after a train has gone.

For audiences abroad who first encountered Indian cinema through the Apu films, the invitation was unusually intimate. To follow this one child into adulthood was to learn the changing geography of a Bengali home, down to where someone might stand to wait. Within Indian cinema, Ray kept returning to the question of who could leave that home, earn a living, write a story or choose a life of their own.`,
    traits: [
      'Two ways of seeing a household',
      'A thought held in a glance',
      'Music that changes who holds power',
    ],
    landmark: { filmId: 5801, era: 'horizons', label: 'Cinema Through Time · Era III' },
    films: {
      5801: [
        'A village seen from childhood',
        'In the first movement of the trilogy, Durga leads and Apu strains to keep up. A hum in a telegraph pole makes the world beyond the fields audible before the children can see it. Ray finds an adventure in the act of listening.',
      ],
      897: [
        'A widening distance',
        'The second film lets us feel the pull of an education and the cost of waiting at home. Notice how often a doorway frames Sarbajaya alone. The space beside her seems to keep the dimensions of her son.',
      ],
      896: [
        'The Apu Trilogy is complete',
        'In Apur Sansar, the last of the three films, a hairpin turns up in the bed of a young man accustomed to waking alone. The smallest alteration to a familiar room admits another life into Apu’s story.',
      ],
      822: [
        'A patron and his disappearing world',
        'In Jalsaghar, the camera leaves the musicians to study their listener. A finger keeping time reveals the landlord’s real understanding of the music. It also lets us see how badly he needs to be seen understanding it.',
      ],
      35790: [
        'Tagore’s fiction becomes a moving point of view',
        'As Charu swings in the garden, the camera shares her arc. For a few breaths we feel the ease of her movement and the certainty of returning to the same spot. Ray gives a writer’s restless imagination a physical rhythm.',
      ],
      60567: [
        'Working life on the streets of Calcutta',
        'Watch Madhabi Mukherjee rehearse the manner of a saleswoman at a stranger’s door. In Mahanagar, each new threshold gives Arati another chance to try out a voice she might eventually bring home.',
      ],
    },
    events: [
      {
        year: 1943,
        title: 'An education in looking',
        milestone:
          'After studying art at Santiniketan, Ray enters advertising in Calcutta. The following year, book illustration brings him to an abridged edition of Bibhutibhushan Bandyopadhyay’s Pather Panchali.',
      },
      {
        year: 1950,
        title: 'A possibility glimpsed in London',
        milestone:
          'Seeing Vittorio De Sica’s Bicycle Thieves strengthens Ray’s resolve to film the novel on location. He develops the project while still working in advertising.',
      },
      {
        year: 1956,
        title: 'Bengal at Cannes',
        milestone:
          'Pather Panchali receives the festival’s Prix du document humain, a year after its Indian release.',
      },
      {
        year: 1969,
        title: 'A musical fairy tale',
        milestone:
          'Ray writes the songs and music for The Adventures of Goopy and Bagha, a comedy about two musicians with a gift for stopping wars.',
      },
      {
        year: 1992,
        title: 'An honorary Academy Award',
        milestone:
          'The Academy honours Ray’s lifetime of filmmaking. The award prompts a sustained effort to preserve his films.',
      },
      {
        year: 2015,
        title: 'Apu returns to the screen',
        milestone:
          'The Academy Film Archive and the Criterion Collection restore the trilogy from surviving film elements, bringing the three films back to cinemas together.',
      },
    ],
    reflection: 'When someone leaves a room, how long do you stay with the person who remains?',
  },
}

export const directors = registry.map((person) => {
  const writing = writings[person.slug]!
  const essentials = person.films.map((film) => {
    const [milestone, note] = writing.films[film.id]!
    return { ...film, milestone, note }
  })
  const career: Milestone[] = [...essentials, ...(writing.events ?? [])]
  career.sort((a, b) => a.year - b.year)
  return { ...person, ...writing, essentials, career }
})
export type Director = (typeof directors)[number]
export function chronological(films: Profile['films'], oldest: boolean) {
  return [...films].sort((a, b) =>
    a.year === b.year
      ? a.title.localeCompare(b.title)
      : a.year === null
        ? 1
        : b.year === null
          ? -1
          : (a.year - b.year) * (oldest ? 1 : -1),
  )
}
