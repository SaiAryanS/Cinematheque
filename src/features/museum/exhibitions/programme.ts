import films from './films.json'

export type Slug = keyof typeof films
export interface Reference {
  id: number
  title: string
  year: number
  premiere?: number
}
export interface Selection {
  film: Reference
  theme?: string
  note: string
}
interface Chapter {
  id: string
  title: string
  introduction: string
  works: Selection[]
}
export interface Programme {
  subtitle: string
  essay: string[]
  centrepiece: Selection
  chapters: Chapter[]
  closing?: Selection & { title: string }
  reflection: string
}

const human = films['the-human-condition']
const love = films['love-loss']
const frame = films['beyond-the-frame']

export const programmes: Record<Slug, Programme> = {
  'the-human-condition': {
    subtitle: 'What does it mean to be human?',
    essay: [
      'Give the man in the plaza a destination and see how quickly you give him a character. On his way to an interview he looks determined. On his way back from one he seems to have slowed down. We do this to people all the time, especially to the people we know well.',
      'These nine films follow the effort it takes to surprise somebody who has already decided who you are. Sometimes the first small freedom is a few minutes alone with a notebook. Sometimes it takes the presence of a friend who can picture a future in which you see much less of each other.',
    ],
    centrepiece: {
      film: human.featured,
      note: 'Will can finish a stranger’s equation in an empty corridor. Try asking him what he wants in a room with one other person. The distance between those two tasks is the subject of this exhibition. Listen to how easily Will changes the rules of a conversation when he feels exposed. Then listen for the people willing to sit through the silence that follows.',
    },
    chapters: [
      {
        id: 'becoming',
        title: 'Becoming Yourself',
        introduction:
          'Two familiar routes, a morning commute and a run through Jamshedpur. What would it cost to turn off either path?',
        works: [
          {
            film: human.udaan,
            note: 'Rohan has to find a place for his writing in a day arranged around his father’s factory. Pay attention to the company he keeps when he reads aloud. A private ambition sounds different once somebody else has heard it.',
          },
          {
            film: human.truman,
            note: 'A neighbour’s greeting ought to be comforting. Heard often enough, at precisely the right moment, it begins to sound like an instruction. Truman’s curiosity gives an ordinary street the suspense of a border crossing.',
          },
        ],
      },
      {
        id: 'expectations',
        title: 'The Weight of Expectations',
        introduction:
          'A father watching a son, a son watching a father. The direction of that gaze changes what counts as achievement.',
        works: [
          {
            film: human.poets,
            note: 'In a school full of boys dressed alike, reading a poem aloud is a surprisingly public risk. Watch the listeners. A classmate’s half-smile can give someone permission to continue or send him straight back into himself.',
          },
          {
            film: human.jersey,
            note: 'On the cricket field Arjun’s performance can be measured to the run. At home a child has a much more particular measure of him. The Telugu film lets us feel the pleasure of being admired alongside the fear of having to earn it again.',
          },
          {
            film: human.happyness,
            note: 'Chris has to appear unhurried in rooms where a minute of somebody’s attention could change his prospects. Outside, every minute has a price. The rush to collect his son gives ambition a very precise deadline.',
          },
        ],
      },
      {
        id: 'meaning',
        title: 'Finding Meaning',
        introduction:
          'Consider the difference between having time and feeling that it belongs to you. What happens when the past still has a claim on an ordinary afternoon?',
        works: [
          {
            film: human.shawshank,
            note: 'Red’s voice gives us a remarkably intimate way of knowing Andy, yet whole stretches of his friend’s inner life remain inaccessible. That gap makes their ordinary hours together in the yard feel especially precious.',
          },
          {
            film: human.manchester,
            theme: 'The Things We Cannot Leave Behind',
            note: 'Lee can talk about a repair more easily than he can ask someone to stay. Casey Affleck lets the words catch, then gets on with the job. A cut takes us years back with so little warning that we feel how seldom Lee is alone with the present. In Good Will Hunting, Sean’s patient insistence helps Will set down a burden of blame. What if forgiveness is offered and you still cannot accept it? Lonergan finds a small, stubborn tenderness in making plans for another day with grief still in it.',
          },
          {
            film: human.mitty,
            note: 'Walter spends his working life taking care of other people’s photographs. Follow his attention as it moves from a tiny frame held up to the light to a landscape he can walk into. How long does he let himself look?',
          },
        ],
      },
    ],
    reflection:
      'Return to the plaza. Leave the man’s destination open this time. What could you ask him that would give him room to surprise you?',
  },
  'love-loss': {
    subtitle: 'Not every love story needs a happy ending.',
    essay: [
      'There is an awkward interval on a platform after the goodbyes have been said and before the train moves. You can still see one another. You wave, lower your hand, then raise it again. For a few seconds the two of you have run out of things to do together.',
      'Cinema can stretch that interval across years. A song comes back in a different room. A name that once belonged to a child is spoken to an adult. In these films the person remembering has a considerable privilege. They get to choose where the story ends. Look out for the moments when the other person quietly disputes the edit.',
    ],
    centrepiece: {
      film: love.featured,
      note: 'Putting together a mixtape for someone means imagining them alone, listening. Abhimanyu’s account of Bindu has the same delicious presumption. He knows just which song should come next. Bindu, with a voice and ambitions of her own, keeps slipping out of the sequence. Try listening to a favourite song of theirs twice, once as a keepsake of his and once as a possibility for her.',
    },
    chapters: [
      {
        id: 'meeting',
        title: 'The People We Meet',
        introduction:
          'A wedding, a train journey and a lunch delivery put strangers on a schedule. Intimacy begins in the time they manage to borrow.',
        works: [
          {
            film: love.hasee,
            note: 'In the bustle of wedding preparations, Nikhil gradually learns to notice when Meeta needs a little help. The comedy keeps interrupting their privacy. It also gives them an excuse to spend another inconvenient minute together.',
          },
          {
            film: love.sunrise,
            note: 'In a listening booth, two people take turns looking at each other when they think the other has looked away. After so much fluent conversation, the exquisite difficulty of meeting someone’s eyes comes as a relief.',
          },
          {
            film: love.lunchbox,
            theme: 'Intimacy in the Absence of Presence',
            note: 'In Mumbai a lunch tin can pass through a dozen hands before it reaches someone who will notice what is missing from the meal. A mistaken delivery gives two lonely strangers a reason to write. Watch Nimrat Kaur inspect the returning tins and Irrfan Khan unfold a note at his desk. The trains are as crowded as ever, but tomorrow’s lunch now holds the possibility of a reply. How many such small appointments does it take to imagine starting over together?',
          },
        ],
      },
      {
        id: 'unsaid',
        title: 'The Things Left Unsaid',
        introduction:
          'Old acquaintances have a peculiar advantage. They know exactly how you used to sound.',
        works: [
          {
            film: love.reunion,
            note: 'At a school reunion Ram and Jaanu can call on a whole room of witnesses to their younger selves. Once they are alone, the smallest courtesies become complicated. Listen for the distance between asking for a song and being ready to hear it.',
          },
          {
            film: love.past,
            note: 'Nora moves between Korean and English at a bar in New York. Sit for a moment with the person who cannot follow the conversation. A marriage can be close and still leave a whole childhood untranslated.',
          },
        ],
      },
      {
        id: 'remains',
        title: 'What Remains',
        introduction:
          'Three ways of hearing an echo, in a public performance, a vanishing room and a tune played years later.',
        works: [
          {
            film: love.aashiqui,
            note: 'Aarohi’s voice travels farther each time she sings. Strangers can now share a pleasure that once felt private to Rahul. The applause makes it possible to hear pride and loneliness at the same time.',
          },
          {
            film: love.sunshine,
            note: 'As the edges of Joel’s memories give way, even the shabby furniture of a shared evening seems worth rescuing. Which details of a room would you keep if you could no longer remember the argument that took place there?',
          },
          {
            film: love.la,
            note: 'A melody belongs to whoever is playing it until someone in the audience recognises it. Watch how the space between a piano and a seat in a club expands to accommodate an entire imagined life.',
          },
        ],
      },
    ],
    reflection:
      'Think of a song somebody once chose for you. When you hear the opening bars today, do you picture that person, or the room where you first listened?',
  },
  'beyond-the-frame': {
    subtitle: 'When images speak louder than words.',
    essay: [
      'Let your eyes settle on the brightest patch of the studio floor. Now try to keep them on the dark edge of the camera. The effort of looking away from the light tells you something about the work a picture can do before anything in it moves.',
      'Follow the eye from one film to the next. A flash shows us where to run. A line of windows invites us to count. A patch of red holds us in a corridor after a figure has passed. Try watching a sequence twice, first for the person at its centre and then for the patch of space they leave behind.',
    ],
    centrepiece: {
      film: frame.featured,
      note: 'An orange haze swallows the horizon. For a moment the only reliable measure of distance is a small, dark figure walking away from us. As the outlines of enormous bodies emerge, our estimate of the space keeps changing. Hold that uncertainty beside the hard rectangles of light in the film’s interiors. Which of these places gives K more room to move?',
    },
    chapters: [
      {
        id: 'light',
        title: 'The Architecture of the Image',
        introduction:
          'In a hotel lobby we can guess which door will open next. In a ruined street we have to find the door as we run.',
        works: [
          {
            film: frame.hotel,
            note: 'The hotel’s symmetry gives us a strong sense of where a person ought to stand. A lift door opens, somebody darts sideways and the careful arrangement becomes a visual joke. Try timing the pause before the next entrance.',
          },
          {
            film: frame.war,
            note: 'A flare rises over the ruined town and the shadows of walls begin to travel. Try to keep your bearings as we hurry down a passage. The light goes out before we reach the turn. For a few steps we have to carry the map in our heads.',
          },
        ],
      },
      {
        id: 'worlds',
        title: 'Worlds Beyond Our Own',
        introduction:
          'Find the smallest vessel in each picture. How much of the world around it can you take in before you lose sight of it?',
        works: [
          {
            film: frame.space,
            note: 'Look for the small circle of a spacecraft against the sunlit curve of a planet. The repeated shape helps us find the craft, then makes its fragility almost uncomfortable. A cut back inside restores the familiar scale of a hand.',
          },
          {
            film: frame.pi,
            note: 'On a still night the ocean gives each star a twin. Try to draw a line between sky and water. The little boat is almost lost in the symmetry. By daylight Pi measures out drinking water. Here, alone between two skies, he seems close enough to touch the heavens. What would a prayer sound like out here?',
          },
        ],
      },
      {
        id: 'colour',
        title: 'The Colours of Longing',
        introduction:
          'Follow a figure through a doorway, into the snow and back into a room. Which colour do you remember when the figure is gone?',
        works: [
          {
            film: frame.mood,
            theme: 'Intimacy and Framing',
            note: 'A doorway cuts away half the room. Through the narrow opening a patterned dress passes a wall dense with pattern of its own. Lean in to see who else is there and notice how easily the film has made a neighbour of you.',
          },
          {
            film: frame.lootera,
            theme: 'Colour and Melancholy',
            note: 'In Bengal the light stops just short of filling a room. A face by a window, framed like a portrait, already has the warmth of an old memory. By winter the snow has drained nearly all the colour from the hillside. Look at how much empty white surrounds a solitary figure. How quietly longing has turned to heartbreak.',
          },
          {
            film: frame.fitoor,
            theme: 'The Colour of Obsession',
            note: 'In the warmth of a room, a lock of crimson hair draws the eye as precisely as a brushstroke in a portrait. Outside, the snow in Kashmir reduces the valley to ivory and muted greys. The warmth of that portrait survives only in memory. Each time red returns, we look for her. Somewhere in that small habit of looking, desire has hardened into obsession.',
          },
        ],
      },
    ],
    closing: {
      film: frame.closing,
      title: 'The Boundaries of Imagination',
      note: 'Watch for a shape that survives a cut into an entirely different landscape. For an instant the eye accepts the journey without asking how far it has travelled. We are in the company of a child listening to a story, supplying pictures faster than the teller can supply words.',
    },
    reflection:
      'Look back at the empty studio. If you could move just one beam of light, where would you put it? Notice the story you have already begun to tell.',
  },
}
