/**
 * Clearly labeled sample content used until a database is configured and
 * seeded (prisma/seed.ts writes the same shape into PostgreSQL).
 * All people and stories are fictional.
 */

export type SampleAuthor = {
  username: string;
  name: string;
  bio: string;
  followers: number;
  color: string;
  isSample?: boolean;
};

export type SamplePost = {
  slug: string;
  title: string;
  subtitle: string;
  authorUsername: string;
  author?: SampleAuthor;
  isSample?: boolean;
  publication?: string;
  publicationSlug?: string;
  topics: string[];
  tags: string[];
  publishedAt: string;
  readingMinutes: number;
  claps: number;
  comments: number;
  memberOnly: boolean;
  cover: string;
  body: string[];
};

export const sampleAuthors: SampleAuthor[] = [
  {
    username: "maya-chen",
    name: "Maya Chen",
    bio: "Sample author. Writes about product design and the craft of making software feel human.",
    followers: 12400,
    color: "#1a8917",
  },
  {
    username: "jonas-reyes",
    name: "Jonas Reyes",
    bio: "Sample author. Engineer interested in distributed systems and slow, careful code reviews.",
    followers: 8200,
    color: "#b3541e",
  },
  {
    username: "priya-nair",
    name: "Priya Nair",
    bio: "Sample author. Essays on attention, habits, and building a calmer working life.",
    followers: 21900,
    color: "#6b4fa1",
  },
  {
    username: "tom-okafor",
    name: "Tom Okafor",
    bio: "Sample author. Covers startups, pricing, and the unglamorous math of small businesses.",
    followers: 5600,
    color: "#1e5a8a",
  },
];

export const sampleTopics = [
  "Technology",
  "Design",
  "Productivity",
  "Business",
  "Science",
  "Culture",
  "Programming",
  "Health",
  "Money",
  "Creativity",
];

export const samplePublication = {
  slug: "the-workshop",
  name: "The Workshop",
  description:
    "A sample publication about how good work actually gets made — process, tools, and honest post-mortems.",
  followers: 34000,
};

export const samplePosts: SamplePost[] = [
  {
    slug: "the-quiet-power-of-boring-design",
    title: "The Quiet Power of Boring Design",
    subtitle:
      "The interfaces people trust most are rarely the ones trying hardest to impress them.",
    authorUsername: "maya-chen",
    publication: "The Workshop",
    topics: ["Design", "Technology"],
    tags: ["ux", "product", "craft"],
    publishedAt: "2026-12-10T09:00:00Z",
    readingMinutes: 6,
    claps: 4200,
    comments: 84,
    memberOnly: false,
    cover: "linear-gradient(135deg,#f2e8cf,#e3c878)",
    body: [
      "Every design team has a folder of concepts that were too clever to ship. The animated onboarding. The gesture nobody discovered. The dashboard that looked like a cockpit and read like a riddle. We keep these artifacts because they flatter us, and we ship the boring version because it works.",
      "Boring is not the same as careless. A boring interface is one where every decision has been made on behalf of the reader: type large enough to read, contrast high enough to trust, one obvious action per screen. The craft is invisible precisely because it was done well.",
      "Consider the humble article page. A column of text, a title, a name, a date. It has barely changed in a decade, and that stability is the feature. Readers arrive knowing exactly how to read, so all of their attention goes to the words instead of the chrome around them.",
      "The temptation to redesign usually comes from inside the building, not from users. Teams get bored of looking at the same screens long before readers do. Novelty is a retention strategy for designers; predictability is a retention strategy for everyone else.",
      "None of this means never change anything. It means change should be earned by evidence: a task people fail, a question support keeps answering, a step where readers quietly leave. Fix those, measure, and let the rest stay boring.",
      "The best compliment a design can receive is that nobody mentioned it. They mentioned the story, the idea, the decision it helped them make. That is the quiet power of boring design — it gets out of the way and lets the work speak.",
    ],
  },
  {
    slug: "what-i-learned-reviewing-a-thousand-pull-requests",
    title: "What I Learned Reviewing a Thousand Pull Requests",
    subtitle: "Code review is not about finding bugs. It is about sharing context before it expires.",
    authorUsername: "jonas-reyes",
    topics: ["Programming", "Technology"],
    tags: ["engineering", "teams", "code-review"],
    publishedAt: "2026-12-09T14:30:00Z",
    readingMinutes: 8,
    claps: 3100,
    comments: 112,
    memberOnly: false,
    cover: "linear-gradient(135deg,#d7e6f5,#8fb6d9)",
    body: [
      "Somewhere around my four-hundredth review I stopped believing the point was catching defects. The tests catch defects. The linter catches style. What review catches is the thing no tool can see: a decision whose reasoning lives only in one person's head.",
      "The most valuable comments I have ever left were questions. Why this table and not the existing one? What happens when this queue backs up? Who else knows this code exists? Each question is a small act of knowledge transfer, priced in minutes and paid back for years.",
      "Small diffs get real reviews; large diffs get approvals. This is not laziness, it is physics. A reviewer can hold about two hundred lines in working memory. Past that, they are skimming for red flags and trusting the author — which is sometimes fine, but it is not review.",
      "Tone matters more than teams admit. 'This is wrong' and 'I think this breaks when the list is empty — am I missing something?' contain the same information. Only one of them makes the author want to send you the next diff early, when it is still cheap to change.",
      "If I could set one rule for every team, it would be this: review the idea before the code. A paragraph in an issue, a sketch of the data model, ten minutes of conversation. The thousand pull requests taught me that most expensive mistakes are visible before the first line is written.",
    ],
  },
  {
    slug: "attention-is-a-budget-spend-it-on-purpose",
    title: "Attention Is a Budget. Spend It on Purpose.",
    subtitle: "You cannot save attention for later. You can only decide what it buys today.",
    authorUsername: "priya-nair",
    topics: ["Productivity", "Health"],
    tags: ["habits", "focus", "essays"],
    publishedAt: "2026-12-08T07:15:00Z",
    readingMinutes: 5,
    claps: 6800,
    comments: 203,
    memberOnly: true,
    cover: "linear-gradient(135deg,#e8ddf5,#b79ce0)",
    body: [
      "We talk about time management as if hours were the scarce resource. They are not. Two people can sit through the same meeting; one leaves with a decision, the other leaves with a headache and three half-read threads. The hours were identical. The attention was not.",
      "Attention behaves like a budget with a daily reset. It is spent whether or not you choose the purchase. Every notification is a small withdrawal, every open tab a standing charge, every unresolved argument a subscription you forgot you bought.",
      "The practical shift is embarrassingly simple: decide the day's one expensive purchase in advance. The deep work, the hard conversation, the chapter. Put it first, while the account is full, and let the small charges fight over what remains.",
      "Protecting attention also means closing accounts. Unsubscribe, mute, decline, delete. Not out of misanthropy — out of arithmetic. A budget you never audit will always be spent by whoever asks loudest.",
      "You will not end most days with attention left over. That is fine. The goal was never to save it. The goal is to look at what it bought and recognize your own choices.",
    ],
  },
  {
    slug: "pricing-is-a-story-you-tell-about-value",
    title: "Pricing Is a Story You Tell About Value",
    subtitle: "Customers do not buy features. They buy the version of themselves your price implies.",
    authorUsername: "tom-okafor",
    publication: "The Workshop",
    topics: ["Business", "Money"],
    tags: ["startups", "pricing", "marketing"],
    publishedAt: "2026-12-07T11:00:00Z",
    readingMinutes: 7,
    claps: 1900,
    comments: 57,
    memberOnly: false,
    cover: "linear-gradient(135deg,#fde3d3,#f2a97e)",
    body: [
      "Every price is a claim. Charge five dollars and you claim to be a commodity, judged on convenience. Charge five hundred and you claim to be an investment, judged on outcomes. The number itself teaches customers how to evaluate you.",
      "Founders usually price from cost: hosting, salaries, a margin they hope is respectable. Customers price from comparison: the alternative, the status quo, the cost of the problem staying unsolved. These two numbers rarely meet, and the gap is where businesses quietly die.",
      "The most useful pricing experiment is not a discount. It is a conversation. Ask the last ten customers what almost stopped them buying, and what they would have paid if the product vanished tomorrow. The second answer is your real price ceiling; the first is your real marketing copy.",
      "Raising prices feels dangerous because the complaints are loud and the silent majority just pays. In my experience the loudest objections come from the customers who cost the most to serve. A price rise is often a customer-selection tool disguised as a revenue tool.",
      "Tell a coherent story: who this is for, what it replaces, why it costs what it costs. If the story and the number agree, customers stop negotiating with the price and start deciding about the value. That is the only negotiation you can win.",
    ],
  },
  {
    slug: "the-forest-does-not-hurry",
    title: "The Forest Does Not Hurry",
    subtitle: "Notes on patience from a year of walking the same trail every morning.",
    authorUsername: "priya-nair",
    topics: ["Culture", "Creativity"],
    tags: ["nature", "essays", "slow-living"],
    publishedAt: "2026-12-06T06:00:00Z",
    readingMinutes: 4,
    claps: 9200,
    comments: 318,
    memberOnly: false,
    cover: "linear-gradient(135deg,#d9ecd2,#7fb069)",
    body: [
      "For one year I walked the same forest trail every morning, in rain, frost, and the green confusion of early summer. I expected boredom. Instead I got an education in how much change hides inside apparent stillness.",
      "A fallen oak I stepped over in January was, by October, a nursery: fungi in its cracks, seedlings in its shade, a beetle city under its bark. Nothing about it looked like progress. Everything about it was.",
      "We measure our own growth with dashboards that refresh by the minute, then wonder why we feel behind. The forest keeps a different ledger. It does not hurry, and yet everything is accomplished — not as a slogan, but as a scheduling principle.",
      "I still check my metrics. But now, when a project feels stalled, I ask the trail's question first: is it actually stuck, or is it just growing at a speed my instruments cannot see?",
    ],
  },
  {
    slug: "small-teams-sharp-tools",
    title: "Small Teams, Sharp Tools",
    subtitle: "Why the best software of the next decade will come from teams you can fit in one room.",
    authorUsername: "maya-chen",
    topics: ["Technology", "Business"],
    tags: ["startups", "tools", "future"],
    publishedAt: "2026-12-05T16:45:00Z",
    readingMinutes: 6,
    claps: 2600,
    comments: 71,
    memberOnly: true,
    cover: "linear-gradient(135deg,#fbe8ec,#efa8b8)",
    body: [
      "The economics of building software have quietly inverted. Infrastructure that once required a platform team is now a monthly line item. Distribution that once required a sales force is now a link. What remains scarce is judgment.",
      "Small teams have a structural advantage in judgment: fewer handoffs, shorter feedback loops, and nowhere for a bad decision to hide. When the person who designed the feature also answers the support email, quality stops being a department.",
      "The risk is not capability, it is focus. A team of four can build almost anything now, which means the discipline is choosing the one thing. Sharp tools make breadth tempting; the market still rewards depth.",
      "I do not think big companies disappear. I think they become the landlords — cloud, payments, app stores — while the interesting rooms get built by small teams renting the space. The next decade belongs to people who can hold the whole product in their head.",
    ],
  },
];

export function authorByUsername(username: string) {
  return sampleAuthors.find((a) => a.username === username);
}

export function postBySlug(slug: string) {
  return samplePosts.find((p) => p.slug === slug);
}

export const sampleComments = [
  {
    id: "sample-comment-1",
    author: "Jonas Reyes",
    username: "jonas-reyes",
    text: "Sample response. The point about novelty being a retention strategy for designers rather than readers is painfully accurate.",
    claps: 214,
    createdAt: "2026-12-10T11:20:00Z",
  },
  {
    id: "sample-comment-2",
    author: "Priya Nair",
    username: "priya-nair",
    text: "Sample response. I would add that boring design is also an accessibility strategy — predictable layouts are kinder to everyone.",
    claps: 96,
    createdAt: "2026-12-10T13:05:00Z",
  },
];

export const sampleNotifications = [
  {
    id: "sample-notification-1",
    text: "Maya Chen published “The Quiet Power of Boring Design” in The Workshop.",
    detail: "Sample notification · 2h ago",
    unread: true,
  },
  {
    id: "sample-notification-2",
    text: "Jonas Reyes responded to your story.",
    detail: "Sample notification · 5h ago",
    unread: true,
  },
  {
    id: "sample-notification-3",
    text: "Priya Nair started following you.",
    detail: "Sample notification · Yesterday",
    unread: false,
  },
];

export const sampleLists = [
  {
    name: "Reading list",
    description: "Stories you saved to read later.",
    count: 3,
    isPrivate: true,
  },
  {
    name: "Design worth stealing",
    description: "Sample list of craft essays.",
    count: 2,
    isPrivate: false,
  },
];
