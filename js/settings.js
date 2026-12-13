let SANS = 'Inter';
let SERIF = 'Newsreader';

let START_YEAR = 2026;
let END_YEAR = 2100;
let NUM_STRANGERS = 200;

let SETTING_CHANCES = [
  ['later', 0.55],
  ['memorial', 0.20],
  ['delete', 0.15],
  ['entrust', 0.10]
];

let SETTING_NAMES = {
  delete: 'Delete my account',
  memorial: 'Keep it as a memorial',
  entrust: 'Leave it to a friend',
  later: 'Decide later'
};

let STATUS_LABELS = {
  deleted: 'Deleted',
  memorial: 'Memorial',
  entrust: 'Left to a friend',
  later: 'Not reported'
};

let PERSONAS = [
  {
    name: 'Lily', sex: 'f', age: 22, hue: 345, setting: 'later', scene: 'sea',
    tag: 'Travel lover',
    firstPost: 'The sea is so beautiful today.',
    invites: ["I'm going to Iceland next month. Would you like to come with me?", "How about a drive to the coast this weekend? I'll drive.", "Let's go somewhere new this summer. You choose!"],
    place: 'on a trip',
    posts: [
      ['New plane ticket booked!', "Lost my bag again, but I'm still happy.", 'Watching the sunrise from the top of the mountain.'],
      ["My daughter's first flight.", 'Back at the sea after ten years.', 'Packing for a family holiday.'],
      ['My first trip since I retired.', 'Learning to paint the sea.', 'Postcards from Portugal.'],
      ['Still travelling, still seeing the world.', 'Looking through old travel photos.', 'The sea looks just as vast as before.']
    ]
  },
  {
    name: 'Tom', sex: 'm', age: 27, hue: 28, setting: 'memorial', scene: 'cat',
    tag: 'Cat person',
    firstPost: 'The cat pushed my cup off the table again.',
    invites: ['Would you like to come and play with my cat this weekend?', 'My kitten invites you round to watch a film.', "Coming for dinner? I'll cook, and you can play with the cat."],
    place: "at Tom's place",
    posts: [
      ["Today's cat photo.", 'The cat has fallen asleep on my keyboard.', "I bought a cat tree, and it's having a great time playing on it."],
      ['We got a little orange kitten.', "I've got two cats now. It's so lively.", 'My little kitten has grown up.'],
      ['My older cat turned ten today.', 'A quiet day at home with the cats.', "Took the cat to the vet again. Thankfully it's fine."],
      ['A new kitten has found me.', 'Sitting in the sun with the cat, so cosy.', 'Old man, old cat.']
    ]
  },
  {
    name: 'Mia', sex: 'f', age: 19, hue: 205, setting: 'delete', scene: 'stage',
    tag: 'Musician',
    firstPost: 'My first time performing on stage!',
    invites: ['I have a show on Friday. Will you come?', "I'll sing a new song at the bar tonight. Would you like to come and listen?", "There's a big show next month! Shall I keep you a front-row ticket?"],
    place: 'at the show',
    posts: [
      ['Finished a new song.', 'Sang all night in a small bar.', 'New guitar!'],
      ["I'm teaching children to play the piano now.", 'I wrote a song for my son.', 'Performed at a wedding today.'],
      ['Played a song from twenty years ago.', "My students' first concert.", 'Back on stage again, still get nervous.'],
      ["I'm getting on in years and my fingers feel rusty, but I still love music.", 'Singing with my grandkids.', 'Found my first guitar in the attic.']
    ]
  },
  {
    name: 'Greg', sex: 'm', age: 50, hue: 290, setting: 'entrust', scene: 'bakery',
    tag: 'Baker',
    firstPost: 'I baked a tray of biscuits.',
    invites: ["I've opened a bakery! Fancy coming to have a look?", "I've baked a new cake today. Would you like to try some?", 'Fancy helping me bake for the neighbourhood gathering?'],
    place: 'at the bakery',
    posts: [
      ['Made a delicious cake at the weekend.', 'Baked bread for the neighbourhood.', 'Baked my favourite biscuits again.'],
      ['My kid graduated today.', 'I opened a small bakery.', 'Up at 4 am to bake bread, quite tired.'],
      ['Teaching my granddaughter to bake.', "The bakery's been open for ten years now. How time flies.", 'New recipe. Come and give it a try!'],
      ['I gave the bakery to my daughter.', "I'm still baking bread and biscuits.", 'The kitchen feels like home.']
    ]
  },
  {
    name: 'Hana', sex: 'f', age: 36, hue: 15, setting: 'delete', scene: 'city',
    tag: 'Photographer',
    firstPost: 'The light is so good today.',
    invites: ["I'd like to take a few photos of you. Are you free?", 'Would you like to go for a photo walk around the city this weekend?', 'Fancy coming to my photography exhibition? There are some photos of you on display!'],
    place: 'on the city streets',
    posts: [
      ['My newly shot film has been printed.', 'Spent the whole day photographing street scenes.', 'New camera!'],
      ['My first photo exhibition. Come and have a look!', 'Wedding photos I took.', 'Teaching a photography class.'],
      ['I found photos I took twenty years ago.', 'The same street, a different view.', 'My photo book has been published!'],
      ['Photos of my favourite garden.', 'Sorting through some old photos, quite touching.', 'The light is still good.']
    ]
  },
  {
    name: 'Ben', sex: 'm', age: 72, hue: 90, setting: 'later', scene: 'garden',
    tag: 'Gardening grandpa',
    firstPost: 'The tomatoes are red.',
    invites: ['The tomatoes are ready. Come and pick some?', 'Fancy helping me plant some roses?', 'How about coming to the garden for a cup of tea this afternoon?'],
    place: 'in the garden',
    posts: [
      ["I've sown some new seeds, looking forward to the day they grow.", "It's been raining, so the weather has watered them for me.", 'Planted some mint.'],
      ["I've built a new fence.", "This year's harvest is really good.", 'Weeding all day.'],
      ["The roses are back in bloom. They're lovely.", 'My first apples have ripened.', 'A bird built a nest in the shed.'],
      ['The flowers are blooming in the garden.', 'Planted some new mint.', "I can't walk as fast as I used to, but I still enjoy walking around my garden."]
    ]
  }
];

let EVERYDAY_POSTS = ['Nice weather today.', 'Working late again.', 'Going to the park with my family.', 'Good morning.', 'Cooking something new.', 'What a long week.'];
let OLD_AGE_POSTS = ['Nice weather today.', 'Good morning.', 'A quiet day at home.', 'My grandkids came to visit.', 'Tea in the garden.', 'A slow walk in the park.'];
let STRANGER = {
  tag: 'New friend', scene: 'city',
  firstPost: 'Nice to meet you.',
  invites: [],
  place: null,
  posts: [EVERYDAY_POSTS, EVERYDAY_POSTS, EVERYDAY_POSTS, OLD_AGE_POSTS]
};

let FEMALE_NAMES = ['Zoe', 'Ella', 'Ruby', 'Isla', 'Amy', 'Chloe', 'Lucy', 'Yuki', 'Sara', 'Nina', 'Ava', 'Ines', 'Mei'];
let MALE_NAMES = ['Alex', 'Max', 'Jack', 'Noah', 'Finn', 'Owen', 'Ryan', 'Dan', 'Wei', 'Lin', 'Leo', 'Kai', 'Ravi'];

let AGE_GROUPS = [
  [13, 17, 6],
  [18, 24, 14],
  [25, 34, 20],
  [35, 44, 18],
  [45, 54, 16],
  [55, 64, 13],
  [65, 74, 9],
  [75, 90, 4]
];

let MY_POST_TIMES = [
  [2030, ['I graduated!', 'First day at my new job.', 'Beautiful sunset today.']],
  [2038, ['I moved to a new flat.', 'Learning to cook.', 'New year, new start.']],
  [2064, ['Retired today!', 'My garden is growing.', 'Looking at old photos.']]
];
let LAST_POSTS = ["Not feeling well today. I'm going to get some rest.", 'In hospital again. So bored.', "So tired today. I'm going to bed early.",
  'Sitting by the window looking at the sky. The light is beautiful today.', 'Such a long day. Talk soon.'];

let LOOK_AFTER_REQUESTS = [
  {
    text: "{name}'s family asks if you can send them the photos on {his} page.", buttons: ['Accept', 'Ignore'],
    yes: 'You send them the photos. They say thank you.', no: 'You leave it. No one asks again.'
  },
  {
    text: "{name}'s daughter wants to read {name}'s messages.", buttons: ['Let her', 'Say no'],
    yes: 'She reads them all night.', no: 'She says she understands. She sounds very sad.'
  },
  {
    text: "Do you still look after {name}'s account? If not, we'll delete it.", buttons: ['Keep it', 'Let it go'],
    yes: "OK. {name}'s account stays with you.", no: "{name}'s account is deleted."
  }
];

let COMMENT_IDEAS = ['So good!', "I'd love to go too", 'Miss you! Coffee soon?'];
let LAST_POST_IDEAS = ['Get well soon', 'Take care', 'Miss you! Coffee soon?'];

let STRANGER_LINES = ['good night', 'still at work', 'haha', 'happy new year', 'so cold today', 'on my way',
  'pizza tonight', 'finally friday', '...', 'morning', "it's raining", 'happy birthday!'];

let AVATAR_COLOURS = [
  ['Blue', '#b9cde4'],
  ['Pink', '#e3bfc0'],
  ['Peach', '#ead2b8'],
  ['Green', '#c4dccb'],
  ['Purple', '#cfc4e3']
];

let NOTE_TYPES = {
  post: { colour: '#9db0d0', label: 'Post' },
  msg: { colour: '#cfae6e', label: 'Message' },
  mem: { colour: '#b2a3c9', label: 'On this day' },
  bday: { colour: '#cf9fae', label: 'Birthday' },
  status: { colour: '#6f7482', label: 'Account' },
  ai: { colour: '#b2a3c9', label: 'New' }
};
