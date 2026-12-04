import commonWords from "wordlist-english/english-words-10.json";
import everydayWords from "wordlist-english/english-words-20.json";
import extendedWords from "wordlist-english/english-words-35.json";
import specialistWords from "wordlist-english/english-words-40.json";
import additionalWords from "wordlist-english/english-words-50.json";

export const ROLES = [
  { id: "student", label: "Student", focus: "learning, career growth, cost and time" },
  { id: "employer", label: "Employer", focus: "hiring, productivity, team capability and risk" },
  { id: "educator", label: "University / Educator", focus: "curriculum, learning outcomes and student readiness" },
  { id: "professional", label: "Industry Professional", focus: "real-world practice, standards and day-to-day work" },
  { id: "customer", label: "Customer / End User", focus: "value, experience, trust and outcomes received" },
  { id: "ai", label: "AI / Technology Specialist", focus: "capabilities, limitations, responsible use and accuracy" },
  { id: "parent", label: "Parent / Family", focus: "wellbeing, cost, safety and long-term future" },
  { id: "government", label: "Government / Policymaker", focus: "regulation, public interest, fairness and funding" },
  { id: "business", label: "Business Owner / Investor", focus: "return on investment, growth, competition and risk" },
  { id: "ethics", label: "Ethics / Legal Expert", focus: "rights, compliance, fairness and accountability" },
  { id: "community", label: "Community / Society", focus: "social impact, inclusion and shared benefit" },
  { id: "critic", label: "Risk & Assumptions Reviewer", focus: "weak assumptions, hidden risks and what could go wrong" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

export const PROBLEM_MIN = 20;
export const PROBLEM_MAX = 1000;
export const MIN_ROLES = 2;
export const MAX_ROLES = 4;
export const CHALLENGE_COUNT = 3;
export const CUSTOM_PREFIX = "custom:";
export const CUSTOM_ROLE_MIN = 3;
export const CUSTOM_ROLE_MAX = 40;
export const MAX_INSIGHTS = 12;
/** Most critic reviews per plan; the generator revises between reviews. */
export const MAX_REVIEW_ROUNDS = 3;

/** Things, foods, animals and places that are not people's viewpoints. */
const nonPerspectiveWords = new Set(`
dog dogs cat cats puppy kitten animal animals pet pets bird birds fish horse horses cow cows pig pigs sheep goat goats chicken chickens duck ducks lion lions tiger tigers bear bears wolf wolves fox foxes monkey monkeys elephant elephants giraffe zebra rabbit rabbits mouse mice rat rats snake snakes frog frogs insect insects bug bugs spider spiders bee bees ant ants butterfly shark sharks whale whales dolphin dolphins turtle eagle owl parrot penguin hamster lizard dinosaur cattle donkey camel deer squirrel otter panther leopard cheetah lobster crab octopus
food foods meal meals snack snacks drink drinks pizza burger burgers sandwich pasta rice bread cake cakes cookie cookies biscuit chocolate candy sweets fruit fruits apple apples banana bananas orange oranges grape grapes strawberry mango lemon cherry peach pear vegetable vegetables potato potatoes tomato tomatoes carrot carrots onion garlic lettuce cucumber pepper cheese butter milk egg eggs meat beef pork bacon ham sausage steak soup salad noodles sushi taco tacos fries chips popcorn cereal yogurt honey sugar salt coffee tea juice water soda beer wine dessert pie donut croissant burrito curry kebab
car cars truck bus train plane boat bike table chair desk phone computer laptop book books pen pencil paper bottle cup box bag shoe shoes shirt hat ball toy toys rock stone tree trees flower flowers plant plants grass leaf sun moon star stars sky cloud rain snow wind fire house building door window room kitchen garden park street road city country planet ocean sea river mountain beach forest color colour red blue green yellow black white thing things stuff object something nothing anything everything
`.trim().split(/\s+/));

/** Words naming people or roles; a custom label must end with one. */
const personWords = new Set(`
nurse nurses doctor doctors surgeon dentist pharmacist therapist landlord landlords tenant tenants parent parents mother father mom dad guardian child children kid kids teen teenager teenagers student students pupil pupils citizen citizens resident residents neighbour neighbor neighbours neighbors voter voters taxpayer taxpayers patient patients chef chefs cook cooks farmer farmers cashier cashiers clerk staff employee employees worker workers colleague colleagues team manager managers boss owner owners founder founders entrepreneur investor investors shareholder shareholders stakeholder stakeholders customer customers client clients consumer consumers user users shopper shoppers buyer buyers seller sellers vendor vendors supplier suppliers partner partners member members volunteer volunteers donor donors advocate advocates activist activists expert experts specialist specialists professional professionals consultant consultants analyst analysts engineer engineers developer developers designer designers scientist scientists researcher researchers academic academics teacher teachers educator educators professor lecturer tutor coach mentor trainer principal administrator official officials politician politicians mayor minister regulator regulators lawyer lawyers judge police officer officers soldier veteran veterans firefighter paramedic driver drivers pilot journalist journalists reporter writer artist artists musician athlete athletes player players fan fans audience viewer viewers reader readers listener listeners retiree retirees pensioner pensioners senior seniors adult adults youth graduate graduates applicant applicants candidate candidates recruiter recruiters hr ceo cto cfo coo ciso director directors executive executives leader leaders board union representative representatives rep caregiver caregivers carer carers person people individual individuals family families household households community communities public society group groups organisation organization organizations organisations company companies business businesses government council agency charity ngo school schools university universities college employer employers immigrant immigrants refugee refugees traveller traveler travellers travelers tourist tourists commuter commuters passenger passengers pedestrian pedestrians cyclist cyclists homeowner homeowners renter renters landowner tradesperson plumber electrician mechanic builder builders contractor contractors freelancer freelancers intern interns apprentice apprentices beginner beginners novice newcomer newcomers critic critics reviewer reviewers auditor auditors accountant accountants banker bankers economist economists ethicist philosopher historian librarian counsellor counselor counselors social worker
`.trim().split(/\s+/));
for (const word of "baker bakers butcher butchers carpenter carpenters gardener gardeners veterinarian veterinarians vet vets zoologist biologist botanist interpreter translator photographer broker grocer porter entertainer nutritionist dietitian mediator judge judges librarian librarians counsellors".split(" ")) personWords.add(word);

const perspectiveWords = new Set([
  ...commonWords, ...everydayWords, ...extendedWords, ...specialistWords, ...additionalWords,
  "ai", "it", "hr", "ux", "ui", "ceo", "cto", "cfo", "coo", "ciso", "ngo", "stem", "lgbtq", "devops", "startup", "cybersecurity",
].map((word) => word.toLowerCase()));
const insultingWords = new Set([
  "freak", "freaks", "weirdo", "weirdos", "idiot", "idiots", "moron", "morons", "loser", "losers",
  "stupid", "dumb", "creep", "creeps", "jerk", "jerks", "imbecile", "imbeciles",
  "fuck", "fucking", "shit", "asshole", "bitch", "bastard",
]);

/** Local checks are deliberately conservative, not a claim of semantic understanding. */
export function validateCustomPerspective(label: string): string | null {
  const value = label.trim().replace(/\s+/g, " ");
  const normalized = value.toLowerCase().replace(/\s*\/\s*/g, "/");
  const preset = ROLES.find((role) => {
    const name = role.label.toLowerCase().replace(/\s*\/\s*/g, "/");
    return name === normalized || name.split("/").some((part) => part.trim() === normalized);
  });
  if (preset) return `That perspective is already available above. Select "${preset.label}" instead.`;
  if (value.length < CUSTOM_ROLE_MIN || value.length > CUSTOM_ROLE_MAX) {
    return `Custom perspectives must be ${CUSTOM_ROLE_MIN}–${CUSTOM_ROLE_MAX} characters.`;
  }
  const words = value.toLowerCase().split(/[\s/&()'’.-]+/).filter(Boolean);
  if (words.some((word) => insultingWords.has(word))) {
    return "Please use a respectful perspective name, without insulting labels.";
  }
  if (!/^[a-z\s/&()'’.-]+$/i.test(value) || !words.length || words.some((word) => !perspectiveWords.has(word))) {
    return "Use a recognizable perspective name, such as Nurse or Store Cashier. Check the spelling.";
  }
  const last = words[words.length - 1] ?? "";
  const lastIsPerson = personWords.has(last);
  if (words.some((word) => nonPerspectiveWords.has(word)) && !lastIsPerson) {
    return "That sounds like a thing, food or animal, not a person's viewpoint. Try a role such as Pet Owner or Restaurant Owner.";
  }
  if (!lastIsPerson) {
    return "Name a person or group whose viewpoint matters, such as Nurse, Landlord or Local Residents.";
  }
  return null;
}

/** Role ids are either a built-in id or "custom:<label>" typed by the user. */
export function resolveRole(id: string): { label: string; focus: string } | null {
  const known = ROLES.find((r) => r.id === id);
  if (known) return known;
  if (!id.startsWith(CUSTOM_PREFIX)) return null;
  const label = id.slice(CUSTOM_PREFIX.length).trim();
  if (validateCustomPerspective(label)) return null;
  return { label, focus: "the responsibilities and interests typical of this role" };
}

/**
 * Characters counted against PROBLEM_MAX while typing: everything the text box
 * holds, including spaces, so the on-screen count always matches the point where
 * typing stops.
 */
export function problemChars(value: string): number {
  return value.length;
}

export function validateInput(problem: string, roles: string[]): string | null {
  const p = problem.trim();
  if (!p) return "Please describe your problem or situation.";
  if (p.length < PROBLEM_MIN) return `Please add more detail (at least ${PROBLEM_MIN} characters).`;
  if (p.length > PROBLEM_MAX) return `Please keep it under ${PROBLEM_MAX} characters.`;
  if (roles.length < MIN_ROLES) return `Select at least ${MIN_ROLES} perspectives.`;
  if (roles.length > MAX_ROLES) return `Select no more than ${MAX_ROLES} perspectives.`;
  if (new Set(roles.map((r) => r.toLowerCase())).size !== roles.length) return "Each perspective can only be selected once.";
  for (const role of roles) {
    if (role.startsWith(CUSTOM_PREFIX)) {
      const error = validateCustomPerspective(role.slice(CUSTOM_PREFIX.length));
      if (error) return error;
    } else if (!resolveRole(role)) return "Please select a valid perspective.";
  }
  return null;
}

export type Perspective = {
  role: string;
  priorities: string;
  concerns: string;
  opportunities: string;
  action: string;
};

export type Analysis = {
  perspectives: Perspective[];
  similarities: string[];
  differences: string[];
  challenges: string[];
};

export type ReviewRound = {
  round: number;
  approved: boolean;
  issues: { perspective: string; argument: string }[];
};
