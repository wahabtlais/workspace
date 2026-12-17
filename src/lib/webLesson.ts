/* Content for the flagship interactive lesson “How the web works” (Future Builders, Web Development pathway).
   One source for the learner experience, the teacher guide, class insight and the AI helpers. Fictional content. */
import type { DemoData, LessonAttempt } from "@/data/types";

export const WEB_LESSON_KEY = "cur-web/how-the-web-works";
export const WEB_LESSON_TITLE = "How the web works";

export type Actor = "browser" | "dns" | "server";
export type Concept = "url" | "dns" | "http" | "render";

export const CONCEPT_LABEL: Record<Concept, string> = {
  url: "Addresses and the browser",
  dns: "DNS: turning names into numbers",
  http: "Requests, responses and status codes",
  render: "How the browser draws the page",
};

export const OBJECTIVES = [
  "Explain what happens between typing a web address and seeing the page",
  "Describe the job of the browser, DNS and the web server",
  "Read a simple HTTP request and response, including the codes 200 and 404",
];

export const EXPLAIN: { actor: Actor; title: string; body: string; analogy: string }[] = [
  { actor: "browser", title: "The browser asks", body: "Chrome, Safari or Firefox is a program that asks other computers for pages, then draws them on your screen.", analogy: "Like a customer ordering at a café." },
  { actor: "dns", title: "DNS finds the number", body: "Computers find each other with numbers called IP addresses. DNS looks up the number that belongs to a name like bakery.example.", analogy: "Like the contacts app on your phone: you tap a name, it dials the number." },
  { actor: "server", title: "The server answers", body: "A web server is a computer that is always on. It receives the request, finds the page and sends back HTML, CSS and JavaScript.", analogy: "Like the kitchen that prepares the order." },
];

export interface JourneyStep { id: string; actor: Actor; to?: Actor; title: string; short: string; detail: string; code?: string; concept: Concept }

export const STEPS: JourneyStep[] = [
  { id: "type", actor: "browser", title: "You type an address", short: "You type an address (e.g. bakery.example) in the browser", detail: "The browser reads the address: the protocol (https), the name (bakery.example) and the path (/menu).", code: "https://bakery.example/menu", concept: "url" },
  { id: "dns", actor: "browser", to: "dns", title: "DNS looks up the IP address", short: "DNS looks up the server’s IP address", detail: "The browser asks DNS: “What is the IP address of bakery.example?” DNS answers with a number.", code: "bakery.example  →  203.0.113.42", concept: "dns" },
  { id: "req", actor: "browser", to: "server", title: "The browser sends a request", short: "The browser sends an HTTP request to the server", detail: "Now the browser knows where to go. It sends an HTTP request asking for the page.", code: "GET /menu HTTP/1.1\nHost: bakery.example", concept: "http" },
  { id: "res", actor: "server", to: "browser", title: "The server sends a response", short: "The server finds the page and sends a response", detail: "The server answers with a status code and the page’s code. 200 means “OK, here it is”.", code: "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Today’s bread</h1>…", concept: "http" },
  { id: "render", actor: "browser", title: "The browser renders the page", short: "The browser renders the page on your screen", detail: "The browser reads the HTML for structure and the CSS for style, and runs the JavaScript. Then you see the page.", concept: "render" },
];

export type ScenarioId = "ok" | "notfound" | "nodns";
export const SCENARIOS: { id: ScenarioId; url: string; label: string; outcome: string; failAt?: string; status?: string }[] = [
  { id: "ok", url: "https://bakery.example/menu", label: "A page that exists", outcome: "200 OK: the menu page appears." },
  { id: "notfound", url: "https://bakery.example/old-offers", label: "A page that was removed", outcome: "404 Not Found: the server exists, but this page does not.", failAt: "res", status: "HTTP/1.1 404 Not Found" },
  { id: "nodns", url: "https://bakeryy.example", label: "A name with a typo", outcome: "DNS can’t find the name, so the browser never reaches a server.", failAt: "dns" },
];

export interface Question { id: string; concept: Concept; text: string; options: { text: string; correct?: boolean; why: string }[]; hint: string }

export const QUESTIONS: Question[] = [
  { id: "q-url", concept: "url", text: "In https://bakery.example/menu, which part points to one specific page?", hint: "Look at what comes after the name of the site.",
    options: [
      { text: "https", why: "That’s the protocol: how the browser and server talk (securely)." },
      { text: "bakery.example", why: "That’s the domain name: which site you want, not which page." },
      { text: "/menu", correct: true, why: "Yes. The path tells the server which page on the site you want." },
    ] },
  { id: "q-dns", concept: "dns", text: "What does DNS do?", hint: "Remember the contacts app: you tap a name, and it finds…?",
    options: [
      { text: "It stores copies of websites", why: "A common mix-up. DNS stores no pages; it only knows which number belongs to which name." },
      { text: "It turns a domain name into an IP address", correct: true, why: "Exactly. Computers need the number to find the server." },
      { text: "It draws the page on the screen", why: "That’s the browser’s job (rendering)." },
    ] },
  { id: "q-http", concept: "http", text: "You open a link and see “404 Not Found”. What does it tell you?", hint: "Did the request reach a server at all?",
    options: [
      { text: "Your internet connection is down", why: "If the internet were down, no server could answer at all, so you would not get a 404." },
      { text: "The server answered, but that page doesn’t exist", correct: true, why: "Right. The server is working; the path points to nothing." },
      { text: "DNS could not find the site", why: "If DNS failed, the browser would never reach a server, so there would be no 404." },
    ] },
  { id: "q-render", concept: "render", text: "Which file mainly decides the colours and layout of the page?", hint: "HTML is structure. Which one is style?",
    options: [
      { text: "HTML", why: "HTML gives structure: headings, paragraphs, links." },
      { text: "CSS", correct: true, why: "Yes. CSS controls colours, fonts and layout." },
      { text: "The DNS record", why: "DNS only maps names to numbers. It has nothing to do with how a page looks." },
    ] },
];

/** Concepts a learner understood (every check on it right first time) and concepts that need more practice. */
export function understanding(answers: LessonAttempt["answers"], orderFirstTry?: boolean) {
  const understood: Concept[] = [];
  const practice: Concept[] = [];
  for (const c of Object.keys(CONCEPT_LABEL) as Concept[]) {
    const qs = QUESTIONS.filter((q) => q.concept === c && answers[q.id]);
    if (!qs.length) continue;
    (qs.every((q) => answers[q.id].correct) ? understood : practice).push(c);
  }
  return { understood, practice, orderNeedsPractice: orderFirstTry === false };
}

/** Class-level insight for the teacher: completion and how often each check was right first time. */
export function classInsight(d: DemoData, learnerIds: string[]) {
  const attempts = d.lessonAttempts.filter((a) => a.lessonKey === WEB_LESSON_KEY && learnerIds.includes(a.learnerId));
  const done = attempts.filter((a) => a.completedAt);
  const perQuestion = QUESTIONS.map((q) => {
    const answered = done.filter((a) => a.answers[q.id]);
    const right = answered.filter((a) => a.answers[q.id].correct).length;
    return { q, n: answered.length, pct: answered.length ? Math.round((right / answered.length) * 100) : 0 };
  });
  const orderFirst = done.filter((a) => a.orderCorrectFirstTry).length;
  return {
    attempts, done, inProgress: attempts.filter((a) => !a.completedAt), notStarted: learnerIds.filter((id) => !attempts.some((a) => a.learnerId === id)),
    perQuestion, orderFirstPct: done.length ? Math.round((orderFirst / done.length) * 100) : 0, weakest: [...perQuestion].sort((a, b) => a.pct - b.pct)[0],
  };
}

export const TEACHER_GUIDE = {
  minutes: 60,
  prep: [
    "Open the lesson in presenter mode and test the Explore step on the projector",
    "Try the three scenarios yourself (page exists, page removed, typo in the name)",
    "Print the five role cards: Browser, DNS, Server, Request, Response",
    "Check every student can sign in to the Student Portal before the session",
    "Decide the pairs for the drag-and-drop practice (mix confident and new coders)",
  ],
  flow: [
    { min: 5, title: "Hook", teacher: "Ask: “What happens in the one second after you press Enter?” Collect three guesses on the board.", students: "Share guesses; no right answers yet." },
    { min: 10, title: "Act it out (unplugged)", teacher: "Hand out the role cards. Five students act out a request: the Browser asks DNS, then walks to the Server.", students: "Act out the journey; the rest of the class narrates each step." },
    { min: 15, title: "Explore in pairs", teacher: "Students open the lesson and try all three scenarios. Circulate and ask: “Where did it stop? Why?”", students: "Run the simulation and inspect the request and response." },
    { min: 10, title: "Practise the order", teacher: "Pairs complete the drag-and-drop. Pause the class if many get the DNS step wrong.", students: "Order the five steps and explain the order to a partner." },
    { min: 12, title: "Check and discuss", teacher: "Students answer the four checks. Show the class summary and discuss the most-missed question.", students: "Answer, read the explanations, retry once." },
    { min: 8, title: "Wrap-up and assignment", teacher: "Introduce “Trace a web request” (due next week). Ask one student to summarise the journey in one sentence.", students: "Start the assignment; note one question for next time." },
  ],
  keyMessages: ["The web is a conversation: a request and a response", "Names are for people; computers use numbers (DNS connects them)", "Status codes tell you where things went wrong"],
  misconceptions: [
    { myth: "DNS stores the websites", response: "Use the contacts-app analogy: your phone stores numbers, not the people. Ask: “Where does the page actually come from?”" },
    { myth: "The web and the internet are the same thing", response: "The internet is the roads; the web is one kind of traffic on them (email is another)." },
    { myth: "A 404 means my internet is broken", response: "Run the “page removed” scenario: the server answered, so the connection works." },
    { myth: "The page is stored in my browser", response: "Show the response step: the page’s code travels from the server each time (unless it is cached)." },
  ],
  questions: ["Where could this journey fail, and what would you see?", "Why can’t computers just use names?", "What would change if the server were on the other side of the world?"],
  differentiation: {
    support: "Give the step cards with pictures and let pairs order them on paper before using the drag-and-drop.",
    challenge: "Open the browser’s developer tools (Network tab) on a real site and find the status code of each file.",
  },
  slides: [
    { title: "How the web works", body: "What happens in the one second after you press Enter?" },
    { title: "Today you will…", body: "Explain the journey · Name the three helpers · Read a request and a response" },
    { title: "Meet the helpers", body: "Browser (asks) · DNS (finds the number) · Server (answers)" },
    { title: "Names → numbers", body: "bakery.example → 203.0.113.42" },
    { title: "The request", body: "GET /menu HTTP/1.1 · Host: bakery.example" },
    { title: "The response", body: "200 OK + HTML, CSS and JavaScript" },
    { title: "When it goes wrong", body: "Typo in the name → DNS fails · Removed page → 404" },
    { title: "Your turn", body: "Explore all three scenarios, then order the steps" },
    { title: "Exit question", body: "Explain the journey in one sentence" },
  ],
  alternatives: [
    { title: "Restaurant", text: "You (browser) look up the restaurant’s address (DNS), place an order (request), and the kitchen (server) sends your meal (response)." },
    { title: "Sending a letter", text: "You write a name on the envelope, but the post office needs the street number (DNS). The reply comes back to your address." },
    { title: "Phone call", text: "You tap “Bakery” in your contacts; the phone dials the number (DNS); someone answers (server) and reads you today’s menu (response)." },
  ],
};
