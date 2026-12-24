// First website content, used by both seeds: seed-emulators.mjs and seed-production.mjs.
// Business details from the kickoff (docs/KICKOFF.md 3.1). Draft texts (CLAUDE.md rule 10) are
// marked OSNUTEK until the workshop gives the real ones; they are edited in the staff app.

export const site = {
  name: "AVTODIAGNOSTIKA",
  legalName: "Avtodiagnostika, Danijel Paler, s.p.",
  street: "Lendavska ulica 29B",
  postcode: "9000",
  town: "Murska Sobota",
  phone: "031 333 967",
  email: "",
  // Not known yet (KICKOFF 3.1): sample hours and no map pin until the workshop confirms.
  openingHours: [
    ...Array(5).fill({ open: "07:00", close: "16:00" }),
    { open: "", close: "" },
    { open: "", close: "" },
  ],
  openingNote: "(primer) Delovni čas še ni potrjen.",
  map: null,
  published: true,
};

const page = (title, intro, body, services = []) => ({
  title,
  intro,
  body,
  services,
  published: true,
});
export const pages = {
  home: page(
    "Vaše vozilo pove, kaj ga muči. Mi ga razumemo.",
    "OSNUTEK: Avtomehanična delavnica v Murski Soboti za osebna in dostavna vozila vseh znamk.",
    "",
  ),
  services: page(
    "Storitve",
    "OSNUTEK: Opravljamo redne servise in popravila vozil vseh znamk.",
    "",
    [
      {
        name: "Računalniška diagnostika",
        text: "OSNUTEK: Odčitavanje in brisanje napak, iskanje vzrokov okvar.",
      },
      { name: "Redni servis", text: "OSNUTEK: Menjava olja in filtrov po navodilih proizvajalca." },
      {
        name: "Popravila motorja",
        text: "OSNUTEK: Jermeni, sklopka, izpušni sistem in druga popravila.",
      },
      {
        name: "Zavore in podvozje",
        text: "OSNUTEK: Zavorne ploščice, diski, amortizerji, krmilni sistem.",
      },
      { name: "Klimatske naprave", text: "OSNUTEK: Polnjenje in servis klimatskih naprav." },
      {
        name: "Priprava na tehnični pregled",
        text: "OSNUTEK: Pregled vozila in odprava pomanjkljivosti.",
      },
    ],
  ),
  about: page(
    "O nas",
    "OSNUTEK: Delavnica Avtodiagnostika deluje v Murski Soboti od leta 2014.",
    "OSNUTEK: Besedilo o delavnici pripravi delavnica.",
  ),
  contact: page("Kontakt", "OSNUTEK: Pokličite nas ali se oglasite v delavnici.", ""),
  privacy: page(
    "Politika zasebnosti",
    "OSNUTEK, ni končno besedilo.",
    "OSNUTEK: Politiko zasebnosti pripravi ali potrdi delavnica.",
  ),
};
