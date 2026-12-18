import catalogue from './films.json'
import references from './sources.json'

export interface RecordLabel {
  id: number
  title: string
  year: number
  premiere?: number
  fixtureId?: number
}
export interface Landmark extends RecordLabel {
  language: string
  original: string | null
  poster: string | null
  backdrop: string | null
  directors: { id: number; name: string }[]
}

export const films: Record<number, RecordLabel> = catalogue
type FilmKey = keyof typeof catalogue
export type LandmarkId = {
  [K in FilmKey]: (typeof catalogue)[K] extends Landmark
    ? K extends `${infer Id extends number}`
      ? Id
      : never
    : never
}[FilmKey]
export const landmarks: Record<LandmarkId, Landmark> = catalogue
export const sources: Record<number, { name: string; url: string }> = references

type Movement = {
  title: string
  context: string
  kind: 'Movement' | 'Tradition'
  text: string
  examples: number[]
  sources: number[]
}
export const movements = {
  expressionism: {
    title: 'German Expressionism',
    context: 'Germany · 1920s',
    kind: 'Movement',
    text: 'A street tilts, a window narrows to a slit. Painted shadows and distorted sets let a building share the unease of the person walking through it.',
    examples: [234, 19],
    sources: [1],
  },
  montage: {
    title: 'Soviet Montage',
    context: 'Soviet Union · 1920s',
    kind: 'Movement',
    text: 'A cut can make an argument. Eisenstein sets bodies against the machinery of power. Vertov finds a common rhythm in the blink of an eye and the working of a camera.',
    examples: [643, 26317],
    sources: [2],
  },
  neorealism: {
    title: 'Italian Neorealism',
    context: 'Italy · Mid-1940s to early 1950s',
    kind: 'Movement',
    text: 'The street becomes a place to meet people whose work and housing are precarious. Location shooting and the presence of nonprofessional performers bring the contingencies of daily life into the story.',
    examples: [307, 5156],
    sources: [3],
  },
  japan: {
    title: 'Japanese post-war cinema',
    context: 'Japan · Late 1940s to 1960s',
    kind: 'Tradition',
    text: 'A period of remarkably different approaches to life in groups. Compare the low, patient views of a family gathering in Ozu with the shifting lines of villagers and warriors in Kurosawa.',
    examples: [18148, 346],
    sources: [5],
  },
  parallel: {
    title: 'Indian Parallel Cinema',
    context: 'India · Roots in the 1950s, flowering in the 1970s and 1980s',
    kind: 'Movement',
    text: 'Across several languages, filmmakers gave sustained attention to work, caste and the distribution of power within households. Ray’s rural Bengal provides an early point of reference for the later movement.',
    examples: [5801, 171492],
    sources: [6, 47],
  },
  french: {
    title: 'French New Wave',
    context: 'France · Late 1950s and 1960s',
    kind: 'Movement',
    text: 'Location work, conspicuous edits and a fondness for quoting other movies return a sense of improvisation to familiar stories. A Paris street can interrupt a plot with a life of its own.',
    examples: [147, 269],
    sources: [4, 39],
  },
  hollywood: {
    title: 'New Hollywood',
    context: 'United States · Late 1960s to early 1980s',
    kind: 'Movement',
    text: 'Within a changing studio business, directors tested the limits of familiar genres. The crime family could become a domestic epic and the beach holiday a lesson in collective fear.',
    examples: [238, 578],
    sources: [7, 30],
  },
  hongkong: {
    title: 'Hong Kong New Wave',
    context: 'Hong Kong · Late 1970s and 1980s',
    kind: 'Movement',
    text: 'Filmmakers turned a fresh eye on contemporary life, moving between popular genres and political observation. In these two works by Ann Hui, following a mystery and bearing witness both involve piecing together lives from partial accounts.',
    examples: [176219, 72445],
    sources: [41, 8],
  },
  dogme: {
    title: 'Dogme 95',
    context: 'Denmark and beyond · 1995–2005',
    kind: 'Movement',
    text: 'A manifesto turned limits into a working method. Handheld cameras, actual locations and sound recorded with the image leave little shelter from an awkward encounter.',
    examples: [309, 452],
    sources: [9],
  },
  korea: {
    title: 'Contemporary South Korean cinema',
    context: 'South Korea · Late 1990s to the present',
    kind: 'Tradition',
    text: 'No single programme unites these filmmakers. One strand, visible in Bong Joon-ho’s work, uses sudden turns from comedy to dread to expose tensions in a workplace, a police force or a family.',
    examples: [11423, 496243],
    sources: [48, 29],
  },
} satisfies Record<string, Movement>

type Work = [LandmarkId, string, LandmarkId?]
export interface Era {
  id: string
  start: number
  end: number | null
  title: string
  surface: 'paper' | 'midnight' | 'burgundy'
  intro: string
  language: string
  hero: 0 | 1 | 2 | 3
  works: [Work, Work, Work, Work]
  developments: [string, string][]
  movements: (keyof typeof movements)[]
  sources: number[]
}
export const eras: Era[] = [
  {
    id: 'origins',
    start: 1895,
    end: 1927,
    title: 'The Birth of an Art Form',
    surface: 'midnight',
    hero: 3,
    intro:
      'A few seconds of movement might once have filled a programme with wonder. Soon a locomotive will share the frame with a comedian, and whole cities will be built for the camera.',
    language:
      'Watch the edge of the frame. A cut can make a person vanish. Keaton can get a laugh by keeping the camera far enough back for us to see exactly where he ought to go next.',
    works: [
      [
        775,
        'A rocket lands in the eye of a moon with a face. Méliès gives an astronomical journey the intimate scale and impeccable timing of a practical joke.',
      ],
      [
        234,
        'Look for a straight path through the painted town. The scenery has begun to tell us how little we can trust the account we are hearing.',
      ],
      [
        961,
        'Keaton lets us see the man, the moving engine and the obstacle in the same shot. We have just enough time to solve the problem wrongly. The physical risk of the stunt and the exact timing of the joke are there for us to measure, without a spoken explanation.',
      ],
      [
        19,
        'Workers change shifts in ranks. Far above them, traffic moves between towers. Lang makes a social division legible in the height of a building.',
      ],
    ],
    developments: [
      [
        '1895 · Projection',
        'The Lumière brothers present moving pictures to a paying audience in Paris. One exhibition among many experiments in projecting motion.',
      ],
      [
        'Silent era · Performance',
        'Live music and sound effects accompany many screenings. The same print can sound different in another town.',
      ],
      [
        '1920s · Editing',
        'Soviet filmmakers explore how the collision of separate shots can produce an idea that neither image contains alone.',
      ],
      [
        '1926 · Physical comedy',
        'Clyde Bruckman and Buster Keaton direct The General, coordinating a railway chase with the precise timing of silent comedy.',
      ],
    ],
    movements: ['expressionism', 'montage'],
    sources: [49, 34, 13, 1, 2],
  },
  {
    id: 'voices',
    start: 1927,
    end: 1949,
    title: 'When Pictures Found Their Voice',
    surface: 'paper',
    hero: 2,
    intro:
      'A voice can now travel with a face from one theatre to another. Listen to a song in a Hollywood café, then step into the bustle of a Roman street. Whose lives can a talking picture bring within earshot?',
    language:
      'Listen for an entrance before you see it. In noir, shadows can conceal the speaker even after the cut. On a crowded street a voice has to compete with the rest of the city.',
    works: [
      [
        3082,
        'A factory boss can address his workers through a screen. Chaplin saves a different kind of eloquence for the hands of a man who cannot stop tightening bolts.',
      ],
      [
        15,
        'A child plays in the snow through a distant window while adults settle his future in the foreground. Depth lets us choose which part of the conversation to watch.',
      ],
      [
        289,
        'In a crowded café, a song brings private loyalties into the open. Watch how a series of close views turns the room into a community.',
      ],
      [
        5156,
        'At a crossing in Rome a father has to remember that his son has shorter legs. De Sica’s location work gives such small adjustments the weight of a moral decision. In the traffic of a real street, who has time to look after whom?',
      ],
    ],
    developments: [
      [
        'Late 1920s · Adoption',
        'Studios and cinemas invest in synchronised sound. The transition takes years and silent techniques survive it.',
      ],
      [
        '1930s · Colour',
        'Three-strip Technicolor expands the range of screen colour alongside a thriving black-and-white cinema.',
      ],
      [
        '1940s · Style',
        'The crime pictures later grouped as film noir make a distinctive home for morally uncertain protagonists and high-contrast lighting.',
      ],
      [
        '1948 · Italian Neorealism',
        'Vittorio De Sica films Bicycle Thieves on the streets of Rome, following a search for the means to earn a living.',
      ],
    ],
    movements: ['neorealism'],
    sources: [50, 13, 38, 12, 25],
  },
  {
    id: 'horizons',
    start: 1950,
    end: 1959,
    title: 'The World Beyond Hollywood',
    surface: 'burgundy',
    hero: 2,
    intro:
      'A festival audience encounters a Japanese period drama. In Bengal, two children run through a field to see a train. In a Madras studio, a wedding feast takes flight. Indian filmmakers are discovering what a camera can reveal on location and what it can conjure on a set.',
    language:
      'A dancer leads the camera down a studio street. Two children guide it through tall grass. In Mayabazar the camera can stay perfectly still while the dishes move. Watch how much of the joke depends on knowing exactly where everything was a moment ago.',
    works: [
      [
        872,
        'Hollywood looks back at its awkward encounter with the microphone in glorious Technicolor. A kerb, a lamppost and a puddle become partners in a dance. Watch how the camera keeps pace with a man whose happiness has spilled out into the street.',
      ],
      [
        346,
        'Before the rain and the fighting, there is the patient work of getting to know a village. By the time it comes under attack we have learned the cost of losing each entrance.',
      ],
      [
        5801,
        'A distant sound draws Apu and Durga away from home. Ray gives the walk to the railway line the time it might take a child to discover a world.',
      ],
      [
        158023,
        'In “Vivaha Bhojanambu”, the wedding sweets seem as eager to be eaten as Ghatotkacha is to eat them. Stop-motion tricks give real food comic timing. Marcus Bartley’s camera makes the palace sets glow, yet Savitri can upstage all that splendour with a glance. Here is a secret of this Telugu favourite’s long life. A tale drawn from the world of the Mahabharata sounds wonderfully like a quarrel at a family wedding.',
        459713,
      ],
    ],
    developments: [
      [
        '1951 · Circulation',
        'Rashomon wins the Golden Lion at Venice, drawing new international attention to Japanese filmmaking.',
      ],
      [
        '1952 · Studio craft',
        'Gene Kelly and Stanley Donen turn the technical difficulties of early sound recording into the subject of an MGM musical.',
      ],
      [
        '1953 · Exhibition',
        'The Robe brings CinemaScope to theatres. The wide screen offers directors a new space in which to arrange bodies.',
      ],
      [
        '1955 · Indian art cinema',
        'Satyajit Ray’s debut Pather Panchali brings the rhythms of rural Bengal to the centre of a feature film.',
      ],
      [
        '1957 · Studio illusion',
        'K. V. Reddy makes Mayabazar in Telugu and Tamil. Elaborate palace sets, trick photography and wedding songs bring mythological fantasy into the rhythms of domestic comedy. The selection here is the Telugu version.',
      ],
    ],
    movements: ['japan', 'parallel'],
    sources: [51, 5, 26, 6, 60, 61],
  },
  {
    id: 'rules',
    start: 1960,
    end: 1969,
    title: 'Breaking the Rules',
    surface: 'paper',
    hero: 3,
    intro:
      'A journey across Paris loses pieces of time. A director walks into his memories. A gunfight waits for the music. How far can a filmmaker stretch the interval between two shots?',
    language:
      'A jump in time can feel as casual as a glance out of a car window. A smooth match between shapes can conceal centuries. A cut from one pair of eyes to another can make a second last almost indefinitely.',
    works: [
      [
        269,
        'The view behind a passenger keeps jumping forward while the conversation continues. Godard lets us feel the missing seconds.',
      ],
      [
        422,
        'A filmmaker trying to begin a picture finds himself crowded by recollections. Fellini lets an unfinished work take the shape of the mind avoiding it.',
      ],
      [
        429,
        'Leone gives a stretch of empty ground and the twitch of an eyelid equal billing. As the close-ups tighten, listen for the handover from silence to Morricone’s music. The western duel has become a contest over who can bear to wait.',
      ],
      [
        62,
        'A spacecraft seems to keep time with a waltz. The precision of the movement gives an unfamiliar technology the air of a social ritual.',
      ],
    ],
    developments: [
      [
        '1960 · Editing',
        'Breathless brings conspicuous jump cuts into a French New Wave crime story.',
      ],
      [
        '1963 · Modernism',
        'In 8½, Fellini moves between a film production, dreams and childhood memories without giving each a separate visual border.',
      ],
      [
        '1966 · Italian western',
        'Sergio Leone and composer Ennio Morricone give the familiar gunfight an extended musical structure.',
      ],
      [
        '1968 · Effects',
        'The carefully staged space travel of 2001 places extended effects sequences at the heart of the storytelling.',
      ],
    ],
    movements: ['french'],
    sources: [52, 39, 32, 40],
  },
  {
    id: 'auteurs',
    start: 1970,
    end: 1979,
    title: 'The Age of the Auteur',
    surface: 'midnight',
    hero: 1,
    intro:
      'A family wedding, a village under threat, a crowded beach and two suns over a farm. Four ways into popular genres, each bearing the mark of a particular imagination.',
    language:
      'Listen to the space around a hero. Wedding music continues beyond an office door. A voice travels across a ravine. Two alternating notes warn us of something moving beneath the water.',
    works: [
      [
        238,
        'The celebration outside and the transactions inside share a single house. Coppola lets us enjoy the family’s hospitality before we can untangle its obligations.',
      ],
      [
        12259,
        'The rocky approaches to Ramgarh belong to a western, the banter to a comedy of friendship. Ramesh Sippy leaves time for the two registers to become inseparable.',
      ],
      [
        578,
        'A low travelling shot gives us a swimmer’s legs from below. A cut to the beach takes away that knowledge, yet a few notes can bring the danger back. One of the defining summer blockbusters makes an extraordinary resource of what it keeps off screen.',
      ],
      [
        11,
        'A vast ship passes overhead for long enough to make us wonder where it ends. The adventure begins by giving us a place beneath it.',
      ],
    ],
    developments: [
      [
        'Early 1970s · Studios',
        'New Hollywood directors find room inside studio production for ambiguous central characters and personal readings of established genres.',
      ],
      [
        '1975 · Hindi cinema',
        'Sholay draws on the western, combining action with songs, comic interludes and a story of friendship.',
      ],
      [
        'Mid-decade · Distribution',
        'The summer success of Jaws helps establish a model for the modern blockbuster.',
      ],
    ],
    movements: ['hollywood', 'hongkong'],
    sources: [53, 7, 14, 30],
  },
  {
    id: 'possibility',
    start: 1980,
    end: 1989,
    title: 'The Cinema of Possibility',
    surface: 'paper',
    hero: 0,
    intro:
      'A city assembled from miniatures and a childhood drawn into being. What persuades us to believe in a place when we know how carefully each piece of it has been made?',
    language:
      'Follow a recurring object. A clock tower lets us compare two moments in the life of a town. In animation, even the changing contents of a small tin can mark the passage of time.',
    works: [
      [
        78,
        'Rain, smoke and advertising light gather on the surfaces of an imagined city. The detective story gives us an excuse to explore it at walking pace.',
      ],
      [
        105,
        'Look at the town square twice. A change of shopfront or a familiar name lets the audience discover the joke before the traveller does.',
      ],
      [
        29971,
        'Mani Ratnam measures the rise of a Tamil gangster through the changing needs of his neighbours. Protection and dependence come to occupy the same street.',
      ],
      [
        12477,
        'Notice the care Takahata takes over the way a little girl occupies herself with a sweet tin. Animation preserves the weight and rhythm of a child’s play. In wartime, the very precision of that ordinary pleasure gives grief a shape.',
      ],
    ],
    developments: [
      [
        '1982 · Practical effects',
        'Miniature models and matte paintings supply depth to the city of Blade Runner.',
      ],
      [
        '1982 · Hong Kong',
        'Ann Hui’s Boat People brings the political experience of displacement into the Hong Kong New Wave.',
      ],
      [
        '1987 · Tamil cinema',
        'Nayakan relocates the gangster epic to a Tamil community in Bombay, tracing power through several generations.',
      ],
      [
        '1988 · Japanese animation',
        'Isao Takahata’s Grave of the Fireflies brings the experience of two children in wartime Japan to feature animation.',
      ],
    ],
    movements: ['hongkong'],
    sources: [54, 35, 8, 15],
  },
  {
    id: 'independence',
    start: 1990,
    end: 1999,
    title: 'A New Independence',
    surface: 'burgundy',
    hero: 0,
    intro:
      'An audience can be persuaded to believe in an extinct animal. Can a young man persuade a stranger to trust him? This decade makes room for both experiments.',
    language:
      'A dinosaur has height when an actor’s gaze has to climb to find its head. At the other end of the scale, a pause before answering can tell us that a familiar defence has begun to give way.',
    works: [
      [
        329,
        'A pair of glasses comes off before we see the dinosaur. Spielberg gives a new kind of screen creature an introduction as old as the reaction shot.',
      ],
      [
        680,
        'An ordinary diner becomes a place we can visit twice. The second visit asks us to reconsider what counted as an ending the first time.',
      ],
      [
        489,
        'Watch how long Gus Van Sant lets two people sit together after a clever answer has failed. A glance and an unguarded laugh do the work of another page of dialogue. Here is the intimate scale of American independent cinema in a decade of digital spectacle.',
      ],
      [
        603,
        'The viewpoint travels around a body suspended in midair. For an instant the camera appears to have an entirely different relationship to time than the people it observes.',
      ],
    ],
    developments: [
      [
        '1993 · Digital imagery',
        'Jurassic Park brings computer-generated dinosaurs into live-action photography.',
      ],
      [
        '1994 · Independent distribution',
        'The success of Pulp Fiction strengthens the position of Miramax and widens the audience for American independent cinema.',
      ],
      [
        '1995 · Manifesto',
        'Danish filmmakers announce Dogme 95, setting out voluntary restrictions on how a picture can be made.',
      ],
      [
        '1997 · Independent film',
        'Miramax releases Good Will Hunting, a Boston story directed by Gus Van Sant and written by Matt Damon and Ben Affleck.',
      ],
    ],
    movements: ['dogme', 'korea'],
    sources: [55, 16, 27, 9],
  },
  {
    id: 'worlds',
    start: 2000,
    end: 2009,
    title: 'Worlds Without Limits',
    surface: 'midnight',
    hero: 3,
    intro:
      'How much space does a world require? A narrow landing in Hong Kong, a road through Middle-earth, the streets of Gotham and a fox’s miniature dining room offer four different answers.',
    language:
      'Watch how repetition makes a world familiar. A dress changes on the same stairs. A path disappears behind another ridge. A puppet returns to a carefully arranged table with its fur very slightly disturbed.',
    works: [
      [
        843,
        'Wong Kar-wai returns to the same passage with a different pattern on a dress. The smallest variation in a familiar space can hold weeks of unspoken feeling.',
      ],
      [
        120,
        'Notice the adjustment of scale each time the travellers stand together. The fantasy depends as much on a convincing difference in height as on the reach of the landscape.',
      ],
      [
        155,
        'A bank robbery and a police investigation supply Gotham with the working hours of a crime film. The arrival of a masked figure disturbs a city already in motion.',
      ],
      [
        10315,
        'A tiny jacket sits squarely on a pair of shoulders until the animal inside it moves. Anderson’s symmetrical rooms and autumn colours invite a close look at every fibre. In stop motion, even a ripple of fur bears the trace of a hand between frames.',
      ],
    ],
    developments: [
      [
        '2000 · Festivals',
        'Tony Leung receives the acting prize at Cannes for In the Mood for Love.',
      ],
      [
        '2002 · Visual effects',
        'The Fellowship of the Ring wins the Academy Award for visual effects, a marker of the growing place of digital craft in the fantasy epic.',
      ],
      [
        '2008 · Exhibition',
        'The Dark Knight brings superhero action to the large IMAX frame, placing particular emphasis on the height of the city.',
      ],
      [
        '2009 · Stop motion',
        'Fantastic Mr. Fox brings Wes Anderson’s precise staging to miniature sets and articulated puppets.',
      ],
    ],
    movements: ['dogme', 'korea'],
    sources: [56, 28, 36, 16, 33],
  },
  {
    id: 'borders',
    start: 2010,
    end: 2019,
    title: 'Cinema Without Borders',
    surface: 'paper',
    hero: 2,
    intro:
      'Films cross borders between countries and between generations. A Seoul hillside travels to Cannes. In a Telugu studio, a contemporary actor steps into a scene made sixty years earlier. What can a new audience recognise in an image it has never seen before?',
    language:
      'Follow the edges of the picture. A hotel changes proportions with the period. A face framed to recall an old film makes us look for the slightest difference in expression. A family running downhill gives the eye a route through a divided city.',
    works: [
      [
        157336,
        'Messages from home turn a difference in gravitational time into a missed childhood. Nolan brings the distances of science fiction back to the scale of a face.',
      ],
      [
        120467,
        'The hotel changes shape in the telling. Anderson shifts the proportions of the frame between periods, and the pink miniature on the hillside seems almost small enough to carry away. Production design gives nostalgia an object to keep.',
      ],
      [
        459713,
        'When Mahanati revisits Mayabazar, watch the interval between a look and a smile. Keerthy Suresh has to find Savitri’s comic timing inside a composition audiences already know. Period saris, rebuilt sets and the grain of Dani Sánchez-López’s images recover the texture of classical Telugu and Tamil cinema. Nag Ashwin’s Telugu biography takes on a more elusive task, preserving the choices an actor made in a fraction of a second.',
        158023,
      ],
      [
        496243,
        'Two windows look out at different heights. Bong Joon-ho builds a precise social geography before the families have even met.',
      ],
    ],
    developments: [
      [
        '2010s · Access',
        'Streaming catalogues and online archives expand the range of films and historical material available to home audiences.',
      ],
      [
        '2014 · Production design',
        'The Grand Budapest Hotel combines miniature photography with changes of aspect ratio to distinguish layers of a remembered past.',
      ],
      [
        '2018 · Cinema remembers',
        'Nag Ashwin recreates part of Mayabazar for Mahanati. Savitri, who played Sasirekha in 1957, is now herself the subject of a film, played by Keerthy Suresh.',
      ],
      [
        '2019 · Festivals',
        'Parasite wins the Palme d’Or at Cannes. Its journey continues into the next decade.',
      ],
    ],
    movements: ['korea'],
    sources: [57, 24, 61, 62, 29],
  },
  {
    id: 'reinvention',
    start: 2020,
    end: null,
    title: 'The Art of Reinvention',
    surface: 'burgundy',
    hero: 0,
    intro:
      'This gallery is still being assembled. A dance travels from a crowded theatre to a screen held in one hand. A desert asks for the largest screen and deepest sound a cinema can offer. What do we carry between them?',
    language:
      'Listen for the audience around you. The rhythm of a dance invites a collective response. Bass can pass through a row of seats. A sudden interval of silence can make us aware of every other person in the room.',
    works: [
      [
        579974,
        'Two men answering a challenge in dance make their friendship visible in the exact agreement of their feet. A Telugu action epic finds room for the pleasures of a musical duel.',
      ],
      [
        545611,
        'An improbable succession of other lives keeps returning us to the same family argument. The cut becomes a way of testing how many people one person might have been.',
      ],
      [
        872585,
        'A flash arrives well before its sound. The interval leaves an audience waiting together for the physical consequences of what it has seen.',
      ],
      [
        693134,
        'Look for the edge of a shadow on the sand, then follow it to the immense structure that cast it. Villeneuve drains colour from one world and floods another with heat. In a theatre the low rumble reaches the body, giving that distant architecture a startling proximity.',
      ],
    ],
    developments: [
      [
        '2020 · Distribution',
        'In the UK, pandemic closures disrupt theatrical releases and push some films towards on-demand premieres.',
      ],
      [
        '2020 · Recognition',
        'The South Korean film Parasite wins Best Picture at the Academy Awards.',
      ],
      [
        '2023 · International audiences',
        'Naatu Naatu from RRR wins the Oscar for original song. Everything Everywhere All at Once takes Best Picture at the same ceremony.',
      ],
      [
        '2024 · Exhibition culture',
        'Oppenheimer wins Best Picture, a year after audiences encountered its mixture of intimate hearings and large-scale spectacle.',
      ],
      [
        '2025 · Sound',
        'Dune: Part Two receives the Academy Awards for sound and visual effects. Its desert is built as much for the ear as for the eye.',
      ],
    ],
    movements: ['korea'],
    sources: [58, 59, 45, 17, 18, 31],
  },
]
