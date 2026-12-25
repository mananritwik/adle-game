// Words for a first visit: the welcome cards, the one-time tips during the first ad, and the story page.

// The maker's own line on why this exists. Empty means it does not show. Only the maker writes it.
export const WHY = '';

// [what he says, title in English, text, picture]
export const CARDS = [
  { say: 'Main hoon bioscopewala!', title: 'I’m the bioscopewala', art: 'box',
    text: 'I used to walk from lane to lane with a painted box. Children paid a coin, put an eye to a hole, and I turned the handles and sang out what they saw.' },
  { say: 'Paanch ad, paanch jhalak!', title: 'Five ads, five peeps at each', art: 'holes',
    text: 'Today my box shows old Indian ads. Read the clue and name the brand. Get it on the first clue for 5 points. Not sure? Tap Next clue: it costs a coin and gives an easier one.' },
  { say: 'Maachis jeeto!', title: 'Win the matchbox', art: 'boxes',
    text: 'Every ad you name wins its matchbox. Collect them, watch the ad again, and dare a friend to beat your score on the same five.' },
];
export const DARE = { say: 'Muqabla hai!', title: 'A friend has dared you', art: 'holes',
  text: 'Five old Indian ads, five clues each. Name the brand on the first clue for 5 points. If you’re stuck, tap Next clue for an easier one. It costs a coin.' };

// Each shows once, ever, when it first matters.
export const TIPS = {
  start: ['Naam batao!', 'Type the brand below', 'नाम बताओ!'],
  idle: ['Atke ho?', 'Tap Next clue', 'अटके हो?'],
  skip: 'Easier clue. Tap a hole to look back.',
  aisle: 'Yellow: right product, wrong brand.',
  wrong: 'Red: wrong brand. Next clue is easier.',
};

// Story sections: heading, paragraphs, sources. Facts from docs/research; keep the made-up parts in the last section.
export const STORY = [
  ['The box', ['Bioscopewalas carried painted wooden boxes to lanes and fairs. Inside was a long roll of still pictures, often cut from magazines and film posters. He turned handles on top to slide it past the lenses, while children crouched in a row and peeped in.',
    'Many Indian boxes had five lenses, each with a tin lid on a chain. That is why you get five clues. The bioscope did not vanish when TV came: the two overlapped for decades, and a few showmen still work.'],
    [['Science Museum Group', 'https://collection.sciencemuseumgroup.org.uk/objects/co8607050/bioscope-or-travelling-hand-cranked-cinema'], ['Rod Bantjes, St Francis Xavier University', 'https://people.stfx.ca/rbantjes/Optical_Devices/Optical_Box_Taxonomy/Genus_Bioscope.html']]],
  ['His song', ['He called out a place and its sight as each picture came round: Delhi’s Red Fort, Agra’s Taj Mahal. Our bioscopewala does the same, with lines of our own.'],
    [['The Delhi Walla', 'https://thedelhiwalla.blog/2023/07/07/mission-delhi-muhammed-naushad-near-india-gate/']]],
  ['The matchboxes', ['Indian matchbox labels packed a whole picture into a tiny space: a few inks, a sunburst, one bold object and a name. Each ad here has a label of its own, drawn for this game.'],
    [['Tasveer Ghar, Lives in a Matchbox', 'https://artsandculture.google.com/story/lives-in-a-matchbox-tasveer-ghar/nAUxYaf8n-hyWw']]],
  ['The ads', ['For years a whole country watched the same few ads between the same few shows, and many people can still sing them. Every answer here lists its sources, and names the agency where we could find it.'], []],
  ['What we made up', ['Real showmen showed monuments and film stars, not ads. The peacocks, the big lettering and “Dekho OK Please” are borrowed from painted trucks, which often say “Horn OK Please”. And real boxes had no kaleidoscope. We just liked it.'],
    [['Truck art in South Asia, Wikipedia', 'https://en.wikipedia.org/wiki/Truck_art_in_South_Asia']]],
];
