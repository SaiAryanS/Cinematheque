import type { Slug } from './regions'
import extra from './films.json'
import { landmarks, type Landmark, type LandmarkId } from '../timeline/content'

type AtlasId = LandmarkId | (keyof typeof extra extends `${infer N extends number}` ? N : never)
export const films: Record<AtlasId, Landmark> = { ...landmarks, ...extra }
type Work = [AtlasId, string, { title: string; themes: string[] }?]
interface Gallery {
  geography: string
  essay: string
  movement: string
  reading: string
  hero: number
  works: [Work, ...Work[]]
  related: Slug
  era: string
  guests?: number[]
}
export const galleries: Record<Slug, Gallery> = {
  india: {
    geography: 'Bengal, the Hindi screen, Tamil Nadu and Telugu cinema',
    essay:
      'A train first announces itself to two children through a vibration in the countryside. Half a century later, two strangers struggling to cross India in Anbe Sivam could use a reliable timetable. Each journey begins with the pleasure of a new companion. Each asks who can afford to move freely.\n\nIn the 1950s, while Ray followed children through the fields of Bengal, K. V. Reddy’s team in Madras was making a palace obey the rules of a folk tale. The camera could discover a world on a village path or invent one on a studio floor.\n\nThese encounters cross several film industries. From the Bengali village of Pather Panchali to the Tamil voices of Bombay in Nayakan, language carries traces of home into unfamiliar surroundings. Listen for the change when a conversation becomes a song. A declaration that would embarrass two friends in plain speech can suddenly be sung at the top of their lungs.',
    movement: 'Parallel Cinema and the popular song',
    reading:
      'Ray’s close attention to domestic labour helped open a path for Indian Parallel Cinema. Hindi popular films made their own social arguments through spectacle. Compare the outlaw friendship in Sholay with the itinerant politics of Tamil comedy in Anbe Sivam. Listen for the way a journey opens up a voice in Imtiaz Ali’s Hindi romances and in the Telugu love songs of Sita Ramam. The Oscar for “Naatu Naatu” from S. S. Rajamouli’s RRR brought another Telugu musical encounter to international attention in 2023.',
    guests: [71276, 147021],
    hero: 0,
    era: 'parallel',
    related: 'iran',
    works: [
      [
        5801,
        'Durga knows where to find fruit and how to keep a secret. By following her through the village, Ray lets a child draw a map quite different from the one her neighbours would draw.',
      ],
      [
        158023,
        'Listen to the rhythm of a wedding feast. In “Vivaha Bhojanambu”, stop-motion gives the food a part in the song. Marcus Bartley’s black-and-white photography picks out the gleam of vessels against a vast palace set. For all the scale of this Telugu mythological classic, its comedy still feels close to home. Even a giant from the world of the Mahabharata knows the pleasure of inspecting the wedding menu.',
      ],
      [
        12259,
        'A motorcycle and sidecar turn a duet into an argument about balance. The two friends can trade places, sing in unison and still leave room for a spectacular disagreement.',
      ],
      [
        29971,
        'Watch the crowds around Velu. A reputation takes shape in how far people stand from him and how quickly a private exchange can become a public hearing.',
      ],
      [
        26910,
        'Delays give two travellers time to irritate one another. Listen for the instant a comic interruption becomes an opening for a serious question about belief.',
      ],
      [
        45316,
        'In Jamshedpur, the discipline of the factory follows a boy home. His verses offer another way of dividing up the day, with pauses of his own choosing.',
      ],
      [
        253533,
        `Few films carry the weight of a family's history as gracefully as Manam. Through reincarnation, destiny and relationships that transcend lifetimes, Vikram Kumar transforms an imaginative premise into an intimate celebration of human connection.

Uniting three generations of the Akkineni family, the film became a deeply personal tribute to one of Telugu cinema's most enduring artistic legacies. As Akkineni Nageswara Rao's final film, its reflections on love, mortality and continuity acquired a poignancy beyond the screen.

With its nonlinear storytelling, emotional sincerity and evocative score by Anup Rubens, Manam embodies Telugu cinema's remarkable ability to unite narrative experimentation with mainstream appeal. It is both a celebration of family and a testament to cinema's power to preserve what time takes away.`,
        {
          title: 'When Cinema Becomes a Family Legacy',
          themes: [
            'Reincarnation and destiny',
            'Intergenerational relationships',
            'Family and cinematic legacy',
            'Love beyond mortality',
            'Nonlinear storytelling',
            'Telugu popular cinema',
          ],
        },
      ],
      [
        894803,
        'A letter has a voice here, and a landscape to travel through. A change of address can alter the meaning of a tender phrase without changing a word.',
      ],
    ],
  },
  japan: {
    geography: 'Tokyo, provincial households and imagined worlds',
    essay:
      'A visitor in Tokyo Story must find somewhere to sit. In Seven Samurai an entire village must decide where a stranger can stand. Watch the way a group rearranges itself to accommodate a new arrival. A family can be both generous and painfully short of space. A community can need the very people it mistrusts.\n\nThe postwar studio cinema of Ozu and Kurosawa gives us two different measures of social change. One holds the camera near the floor as generations drift apart. The other follows bodies through rain so dense that the boundaries of a village almost disappear.',
    movement: 'Domestic drama, period film and animation',
    reading:
      'The family drama and the samurai film both test obligations inherited from the past. In Harakiri, even the arrangement of an audience becomes a matter of honour. Animation gives Takahata and Miyazaki the freedom to invent the weight of every object. A sweet tin and a train above water make two very different kinds of absence tangible.',
    hero: 2,
    era: 'japan',
    related: 'mainland-china-and-taiwan',
    works: [
      [
        548,
        'Sunlight flickers across the lens as we enter a forest. Even the ground seems unsteady before the testimony begins. Which account made you most conscious of the camera?',
      ],
      [
        18148,
        'A cut to an empty room gives a visit an afterlife. Ozu leaves us just enough time to hear the ordinary noises that conversation had covered.',
      ],
      [
        346,
        'Learn the village by watching it prepare. Once the rain begins, a familiar gate or slope can tell us more about danger than a shouted order.',
      ],
      [
        14537,
        'The courtyard is immaculate. Kobayashi keeps returning to its geometry until the distance between one kneeling man and his listeners feels like an accusation.',
      ],
      [
        12477,
        'An animator has drawn every tiny movement of a child at play. The care lavished on those gestures gives wartime scarcity a scale we can grasp.',
      ],
      [
        129,
        'A bathhouse full of impossible creatures runs on recognisable chores. Pay attention to the way a girl learns to lift, scrub and carry her share of the place.',
      ],
    ],
  },
  'south-korea': {
    geography: 'Seoul, provincial towns and the borderlands',
    essay:
      'In a house on a hillside, rain is beautiful to watch. Down the slope the same storm is an emergency. The cruel joke in Parasite depends on an exact understanding of how water travels through Seoul. Bong Joon-ho has been teaching us that geography with every flight of stairs.\n\nThe films gathered here often change genre just as we settle into a comfortable position. A police comedy asks us to account for official violence. A romance invites us to conduct surveillance. The pleasure of recognising a familiar form becomes a reason to examine our own curiosity.',
    movement: 'Contemporary Korean genre cinema',
    reading:
      'From the rural investigation in Memories of Murder to the elusive evidence in Burning, a mystery can expose the limits of what one class knows about another. Park Chan-wook turns that uncertainty into elaborate games of perspective. The international reach of this generation became especially visible when Parasite won Best Picture at the 2020 Academy Awards.',
    hero: 5,
    era: 'korea',
    related: 'hong-kong',
    works: [
      [
        11423,
        'At a crime scene the investigators struggle to keep onlookers out. Bong packs so many small failures into a single wide shot that laughter catches us off guard.',
      ],
      [
        670,
        'A corridor seen side on makes every exhausted pause visible. The longer the camera holds, the harder it becomes to enjoy a fight as an effortless display of skill.',
      ],
      [
        290098,
        'A change of viewpoint sends us back through a house we thought we knew. Doors and screens have been editing the story on behalf of its occupants.',
      ],
      [
        491584,
        'At dusk a figure dances against a landscape losing its detail. Lee lets a shift in the available light become a question about how much we really saw.',
      ],
      [
        496243,
        'From a basement window, passers-by appear in fragments. Remember the height of that first view when the film offers you an uninterrupted stretch of lawn.',
      ],
      [
        705996,
        'A detective imagines himself inside the room he watches. A cut abolishes the distance between observation and desire with unnerving ease.',
      ],
    ],
  },
  'hong-kong': {
    geography: 'Kowloon, Hong Kong Island and the spaces between',
    essay:
      'A shopping centre offers Jackie Chan several storeys of glass, railings and dangerous possibilities. For Wong Kar-wai a food counter is already wide enough to keep two people apart. In both cases we have to learn the premises. Which way does the escalator run? Who can see through that window?\n\nThese films follow the commercial city through the 1980s and 1990s and into a new century. Shift work keeps the lights on and puts lovers on incompatible schedules. A crowded pavement offers a little privacy to anyone prepared to keep moving.',
    movement: 'Action choreography and the Hong Kong New Wave',
    reading:
      'Alongside the experiments of the Hong Kong New Wave and its successors, stunt teams and crime filmmakers made the city a laboratory for movement. Chan lets us see a fall in full. Wong smears the surrounding rush into trails of colour. John Woo suspends a gunfight long enough for an exchange of looks between friends.',
    hero: 2,
    era: 'hongkong',
    related: 'france',
    works: [
      [
        9056,
        'Scan the edges of a shot before the stunt begins. The handrail you barely noticed is about to become a route through space, and perhaps a very bad idea.',
      ],
      [
        11471,
        'A coat, a matchstick and a particular way of walking turn friendship into a public performance. Woo makes the smallest breach of that cool pose matter.',
      ],
      [
        11104,
        'At the snack bar a song keeps starting again. Repetition lets us hear a worker making a private world in a place where everybody can walk in.',
      ],
      [
        11220,
        'A wide lens lets a face fill the screen while the city recedes at a dizzying angle. Physical proximity has rarely looked so lonely.',
      ],
      [
        843,
        'Each trip to buy noodles offers another chance to meet on the stairs. Listen to the recurring music for an intimacy the neighbours cannot overhear.',
      ],
      [
        10775,
        'Two men must listen for the slightest hesitation in a voice. A mobile phone makes it possible to be dangerously present in two places at once.',
      ],
    ],
  },
  'mainland-china-and-taiwan': {
    geography: 'Two film histories, from Taipei to the Yangtze',
    essay:
      'From an apartment in Taipei, Edward Yang finds a second city reflected in the glass. On the banks of the Yangtze, Jia Zhangke watches workers dismantle buildings whose outlines still describe the rooms inside. These are two different ways of photographing a place that is slipping out of reach.\n\nTaiwan New Cinema emerged in the 1980s with filmmakers including Yang and Hou Hsiao-hsien. Their family histories move between private recollection and contested public memory. On the mainland, Fifth Generation directors such as Zhang Yimou and Chen Kaige approached history through strikingly different forms of staging, from the enclosed courtyard to the opera stage.',
    movement: 'Taiwan New Cinema and the Fifth Generation',
    reading:
      'The two traditions have distinct institutions and histories. Their films have also travelled through international partnerships. Try following a single architectural line across this pairing. A doorway can conceal a political rupture in Hou, enforce a household hierarchy in Zhang or divide several simultaneous lives in Yang.',
    hero: 3,
    era: 'possibility',
    related: 'japan',
    works: [
      [
        49982,
        'A family gathers while crucial events arrive as voices and reports. Hou asks us to recognise the pressure of public history in the gaps between domestic scenes.',
      ],
      [
        10404,
        'Light travels around the compound by strict appointment. A lantern can transform a room into the focus of every other woman’s attention.',
      ],
      [
        10997,
        'Watch the labour behind a graceful turn on stage. Chen follows the discipline of opera into lives repeatedly unsettled by political upheaval.',
      ],
      [
        25538,
        'A boy photographs the backs of heads. His modest proposal to show people what they cannot see is a key to Yang’s patient observation of Taipei.',
      ],
      [
        79,
        'A story changes colour in the retelling. The precision of a duel makes each version persuasive even when the versions cannot all be true.',
      ],
      [
        2346,
        'People pick their way through a town being dismantled. Jia lets the search for a familiar address measure the human consequences of a changing river.',
      ],
    ],
  },
  france: {
    geography: 'Paris, its outer suburbs and the Atlantic coast',
    essay:
      'Cléo has two hours to fill in Paris. The young men in La Haine have a whole day and a rather different relationship to the police. Put their walks side by side. Who can idle in a café, who is asked to move along, and who has the money to get home?\n\nFor critics who became directors in the French New Wave, the idea of the auteur made a filmmaker’s recurring choices worth arguing over. A jump in time or a glance into the lens could feel as personal as handwriting. Agnès Varda finds another sort of signature in the attention she gives a stranger passing through the frame.',
    movement: 'The New Wave and the politics of looking',
    reading:
      'The liberty to interrupt a story survives in very different forms. Kassovitz brings the restlessness of a music video to social realism. Jeunet colours a neighbourhood to match a private fancy. Sciamma slows a love story to the pace of a portrait sitting, giving the sitter time to study the painter.',
    hero: 5,
    era: 'french',
    related: 'hong-kong',
    works: [
      [
        147,
        'The camera keeps pace with a running boy. For as long as the movement lasts, the institutions that have tried to define him cannot quite catch up.',
      ],
      [
        269,
        'A conversation continues while the street behind a passenger skips ahead. Godard makes the pieces missing from a drive feel like part of its speed.',
      ],
      [
        499,
        'A singer rehearses a song and the room seems to disappear. Varda lets an ordinary working session open briefly onto a private fear.',
      ],
      [
        406,
        'A camera sails outward with the sound of a DJ’s mix. For a moment the housing estate becomes a shared listening space larger than any single apartment.',
      ],
      [
        194,
        'The crack of a spoon against burnt sugar belongs to a catalogue of secret pleasures. Jeunet gives a character’s tastes the force of a colour scheme.',
      ],
      [
        531428,
        'Count the glances needed to paint a face from memory. The model has been counting too, and her account of the encounter may change yours.',
      ],
    ],
  },
  italy: {
    geography: 'Rome, the roads south and a village cinema in Sicily',
    essay:
      'A bicycle disappears into the circulation of a city. A decade later a journalist can travel all night through fashionable Rome and still find himself going round in circles. De Sica and Fellini both know how easily the crowd can swallow a person. The cost of getting lost has changed.\n\nPostwar Italian Neorealism took the search for work and shelter into streets where daily business could intrude on a carefully prepared shot. Fellini’s modernist cinema turned that porous border inward. A childhood memory might interrupt a working day as casually as a stranger crossing the road.',
    movement: 'Neorealism, modernism and popular memory',
    reading:
      'Italian productions travelled far beyond these streets. Leone reimagined the American western through an international cast and stretches of Spanish landscape. Tornatore makes the local picture house a place where imported images enter an intimate history. The audience supplies a second soundtrack of its own.',
    hero: 1,
    era: 'neorealism',
    related: 'india',
    works: [
      [
        5156,
        'A father searches a market for one bicycle among hundreds of interchangeable parts. A child at his side keeps drawing our eye back to the particular man who needs it.',
      ],
      [
        439,
        'Flashbulbs create a brief intimacy between strangers. Fellini follows the people who manufacture these moments of glamour into the long hours between them.',
      ],
      [
        422,
        'A director tries to organise a film while his memories insist on joining the cast. Watch how smoothly a piece of set dressing can become a passage into childhood.',
      ],
      [
        429,
        'Leone cuts from a landscape to the smallest movement around an eye. Morricone’s music holds those incompatible distances together in the same breath.',
      ],
      [
        11216,
        'Look away from the projected image and study the seats. A village learns when to laugh, protest and lean forward by watching its neighbours.',
      ],
      [
        637,
        'Benigni asks what a comic performance can shield a child from. The distance between the game and the horror the audience recognises makes this a difficult experiment in point of view.',
      ],
    ],
  },
  'united-kingdom': {
    geography: 'English railway towns, Edinburgh and journeys abroad',
    essay:
      'Listen for the voices permitted to tell a British story. A woman on a railway platform conducts a confession almost entirely in her head. In Edinburgh a young man addresses us with the velocity of an advertisement before we have had time to judge him. Both narrators would like a little control over what we think of them.\n\nBetween these voices lies a cinema of remarkable differences in scale. David Lean moves from adapting Noël Coward’s intimate stage drama to arranging an army in the desert. Carol Reed takes a British thriller into the occupied streets of Vienna. The locations are only one part of these films’ identities. Their casts and production partnerships cross borders too.',
    movement: 'Social realism and independent voices',
    reading:
      'The attention British social realism gives to housing, work and regional speech takes a musical turn in the youth films here. A record collection offers a vocabulary for belonging. Dancing can also mark a boy out in a mining community. Shane Meadows listens closely to the moment a group’s welcome acquires conditions.',
    hero: 0,
    era: 'rules',
    related: 'germany',
    works: [
      [
        851,
        'The timetable gives two people permission to meet and a reason to part. Listen for the station announcements cutting across thoughts that cannot be spoken aloud.',
      ],
      [
        1092,
        'A zither skips over the ruins of Vienna. Its jaunty indifference invites us to enjoy a city whose dark corners ought to put us on our guard.',
      ],
      [
        947,
        'A figure approaches across a shimmer of heat. Lean makes the time it takes to recognise a person part of the political unease of the encounter.',
      ],
      [
        627,
        'Renton’s voice races ahead while his body struggles to keep up. The collision between sales pitch and physical comedy gives the film its abrasive momentum.',
      ],
      [
        71,
        'A foot stamps in anger and finds a rhythm. The streets of a mining town become rehearsal space for a movement Billy has yet to name.',
      ],
      [
        11798,
        'A haircut and a pair of boots offer instant membership in a group. Meadows studies the more demanding tests of loyalty that can follow a change of clothes.',
      ],
    ],
  },
  'united-states': {
    geography: 'Hollywood, New York, Boston and an imagined multiverse',
    essay:
      'A newsreel promises to explain a man in a few minutes. Citizen Kane spends the rest of its running time putting that confidence in doubt. The resources of classical Hollywood, from a cavernous set to an almost invisible cut, are turned to the task of making one life harder to summarise.\n\nThe New Hollywood directors of the 1970s found a similar opening inside familiar genres. A family celebration can serve as the first chapter of a crime film. A taxi ride can lock us inside a driver’s dangerous account of a city. The ease with which a story carries us along makes it worth asking who is steering.',
    movement: 'New Hollywood and independent storytelling',
    reading:
      'Independent films of the 1990s found drama in the rhythms of apparently idle talk, from a diner conversation to a session with a therapist. In Everything Everywhere All at Once, the challenges of translating between generations of a Chinese American family survive every change of genre and universe.',
    hero: 5,
    era: 'hollywood',
    related: 'south-korea',
    works: [
      [
        15,
        'A boy plays in the snow behind the adults discussing his future. Deep focus makes it possible to keep watching the very person excluded from the conversation.',
      ],
      [
        238,
        'Wedding music reaches a dark office in fragments. The distance between the party and the desk tells us how family affection and business share an address.',
      ],
      [
        103,
        'Rain on a windscreen dissolves New York into streaks of colour. Scorsese makes it disturbingly easy to mistake a driver’s private vision for a portrait of the city.',
      ],
      [
        680,
        'Two men discuss the local names of fast food. Tarantino gives the detour enough time to become a small film of its own before the demands of the plot return.',
      ],
      [
        489,
        'On a park bench a conversation gradually changes hands. Van Sant waits before showing the listener, letting us register how much work it takes to sit still.',
      ],
      [
        545611,
        'A laundromat contains a family business, a translation service and a stage for competing futures. Watch how an absurd prop becomes familiar enough to carry an apology.',
      ],
    ],
  },
  germany: {
    geography: 'Weimar studios, a divided Berlin and the city remembered',
    essay:
      'A painted shadow in Caligari has the disconcerting property of staying put when a person moves. By the time Fritz Lang made M, a tune could follow someone through the streets even when the camera lost sight of him. The experiments of Weimar cinema taught spectators to distrust the most ordinary clues to a person’s whereabouts.\n\nLater filmmakers inherited cities physically and politically transformed by dictatorship, war and division. In the West German cinema of Fassbinder, a crowd can hold perfectly still and make two people feel unwelcome. Wenders imagines an observer who can cross a divided Berlin and hear its inhabitants think.',
    movement: 'Expressionism and New German Cinema',
    reading:
      'German Expressionism made inner disturbance visible in walls and windows. Decades later, filmmakers associated with New German Cinema used melodrama and the wandering camera to ask who could feel at home in the Federal Republic. The Lives of Others looks back at East Germany through a much more troubling form of listening.',
    hero: 4,
    era: 'expressionism',
    related: 'united-kingdom',
    works: [
      [
        234,
        'A narrow street seems to lean towards the people in it. Try locating the source of a painted shadow and see how quickly the town defeats your sense of direction.',
      ],
      [
        19,
        'Workers change shifts in a formation as regular as the machinery. Lang makes a city’s division of labour visible in the direction a lift travels.',
      ],
      [
        832,
        'A whistle continues where an image might have ended. Sound gives an unseen figure a presence in the street and turns the audience into anxious listeners.',
      ],
      [
        216,
        'Two people sit at a table surrounded by empty chairs. Fassbinder keeps the onlookers at a distance so that the space between the groups becomes almost physical.',
      ],
      [
        144,
        'Above Berlin, stray thoughts arrive like overlapping radio stations. A shift in the texture of the image asks what an immortal listener might give for the sense of touch.',
      ],
      [
        582,
        'Headphones allow one man to inhabit another household’s evenings. The film makes us notice how readily we join him in interpreting an ambiguous sound.',
      ],
    ],
  },
  iran: {
    geography: 'Village paths, Tehran apartments and roads out of the city',
    essay:
      'A school exercise book turns a path between villages into a moral problem. How far should a child travel to keep a friend out of trouble? The adults have plenty to say about obedience and very little time to hear the question. Abbas Kiarostami gives it the duration of a journey.\n\nFrom the village in The Cow to the apartment in A Separation, these films take seriously the explanations people offer one another. A small community can collaborate in a deception out of kindness. Several people can describe the same incident honestly and still leave a judge with an impossible decision.',
    movement: 'The Iranian New Wave and the uncertain witness',
    reading:
      'Dariush Mehrjui’s The Cow is a landmark of the Iranian New Wave. A later experiment, Close-Up, brings people involved in an actual court case back before the camera to play themselves. A spare frame leaves us free to study a face, but it gives us no guarantee that we can read it.',
    hero: 1,
    era: 'independence',
    related: 'italy',
    works: [
      [
        43984,
        'A village tries to decide what a neighbour can bear to hear. The camera moves among the faces of the neighbours until the group itself becomes a fragile character.',
      ],
      [
        49964,
        'A zigzag path up a hill measures a child’s persistence. Each return to the same view lets us feel how much daylight his errand has cost.',
      ],
      [
        30017,
        'People re-enact an encounter in which one of them claimed to be a filmmaker. The camera grants him a new role even as the court examines the old one.',
      ],
      [
        30020,
        'A passenger appears to look directly at a driver we rarely see beside him. Kiarostami builds a conversation from separate spaces and leaves us to imagine the distance between them.',
      ],
      [
        21334,
        'One pair of shoes has to keep two school schedules. Majidi turns the wait at the end of an alley into a daily cliffhanger.',
      ],
      [
        60243,
        'A doorway conceals part of an argument. When the questions begin, the limits of our own view become as important as the reliability of anyone’s answer.',
      ],
    ],
  },
  'latin-america': {
    geography: 'Three separate histories in Argentina, Brazil and Mexico',
    essay:
      'In Buenos Aires a teacher must learn to question the account of the past she has accepted at home. In Rio de Janeiro a woman earns money writing down other people’s accounts of themselves. In Mexico City a domestic worker moves through a family history that depends on her labour. Who gets to leave a record?\n\nArgentina’s cinema of memory returns here to the violence of dictatorship and the long pursuit of accountability. The Brazilian films trace unequal access to movement and to the means of telling a story. In Mexico, Alfonso Cuarón sets private recollection beside public events the people in the foreground can barely comprehend.',
    movement: 'Political memory and the travelling image',
    reading:
      'The Official Story brought Argentine reckoning with the dictatorship to an international audience, winning the foreign language film Oscar in 1986. Compare its investigation of a single family with the competing narrators of Brazilian crime cinema and the wandering gaze of a Mexican road movie. These are three starting points in a much larger region.',
    hero: 5,
    era: 'borders',
    related: 'united-states',
    works: [
      [
        29263,
        'A history teacher is used to deciding what counts as evidence. In the intimacy of a family conversation, that authority begins to look much less secure.',
      ],
      [
        666,
        'Travellers dictate letters in a noisy Rio station. Salles holds each face long enough for a private address to stand out from the public rush.',
      ],
      [
        1391,
        'As three travellers talk, the camera drifts towards lives beyond their car. A narrator quietly measures the gap between the holiday they experience and the country they cross.',
      ],
      [
        598,
        'A photograph can offer a way into a community and a way out. Follow the changes in speed when a young observer gains access to a camera.',
      ],
      [
        25376,
        'An investigation resumes in the act of writing it down. Campanella lets a look linger long enough to trouble the neat account a retired official hopes to produce.',
      ],
      [
        426426,
        'Water crosses the tiles of a courtyard and briefly holds a passing aeroplane. The reach of Cuarón’s memory begins with the work of cleaning a floor.',
      ],
    ],
  },
}
