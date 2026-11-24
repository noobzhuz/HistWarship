const NON_DECOMPOSING_LATIN_CHARACTERS: Record<string, string> = {
  "\u00e6": "ae",
  "\u00f0": "d",
  "\u0142": "l",
  "\u00f8": "o",
  "\u00df": "ss",
  "\u00fe": "th",
};

const SEARCH_TOKEN_ALIASES: Record<string, string> = {
  blyskawica: "b\u0142yskawica",
  hizirreis: "h\u0131z\u0131rreis",
  saelen: "s\u00e6len",
  smaland: "sm\u00e5land",
  suduvis: "s\u016bduvis",
};

const APPROVED_QUERY_ALIASES: Record<string, string> = {
  "battleship georgios averof": "Battleship Georgios Averof",
  "g. averof": "G. Averof",
  "hmas vampire": "HMAS Vampire",
  "hms ocelot": "HMS Ocelot",
  "ins kurusura": "INS Kurusura",
  "js akishio": "JS Akishio",
  "knm narvik": "KNM Narvik",
  "maille breze": "Maillé-Brézé",
  "maille-breze": "Maillé-Brézé",
  "s-309": "S-309",
  "the fighting lady": "The Fighting Lady",
  "the ship that would not die": "The Ship That Would Not Die",
};

export const foldSearchText = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[\u00e6\u00f0\u0142\u00f8\u00df\u00fe]/g, (character) => NON_DECOMPOSING_LATIN_CHARACTERS[character])
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");

export const getSearchQueryVariants = (query: string) => {
  const trimmed = query.trim();
  const folded = foldSearchText(trimmed);
  const unicodeAlias = folded
    .split(" ")
    .map((token) => SEARCH_TOKEN_ALIASES[token] ?? token)
    .join(" ");
  const approvedAlias = APPROVED_QUERY_ALIASES[folded];

  return [...new Set([trimmed, unicodeAlias, approvedAlias])].filter(Boolean) as string[];
};
