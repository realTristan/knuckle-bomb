// The story panels are pictures of the real monkes on the real maps, made by dev/story.shot.js
// part: 'a' before the mission, 'b' after it
//
// Used by view.ts and the mission screens. No state.
export const panel = (n, part, i) => `<img src="art/story/${n}${part}${i}.webp" alt="" draggable="false">`;
// where the one who speaks stands, 0..1 from the left
export const place = (who, i) => (who.length == 1 ? 0.5 : 0.24 + (i * 0.52) / (who.length - 1));
export const speaker = (who) =>
  place(
    who,
    Math.max(
      0,
      who.findIndex((w) => w[0] == '*'),
    ),
  );
export const poster = () => '<img src="art/adventure.webp" alt="" draggable="false">';
