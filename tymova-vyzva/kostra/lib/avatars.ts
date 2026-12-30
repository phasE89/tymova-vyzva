import config from "../vyzva.config";

// Drawn faces a player can choose in the profile: public/art/tvare/<id>.webp, 256 x 256 with a coloured background.
// The children are invented. Never add a real player's portrait: it needs his consent.
const all: readonly { id: string; name: string }[] = [
  { id: "kulich", name: "Kulich" },
  { id: "celenka", name: "Čelenka" },
  { id: "drdulky", name: "Drdůlky" },
  { id: "copanek", name: "Copánek" },
  { id: "bryle", name: "Brýle" },
  { id: "usanka", name: "Ušanka" },
  { id: "pesiny", name: "Rozcuch" },
  { id: "sponka", name: "Sponka" },
  { id: "twisty", name: "Twisty" },
  { id: "kudrliny", name: "Kudrliny" },
  { id: "patka", name: "Patka" },
  { id: "uzliky", name: "Uzlíky" },
  { id: "culik", name: "Culík" },
  { id: "golman", name: "Gólman" },
  { id: "ksiltovka", name: "Kšiltovka" },
  { id: "satek", name: "Dva culíky" },
  { id: "kulaty", name: "Kulaté brýle" },
  { id: "jezura", name: "Ježek" },
  { id: "rovnatko", name: "Dlouhé vlasy" },
  { id: "satek-hidzab", name: "Šátek" },
  { id: "kratas", name: "Krátký střih" },
  { id: "celenka-ruda", name: "Culík s čelenkou" },
  { id: "bryle-divka", name: "Červené brýle" },
];
const girls = ["copanek", "culik", "drdulky", "kudrliny", "satek", "sponka", "uzliky", "rovnatko", "satek-hidzab", "kratas", "celenka-ruda", "bryle-divka"];
/** In the order of the picker: a team of girls sees the girls first. */
export const avatars = config.girls ? [...all].sort((a, b) => Number(girls.includes(b.id)) - Number(girls.includes(a.id))) : all;
