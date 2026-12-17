import type { Slide, SessionPlan, TeachingPlan } from "../types";

/* Teaching plans transcribed from “Tech Sprouts – Digital Tech_Intro (26/27)”,
   Stage 1: Introduction to Computational Thinking (7 sessions).
   Wording, outcomes and teaching approach are kept as in the source document. */

const WRAP_UP_CARD = { label: "Wrap Up Card", url: "https://docs.google.com/document/d/1kL2Y9m2MioO78BPkpIZaoUAfih5-beDybAH_iXLmOiw/edit?usp=sharing" };

const BASE_MATERIALS = [
  "Whiteboard and markers",
  "Projector and screen",
  "Laptops or tablets",
  "Micro:Bits",
  "Makecode Editor app or platform",
  "Internet connection for online makecode editor",
];

export const PLAN_NAME_BADGE: TeachingPlan = {
  overview: "In this lesson, students will be introduced to the BBC micro:bit. They will learn about its inputs, outputs, and processor, explore its features, specifically its 5x5 LED grid, buttons, and how it can display symbols or messages. They will get hands-on experience coding the Name Badge project using MakeCode.",
  outcomes: [
    "Identify the main components of the micro:bit",
    "Explain the concepts of input, output, and processor in simple terms",
    "Explain sequencing in coding",
    "Use MakeCode blocks to display icons on the micro:bit",
    "Design and program an Name Badge that shows emotions",
    "Transfer their program to a micro:bit",
  ],
  materials: [...BASE_MATERIALS, WRAP_UP_CARD],
  warmUp: {
    title: "Warm Up Activity: Icebreaker!",
    items: [
      "Hook Question: “Did you know that computers come in different forms, shapes, and sizes?”",
      "Display images showing everyday devices (smartphones, cars, washing machines, calculators).",
      "Ask students: “Which of these do you think is a computer? Why?”",
      "Explain that computers can be found in many devices, not just laptops and phones. A computer receives input, processes it, and gives an output. Show a simple diagram: input → processor → output.",
      { text: "Explain with real-life examples:", sub: ["Input: like typing on a keyboard", "Processor: The brain that interprets instructions", "Output: like printing the typed text"] },
      "Connect these terms to the Name Badge project. Explain that students will program the micro:bit, a tiny computer, to respond to inputs and produce outputs.",
    ],
  },
  activities: [
    {
      title: "Activity 1: Intro to Microbit",
      items: [
        "Show images of the front and back of the micro:bit. You can also use a physical micro:bit to show and discuss both sides.",
        "Ask students to work in pairs and find the different parts on their micro:bit.",
        "Pairs take turns to point out the different parts and guess their role.",
        "Identify the main parts: LED grid, buttons, USB port, processor chip, and sensors.",
      ],
    },
    {
      title: "Activity 2: Name Badge",
      items: [
        "Students will program the micro:bit to display their names and introduce themselves. They will use input → processor → output and combine creativity with basic programming concepts.",
        "Show students the MakeCode interface. Point out the toolbox (block categories), simulator, and workspace.",
        { text: "Demonstrate the Name Badge project on a physical micro:bit. Press only button A for now. Ask:", sub: ["What happened on the microbit when I pressed button A? Describe step by step.", "What did I do to make the micro:bit start?", "What output did the micro:bit show after I pressed the button?", "If no one presses button A, will anything appear on the screen? Why?"] },
        { text: "Link this activity to the warm-up. Ask:", sub: ["What is the input here? - pressing button A", "What is the processor? - the Microbits brain running the program", "What is the output? - My name is, then May, then the smiley icon."] },
        { text: "After running it again, ask:", sub: ["What did the micro:bit show first? What came next? What came last?", "If we put the same blocks in a different order, will the result change?"] },
        "Introduce sequencing in coding. Sequencing means putting instructions in a specific order. The computer or micro:bit follows them from top to bottom.",
        { text: "Guide students through the steps to code their own Name Badge:", sub: ["Guide them on how to start a new project and give it a title", "Drag and drop the blocks needed", "Sequence the blocks", "Test the code on the simulator", "Download the codes to the physical microbit. (refer to the video, or check the instructional videos for various methods)."] },
        { text: "Since students are working in pairs, have them pick one of the two options:", sub: ["Include both in the sequence.", "One button per student."] },
      ],
      code: [
        { label: "Sample code: both names in the sequence", url: "https://makecode.microbit.org/_U1z4Kgc2xbXp" },
        { label: "Sample code: one button per student", url: "https://makecode.microbit.org/_8rb2Wy2URH25" },
        { label: "Video: downloading code to the micro:bit", url: "https://youtu.be/ilxmk_OYiE0" },
        { label: "micro:bit first steps: set-up videos", url: "https://microbit.org/get-started/first-steps/set-up/" },
      ],
    },
  ],
  extension: {
    title: "Lesson Extension",
    items: [
      "Challenge early finishers to make the micro:bit tell a longer story about them. They could add their favorite color, favorite animal, or hobby.",
      "Link this back to sequencing. Students choose the order of their story, step by step. Ask them to explain why they chose that order.",
    ],
  },
  wrapUp: {
    title: "Wrap Up: Reflection Time!",
    items: [
      "Bring students together to reflect on the day’s activities.",
      "Review the learning objectives. Ask students how they met each one during the activity.",
      { text: "Ask:", sub: ["“What did you learn about how the Micro:bit works?”", "“How does the Micro:bit act like other computers you know?”", "“Which part of the Micro:bit acted as the input? Which part showed the output?”"] },
    ],
    notes: ["Alternatively, give students the Wrap Up Card to complete. Keep the cards in their folders so they can review them later."],
  },
};

export const PLAN_EMOJI_STORY: TeachingPlan = {
  overview: "In this lesson, students will review the micro:bit features from Lesson 1. They will create stories using emojis and apply inputs and outputs. They will also explore events and loops to bring their stories to life.",
  outcomes: [
    "Apply basic components and capabilities of the Micro:bit.",
    "Use visual block-based coding to program emojis, icons and text on the LED matrix.",
    "Demonstrate inputs, and outputs in programming.",
    "Define and use events and loops.",
    "Apply creativity and narrative skills by designing an emoji-based story.",
  ],
  materials: [...BASE_MATERIALS, WRAP_UP_CARD],
  warmUp: {
    title: "Warm Up Activity: Icebreaker!",
    items: [
      "Review the previous lesson by asking: “What makes something a computer?”",
      "Show or name everyday objects one at a time. Ask: “Computer or not? Why?” (Phone, Book, Microbit, Washing machine, Microwave, Car, TV Remote, Chair, Smart watch)",
      "Let students discuss their ideas. Then explain: a computer takes in information, processes it, and gives an output.",
      { text: "Refer back to lesson 1:", sub: ["Pressing button A : Input", "Displaying our names: Output"] },
      "Transition to lesson: “Today, we’re going to use inputs and outputs to code an Emoji Story! We will also learn about events and loops.”",
    ],
  },
  activities: [
    {
      title: "Activity 1: Intro to Events & Loops",
      items: [
        { text: "The instructor displays the “Emoji Story!\".", sub: ["Hold up a micro:bit.", "Press button A → icons on repeat, 3-2-1, I like music", "Ask: What did I do? (Input: pressed button A)", "What happened? (Output: icons on repeat, 3-2-1, I like music)", "How did the micro:bit know when to show the output? (The code responds to the button press. Pressing the button is an event.)"] },
        "Introduce events in coding. An event tells the program when to run a set of instructions. Pressing a button, clicking a sprite, and shaking a micro:bit are examples of events.",
        { text: "Explain the difference between an input and an event:", sub: ["Input: You press button A.", "Event: The code detects the button press and runs the instructions linked to it."] },
        { text: "The instructor displays the “Emoji Story!\" again and ask:", sub: ["What do you see on the screen before the countdown? (A flashing note)", "How many times do you see it? (Four)", "Is the note the same each time? (Yes)", "If we want to show the note 100 times, what could we do? (Repeat the same code 100 times.)", "What problems might we face if we copy the same code 100 times? (It takes time. We might make mistakes. The code becomes messy and hard to fix.)", "Would it be easier to tell the micro:bit to repeat the code a set number of times? (Yes)"] },
        "Introduce loops in coding. A loop repeats the same instructions. We do not need to write them again each time.",
        "Show students where to find a loop in the MakeCode editor and how to use it.",
      ],
    },
    {
      title: "Activity 2: Code Emoji Story!",
      items: [
        "Guide students to open MakeCode and start a new project called Emoji Story!",
        "Ask students to choose an event that will start their story. Add a block such as “on button A pressed” or “on button B pressed”.",
        "Inside the event block, add a “show icon” block or create an LED emoji.",
        "Use a loop to repeat the emoji a set number of times. Show students how to make it flash using “clear screen” and “pause” blocks.",
        "Add a countdown to build suspense: 3 → pause → 2 → pause → 1 → pause. This gives others time to guess before the answer appears.",
        "Add a final “show string” block to reveal a personal message, such as “I like music!”",
        "Test the code in the simulator. Encourage students to try different inputs, icons, or messages.",
        "Ask students to transfer their code to the physical micro:bit.",
        "Ask students to exchange micro:bits and guess each other’s stories. This helps them get to know one another.",
        "Students work in pairs. Each student can use one button to tell something about themselves.",
      ],
      code: [{ label: "Sample code: Emoji Story", url: "https://makecode.microbit.org/_M4U8tiTj8MJY" }],
    },
  ],
  wrapUp: {
    title: "Wrap Up: Reflection Time!",
    items: [
      "Gather students together to reflect on the day's activities. Ask students to reflect on the lesson with these guiding questions:",
      { text: "Guiding questions:", sub: ["What did I learn today?", "What was challenging?", "How did I overcome the challenge?", "What are some real-life applications of today’s lesson?"] },
    ],
    notes: ["Instead: The instructor distributes the Wrap Up Card and has students fill it. Cards go into student folders as a revision sheet for later."],
  },
};

export const PLAN_STEP_COUNTER: TeachingPlan = {
  overview: "In this lesson, students will explore how technology can support physical wellbeing. They will use a micro:bit to design and code a step counter. They can wear it to track their steps, like a fitness device.",
  outcomes: [
    "Recall and use events.",
    "Explore concepts like: variables.",
    "Identify the use of the accelerometer in detecting motion.",
    "Discuss the importance of exercise for physical and mental well-being",
    "Design and code a step counter.",
  ],
  materials: [...BASE_MATERIALS, WRAP_UP_CARD],
  warmUp: {
    title: "Warm Up Activity: Icebreaker!",
    items: [
      "Divide students into small groups.",
      { text: "Give each group one question about physical and mental health:", sub: ["What activities can we do to stay healthy? (Sports, exercise, etc.)", "How can we take care of our mental health? (Relaxation, hobbies, talking to friends, etc.)", "What happens to our bodies if we don’t take care of our physical health?", "Why is it important to care for both our physical and mental health?", "Can technology help improve health? If so, how?"] },
      "Give groups time to discuss and write their answers. Then ask them to share with the class.",
      "Highlight a few interesting points from each group.",
      "Explain why physical activity matters for health. In urban areas, people may spend a lot of time indoors or sitting at desks. A step counter can encourage regular movement.",
      "Introduce the Step Counter project. Explain that students will explore how technology can help us care for our physical and mental health.",
    ],
  },
  activities: [
    {
      title: "Activity 1: Intro to the accelerometer and Variables",
      items: [
        "Play the Accelerometer video.",
        "Discuss how accelerometers are used in real life.",
        "Explain that an accelerometer is a motion sensor that measures movement. The micro:bit’s accelerometer detects shaking and tilting in different directions: left, right, backwards, forwards, upwards, and downwards.",
        "Explain that a program can store data from an accelerometer in a variable. Think of a variable as a container for information.",
        "Introduce variables in coding. A variable stores information. It has a name and a value. The value can change while the program runs.",
        "Give examples: a score in a game, minutes on a clock, or time in a game.",
        "Play a simple group game, such as X-O. Ask students to track scores and rounds on paper.",
        { text: "Explain how scores and rounds act as variables. Each variable should:", sub: ["Have a clear name.", "Start with an initial value, such as 0, and be updated after each round."] },
        "Explain that we initialize a number variable by setting its starting value. This can be 0 or another number. While the program runs, the value can increase or decrease.",
      ],
      code: [{ label: "Video: Accelerometer", url: "https://youtu.be/UT35ODxvmS0?si=Gf7pBVEsjZ7oxnHh" }],
    },
    {
      title: "Activity 2: Step Counter",
      items: [
        "Explain that students will design and build a step counter to track their physical activity and encourage them to stay active.",
        "Explain that cities such as New York, London, and San Francisco use technology to encourage healthier lifestyles. Examples include smart walking paths (pedestrian routes enhanced with digital technology—such as IoT sensors, smart lighting, and mobile app integration—to improve safety, track fitness data, and guide walkers along optimal routes.) and fitness trackers. Fitbit and Apple Watch can count steps and help users track their activity. Some cities also organize walk-to-work days or community walking challenges.",
        "Give students the equipment they need to build their devices: a micro:bit.",
        "Guide students through the coding steps. Review how the accelerometer detects movement.",
        "Ask students to choose an input that detects the user’s movement. Introduce the “on shake” event block.",
        "Ask students to create and name a variable to store the number of steps.",
        "Explain that the steps variable starts at 0. When the micro:bit detects movement, the value changes and appears on the LED screen.",
        "Ask students to use what they have learned to code their step counter.",
        "Let students test and improve their code.",
        "Ask students to download their code to their micro:bits.",
        { text: "For students who are advanced learners, you can ask them to:", sub: ["Reset the number of steps to 0 when button B is pressed.", { text: "Display the distance walked. Multiply the number of steps counted by the micro:bit by the average step length measured by the student.", sub: ["Explain step length. For this example, assume an average step length of 65 cm.", "Create a “distance” variable to store the total distance traveled.", "Calculate the total distance by multiplying the step length by the number of steps.", "Reveal the result when buttons A + B are pressed."] }] },
        "Challenge students to run in place, or in the playground if possible. Ask them to share their step counts. Optional: Students can make a cardboard holder to wear the micro:bit on their wrist.",
      ],
      code: [
        { label: "Sample Code 1: step counter", url: "https://makecode.microbit.org/_9scVXEdsr0c4" },
        { label: "Sample Code 2: reset + distance", url: "https://makecode.microbit.org/_7iyWHMc7g9hV" },
      ],
    },
  ],
  wrapUp: {
    title: "Wrap Up: Reflection Time!",
    items: [
      "Bring students together to reflect on the day’s activities.",
      "Discuss what students learned and how it relates to the learning outcomes.",
      "Ask students to share what they discovered and any challenges they faced.",
    ],
    notes: ["Instead: The instructor distributes the Wrap Up Card and has students fill it. Cards go into student folders as a revision sheet for later."],
  },
};

export const PLAN_CLASSROOM_BUDDY: TeachingPlan = {
  overview: "In this lesson, students will build a simple “Room Buddy” using a micro:bit, IoT:bit, OLED screen, Rainbow LED, servo motor, and DHT11 sensor. They will see how a robot senses the classroom temperature and uses code to decide what to do. Their robot will give a warning when the room is not comfortable and turn on a fan when needed.",
  outcomes: [
    "Recall the foundational coding concepts learned like events and variables.",
    "Discuss how smart technologies and sensors can be used to check if a classroom is comfortable.",
    "Build and code a basic room buddy to track temperature.",
    "Explore and use different sensors.",
    "Identify the used sensors as inputs or outputs (DHT11 = input; servo, Rainbow LED & OLED = outputs).",
    "Use the DHT11 readings to control the servo, Rainbow LED and OLED with the Micro:bit.",
  ],
  materials: [...BASE_MATERIALS, "IoT:bit + DHT11 sensor + OLED screen + Rainbow LED + Servo motor", "Extensions: Environment-and-Science-IoT & NeoPIXEL + Servo", WRAP_UP_CARD],
  warmUp: {
    title: "Warm Up Activity: Icebreaker!",
    items: [
      { text: "Start by asking:", sub: ["How does your body know if a room is too cold or too hot?", "Which part of your body feels the temperature? (skin, senses → input)", "Which part of your body decides what to do, such as put on a jacket or open a window? (Brain → processor)", "What do you do when it is too hot or too cold? (For example, turn on a fan → output)"] },
      { text: "Link the discussion to robots:", sub: ["Robots also need sensors to detect information and a processor to decide what to do."] },
      "Introduce the lesson: “Today, we will build a small robot helper that senses the room temperature and responds.”",
    ],
  },
  activities: [
    {
      title: "Activity 1: Introduce OLED Screen & DHT11 sensor",
      items: [
        "Explain that students will build a simple robot buddy. It will read the classroom temperature and show it on an OLED screen.",
        "Explain that smart devices use sensors to monitor conditions, such as temperature.",
        "Introduce the DHT11 sensor. It measures air temperature and can also measure humidity in other projects.",
        "Give students the equipment they need: micro:bit, IoT:bit, DHT11, OLED, and cables.",
        { text: "Show students how to insert the micro:bit into the IoT:bit and connect the sensors with cables. Explain:", sub: ["The IoT:bit is a connector board. It connects the micro:bit’s edge connector to several headers and provides stable power.", "The IoT:bit has ports that make connections easier and safer. Connect the DHT11 sensor to P1 to read the room temperature. Connect the OLED screen to the I²C port (P19/P20) to display the numbers."] },
        "Guide students through the coding steps. Review events and variables.",
        "Explain that the program needs to keep checking the temperature. Use a forever loop.",
        "Ask students to create a variable to store the temperature reading. Choose a clear name, such as “temp” or “temperature”.",
        "Guide students to add the Environment-and-Science-IoT extension to get the blocks they need.",
        "Add a pause after each DHT11 reading. This gives the sensor time to provide a fresh value and helps keep the OLED reading stable.",
        "Explain that the OLED “show string” block displays text on the OLED screen. It is available after adding the OLED extension. The “show string” block in Basic displays text on the micro:bit’s LED matrix.",
        "Show students how to use “join” inside the OLED “show string” block to display a complete message.",
        "Before displaying text, add the OLED “initialize(width, height)” block once inside “on start”. Explain that initializing prepares the screen and sets its size. Without this step, text may not appear or may appear in the wrong place.",
        "Ask students to make button A clear the OLED screen.",
        "Students can add an icon of their choice inside “on start” to display on the micro:bit.",
        "Let students test and improve their code. Ask them to watch the readings as they warm the sensor.",
      ],
      notes: ["NOTE: If the number on the OLED screen flickers or never seem to change, lengthen the pause."],
      code: [{ label: "Sample Code: OLED + DHT11", url: "https://makecode.microbit.org/_PK823wdKwA63" }],
    },
    {
      title: "Activity 2: Introduce Conditionals & Rainbow LED",
      items: [
        "Explain that devices use conditionals to make decisions.",
        { text: "A conditional checks whether something is true. The program then takes an action based on the result. Discuss examples from daily life and technology:", sub: ["If it's raining, take an umbrella.", "If it’s dark, the phone adjusts the brightness to make it easier on your eyes."] },
        "Explain that students will use conditionals to check the temperature: If temperature > 20 (the room is hot) → show an icon",
        { text: "Guide students through the coding steps. Review the code from Activity 1:", sub: ["Keep the icon and OLED initialize block inside “on start”.", "Keep the DHT11 reading and temp variable inside “forever”. Keep the pause after each reading.", "Keep “clear OLED” inside “on button A pressed”."] },
        { text: "Start with an “if…then” block. Ask students to focus on what should happen when the temperature is too high.", sub: ["If temperature > threshold → show a sad face icon"] },
        { text: "Ask: “What should happen if the temperature is comfortable?” Collect answers, then add the else branch:", sub: ["Else → show a happy icon."] },
        "Introduce the Rainbow LED (NeoPixel). Explain that it can show different colors based on the rules in the code.",
        "Guide students to add the NeoPixel extension.",
        "Ask students to initialize it once inside “on start”.",
        { text: "Ask students to add blocks inside their conditional to light up the LED:", sub: ["If temperature > 20 (the room is hot) → show a sad icon + red light", "Else → show a happy icon + blue light"] },
        "OPTIONAL: Students can add a melody or a short note to alert the user when the room is not comfortable.",
        "Give students a Rainbow LED and cables to add to their micro:bit, IoT:bit, OLED, and DHT11 sensor.",
        "Help students debug and transfer their code.",
        "Let students test and improve their code. Ask them to observe the different outputs.",
      ],
      notes: ["NOTE: Adjust the temperature limits (thresholds) during the activity to match the actual room conditions."],
      code: [
        { label: "Sample Code (conditionals)", url: "https://makecode.microbit.org/_A0uWL8WVsW99" },
        { label: "Sample Code (conditionals + LED)", url: "https://makecode.microbit.org/_b10bP0cPV6J3" },
      ],
    },
    {
      title: "Activity 3: Recall Loops & Introduce servo",
      items: [
        "Explain that the Room Buddy can also turn on a fan when the room is not comfortable.",
        "Introduce the servo motor as an actuator. An actuator produces motion when it receives commands. In this project, the servo moves a mini fan.",
        "Explain that the fan will oscillate (move back and forth) only when the room is not comfortable.",
        "Review the conditionals from the previous activity. Ask students to predict how they could control the fan.",
        "Guide students to add the Servo extension. Review how to use repeat loops.",
        "Ask students to set the servo to 0° inside “on start”.",
        "Ask students where the servo blocks should go.",
        { text: "Ask students to finish their code and check which pin the servo is connected to:", sub: ["If temperature > 20 (the room is hot) → show a sad icon + red light + loop {set servo to 0°, pause, set servo to 90°, pause}", "Else → show a happy icon + blue light + optionally set servo to 0°"] },
      ],
      notes: ["NOTE: Keep the pauses inside the loop so the movement is smooth and easy to see."],
      code: [{ label: "Sample Code Complete", url: "https://makecode.microbit.org/_5rY9qgAcV45w" }],
    },
  ],
  wrapUp: {
    title: "Wrap Up: Reflection Time!",
    items: [
      "Bring students together to reflect on the day’s activities.",
      { text: "Ask students to name each component as an input or output and explain why.", sub: ["DHT11 → input; brings data in", "Rainbow LED, OLED, servo → outputs; show light or text, or create movement"] },
      { text: "Review the code with these quick questions:", sub: ["What events started our actions?", "What variable stored our reading?", "What conditions did we use?", "Where did we use a loop?"] },
      "Ask students to share what they discovered and any challenges they faced.",
    ],
    notes: ["Alternatively, give students the Wrap Up Card to complete. Keep the cards in their folders so they can review them later."],
  },
};

/** Session split for multi-session lessons. Follows the activity order of the source plan; editable by the Curriculum Manager. */
export const SESSION_PLANS: Record<string, SessionPlan[]> = {
  "l-name-badge": [{ n: 1, title: "Name Badge", covers: ["Warm up: Icebreaker", "Activity 1: Intro to Microbit", "Activity 2: Name Badge", "Wrap up"] }],
  "l-emoji-story": [{ n: 1, title: "Emoji Story!", covers: ["Warm up: Computer or not?", "Activity 1: Intro to Events & Loops", "Activity 2: Code Emoji Story!", "Wrap up"] }],
  "l-step-counter": [
    { n: 1, title: "Accelerometer & variables", covers: ["Warm up: health discussion", "Activity 1: Intro to the accelerometer and Variables"] },
    { n: 2, title: "Build the Step Counter", covers: ["Activity 2: Step Counter (incl. advanced: reset + distance)", "Wrap up"] },
  ],
  "l-classroom-buddy": [
    { n: 1, title: "OLED screen & DHT11 sensor", covers: ["Warm up: how does your body sense temperature?", "Activity 1: Introduce OLED Screen & DHT11 sensor"] },
    { n: 2, title: "Conditionals & Rainbow LED", covers: ["Activity 2: Introduce Conditionals & Rainbow LED"] },
    { n: 3, title: "Loops & servo fan", covers: ["Activity 3: Recall Loops & Introduce servo", "Wrap up"] },
  ],
};

/** Presentation slide outlines built from each plan (the teacher’s class deck). */
export const SLIDES: Record<string, Slide[]> = {
  "l-name-badge": [
    { title: "Name Badge", bullets: ["Stage 1 · Lesson 1", "Intro to Micro:bit"] },
    { title: "Did you know that computers come in different forms, shapes, and sizes?", bullets: ["Smartphones", "Cars", "Washing machines", "Calculators"] },
    { title: "Which of these is a computer? Why?", bullets: ["A computer receives input, processes it, and gives an output"] },
    { title: "Input → Processor → Output", bullets: ["Input: like typing on a keyboard", "Processor: the brain that interprets instructions", "Output: like printing the typed text"] },
    { title: "Meet the micro:bit", bullets: ["LED grid", "Buttons", "USB port", "Processor chip", "Sensors"] },
    { title: "The MakeCode editor", bullets: ["Toolbox (block categories)", "Simulator", "Workspace"] },
    { title: "Sequencing", bullets: ["Putting instructions in a specific order", "The micro:bit follows them from top to bottom"] },
    { title: "Your Name Badge", bullets: ["New project + title", "Drag and drop blocks", "Sequence the blocks", "Test on the simulator", "Download to the micro:bit"] },
    { title: "Reflection Time!", bullets: ["What did you learn about how the micro:bit works?", "Which part acted as the input? Which part showed the output?"] },
  ],
  "l-emoji-story": [
    { title: "Emoji Story!", bullets: ["Stage 1 · Lesson 2", "Events & loops"] },
    { title: "Computer or not? Why?", bullets: ["Phone · Book · Microbit", "Washing machine · Microwave · Car", "TV Remote · Chair · Smart watch"] },
    { title: "What did I do? What happened?", bullets: ["Input: pressed button A", "Output: icons on repeat, 3-2-1, I like music"] },
    { title: "Events", bullets: ["An event tells the program when to run a set of instructions", "Pressing a button, clicking a sprite, shaking a micro:bit"] },
    { title: "Show the note 100 times?", bullets: ["Copying code takes time", "We might make mistakes", "Code becomes messy and hard to fix"] },
    { title: "Loops", bullets: ["A loop repeats the same instructions", "We do not need to write them again each time"] },
    { title: "Code your Emoji Story!", bullets: ["Event → loop with flashing emoji → countdown 3-2-1 → show string"] },
    { title: "Reflection Time!", bullets: ["What did I learn today?", "What was challenging?", "How did I overcome the challenge?"] },
  ],
  "l-step-counter": [
    { title: "Step Counter", bullets: ["Stage 1 · Lesson 3", "2 sessions"] },
    { title: "Staying healthy", bullets: ["Physical and mental health", "Can technology help improve health?"] },
    { title: "The accelerometer", bullets: ["A motion sensor that measures movement", "Detects shaking and tilting in different directions"] },
    { title: "Variables", bullets: ["A variable stores information", "It has a name and a value", "The value can change while the program runs"] },
    { title: "Score keeping (X-O)", bullets: ["Clear name", "Starts at 0, updated after each round"] },
    { title: "Technology for healthier cities", bullets: ["Smart walking paths", "Fitness trackers", "Walk-to-work days"] },
    { title: "Code your Step Counter", bullets: ["on shake", "steps variable starts at 0", "change steps by 1, show number"] },
    { title: "Advanced", bullets: ["Button B resets steps to 0", "distance = steps × 65 cm", "Show distance on A + B"] },
    { title: "Reflection Time!", bullets: ["What did you discover?", "What challenges did you face?"] },
  ],
  "l-classroom-buddy": [
    { title: "Classroom Buddy", bullets: ["Stage 1 · Lesson 4 · Agritech Kit", "3 sessions"] },
    { title: "How does your body know if a room is too hot?", bullets: ["Skin, senses → input", "Brain → processor", "Turn on a fan → output"] },
    { title: "Meet the kit", bullets: ["IoT:bit connector board", "DHT11 sensor (P1)", "OLED screen (I²C P19/P20)", "Rainbow LED", "Servo motor"] },
    { title: "Forever loop + temp variable", bullets: ["Read DHT11", "Store in temp", "Pause, then read again"] },
    { title: "Conditionals", bullets: ["If it's raining, take an umbrella", "If temperature > 20 → sad icon + red light", "Else → happy icon + blue light"] },
    { title: "Actuators", bullets: ["An actuator produces motion when it receives commands", "The servo moves a mini fan"] },
    { title: "Inputs or outputs?", bullets: ["DHT11 → input", "Rainbow LED, OLED, servo → outputs"] },
    { title: "Reflection Time!", bullets: ["What events started our actions?", "What variable stored our reading?", "What conditions did we use?", "Where did we use a loop?"] },
  ],
};
