import type { FlowActivity, FlowKind, TeachingMode } from "../types";

/* Lesson flows: each lesson's activities in teaching order, with the teaching mode chosen for each one.

   Name Badge, Emoji Story!, Step Counter and Classroom Buddy follow the Tech Sprouts teaching plans
   (content/lessons.ts). Teacher text is taken from the plan; nothing is added to the lesson. Where the plan
   does not say something (timings, student-facing wording, completion checks), the activity carries a `gap`
   for the Curriculum Manager to confirm.

   Name Badge activities are mapped to the moments of the six-stage Student Portal lesson (learn/model.ts).
   Dancing Ballerina is a DRAFT: no approved plan is in the repository; it follows the prototype brief
   (learn/live/model.ts). */

type Extra = Partial<Omit<FlowActivity, "id" | "stage" | "title" | "kind" | "mode" | "teacher" | "students">>;
const a = (id: string, stage: string, title: string, kind: FlowKind, mode: TeachingMode, teacher: string, students: string, extra: Extra = {}): FlowActivity =>
  ({ id, stage, title, kind, mode, teacher, students, ...extra });

const NO_TIME = "Timing not given in the source plan.";

/* ---------------- Lesson 1: Name Badge (six-stage Student Portal lesson) ---------------- */

export const FLOW_NAME_BADGE: FlowActivity[] = [
  a("nb-hook", "Discover", "Computers come in many forms", "question", "teacher",
    "Ask the hook question: “Did you know that computers come in different forms, shapes, and sizes?” Display images of everyday devices (smartphones, cars, washing machines, calculators).",
    "Follow the coding-club story, look at four everyday devices and choose which they think is a computer.",
    { ask: ["Which of these do you think is a computer? Why?"], moments: ["d1.1", "d1.2", "d1.3", "d2.1", "d2.2", "d2.3"], source: "Warm Up: Icebreaker", evidence: "Each student's answer is recorded in the portal. No right answer yet.", gap: NO_TIME }),
  a("nb-sort", "Discover", "Is it a computer?", "check", "independent",
    "Let students sort on their own, then explain: computers can be found in many devices, not just laptops and phones.",
    "Sort each device card into “computer” or “not a computer”.",
    { moments: ["d2.4", "d2.5"], source: "Warm Up: Icebreaker", evidence: "All cards sorted.", gap: "The sorting task is a Student Portal activity; the plan uses a class question here." }),
  a("nb-mission", "Discover", "May's badge: the mission", "demo", "teacher",
    "Connect the warm-up to the Name Badge project: students will program the micro:bit, a tiny computer, to respond to inputs and produce outputs.",
    "Press button A on May's badge, then read and accept the mission.",
    { moments: ["d3.1", "d3.2"], source: "Warm Up: Icebreaker (last step)", evidence: "Mission accepted. It stays pinned in the lesson bar." }),
  a("nb-parts-show", "Explore", "Front and back of the micro:bit", "demo", "teacher",
    "Show images of the front and back of the micro:bit. You can also use a physical micro:bit to show and discuss both sides.",
    "Look at the teacher's micro:bit, then pick up theirs.",
    { moments: ["e1.1"], source: "Activity 1: Intro to Microbit", resources: ["Physical micro:bit", "Projector"] }),
  a("nb-parts-find", "Explore", "Find the five parts", "explore", "guided",
    "Ask students to work in pairs and find the different parts on their micro:bit. Pairs take turns to point out the parts and guess their role.",
    "With a partner, find the LED grid, buttons, USB port, processor chip and sensors. One points, one guesses.",
    { moments: ["e1.2", "e1.3"], source: "Activity 1: Intro to Microbit", evidence: "All five parts found.", hints: ["Any guess is a good start. Turn the micro:bit over for the back."] }),
  a("nb-ipo", "Understand", "Input, processor, output", "explain", "teacher",
    "Explain that a computer receives input, processes it, and gives an output. Show the diagram input → processor → output with real-life examples: typing on a keyboard, the brain that interprets instructions, printing the typed text.",
    "Place the keyboard, brain and printer cards, then tap the input on the micro:bit.",
    { moments: ["u1.1", "u1.3", "u1.4", "u1.5"], source: "Warm Up: Icebreaker", evidence: "Cards placed; input question answered." }),
  a("nb-demo", "Understand", "Demonstrate the Name Badge", "demo", "teacher",
    "Demonstrate the Name Badge project on a physical micro:bit. Press only button A for now. Link it to the warm-up: what is the input, the processor, the output?",
    "Predict first, then watch the teacher. Answer what made it start and put first, next, last in order.",
    { ask: ["What happened on the microbit when I pressed button A? Describe step by step.", "What did I do to make the micro:bit start?", "What output did the micro:bit show after I pressed the button?", "If no one presses button A, will anything appear on the screen? Why?"],
      moments: ["u2.1", "u2.2", "u2.3", "u2.4", "u2.5"], source: "Activity 2: Name Badge", resources: ["Physical micro:bit with the sample code"], evidence: "Student taps “I watched it”, then answers." }),
  a("nb-seq", "Understand", "Sequencing", "explain", "teacher",
    "Introduce sequencing: putting instructions in a specific order. The micro:bit follows them from top to bottom.",
    "Order socks, shoes and laces, then watch the blocks run top to bottom.",
    { ask: ["What did the micro:bit show first? What came next? What came last?", "If we put the same blocks in a different order, will the result change?"], moments: ["u3.1", "u3.2", "u3.3"], source: "Activity 2: Name Badge" }),
  a("nb-primm", "Experiment", "Predict, run, investigate, modify", "codealong", "guided",
    "Walk the class through the badge code: predict, run, then the change tasks. Pairs explain their thinking to each other.",
    "Predict what the code does, run it, answer questions about it, then change the order, the name and the icon.",
    { moments: ["x1.1", "x1.2", "x1.3", "x1.4", "x1.5", "x1.6", "x1.7", "x1.8", "x1.9"], source: "Lesson strategy: PRIMM", evidence: "Each change made and run.", gap: "Comes from the PRIMM strategy for this lesson, not the Tech Sprouts plan." }),
  a("nb-plan", "Experiment", "Plan your badge", "explore", "independent",
    "Since students work in pairs, have them pick one of the two options: both names in the sequence, or one button per student.",
    "Choose option A or B and plan the badge: “My name is”, a name and a feeling icon.",
    { moments: ["x2.1", "x2.2", "x2.3"], source: "Activity 2: Name Badge", evidence: "Plan has all three mission parts. It stays pinned in the lesson bar." }),
  a("nb-tour", "Create", "MakeCode tour", "demo", "teacher",
    "Show students the MakeCode interface. Point out the toolbox (block categories), simulator, and workspace.",
    "See what they will build and the blocks they need, then look at each part of MakeCode.",
    { moments: ["c1.1", "c1.2", "c2.1", "c2.2"], source: "Activity 2: Name Badge", resources: ["MakeCode editor on the projector"] }),
  a("nb-roles", "Create", "Pair roles", "setup", "guided",
    "Assign pair roles before the build.",
    "Agree who drives and who navigates.",
    { moments: ["c2.3"], source: "Lesson strategy: pair programming", gap: "Pair roles come from the lesson's pair strategy, not the Tech Sprouts plan." }),
  a("nb-build", "Create", "Code your own Name Badge", "steps", "guided",
    "Guide students through the steps: start a new project and give it a title, drag and drop the blocks needed, sequence the blocks, test on the simulator.",
    "Build in MakeCode step by step. The portal keeps their place while they work.",
    { moments: ["c3.1"], source: "Activity 2: Name Badge", resources: ["Sample code: both names in the sequence", "Sample code: one button per student"], evidence: "All build steps ticked." }),
  a("nb-test", "Test & Reflect", "Test and fix", "fix", "guided",
    "Students compare what should happen with what happened, and fix it if it is different.",
    "Run it. Same or different from the plan? If different, pick the problem and try the fix.",
    { moments: ["t1.1", "t1.2", "t1.3"], source: "Activity 2: Name Badge (test on the simulator)" }),
  a("nb-download", "Test & Reflect", "On the real micro:bit", "steps", "guided",
    "Students download their code to the physical micro:bit (see the video for methods), then show you their badge.",
    "Send the code to the micro:bit, check it works, then show the teacher.",
    { moments: ["t2.1", "t2.5", "t2.6"], source: "Activity 2: Name Badge", resources: ["Video: downloading code to the micro:bit", "micro:bit first steps: set-up videos"], evidence: "Teacher sees the badge working on the micro:bit." }),
  a("nb-check", "Test & Reflect", "Quick check", "check", "independent",
    "No teacher action. Use the results to spot ideas to revisit next lesson.",
    "Answer three questions on input, sequencing and output.",
    { moments: ["t3.1", "t3.2", "t3.3"], source: "Student content: check questions", evidence: "Answers recorded in the portal.", gap: "The check is part of the student content; the plan does not include one." }),
  a("nb-reflect", "Test & Reflect", "Reflection time", "reflect", "teacher",
    "Bring students together to reflect. Review the learning objectives and ask how they met each one. Alternatively, give students the Wrap Up Card.",
    "Rate what they can do now and say what they learned.",
    { ask: ["What did you learn about how the Micro:bit works?", "How does the Micro:bit act like other computers you know?", "Which part of the Micro:bit acted as the input? Which part showed the output?"],
      moments: ["t4.1", "t4.2", "t4.3", "t4.4"], source: "Wrap Up: Reflection Time", resources: ["Wrap Up Card"], evidence: "Self-ratings and reflection saved." }),
  a("nb-extension", "Test & Reflect", "Lesson extension: a longer story", "challenge", "independent",
    "Challenge early finishers to make the micro:bit tell a longer story about them. Link back to sequencing: ask them to explain why they chose that order.",
    "Optional: add a favourite colour, animal or hobby to the badge.",
    { moments: ["t4.5"], source: "Lesson Extension" }),
];

/* ---------------- Lesson 2: Emoji Story! ---------------- */

export const FLOW_EMOJI_STORY: FlowActivity[] = [
  a("es-warm", "Warm up", "Computer or not?", "discuss", "teacher",
    "Review Lesson 1: “What makes something a computer?” Name everyday objects one at a time; let students discuss. Refer back to Lesson 1: pressing button A is input, displaying our names is output.",
    "Say “computer or not” for each object and explain why.",
    { ask: ["Computer or not? Why? (Phone, Book, Microbit, Washing machine, Microwave, Car, TV Remote, Chair, Smart watch)"], source: "Warm Up: Icebreaker", gap: NO_TIME }),
  a("es-demo", "Activity 1", "Watch the Emoji Story", "demo", "teacher",
    "Hold up a micro:bit and press button A: icons on repeat, 3-2-1, “I like music”.",
    "Watch, then answer what the teacher did and what happened.",
    { ask: ["What did I do?", "What happened?", "How did the micro:bit know when to show the output?"], source: "Activity 1: Intro to Events & Loops", resources: ["micro:bit with the sample code"] }),
  a("es-events", "Activity 1", "Events", "explain", "teacher",
    "Introduce events: an event tells the program when to run a set of instructions. Explain the difference between an input (you press button A) and an event (the code detects the press and runs the linked instructions).",
    "Listen and give examples of events.",
    { source: "Activity 1: Intro to Events & Loops" }),
  a("es-loops", "Activity 1", "Why loops?", "question", "teacher",
    "Show the Emoji Story again and ask about the flashing note. Introduce loops: a loop repeats the same instructions. Show where to find a loop in MakeCode.",
    "Count the flashes and think about copying code 100 times.",
    { ask: ["What do you see on the screen before the countdown?", "How many times do you see it?", "If we want to show the note 100 times, what could we do?", "What problems might we face if we copy the same code 100 times?"], source: "Activity 1: Intro to Events & Loops" }),
  a("es-build", "Activity 2", "Code Emoji Story!", "steps", "guided",
    "Guide students: open MakeCode and start “Emoji Story!”; choose an event; add “show icon” inside it; use a loop with “clear screen” and “pause” to flash; add a 3-2-1 countdown; finish with “show string”.",
    "Build the story in pairs. Each student can use one button to tell something about themselves.",
    { source: "Activity 2: Code Emoji Story!", resources: ["Sample code: Emoji Story"], evidence: "Story runs in the simulator." }),
  a("es-try", "Activity 2", "Try it and transfer it", "explore", "independent",
    "Encourage students to try different inputs, icons or messages, then transfer their code to the micro:bit.",
    "Test in the simulator, change the story, then download it.",
    { source: "Activity 2: Code Emoji Story!", evidence: "Story runs on the micro:bit." }),
  a("es-swap", "Activity 2", "Guess each other's stories", "discuss", "independent",
    "Ask students to exchange micro:bits and guess each other's stories.",
    "Swap micro:bits and guess the story before the countdown ends.",
    { source: "Activity 2: Code Emoji Story!" }),
  a("es-wrap", "Wrap up", "Reflection time", "reflect", "teacher",
    "Gather students and ask the guiding questions. Instead, you can hand out the Wrap Up Card.",
    "Answer the reflection questions or fill in the Wrap Up Card.",
    { ask: ["What did I learn today?", "What was challenging?", "How did I overcome the challenge?", "What are some real-life applications of today's lesson?"], source: "Wrap Up: Reflection Time", resources: ["Wrap Up Card"] }),
];

/* ---------------- Lesson 3: Step Counter (2 sessions) ---------------- */

export const FLOW_STEP_COUNTER: FlowActivity[] = [
  a("sc-groups", "Warm up", "Health questions in groups", "discuss", "guided",
    "Divide students into small groups and give each group one question about physical and mental health. Give time to discuss and write answers, then share with the class.",
    "Discuss the group's question, write answers, share with the class.",
    { ask: ["What activities can we do to stay healthy?", "How can we take care of our mental health?", "Can technology help improve health? If so, how?"], source: "Warm Up: Icebreaker", gap: NO_TIME }),
  a("sc-why", "Warm up", "Why movement matters", "explain", "teacher",
    "Highlight a few points from each group. Explain why physical activity matters and introduce the Step Counter project.",
    "Listen and connect the project to their health.",
    { source: "Warm Up: Icebreaker" }),
  a("sc-accel", "Activity 1", "The accelerometer", "explain", "teacher",
    "Play the Accelerometer video and discuss real-life uses. Explain that the micro:bit's accelerometer detects shaking and tilting in different directions.",
    "Watch the video and name where accelerometers are used.",
    { source: "Activity 1: Intro to the accelerometer and Variables", resources: ["Video: Accelerometer"] }),
  a("sc-var", "Activity 1", "What is a variable?", "explain", "teacher",
    "Introduce variables: a variable stores information, has a name and a value, and the value can change. Give examples: a score in a game, minutes on a clock.",
    "Listen and suggest other things that change and need a name.",
    { source: "Activity 1: Intro to the accelerometer and Variables" }),
  a("sc-xo", "Activity 1", "X-O score game", "explore", "guided",
    "Play X-O; students track scores and rounds on paper. Then explain how scores and rounds act as variables: a clear name, an initial value, updated after each round.",
    "Play X-O and keep score on paper.",
    { source: "Activity 1: Intro to the accelerometer and Variables", gap: "Teachers report the game takes about 20 minutes (assistant finding f6). Suggested time to confirm." }),
  a("sc-world", "Activity 2", "Step counters in the world", "explain", "teacher",
    "Explain that cities use technology to encourage healthier lifestyles (smart walking paths, fitness trackers such as Fitbit and Apple Watch, walking challenges).",
    "Listen and share devices they know.",
    { source: "Activity 2: Step Counter" }),
  a("sc-build", "Activity 2", "Code the step counter", "steps", "guided",
    "Guide students through the coding steps. Review how the accelerometer detects movement; introduce “on shake”; ask students to create and name a steps variable that starts at 0.",
    "Build the step counter: on shake, change steps, show steps.",
    { source: "Activity 2: Step Counter", resources: ["Sample Code 1: step counter"] }),
  a("sc-own", "Activity 2", "Test, improve and download", "explore", "independent",
    "Ask students to use what they have learned to code their step counter. Let them test and improve their code, then download it.",
    "Finish, test and improve the step counter, then download it.",
    { source: "Activity 2: Step Counter", evidence: "Step count goes up on the micro:bit when shaken." }),
  a("sc-adv", "Activity 2", "Advanced: reset and distance", "challenge", "independent",
    "For advanced learners: reset steps to 0 on button B; display the distance walked (steps × 65 cm) on A+B.",
    "Optional: add a reset and a distance display.",
    { source: "Activity 2: Step Counter", resources: ["Sample Code 2: reset + distance"] }),
  a("sc-run", "Activity 2", "Step challenge", "discuss", "teacher",
    "Challenge students to run in place, or in the playground if possible, and share their step counts.",
    "Run, then share their count with the class.",
    { source: "Activity 2: Step Counter" }),
  a("sc-wrap", "Wrap up", "Reflection time", "reflect", "teacher",
    "Bring students together, discuss what they learned against the outcomes, and ask what they discovered and the challenges they faced.",
    "Share what they discovered and what was hard.",
    { source: "Wrap Up: Reflection Time", resources: ["Wrap Up Card"], gap: "The plan gives no specific guiding questions (assistant finding f4)." }),
];

/* ---------------- Lesson 4: Classroom Buddy (3 sessions) ---------------- */

export const FLOW_CLASSROOM_BUDDY: FlowActivity[] = [
  a("cb-warm", "Warm up", "Too hot or too cold?", "discuss", "teacher",
    "Ask how the body senses temperature and decides what to do, then link it to robots: sensors detect, a processor decides.",
    "Answer and connect body senses to input, processor, output.",
    { ask: ["How does your body know if a room is too cold or too hot?", "Which part of your body decides what to do?", "What do you do when it is too hot or too cold?"], source: "Warm Up: Icebreaker", gap: NO_TIME }),
  a("cb-sensors", "Activity 1", "OLED screen and DHT11 sensor", "explain", "teacher",
    "Explain the robot buddy and how smart devices use sensors. Introduce the DHT11 sensor.",
    "Listen and name the sensor's job.",
    { source: "Activity 1: Introduce OLED Screen & DHT11 sensor" }),
  a("cb-wire", "Activity 1", "Connect the IoT:bit and sensors", "setup", "guided",
    "Give out the equipment. Show how to insert the micro:bit into the IoT:bit and connect the DHT11 to P1 and the OLED to the I²C port.",
    "Connect along with the teacher.",
    { source: "Activity 1: Introduce OLED Screen & DHT11 sensor", resources: ["micro:bit, IoT:bit, DHT11, OLED, cables"], evidence: "Teacher checks the wiring." }),
  a("cb-read", "Activity 1", "Read and show the temperature", "steps", "guided",
    "Guide the coding steps: forever loop, a temperature variable, the Environment-and-Science-IoT extension, a pause after each reading, OLED initialize in “on start”, OLED “show string” with “join”.",
    "Build the reading code step by step.",
    { source: "Activity 1: Introduce OLED Screen & DHT11 sensor", resources: ["Sample Code: OLED + DHT11"], hints: ["If the number flickers or never changes, lengthen the pause."] }),
  a("cb-test1", "Activity 1", "Clear, personalise and test", "explore", "independent",
    "Ask students to make button A clear the OLED and add an icon in “on start”. Let them test and improve, warming the sensor.",
    "Add the button A clear and an icon, then watch the reading change.",
    { source: "Activity 1: Introduce OLED Screen & DHT11 sensor", evidence: "Temperature shows on the OLED." }),
  a("cb-cond", "Activity 2", "Conditionals", "explain", "teacher",
    "Explain that devices use conditionals to make decisions, with daily-life examples. Introduce the rule: if temperature > 20 → show an icon.",
    "Give their own “if … then …” examples.",
    { source: "Activity 2: Introduce Conditionals & Rainbow LED" }),
  a("cb-ifelse", "Activity 2", "If … then … else", "codealong", "guided",
    "Review the Activity 1 code. Start with an “if…then” block for too hot; ask what should happen when it is comfortable, then add the else branch.",
    "Add the conditional with the class.",
    { ask: ["What should happen if the temperature is comfortable?"], source: "Activity 2: Introduce Conditionals & Rainbow LED", resources: ["Sample Code (conditionals)"] }),
  a("cb-led", "Activity 2", "Rainbow LED", "steps", "guided",
    "Introduce the Rainbow LED. Guide students to add the NeoPixel extension, initialize it in “on start” and light it inside the conditional (red if hot, blue if not). Help students debug and transfer.",
    "Wire the Rainbow LED and add the colours.",
    { source: "Activity 2: Introduce Conditionals & Rainbow LED", resources: ["Sample Code (conditionals + LED)"], hints: ["Adjust the threshold to match the actual room."] }),
  a("cb-observe", "Activity 2", "Test and observe the outputs", "explore", "independent",
    "Let students test and improve their code and observe the different outputs. Optional: add a melody.",
    "Warm and cool the sensor and watch the icon and colour change.",
    { source: "Activity 2: Introduce Conditionals & Rainbow LED", evidence: "Icon and LED change with temperature." }),
  a("cb-servo", "Activity 3", "The servo as an actuator", "question", "teacher",
    "Introduce the servo motor as an actuator that moves a mini fan only when the room is not comfortable. Review conditionals and ask students to predict how they could control the fan.",
    "Predict how to control the fan.",
    { source: "Activity 3: Recall Loops & Introduce servo" }),
  a("cb-servo-add", "Activity 3", "Add the servo", "steps", "guided",
    "Guide students to add the Servo extension, review repeat loops, set the servo to 0° in “on start”, and ask where the servo blocks should go.",
    "Add the servo blocks.",
    { source: "Activity 3: Recall Loops & Introduce servo" }),
  a("cb-finish", "Activity 3", "Finish your code", "explore", "independent",
    "Ask students to finish their code and check which pin the servo is connected to.",
    "Complete the fan loop inside the conditional and test it.",
    { source: "Activity 3: Recall Loops & Introduce servo", resources: ["Sample Code Complete"], hints: ["Keep the pauses inside the loop so the movement is smooth."], evidence: "Fan moves only when it is hot." }),
  a("cb-wrap", "Wrap up", "Reflection time", "reflect", "teacher",
    "Ask students to name each component as an input or output and review the code with quick questions. Alternatively, give the Wrap Up Card.",
    "Name inputs and outputs and answer the code questions.",
    { ask: ["What events started our actions?", "What variable stored our reading?", "What conditions did we use?", "Where did we use a loop?"], source: "Wrap Up: Reflection Time", resources: ["Wrap Up Card"] }),
];

/* ---------------- Pilot: Dancing Ballerina (Scratch, classroom live coding) ---------------- */

const DRAFT = "Draft from the prototype brief. No approved Dancing Ballerina plan in the repository.";

export const FLOW_BALLERINA: FlowActivity[] = [
  a("bl-s1.1", "Meet the challenge", "Today's project", "explain", "teacher",
    "Show the finished dancing ballerina on the board and say what the class will make: she starts, moves, changes pose and keeps dancing.",
    "Watch the preview and press the green flag.", { moments: ["s1.1"], source: DRAFT }),
  a("bl-s1.2", "Meet the challenge", "How does she dance?", "question", "teacher",
    "Ask the class what makes her look like she's dancing. Take a few answers; don't confirm yet.",
    "Choose an answer.", { moments: ["s1.2"], ask: ["What makes her look like she's dancing?"], evidence: "Answer recorded." }),
  a("bl-s1.3", "Meet the challenge", "Get Scratch ready", "setup", "guided",
    "Students open Scratch and add the Ballerina sprite. Check every screen shows her before moving on.",
    "Tick each step as they do it in Scratch.", { moments: ["s1.3"], resources: ["Scratch editor"], evidence: "Student taps “I'm ready”." }),
  a("bl-s2.1", "Start the dance", "The green flag block", "demo", "teacher",
    "On the projector, drag “when green flag clicked” from Events and say what it does: it starts the script.",
    "Watch the teacher build it.", { moments: ["s2.1"] }),
  a("bl-s2.2", "Start the dance", "Predict: click the flag", "question", "teacher",
    "Ask what happens when you click the flag with only this block, then click it.",
    "Predict, then see the result.", { moments: ["s2.2"], ask: ["Your teacher clicks the green flag. What happens?"], evidence: "Prediction recorded." }),
  a("bl-s2.3", "Start the dance", "Add the green flag block", "codealong", "guided",
    "Students add the same block. Keep your screen visible and help raised hands.",
    "Build it in Scratch.", { moments: ["s2.3"], evidence: "Student taps “I've finished coding”.", hints: ["Show me highlights the Events category."] }),
  a("bl-s3.1", "Make her move", "Move 10 steps", "demo", "teacher",
    "Add “move 10 steps” under the flag and run it.", "Watch, and run the same script in the helper.", { moments: ["s3.1"] }),
  a("bl-s3.2", "Make her move", "Predict: 10 becomes 50", "question", "teacher",
    "Change 10 to 50 and ask what will happen before running it.", "Predict, then see the result.",
    { moments: ["s3.2"], ask: ["Your teacher changes 10 to 50. What will happen?"], evidence: "Prediction recorded." }),
  a("bl-s3.3", "Make her move", "Make her move", "codealong", "guided",
    "Students add the move block and click the flag a few times.", "Build it in Scratch.", { moments: ["s3.3"], evidence: "Student taps “I've finished coding”." }),
  a("bl-s4.1", "Create the animation", "Costumes are poses", "explain", "teacher",
    "Open the Costumes tab and flip through her poses: like a flipbook.", "Flip through the costumes.", { moments: ["s4.1"] }),
  a("bl-s4.2", "Create the animation", "Predict: three costumes", "question", "teacher",
    "Use three “next costume” blocks with no waits. Ask what they will see, then run it: too fast to see.",
    "Predict, then see the result.", { moments: ["s4.2"], ask: ["Your teacher uses three 'next costume' blocks. What will you see?"], evidence: "Prediction recorded." }),
  a("bl-s4.3", "Create the animation", "Add a pause", "codealong", "guided",
    "Students add “wait 0.5 seconds” between the costume changes.", "Build it in Scratch.", { moments: ["s4.3"], evidence: "Student taps “I've finished coding”." }),
  a("bl-s5.1", "Keep dancing", "Spot the pattern", "discuss", "teacher",
    "Show the repeated blocks on the board and ask the class what repeats and how to avoid copying it.",
    "Say what they notice.", { moments: ["s5.1"], ask: ["Look at the code on the board. What do you notice?"] }),
  a("bl-s5.2", "Keep dancing", "Use a forever loop", "codealong", "guided",
    "Students wrap the dance in a forever loop. Remind them the stop sign stops it.", "Build it in Scratch.", { moments: ["s5.2"], evidence: "Student taps “I've finished coding”." }),
  a("bl-s5.3", "Keep dancing", "She's flickering!", "fix", "guided",
    "Students run a buggy script and find the missing wait. Let them find it first, then confirm.",
    "Run the friend's code and choose the fix.", { moments: ["s5.3"], evidence: "Fix chosen." }),
  a("bl-s6.1", "Your dance challenge", "Make it your own", "explore", "independent",
    "Students try their own changes. Circulate, answer raised hands and pick two or three dances to show.",
    "Change speed, travel, bounce, colour or backdrop and run it.", { moments: ["s6.1"], evidence: "Changes listed in the class view." }),
  a("bl-s6.2", "Your dance challenge", "Show your dance", "discuss", "teacher",
    "Invite a few students to show their dance on the projector and say what they changed.",
    "Show or watch dances.", { moments: ["s6.2"] }),
  a("bl-s6.3", "Your dance challenge", "What did you learn?", "reflect", "teacher",
    "Ask what the green flag, the wait and forever do.", "Rate what they can do and write one thing they learned.",
    { moments: ["s6.3"], evidence: "Reflection saved." }),
];

/* ---------------- Student Portal mapping for the project-format lessons ----------------

   Emoji Story!, Step Counter and Classroom Buddy render their existing, approved student content
   (content/student.ts: story, concepts, interactives, predict, build steps, links, tip, challenge, check,
   reflect) inside the activity that teaches it. Nothing is added: an activity with no matching student
   content shows students the activity's own instructions while the teacher leads.

   Sessions follow SESSION_PLANS (content/lessons.ts):
   Step Counter      S1 = Warm up + Activity 1, S2 = Activity 2 + Wrap up
   Classroom Buddy   S1 = Warm up + Activity 1, S2 = Activity 2, S3 = Activity 3 + Wrap up
   (its student build steps also carry "Session 1/2/3" markers that agree with this). */

type Map = Record<string, Pick<FlowActivity, "session" | "screens" | "screensStatus" | "gap">>;
const PLACEMENT = "Placement of the knowledge check and reflection prompts (student content) at the wrap up: proposed, to confirm.";

/* Screens point at student content items by stable id (content/items.ts): concepts es.k1…, build steps es.s1…,
   links es.l1…, given in content order when the lesson is seeded. */
const MAP_EMOJI_STORY: Map = {
  "es-warm": { screens: [{ kind: "interactive", ref: "computer-or-not" }] },
  "es-demo": { screens: [{ kind: "story" }] },
  "es-events": { screens: [{ kind: "concepts", items: ["es.k1", "es.k2"] }, { kind: "interactive", ref: "events" }] },
  "es-loops": { screens: [{ kind: "predict" }, { kind: "concepts", items: ["es.k3"] }, { kind: "interactive", ref: "loops" }] },
  "es-build": { screens: [{ kind: "steps", items: ["es.s1", "es.s2", "es.s3", "es.s4", "es.s5", "es.s6"] }, { kind: "links", items: ["es.l1"] }, { kind: "tip" }] },
  "es-try": { screens: [{ kind: "steps", items: ["es.s7"] }, { kind: "challenge" }] },
  "es-swap": { screens: [] },
  "es-wrap": { screens: [{ kind: "check" }, { kind: "reflect" }], screensStatus: "to_confirm" },
};

const MAP_STEP_COUNTER: Map = {
  "sc-groups": { session: 1, screens: [{ kind: "discuss" }], screensStatus: "to_confirm", gap: `${NO_TIME} Small-group discussion proposed as Guided practice: to confirm.` },
  "sc-why": { session: 1, screens: [{ kind: "story" }] },
  "sc-accel": { session: 1, screens: [{ kind: "concepts", items: ["sc.k1"] }, { kind: "interactive", ref: "accelerometer" }, { kind: "links", items: ["sc.l3"] }] },
  "sc-var": { session: 1, screens: [{ kind: "concepts", items: ["sc.k2", "sc.k3"] }, { kind: "interactive", ref: "variables" }] },
  "sc-xo": { session: 1, screens: [], screensStatus: "to_confirm" }, // gap already notes the timing question
  "sc-world": { session: 2, screens: [] },
  "sc-build": { session: 2, screens: [{ kind: "predict" }, { kind: "steps", items: ["sc.s1", "sc.s2", "sc.s3"] }, { kind: "links", items: ["sc.l1"] }] },
  "sc-own": { session: 2, screens: [{ kind: "steps", items: ["sc.s4", "sc.s5"] }, { kind: "tip" }] },
  "sc-adv": { session: 2, screens: [{ kind: "challenge" }, { kind: "links", items: ["sc.l2"] }] },
  "sc-run": { session: 2, screens: [] },
  "sc-wrap": { session: 2, screens: [{ kind: "check" }, { kind: "reflect" }], screensStatus: "to_confirm" },
};

const MAP_CLASSROOM_BUDDY: Map = {
  "cb-warm": { session: 1, screens: [{ kind: "story" }, { kind: "interactive", ref: "sensors-io" }] },
  "cb-sensors": { session: 1, screens: [{ kind: "concepts", items: ["cb.k1"] }] },
  "cb-wire": { session: 1, screens: [{ kind: "steps", items: ["cb.s1"] }] },
  "cb-read": { session: 1, screens: [{ kind: "steps", items: ["cb.s2", "cb.s3"] }, { kind: "links", items: ["cb.l1"] }, { kind: "tip" }] },
  "cb-test1": { session: 1, screens: [] },
  "cb-cond": { session: 2, screens: [{ kind: "concepts", items: ["cb.k2"] }, { kind: "interactive", ref: "conditional" }] },
  "cb-ifelse": { session: 2, screens: [{ kind: "predict" }, { kind: "links", items: ["cb.l2"] }] },
  "cb-led": { session: 2, screens: [{ kind: "steps", items: ["cb.s4"] }, { kind: "links", items: ["cb.l3"] }] },
  "cb-observe": { session: 2, screens: [{ kind: "challenge" }] },
  "cb-servo": { session: 3, screens: [{ kind: "concepts", items: ["cb.k3"] }] },
  "cb-servo-add": { session: 3, screens: [{ kind: "concepts", items: ["cb.k4"] }, { kind: "steps", items: ["cb.s5"] }] },
  "cb-finish": { session: 3, screens: [{ kind: "steps", items: ["cb.s6"] }, { kind: "links", items: ["cb.l4"] }] },
  "cb-wrap": { session: 3, screens: [{ kind: "check" }, { kind: "reflect" }], screensStatus: "to_confirm" },
};

/* ---------------- Student instructions ----------------

   `teacher` and `students` (above) are the plan's facilitation text, for the teacher. What a student reads is
   separate: `studentText` (what to do now, addressed to the student) and `studentDone` (how they know they're
   finished). These are DRAFTS written from the plan, the approved student content and, for Name Badge and
   Ballerina, the Student Portal's own guide text. None is approved: all start as "proposed" for the Curriculum
   Manager to confirm. Where nothing in the sources says how a student knows they're done, `studentDone` is left
   empty and shown to the Curriculum Manager as missing (teacher-led activities end when the teacher moves on). */

type S = [text: string, done?: string, status?: "to_confirm"];
const PRED = "Your prediction is saved.";
const STUDENT: Record<string, S> = {
  // Name Badge
  "nb-hook": ["Read the coding-club story. Then look at four everyday devices: which one do you think is a computer?", "You've chosen your answer. There's no wrong answer yet."],
  "nb-sort": ["Sort each card: is it a computer or not?", "Every card is sorted."],
  "nb-mission": ["Press button A on May's badge and see what it does. Then read your mission.", "You've accepted the mission."],
  "nb-parts-show": ["Look at your teacher's micro:bit, front and back. Then pick up yours."],
  "nb-parts-find": ["With your partner, find the five parts: LED grid, buttons, USB port, processor chip and sensors. One points, one guesses what it does.", "You've found all five parts."],
  "nb-ipo": ["Listen: every computer takes an input, processes it and gives an output. Place the keyboard, brain and printer cards.", "All three cards are placed and you've tapped the input."],
  "nb-demo": ["Make a prediction, then watch your teacher press button A. What made it start? What came first, next and last?", "You've watched the demo and answered the questions."],
  "nb-seq": ["Put socks, shoes and laces in order. Then watch the blocks run from top to bottom."],
  "nb-primm": ["Read the code and predict what it does. Run it, answer the questions, then change the order, the name and the icon.", "You've made each change and run it."],
  "nb-plan": ["With your partner, choose option A or B. Plan your badge: “My name is”, your name and a feeling icon.", "Your plan has all three parts."],
  "nb-tour": ["See what you'll build and which blocks you need. Then look at each part of MakeCode with your teacher."],
  "nb-roles": ["Agree with your partner who is the driver and who is the navigator.", undefined, "to_confirm"],
  "nb-build": ["Build your badge in MakeCode, one step at a time. Tick each step when it's done.", "All the build steps are ticked."],
  "nb-test": ["Run your badge. Does it do what your plan says? If not, find the problem and fix it."],
  "nb-download": ["Send your code to the micro:bit. Check it works, then show your teacher.", "Your teacher has seen your badge working."],
  "nb-check": ["Answer three quick questions about input, sequencing and output. It's OK to make mistakes.", "All three questions answered."],
  "nb-reflect": ["Rate what you can do now and write what you learned. There are no wrong answers.", "Your ratings and reflection are saved."],
  "nb-extension": ["Extra: make your badge tell a longer story. Add your favourite colour, animal or hobby."],
  // Emoji Story!
  "es-warm": ["Your teacher names everyday objects. For each one, say “computer” or “not a computer”, and why."],
  "es-demo": ["Watch your teacher press button A on the micro:bit. What did they do? What happened?"],
  "es-events": ["Listen: what is an event? Think of the difference between pressing a button (input) and the code noticing it (event)."],
  "es-loops": ["Watch the story again. How many times does the note flash? How could we show it 100 times without copying the code?"],
  "es-build": ["Build your Emoji Story in MakeCode with your partner, one step at a time. Each of you can use one button to tell something about yourself.", "Your story runs in the simulator."],
  "es-try": ["Try a different event, icon or message. Test it in the simulator, then download it to your micro:bit.", "Your story runs on the micro:bit."],
  "es-swap": ["Swap micro:bits with another pair. Can you guess their story?"],
  "es-wrap": ["Think about today: what did you learn? What was hard, and how did you solve it?"],
  // Step Counter
  "sc-groups": ["In your group, talk about your question and write your answers. Then share them with the class.", undefined, "to_confirm"],
  "sc-why": ["Listen: why does moving every day matter? Today you'll start building a step counter."],
  "sc-accel": ["Watch the accelerometer video. Where are accelerometers used in real life?"],
  "sc-var": ["Listen: a variable stores information. It has a name and a value, and the value can change, like a score in a game."],
  "sc-xo": ["Play X-O with a partner. Keep track of the score and the rounds on paper."],
  "sc-world": ["Listen: how do cities and fitness trackers help people move more?"],
  "sc-build": ["Build the step counter with your class, one step at a time."],
  "sc-own": ["Finish your step counter. Test it, make it better, then download it to your micro:bit.", "The number goes up when you shake your micro:bit."],
  "sc-adv": ["Extra: make button B reset steps to 0. Then show the distance (steps × 65 cm) when you press A+B."],
  "sc-run": ["Run in place with your step counter. How many steps did it count? Share your number."],
  "sc-wrap": ["What did you discover today? What challenges did you face?"],
  // Classroom Buddy
  "cb-warm": ["How does your body know if a room is too hot or too cold? Think about it, then answer your teacher."],
  "cb-sensors": ["Listen: how do smart devices use sensors? Find out what the DHT11 sensor measures."],
  "cb-wire": ["Connect your kit with your teacher: micro:bit into the IoT:bit, the DHT11 to P1, the OLED to the I²C port.", "Your teacher has checked your wiring."],
  "cb-read": ["Code your buddy to read the temperature and show it on the OLED, one step at a time."],
  "cb-test1": ["Make button A clear the OLED and add an icon when it starts. Then warm the sensor with your hand: does the number change?", "The temperature shows on the OLED."],
  "cb-cond": ["Listen: devices use “if … then” to decide. Our rule: if the temperature is more than 20, show an icon."],
  "cb-ifelse": ["Add “if … then … else” with your class. What should happen when the room is comfortable?"],
  "cb-led": ["Add the Rainbow LED: red when it's hot, blue when it's not."],
  "cb-observe": ["Warm and cool the sensor. Watch the icon and the colour change.", "The icon and the light change with the temperature."],
  "cb-servo": ["The servo is an actuator: it can move a mini fan. How could you make the fan turn on only when it's hot?"],
  "cb-servo-add": ["Add the Servo extension and set the servo to 0° when it starts. Where should the servo blocks go?"],
  "cb-finish": ["Finish your code. Check which pin your servo uses, then test it.", "The fan moves only when it's hot."],
  "cb-wrap": ["Name each part as an input or an output. Then answer: where did you use a loop? What condition did you use?"],
  // Dancing Ballerina (draft lesson)
  "bl-s1.1": ["Watch today's project. Press the green flag on the stage to see her dance."],
  "bl-s1.2": ["Think about the dance you just watched, then choose your answer below.", "Your answer is saved."],
  "bl-s1.3": ["Open Scratch and add the Ballerina sprite. Tick each step when you've done it.", "Ballerina is on your Scratch stage."],
  "bl-s2.1": ["Watch your teacher add the “when green flag clicked” block. It starts the script."],
  "bl-s2.2": ["Choose your prediction first. Then watch your teacher click the green flag.", PRED],
  "bl-s2.3": ["Add the same green flag block in Scratch.", "The green flag block is in your script."],
  "bl-s3.1": ["Watch your teacher add “move 10 steps”. Run the same script here."],
  "bl-s3.2": ["Choose your prediction first. Then watch your teacher run the changed script.", PRED],
  "bl-s3.3": ["Add the move block. Click the flag a few times: what happens?", "She moves when you click the flag."],
  "bl-s4.1": ["Flip through her costumes. Each costume is a pose, like a flipbook."],
  "bl-s4.2": ["Choose your prediction first. Then watch your teacher run the script.", PRED],
  "bl-s4.3": ["Add “wait 0.5 seconds” between the costume changes.", "You can see each pose change."],
  "bl-s5.1": ["Look at the board with your class. Choose your idea below, then share it."],
  "bl-s5.2": ["Put the dance inside a forever loop. The stop sign stops it.", "She keeps dancing until you press stop."],
  "bl-s5.3": ["Run your friend's code. What looks wrong? Choose the fix.", "You've chosen the fix."],
  "bl-s6.1": ["Make the dance your own: change the speed, the movement, the colour or the backdrop. Run it to see.", "You've run your own changes."],
  "bl-s6.2": ["Show your dance, or watch your classmates' dances. What did they change?"],
  "bl-s6.3": ["Rate what you can do and write one thing you learned.", "Your reflection is saved."],
};

/* Teaching modes are proposals made when the flows were built from the plans; none has been confirmed by a
   curriculum designer yet. Two were flagged as uncertain at the time and stay "to confirm". */
const MODE_TO_CONFIRM = new Set(["sc-groups", "sc-xo"]);

const withStudent = (x: FlowActivity): FlowActivity => {
  const s = STUDENT[x.id];
  return {
    ...x,
    ...(s ? { studentText: s[0], studentDone: s[1], studentStatus: s[2] ?? "proposed" } : {}),
    modeStatus: MODE_TO_CONFIRM.has(x.id) ? "to_confirm" : "proposed",
  };
};

const mapped = (flow: FlowActivity[], m: Map) => flow.map((x) => {
  const p = m[x.id];
  if (!p) return withStudent(x);
  const gap = p.screensStatus === "to_confirm" && x.kind === "reflect" ? [x.gap, PLACEMENT].filter(Boolean).join(" ") : x.gap;
  return withStudent({ ...x, ...p, gap });
});

export const FLOWS: Record<string, FlowActivity[]> = {
  "l-name-badge": FLOW_NAME_BADGE.map(withStudent),
  "l-emoji-story": mapped(FLOW_EMOJI_STORY, MAP_EMOJI_STORY),
  "l-step-counter": mapped(FLOW_STEP_COUNTER, MAP_STEP_COUNTER),
  "l-classroom-buddy": mapped(FLOW_CLASSROOM_BUDDY, MAP_CLASSROOM_BUDDY),
  "l-ballerina": FLOW_BALLERINA.map(withStudent),
};
