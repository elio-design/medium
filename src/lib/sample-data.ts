/**
 * Clearly labeled sample content used until a database is configured and
 * seeded (prisma/seed.ts writes the same shape into PostgreSQL).
 * All people and stories are fictional.
 */

export type SampleAuthor = {
  /** Database user id when mapped from a real row (viewer filtering). */
  id?: string;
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
    username: "elena-voss",
    name: "Elena Voss",
    bio: "Sample author. Science writer tracing how research becomes everyday technology.",
    followers: 15800,
    color: "#0f766e",
  },
  {
    username: "marcus-lee",
    name: "Marcus Lee",
    bio: "Sample author. Writes about money, work, and designing a life that compounds.",
    followers: 9300,
    color: "#9a3412",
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
  {
    slug: "your-brain-on-a-deadline",
    title: "Your Brain on a Deadline",
    subtitle: "Pressure does not make us faster. It makes us narrower — and sometimes that is exactly what the work needs.",
    authorUsername: "elena-voss",
    topics: ["Science", "Productivity"],
    tags: ["psychology", "focus", "research"],
    publishedAt: "2026-12-13T08:00:00Z",
    readingMinutes: 7, claps: 5400, comments: 141, memberOnly: false,
    cover: "linear-gradient(135deg,#cffafe,#67e8f9)",
    body: [
      "Ask anyone when they did their best work and they will rarely say 'during a calm, open-ended month.' They will name the week before launch, the night before the talk, the deadline that could not move. We credit the pressure. The research suggests something subtler is going on.",
      "A deadline is a filter. It forces the brain to rank: this matters, that can wait, the rest is decoration. Under no time pressure, everything feels equally important, which is another way of saying nothing is. The narrowing is uncomfortable, and it is also the entire benefit.",
      "The catch is that narrowing has a price. Studies of creative work consistently show that severe time pressure trades exploration for execution. You ship the obvious solution very efficiently. For a tax return, perfect. For a novel, fatal.",
      "The practical move is to borrow the filter without the panic: give the work a fake deadline for deciding, and a real one for delivering. Decide narrowly, execute calmly. Your brain gets the ranking it needed, and the work keeps the range it deserved.",
      "Deadlines are not magic. They are just the crudest prioritization tool ever invented — and sometimes crude is exactly what a wandering mind requires.",
    ],
  },
  {
    slug: "the-compound-interest-of-being-boring-with-money",
    title: "The Compound Interest of Being Boring With Money",
    subtitle: "Wealth is rarely built by brilliant moves. It is built by unremarkable ones, repeated for a decade.",
    authorUsername: "marcus-lee",
    publication: "The Workshop",
    topics: ["Money", "Business"],
    tags: ["personal-finance", "habits", "investing"],
    publishedAt: "2026-12-12T10:00:00Z",
    readingMinutes: 6, claps: 7800, comments: 226, memberOnly: true,
    cover: "linear-gradient(135deg,#fef3c7,#f59e0b)",
    body: [
      "Every personal finance story wants a hero moment: the stock pick, the side hustle that exploded, the house bought at the perfect time. The boring truth is that most wealth arrives without a story at all. It arrives by direct debit.",
      "Compounding is usually explained as a math trick, but its real power is behavioral. An automatic transfer removes a monthly decision, and decisions are where good intentions go to die. Boring systems do not need motivation; they need a calendar.",
      "The enemy is not ignorance, it is comparison. Someone else's highlight reel makes a sensible savings rate feel like failure, so people reach for leverage, concentration, and timing — the three fastest ways to convert a boring plan into an exciting loss.",
      "Pick a rate you can sustain in a bad year, automate it, and spend your cleverness on earning more and living well. A decade of unremarkable is a remarkable outcome. It just never feels like one while it is happening.",
    ],
  },
  {
    slug: "design-systems-are-promises",
    title: "Design Systems Are Promises, Not Libraries",
    subtitle: "A component library tells people what exists. A design system tells them what they can rely on.",
    authorUsername: "maya-chen",
    publication: "The Workshop",
    topics: ["Design", "Technology"],
    tags: ["design-systems", "ux", "teams"],
    publishedAt: "2026-12-11T09:30:00Z",
    readingMinutes: 8, claps: 3900, comments: 88, memberOnly: false,
    cover: "linear-gradient(135deg,#e0e7ff,#a5b4fc)",
    body: [
      "Most design systems fail in a specific, predictable way: they ship a beautiful library, announce it in a channel nobody reads, and watch product teams route around it within a quarter. The components were fine. The promise was missing.",
      "A promise sounds like this: if you use the button, it will stay accessible, themed, and unbroken, and someone will answer when it is not. That is an operational commitment, not a Figma file. Teams adopt systems they trust to be maintained, and abandon ones that feel like homework.",
      "The healthiest systems I have seen share three traits. They document decisions, not just usage. They deprecate slowly and loudly. And they treat every 'can I just customize this?' as research data about a missing variant, not as disobedience.",
      "Build the library, by all means. But staff the promise. The library is the easy part, and everyone in your organization already knows it.",
    ],
  },
  {
    slug: "the-meeting-that-should-have-been-a-document",
    title: "The Meeting That Should Have Been a Document",
    subtitle: "Writing forces clarity that talking lets you skip. That is why organizations avoid it.",
    authorUsername: "jonas-reyes",
    topics: ["Productivity", "Business"],
    tags: ["teams", "writing", "management"],
    publishedAt: "2026-12-10T15:00:00Z",
    readingMinutes: 5, claps: 6100, comments: 174, memberOnly: false,
    cover: "linear-gradient(135deg,#dcfce7,#86efac)",
    body: [
      "There is a special kind of meeting where everyone leaves feeling aligned and nothing has been decided. The alignment was theatrical: nods are cheap, and ambiguity sounds like consensus when nobody has to write it down.",
      "A document is ruder. It asks: what exactly are we doing, who owns it, and what would change our minds? Sentences cannot nod. This is precisely why strong teams write first and meet second — the meeting becomes about the gaps in the document, not about performing agreement.",
      "The objection is always speed. Writing takes an hour; a meeting takes thirty minutes. But the meeting's thirty minutes is multiplied by every attendee, and repeated next week when the unwritten decision needs re-deciding. The document is written once and argued with forever, for free.",
      "Try it for one recurring meeting: cancel it, require a one-page note instead, and spend the saved time reading. The silence where the meeting used to be is the sound of clarity arriving.",
    ],
  },
  {
    slug: "sleep-is-a-feature-not-a-bug",
    title: "Sleep Is a Feature, Not a Bug",
    subtitle: "We optimized everything about work except the eight hours that make the other sixteen possible.",
    authorUsername: "priya-nair",
    topics: ["Health", "Science"],
    tags: ["sleep", "wellness", "habits"],
    publishedAt: "2026-12-09T06:30:00Z",
    readingMinutes: 6, claps: 8400, comments: 261, memberOnly: false,
    cover: "linear-gradient(135deg,#ede9fe,#c4b5fd)",
    body: [
      "Every productivity system eventually collides with the same wall: the human running it needs to sleep. We treat this as an inconvenience to be hacked — shorter, later, caffeinated around — as if rest were downtime in a machine that should run continuously.",
      "The science is not ambiguous. Memory consolidates during sleep. Emotional regulation depends on it. The 'extra' hour of work bought by cutting sleep is paid for with the next day's judgment, at an exchange rate nobody would accept if it were printed on the receipt.",
      "What actually helps is embarrassingly unglamorous: a consistent wake time, light in the morning, a wind-down that does not involve a glowing rectangle of other people's emergencies. No wearable required, though the graphs are fun.",
      "Protecting sleep is not self-care decoration. It is maintenance on the only instrument you think with. Ship the feature. Your roadmap will notice.",
    ],
  },
  {
    slug: "what-founders-get-wrong-about-first-hires",
    title: "What Founders Get Wrong About First Hires",
    subtitle: "Your first five hires are not employees. They are co-authors of a culture you have not written yet.",
    authorUsername: "tom-okafor",
    topics: ["Business", "Culture"],
    tags: ["startups", "hiring", "leadership"],
    publishedAt: "2026-12-08T12:00:00Z",
    readingMinutes: 7, claps: 2900, comments: 64, memberOnly: true,
    cover: "linear-gradient(135deg,#ffedd5,#fdba74)",
    body: [
      "Founders hire their first employees the way they buy software: by feature list. Years of experience, specific skills, a portfolio that matches the job description. Then they are surprised when the company culture turns out to be whatever those five people happened to bring with them.",
      "Early hires do not join a culture; they are the culture, plus your example. Every shortcut they take becomes policy. Every standard they hold becomes the bar. You are not filling a role — you are choosing the defaults your future fifty employees will inherit.",
      "This is why 'culture fit' is the wrong test and 'culture contribution' is the right one. You do not need five copies of yourself. You need people whose instincts you trust in the situations you cannot foresee, which at a startup is most situations.",
      "Hire slowly for the first five, even when it hurts. The pain of an empty seat is temporary. The pain of the wrong default compounds daily, in every decision made when you are not in the room.",
    ],
  },
  {
    slug: "the-city-that-reads-together",
    title: "The City That Reads Together",
    subtitle: "Public libraries are the last indoor places where you are a citizen, not a customer.",
    authorUsername: "elena-voss",
    topics: ["Culture", "Creativity"],
    tags: ["cities", "books", "essays"],
    publishedAt: "2026-12-07T09:00:00Z",
    readingMinutes: 5, claps: 4700, comments: 119, memberOnly: false,
    cover: "linear-gradient(135deg,#fce7f3,#f9a8d4)",
    body: [
      "Count the indoor places in your city where you may stay for hours without buying anything. For most of us the list is short, and at the top of it, quietly doing the work of a dozen institutions, is the public library.",
      "Libraries lend books, yes, but they also lend warmth in winter, internet to job seekers, story time to toddlers, and a table to anyone studying for a better life. They are infrastructure for the idea that knowledge should not be rationed by income.",
      "Every budget season, someone proposes cutting them because 'everything is online now.' Everything is not online. Access is not online. A quiet room, a helpful human, and permission to simply exist somewhere — none of that streams.",
      "A city that reads together is a city that still believes in shared things. Fund the library. Then go sit in it, and remember what that belief feels like from the inside.",
    ],
  },
  {
    slug: "notes-on-writing-every-day-for-a-year",
    title: "Notes on Writing Every Day for a Year",
    subtitle: "Three hundred and sixty-five drafts taught me that inspiration is a scheduling decision.",
    authorUsername: "marcus-lee",
    topics: ["Creativity", "Productivity"],
    tags: ["writing", "habits", "creativity"],
    publishedAt: "2026-12-06T07:45:00Z",
    readingMinutes: 6, claps: 7200, comments: 198, memberOnly: false,
    cover: "linear-gradient(135deg,#fef9c3,#fde047)",
    body: [
      "A year ago I started writing every morning before checking anything with a notification badge. I expected discipline. What I got was stranger: the ideas started arriving the night before, as if my brain had learned the appointment and begun preparing for it.",
      "Most of the three hundred and sixty-five pieces were mediocre. That was the point I had been missing for a decade — mediocre drafts are the raw material, not the failure state. You cannot edit a blank page, but you can absolutely rescue a bad paragraph.",
      "The rules that survived: same time, same place, phone in another room, stop mid-sentence so tomorrow has a thread to pull. The rules that died: word counts, perfect outlines, waiting to feel ready. Readiness, it turns out, is what the writing produces, not what it requires.",
      "If you want to write, do not find the time. Appoint it. Inspiration keeps appointments far more reliably than it answers summonses.",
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
