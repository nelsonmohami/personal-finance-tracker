import type { TransactionCategoryValue } from "@/shared/domain";

interface CategoryRule {
  readonly category: TransactionCategoryValue;
  readonly keywords: readonly string[];
}

const CATEGORY_RULES: readonly CategoryRule[] = Object.freeze([
  {
    category: "Groceries",
    keywords: [
      "checkers",
      "shoprite",
      "woolworths",
      "pick n pay",
      "pnp ",
      "spar",
      "superspar",
      "kwikspar",
      "food lover",
      "makro",
      "boxer",
      "usave",
      "sixty60",
      "grocery",
      "groceries",
      "supermarket",
      "aldi",
      "tesco",
      "sainsbury",
      "walmart",
      "trader joe",
      "whole foods",
    ],
  },
  {
    category: "Dining Out",
    keywords: [
      "nandos",
      "nando's",
      "steers",
      "wimpy",
      "kfc",
      "mcdonald",
      "burger king",
      "spur",
      "mugg & bean",
      "mugg and bean",
      "vida e",
      "starbucks",
      "seattle coffee",
      "uber eats",
      "ubereats",
      "mr d",
      "mrd food",
      "debonairs",
      "roman's pizza",
      "kauai",
      "ocean basket",
      "rocomamas",
      "restaurant",
      "cafe",
      "coffee",
      "bistro",
      "pizza",
      "bakery",
    ],
  },
  {
    category: "Transportation",
    keywords: [
      "uber",
      "bolt",
      "engen",
      "shell",
      "caltex",
      "sasol",
      "bp ",
      "totalenergies",
      "astron",
      "gautrain",
      "sanral",
      "e-toll",
      "toll",
      "parking",
      "flysafair",
      "lift ",
      "airlink",
      "fuel",
      "petrol",
      "garage",
      "auto",
      "lyft",
      "transit",
    ],
  },
  {
    category: "Bills",
    keywords: [
      "eskom",
      "city power",
      "municipality",
      "city of ",
      "prepaid elec",
      "electricity",
      "water",
      "vodacom",
      "mtn",
      "telkom",
      "cell c",
      "rain ",
      "afrihost",
      "webafrica",
      "cool ideas",
      "vumatel",
      "openserve",
      "fibre",
      "fiber",
      "rent",
      "levy",
      "levies",
      "rates",
      "insurance",
      "discovery",
      "outsurance",
      "santam",
      "old mutual",
      "sanlam",
      "momentum",
      "debit order",
      "bank fee",
      "monthly account fee",
      "service fee",
    ],
  },
  {
    category: "Entertainment",
    keywords: [
      "netflix",
      "spotify",
      "showmax",
      "dstv",
      "multichoice",
      "disney+",
      "disney plus",
      "apple.com/bill",
      "youtube",
      "prime video",
      "ster-kinekor",
      "nu metro",
      "cinema",
      "playstation",
      "xbox",
      "steam",
      "ticketpro",
      "webtickets",
      "quicket",
    ],
  },
  {
    category: "Personal Care",
    keywords: [
      "clicks",
      "dis-chem",
      "dischem",
      "pharmacy",
      "chemist",
      "salon",
      "barber",
      "sorbet",
      "spa",
      "dentist",
      "doctor",
      "dr ",
      "clinic",
      "hospital",
      "netcare",
      "mediclinic",
      "optometrist",
      "virgin active",
      "planet fitness",
      "gym",
    ],
  },
  {
    category: "Education",
    keywords: [
      "university",
      "college",
      "school",
      "tuition",
      "udemy",
      "coursera",
      "pluralsight",
      "exclusive books",
      "takealot books",
      "stationery",
      "waltons",
      "pna ",
      "unisa",
      "wits",
      "uct",
    ],
  },
  {
    category: "Shopping",
    keywords: [
      "takealot",
      "amazon",
      "mr price",
      "mrp ",
      "edgars",
      "truworths",
      "foschini",
      "tfg ",
      "cotton on",
      "zara",
      "h&m",
      "superbalist",
      "shein",
      "temu",
      "game ",
      "incredible conn",
      "istore",
      "builders",
      "leroy merlin",
      "pep ",
      "ackermans",
      "jet ",
      "sportscene",
      "totalsports",
    ],
  },
  {
    category: "Lifestyle",
    keywords: [
      "airbnb",
      "booking.com",
      "hotel",
      "lodge",
      "resort",
      "golf",
      "padel",
      "decathlon",
      "cape union mart",
      "outdoor warehouse",
      "vet ",
      "veterinary",
      "petshop",
      "absolute pets",
    ],
  },
]);

export function categorizeTransactionDescription(
  description: string,
): TransactionCategoryValue {
  const normalized = ` ${description.trim().toLowerCase()} `;
  if (normalized.trim().length === 0) {
    return "General";
  }

  for (const rule of CATEGORY_RULES) {
    for (const keyword of rule.keywords) {
      if (normalized.includes(keyword)) {
        return rule.category;
      }
    }
  }

  return "General";
}

export interface PotMatchCandidate {
  readonly id: string;
  readonly name: string;
}

export interface StatementPotMatchResult {
  readonly isPotCandidate: boolean;
  readonly matchedPotId: string | null;
}

const POT_TRANSFER_KEYWORDS: readonly string[] = Object.freeze([
  "savings pot",
  "pot transfer",
  "transfer to pot",
  "savings transfer",
  "goal savings",
  "pocket transfer",
]);

export function matchStatementRowToPot(
  description: string,
  pots: readonly PotMatchCandidate[],
): StatementPotMatchResult {
  const normalized = ` ${description.trim().toLowerCase()} `;
  if (normalized.trim().length === 0) {
    return { isPotCandidate: false, matchedPotId: null };
  }

  // Prefer longest matching pot name first so specific names win over shorter ones
  const sortedPots = [...pots].sort(
    (a, b) => b.name.trim().length - a.name.trim().length,
  );
  for (const pot of sortedPots) {
    const potName = pot.name.trim().toLowerCase();
    if (potName.length >= 3 && normalized.includes(potName)) {
      return { isPotCandidate: true, matchedPotId: pot.id };
    }
  }

  for (const keyword of POT_TRANSFER_KEYWORDS) {
    if (normalized.includes(keyword)) {
      return { isPotCandidate: true, matchedPotId: null };
    }
  }

  return { isPotCandidate: false, matchedPotId: null };
}
