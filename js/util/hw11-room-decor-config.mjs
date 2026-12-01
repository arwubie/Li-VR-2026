// Visual palettes sampled by eye from the user's originals in /photo.
// RGB values describe the virtual pressing, not an official vinyl edition.
export const ALBUMS = [
   { id: 'positions', title: 'positions', file: 'positions.jpg', color: [.46,.67,.57] },
   { id: 'sour', title: 'SOUR', file: 'sour.jpeg', color: [.60,.48,.83] },
   { id: 'shortnsweet', title: "Short n' Sweet", file: 'shortnsweet.jpeg', color: [.19,.40,.75] },
   { id: 'hitmehardandsoft', title: 'HIT ME HARD AND SOFT', file: 'hitmehardandsoft.jpeg', color: [.08,.25,.34] },
   { id: 'eternal_sunshine', title: 'eternal sunshine', file: 'eternal_sunshine.jpg', audio: 'photo/eternal.mp3', color: [.21,.34,.31] },
   { id: 'evermore', title: 'evermore', file: 'evermore.jpg', color: [.63,.34,.20] },
   { id: 'folklore', title: 'folklore', file: 'folklore.jpg', color: [.66,.69,.67] },
   { id: 'ttpd', title: 'THE TORTURED POETS DEPARTMENT', file: 'ttpd.jpg', color: [.53,.48,.40] },
];
export const DECOR = {
   gallery: { wall: 'west', scale: .75, columns: 4, spacing: .51, rowsY: [2.0, 1.44], wallInset: .045,
      coverSize: .40, recordRadius: .175, recordOffset: .18 },
   tree: { westInset: .43, southInset: .43, height: 1.42, radius: .38 },
   snowglobe: { radius: .145, snowflakes: 20, snowSeconds: 6 },
   wreath: { x: 2.46, y: 2.12, radius: .28, southInset: .05 },
   lights: { y: 2.68, sag: .12, bulbs: 18, color: [1,.66,.27] },
   wallDecor: { walls: ['west','east','south'], inset: .055, mobileY: 2.05, mobileWidth: 2.2 },
};
