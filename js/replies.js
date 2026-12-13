let VOICES = {
  Lily: { miss: "Miss you too! I'll send you a postcard", meet: "Yes! Let's travel together", now: 'packing again' },
  Tom: { miss: 'The cat and I both miss you very much', meet: 'Come over, the cat is waiting', now: 'cleaning up after the cat' },
  Mia: { miss: 'Miss you! Come and hear me sing', meet: "Show on Friday. I'll save you a ticket", now: 'practising' },
  Greg: { miss: 'Miss you! I saved you some biscuits', meet: 'Come to the bakery. Bread is on me', now: 'baking' },
  Hana: { miss: 'Miss you! I found my photos of you', meet: "Let's take photos. The light is perfect", now: 'editing photos' },
  Ben: { miss: 'I miss you too, kid', meet: 'Come and sit in my garden', now: 'in the garden' }
};
let DEFAULT_VOICE = { miss: 'Miss you too!', meet: "Sure, let's find a time", now: 'busy' };

function saysAny(text, words) {
  let clean = ' ' + text.toLowerCase().replace(/[^a-z0-9']+/g, ' ') + ' ';
  for (let i = 0; i < words.length; i++) {
    if (clean.includes(' ' + words[i] + ' ')) return true;
  }
  return false;
}

function replyTo(user, text, post) {
  let voice = VOICES[user.name] || DEFAULT_VOICE;
  let ill = user.deathYear === state.year + 1;

  if (saysAny(text, ['birthday', 'bday'])) return 'Thank you! You remembered!';
  if (saysAny(text, ['miss', 'missed', 'missing'])) return voice.miss;
  if (saysAny(text, ['how are you', 'how r u', "how's it going", 'what are you doing', 'busy'])) {
    if (ill) return 'Not great, to be honest. Mostly resting.';
    return 'Good! Just ' + voice.now + '.';
  }
  if (saysAny(text, ['remember'])) {
    if (post) return 'Of course. That day was so fun';
    return 'Of course I remember';
  }
  if (saysAny(text, ['weekend', 'free', 'meet', 'hang out', 'see you', 'coffee'])) {
    if (ill) return "I'd love to, but I'm not well. Maybe when I feel better";
    return voice.meet;
  }
  if (post && post.photo === 'shared') return 'That day was so fun';
  if (saysAny(text, ['get well', 'take care'])) return 'Thank you. I will.';
  if (saysAny(text, ['jealous', 'go too', 'take me'])) return 'Come with me next time!';
  if (saysAny(text, ['congrats', 'well done', 'amazing', 'great', 'cool', 'nice', 'so good', 'looks good'])) return 'Thank you!';
  if (saysAny(text, ['beautiful', 'pretty', 'cute', 'lovely'])) return 'Right? I love it too';
  if (saysAny(text, ['tired', 'sad', 'upset', 'cry', 'stressed'])) return 'Let me give you a hug. Want to talk?';
  if (saysAny(text, ['haha', 'lol'])) return 'haha';
  if (saysAny(text, ['sorry'])) return "It's ok, don't worry";
  if (saysAny(text, ['thanks', 'thank you', 'thx'])) return 'No worries!';
  if (saysAny(text, ['night'])) return 'Good night!';
  if (saysAny(text, ['morning'])) return 'Morning!';
  if (saysAny(text, ['hi', 'hello', 'hey'])) return "Hi! I'm here";
  if (text.includes('?')) return 'Hmm, what do you think?';

  let fillers = ['Haha ok', 'Yes!', 'Really?', 'Ok!'];
  return fillers[text.length % fillers.length];
}

function replyToMyPost(text, i) {
  let options = ['Love this', 'Miss you! See you soon?', 'Go you!'];
  if (saysAny(text, ['graduated', 'graduation'])) {
    options = ['Well done!', 'Happy graduation! You buy dinner!', 'So proud of you!'];
  } else if (saysAny(text, ['job', 'work'])) {
    options = ['Good luck at the new job!', "You'll do great", 'Drinks after work?'];
  } else if (saysAny(text, ['retired', 'retirement'])) {
    options = ['Happy retirement!', 'Enjoy it, you earned it', 'Now we can meet more!'];
  } else if (saysAny(text, ['diary', 'school', 'old'])) {
    options = ['So many memories', 'I remember those days', 'Show me!'];
  } else if (saysAny(text, ['cook', 'cooking', 'garden'])) {
    options = ['Looks good!', 'Teach me!', 'I want some!'];
  } else if (saysAny(text, ['flat', 'house', 'moved', 'home'])) {
    options = ['Nice flat! Party when?', 'Good luck in the new place!', 'Can I visit?'];
  } else if (saysAny(text, ['sunset', 'sky', 'sea', 'view', 'flowers'])) {
    options = ['So pretty! Where is this?', 'Beautiful', 'I want to go there!'];
  } else if (saysAny(text, ['new year', 'start'])) {
    options = ['Happy new year!', "Let's do this!", 'You can do it!'];
  } else if (saysAny(text, ['tired', 'sad', 'upset', 'stressed'])) {
    options = ['Hugs', 'Want to talk?', "I'm here"];
  }
  return options[i % options.length];
}
