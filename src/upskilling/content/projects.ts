/* Whole projects the simulated co-author knows, session by session. Part of its built-in library of examples: no AI
   model wrote them, and the Studio labels them as simulated suggestions like everything else it offers.
   Activities are suggestions in the co-author's own shape: they pass the same checks as any other suggestion, and a
   person reviews them before anything reaches a class. `goal` is the project goal (by position) an activity serves. */

export interface ProjectExample {
  /** The words in a lesson's name or topic that mean this project. */
  match: RegExp;
  summary: string;
  goals: string[];
  outcomes: string[];
  sessions: (Record<string, unknown> & { goal: number })[][];
}

const MAKECODE = { tool: "makecode", url: "https://makecode.microbit.org/" };
const PER_PAIR = ["1 micro:bit and USB cable per pair", "A laptop per pair with MakeCode open"];

export const PROJECTS: ProjectExample[] = [
  {
    match: /rock\W+(?:and\W+)?paper\W+(?:and\W+)?scissors/i,
    summary: "Play Rock Paper Scissors by hand, then teach the micro:bit to choose for itself and keep the score.",
    goals: [
      "Use “pick random” so the micro:bit makes a choice nobody can guess",
      "Use “if … else” to show the right picture for each number",
      "Use a variable to keep the score",
    ],
    outcomes: [
      "Students shake the micro:bit and it shows rock, paper or scissors.",
      "Students explain which number gives which picture in their program.",
      "Students add 1 to a score when they win a round.",
    ],
    sessions: [
      [
        { goal: 0, phase: "intro", title: "Play it for real", type: "physical", mode: "teacher", minutes: 5,
          studentText: "Play three rounds with your partner.\nRock ✊, paper ✋ or scissors ✌️!",
          studentDone: "You have played three rounds.",
          teacher: "Play one round with a student in front of the class, so everyone sees the hand signs. Then let pairs play three rounds. Ask the question and take two answers. Listen for: nobody can know, it is random.",
          students: "Play three rounds in pairs, then say whether they could guess.",
          ask: ["Could you guess what your partner would show? Why not?"], askStudents: true, visualSteps: true },
        { goal: 1, phase: "concept", title: "Who wins?", type: "interactive", mode: "guided", minutes: 7,
          studentText: "Look at each round with your partner.\nPut it under the winner.",
          teacher: "Let pairs sort the rounds. Then ask one pair to say a rule with “if”: if it is rock and scissors, rock wins.",
          students: "Sort the rounds in pairs, then say one rule with “if”.", visualSteps: true,
          interaction: { type: "sort", prompt: "Who wins each round?", groups: ["Rock wins", "Paper wins", "Scissors win"], concept: "Conditionals",
            explain: "Every rule is an “if”: if it is rock against scissors, rock wins.",
            items: [
              { emoji: "✊", label: "Rock against scissors", group: 0, why: "Rock breaks scissors." },
              { emoji: "✋", label: "Paper against rock", group: 1, why: "Paper covers rock." },
              { emoji: "✌️", label: "Scissors against paper", group: 2, why: "Scissors cut paper." },
            ] } },
        { goal: 0, phase: "concept", title: "How can a micro:bit choose?", type: "explain", mode: "teacher", minutes: 7,
          studentText: "The micro:bit has no hands. It picks a number!\nLook at each picture.",
          teacher: "Show the pictures one by one. Before the last one, ask: if the number is 2, which picture do we want?",
          students: "Watch, then say which picture goes with each number.", visualSteps: true,
          interaction: { type: "visual", prompt: "How the micro:bit chooses", steps: true, frames: [
            { emoji: "👋", caption: "You shake it", text: "Shaking is the event that starts the program." },
            { emoji: "🎲", caption: "It picks a number", text: "1, 2 or 3. Nobody knows which one!" },
            { emoji: "📦", caption: "It keeps the number", text: "The number goes into a variable called hand." },
            { emoji: "✊", caption: "It shows a picture", text: "If hand is 1, show rock. If it is 2, show paper. Else, show scissors." },
          ] } },
        { goal: 1, phase: "handson", title: "Build it: the micro:bit chooses", type: "coding", mode: "guided", minutes: 21,
          studentText: "Open MakeCode with your partner.\nOne of you drags the blocks. The other reads the steps. Then swap!",
          studentDone: "Every shake shows rock, paper or scissors.",
          teacher: "Do steps 1 to 3 together on the projector. Then circulate. Ask each pair: which picture shows when hand is 2?",
          students: "Build the program in pairs and test it in the simulator, then on the micro:bit.", evidence: "Shaking shows one of three pictures.",
          hints: ["“pick random” is in Math.", "“if … else” is in Logic. Click the + to add another “else if”."], resources: PER_PAIR,
          interaction: { type: "code", prompt: "Make the micro:bit choose rock, paper or scissors.", ...MAKECODE, steps: [
            "Make a variable called hand", "Add an “on shake” block", "Inside it, set hand to “pick random 1 to 3”",
            "Add: if hand = 1, show a small square (rock)", "Add: else if hand = 2, show a big square (paper)", "Add: else, show scissors", "Shake it in the simulator five times",
          ] } },
        { goal: 1, phase: "wrapup", title: "Which picture?", type: "assessment", mode: "guided", minutes: 5,
          studentText: "Think with your partner. Then choose.",
          teacher: "Let pairs answer first. Then ask one pair to point at the block that decides.",
          students: "Answer in pairs.",
          interaction: { type: "quiz", prompt: "You shake the micro:bit and hand is 2. What does it show?", options: ["Rock", "Paper", "Scissors"], answer: 1, explain: "The program checks “if hand = 2” and shows paper.", retry: "Look at your program. Which picture is next to the number 2?", concept: "Conditionals" } },
      ],
      [
        { goal: 0, phase: "warmup", title: "Remember: what can it pick?", type: "assessment", mode: "guided", minutes: 5,
          studentText: "Open your game from last time and shake it.\nThen answer with your partner.",
          teacher: "Check that every pair can open last session's project. Share one if a pair lost theirs.",
          students: "Open their project, test it, then answer.",
          interaction: { type: "quiz", prompt: "Your program says “pick random 1 to 3”. Which number will it not pick?", options: ["1", "3", "4"], answer: 2, explain: "It picks from 1 to 3, so it can be 1, 2 or 3. It can't be 4.", retry: "Count from 1 to 3. Which answer is missing?", concept: "Random numbers" } },
        { goal: 2, phase: "concept", title: "How does a score work?", type: "interactive", mode: "guided", minutes: 7,
          studentText: "The score is a box with a number inside.\nPut the steps in order.",
          teacher: "Draw a box called score on the board. After pairs finish, act it out: win a round, change the number in the box.",
          students: "Put the steps of a score in order.", visualSteps: true,
          interaction: { type: "order", prompt: "Put the steps in order.", items: ["Set score to 0", "Win a round", "Change score by 1", "Show the new score"], explain: "The score starts at 0. Every win changes the number in the box.", concept: "Variables" } },
        { goal: 2, phase: "handson", title: "Build it: keep the score", type: "coding", mode: "independent", minutes: 16,
          studentText: "Add a score to your game.\nThen play against another pair: first to 3 wins!",
          studentDone: "Button A adds 1 to your score.",
          teacher: "Circulate. Ask: where does the score start? When does it change? When two pairs are ready, let them play each other.",
          students: "Add the score, then play another pair.", evidence: "Pressing A shows a score that grows by 1.",
          hints: ["Blocks in “on start” run once, at the beginning.", "Use “change score by 1”, not “set score to 1”."], resources: PER_PAIR,
          interaction: { type: "code", prompt: "Add a score to your game.", ...MAKECODE, steps: [
            "Make a variable called score", "In “on start”, set score to 0", "Add “on button A pressed”", "Inside it, change score by 1", "Then show the number score", "Play: press A when you win a round",
          ] } },
        { goal: 2, phase: "handson", extension: true, title: "Extra: start a new game", type: "coding", mode: "independent", minutes: 6,
          studentText: "Finished early? Make button B start a new game.",
          studentDone: "Button B sets the score back to 0.",
          teacher: "For pairs who finish early. Let them find the blocks on their own.", students: "Add a reset with button B.",
          interaction: { type: "code", prompt: "Make button B set the score back to 0.", ...MAKECODE, steps: ["Add “on button B pressed”", "Set score to 0", "Show the number score"] } },
        { goal: 2, phase: "wrapup", title: "What is the score?", type: "assessment", mode: "guided", minutes: 4,
          studentText: "Think with your partner. Then choose.",
          teacher: "After pairs answer, ask: what would happen with “set score to 1”?",
          students: "Answer in pairs.",
          interaction: { type: "quiz", prompt: "score is 2. You win a round and press A. What does the micro:bit show?", options: ["1", "2", "3"], answer: 2, explain: "“Change score by 1” adds 1 to the number in the box: 2 + 1 = 3.", retry: "The box has 2 in it. What happens when you add 1?", concept: "Variables" } },
        { goal: 0, phase: "wrapup", title: "Is it fair?", type: "reflection", mode: "guided", minutes: 7,
          studentText: "Write one or two sentences with your partner.",
          studentDone: "You saved your answer.",
          teacher: "Read a few answers aloud, with permission. Connect them to the first minutes of the lesson: nobody could guess then either.",
          students: "Write a short reflection together.",
          interaction: { type: "open", prompt: "Is it fair to play against a micro:bit? Why?" } },
      ],
    ],
  },
];
