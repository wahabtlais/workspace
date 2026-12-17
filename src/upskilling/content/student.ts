import type { Lang, StudentLesson } from "../types";

/* Student-facing lesson content: Discover → Understand → Build (+ optional Check / Reflect).
   Built from the teaching plans, in simple language for Grade 5–6 students.
   MakeCode block names stay in English because that is how they appear in the editor. */

const L = {
  nb1: "https://makecode.microbit.org/_U1z4Kgc2xbXp",
  nb2: "https://makecode.microbit.org/_8rb2Wy2URH25",
  nbVideo: "https://youtu.be/ilxmk_OYiE0",
  es: "https://makecode.microbit.org/_M4U8tiTj8MJY",
  sc1: "https://makecode.microbit.org/_9scVXEdsr0c4",
  sc2: "https://makecode.microbit.org/_7iyWHMc7g9hV",
  scVideo: "https://youtu.be/UT35ODxvmS0?si=Gf7pBVEsjZ7oxnHh",
  cb1: "https://makecode.microbit.org/_PK823wdKwA63",
  cb2: "https://makecode.microbit.org/_A0uWL8WVsW99",
  cb3: "https://makecode.microbit.org/_b10bP0cPV6J3",
  cb4: "https://makecode.microbit.org/_5rY9qgAcV45w",
};

/* =============================== ENGLISH =============================== */

const EN: Record<string, StudentLesson> = {
  "l-name-badge": {
    title: "Name Badge",
    tagline: "Meet the micro:bit, a tiny computer, and make it introduce you!",
    discover: {
      hook: "Did you know that computers come in different forms, shapes, and sizes?",
      story: [
        { emoji: "📱", text: "Ali taps his phone and a message appears." },
        { emoji: "🧺", text: "He turns the dial on the washing machine and it starts to spin." },
        { emoji: "🧮", text: "He presses 7 + 5 on a calculator and it shows 12." },
        { emoji: "🤔", text: "Are all of these computers? Let’s find out!" },
      ],
      question: "Which of these do you think is a computer? Why?",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "Input", idea: "Information that goes into a computer.", example: "Typing on a keyboard. Pressing button A." },
        { name: "Processor", idea: "The brain that follows the instructions.", example: "The micro:bit’s chip running your program." },
        { name: "Output", idea: "What the computer gives back.", example: "Text on a screen. A smiley on the LED grid." },
        { name: "Sequencing", idea: "Putting instructions in a specific order. The micro:bit follows them from top to bottom.", example: "“My name is” → your name → a smiley." },
      ],
      interactives: ["ipo", "sequence"],
      predict: { q: "If we put the same blocks in a different order, will the result change?", options: ["Yes, the micro:bit shows things in a different order", "No, it always shows the same thing", "The micro:bit stops working"], answer: 0, explain: "The micro:bit follows the blocks from top to bottom, so a new order gives a new result." },
    },
    build: {
      project: "Code your Name Badge",
      intro: "Program the micro:bit to introduce you when someone presses button A.",
      steps: [
        "Open MakeCode and start a new project. Call it “Name Badge”.",
        "Drag an “on button A pressed” block into the workspace.",
        "Inside it, add “show string” blocks: “My name is”, then your name.",
        "Add a “show icon” block with a smiley at the end.",
        "Check the order of your blocks, then test your code on the simulator.",
        "Download your code to the micro:bit and press A!",
      ],
      links: [
        { label: "Sample: both names in one sequence", url: L.nb1, kind: "makecode" },
        { label: "Sample: one button per student", url: L.nb2, kind: "makecode" },
        { label: "Video: send your code to the micro:bit", url: L.nbVideo, kind: "video" },
      ],
      tip: "Working in pairs? Put both names in the sequence, or give each person one button.",
      challenge: "Make your badge tell a longer story: add your favourite colour, animal or hobby. Why did you choose that order?",
    },
    check: [
      { q: "In the Name Badge, which part is the input?", options: ["Pressing button A", "The LED grid", "The smiley icon"], answer: 0, explain: "You press button A to start the program, so it is the input." },
      { q: "What is sequencing?", options: ["Putting instructions in a specific order", "Repeating instructions", "Storing a number"], answer: 0, explain: "Sequencing means the order of instructions. The micro:bit follows them from top to bottom." },
    ],
    reflect: ["What did you learn about how the micro:bit works?", "Which part of the micro:bit acted as the input? Which part showed the output?"],
  },

  "l-emoji-story": {
    title: "Emoji Story!",
    tagline: "Tell a story with emojis using events and loops.",
    discover: {
      hook: "Can you guess what your friend likes, only from emojis?",
      story: [
        { emoji: "🅰️", text: "Your friend presses button A on their micro:bit." },
        { emoji: "🎵", text: "A music note flashes again and again: four times!" },
        { emoji: "⏳", text: "Then a countdown: 3… 2… 1…" },
        { emoji: "💬", text: "And the answer appears: “I like music!”" },
      ],
      question: "How did the micro:bit know when to start the story?",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "Event", idea: "An event tells the program when to run a set of instructions.", example: "Pressing a button. Shaking the micro:bit. Clicking a sprite." },
        { name: "Input or event?", idea: "Input: you press button A. Event: the code notices the press and runs the blocks inside it.", example: "“on button A pressed” is an event block." },
        { name: "Loop", idea: "A loop repeats the same instructions. We do not need to write them again each time.", example: "repeat 4 times: show note, pause, clear screen." },
      ],
      interactives: ["events", "loops"],
      predict: { q: "We want to show the note 100 times. What is the best way?", options: ["Copy the blocks 100 times", "Use a repeat loop set to 100", "Press button A 100 times"], answer: 1, explain: "A loop repeats the instructions for us. Copying would take time, be messy and easy to get wrong." },
    },
    build: {
      project: "Code your Emoji Story!",
      intro: "Make an emoji story that others can guess.",
      steps: [
        "Open MakeCode and start a new project called “Emoji Story!”.",
        "Choose an event to start your story: “on button A pressed” or “on button B pressed”.",
        "Inside the event, add a “repeat” loop with a “show icon” block (or draw your own LED emoji).",
        "Make it flash: add “pause” and “clear screen” inside the loop.",
        "Add a countdown: 3 → pause → 2 → pause → 1 → pause.",
        "Finish with a “show string” block, like “I like music!”",
        "Test in the simulator, download to your micro:bit, then swap with a friend and guess!",
      ],
      links: [{ label: "Sample: Emoji Story", url: L.es, kind: "makecode" }],
      tip: "In pairs, each person can use one button to tell something about themselves.",
      challenge: "Try a different event, like “on shake”, to start a second story.",
    },
    check: [
      { q: "Pressing button A to start your story is an…", options: ["Event", "Loop", "Output"], answer: 0, explain: "The code waits for the button press, then runs. That is an event." },
      { q: "Why do we use a loop?", options: ["To repeat instructions without writing them again", "To store a number", "To connect a cable"], answer: 0, explain: "Loops repeat instructions, which keeps code short and tidy." },
    ],
    reflect: ["What did I learn today?", "What was challenging? How did I overcome it?", "What are some real-life uses of events and loops?"],
  },

  "l-step-counter": {
    title: "Step Counter",
    tagline: "Build a fitness tracker that counts your steps.",
    discover: {
      hook: "Moving every day keeps our bodies and minds healthy.",
      story: [
        { emoji: "🪑", text: "Many people spend hours sitting indoors or at desks." },
        { emoji: "⌚", text: "Fitness trackers count steps and help people stay active." },
        { emoji: "🏙️", text: "Some cities have smart walking paths and walk-to-work days." },
        { emoji: "👟", text: "Today you will build your own step counter!" },
      ],
      question: "Can technology help improve health? How?",
    },
    understand: {
      concepts: [
        { name: "Accelerometer", idea: "A motion sensor that measures movement. It can tell when the micro:bit is shaken or tilted.", example: "Left, right, forwards, backwards, up and down." },
        { name: "Variable", idea: "A container for information. It has a name and a value. The value can change while the program runs.", example: "A score in a game. Minutes on a clock." },
        { name: "Starting value", idea: "Before counting, we give the variable a starting value, like steps = 0.", example: "Every new game starts with score 0." },
      ],
      interactives: ["accelerometer", "variables"],
      predict: { q: "steps starts at 0. You shake the micro:bit 5 times. What will it show?", options: ["0", "5", "1"], answer: 1, explain: "Each shake runs “change steps by 1”, so 0 + 5 = 5." },
    },
    build: {
      project: "Code your Step Counter",
      intro: "Use the “on shake” event and a steps variable to count your movement.",
      steps: [
        "Make a variable called “steps” and set it to 0 in “on start”.",
        "Add the “on shake” event block.",
        "Inside it: “change steps by 1”, then “show number steps”.",
        "Test on the simulator: click SHAKE and watch the number grow.",
        "Download to your micro:bit, then walk or run in place and count!",
      ],
      links: [
        { label: "Sample 1: step counter", url: L.sc1, kind: "makecode" },
        { label: "Sample 2: reset + distance", url: L.sc2, kind: "makecode" },
        { label: "Video: the accelerometer", url: L.scVideo, kind: "video" },
      ],
      tip: "Optional: make a cardboard holder to wear your micro:bit on your wrist.",
      challenge: "Advanced: reset steps to 0 with button B. Then show distance = steps × 65 cm when A + B are pressed.",
    },
    check: [
      { q: "Which sensor detects movement?", options: ["The accelerometer", "Button A", "The LED grid"], answer: 0, explain: "The accelerometer measures shaking and tilting." },
      { q: "A variable has…", options: ["A name and a value", "Only a colour", "Only a sound"], answer: 0, explain: "Every variable has a name (like steps) and a value (like 12)." },
    ],
    reflect: ["What did you discover?", "What challenges did you face?"],
  },

  "l-classroom-buddy": {
    title: "Classroom Buddy",
    tagline: "Build a robot helper that senses the room temperature and responds.",
    discover: {
      hook: "How does your body know if a room is too hot or too cold?",
      story: [
        { emoji: "🌡️", text: "Your skin feels the heat. That is the input." },
        { emoji: "🧠", text: "Your brain decides what to do. That is the processor." },
        { emoji: "🪭", text: "You turn on a fan. That is the output." },
        { emoji: "🤖", text: "Robots work the same way: sensors, a processor, and outputs." },
      ],
      question: "If a robot felt that the classroom was too hot, what could it do?",
      interactive: "sensors-io",
    },
    understand: {
      concepts: [
        { name: "Sensor (DHT11)", idea: "Measures the air temperature. It brings data in, so it is an input.", example: "Connected to P1 on the IoT:bit." },
        { name: "Conditional", idea: "Checks whether something is true. Then the program chooses an action.", example: "If it’s raining, take an umbrella." },
        { name: "Actuator (servo)", idea: "Produces motion when it receives commands. The servo moves a mini fan.", example: "Servo to 0°, then 90°, back and forth." },
        { name: "Forever loop", idea: "Keeps checking the temperature again and again.", example: "Read → show → pause → repeat." },
      ],
      interactives: ["conditional"],
      predict: { q: "Rule: if temperature > 20 → sad icon + red light. The sensor reads 18. What happens?", options: ["Sad icon + red light", "Happy icon + blue light", "Nothing at all"], answer: 1, explain: "18 is not more than 20, so the else branch runs: happy icon + blue light." },
    },
    build: {
      project: "Build your Classroom Buddy",
      intro: "Connect the Agritech kit and code your buddy step by step, one part per session.",
      steps: [
        "Session 1: Put the micro:bit into the IoT:bit. Connect the DHT11 to P1 and the OLED to I²C (P19/P20).",
        "Add the Environment-and-Science-IoT extension. In “on start”, initialize the OLED.",
        "In “forever”: read the DHT11 into a variable called temp, show it on the OLED with “join”, then pause.",
        "Session 2: Add “if temp > 20 then … else …”: sad icon + red light, else happy icon + blue light (NeoPixel extension).",
        "Session 3: Add the Servo extension. When it is hot, loop: servo to 0°, pause, servo to 90°, pause.",
        "Test, debug and download. Warm the sensor with your hand and watch your buddy react!",
      ],
      links: [
        { label: "Sample: OLED + DHT11", url: L.cb1, kind: "makecode" },
        { label: "Sample: conditionals", url: L.cb2, kind: "makecode" },
        { label: "Sample: conditionals + LED", url: L.cb3, kind: "makecode" },
        { label: "Sample: complete buddy", url: L.cb4, kind: "makecode" },
      ],
      tip: "If the number on the OLED flickers or never changes, make the pause longer.",
      challenge: "Optional: play a short melody when the room is not comfortable.",
    },
    check: [
      { q: "Which part is an input?", options: ["DHT11 sensor", "Servo motor", "Rainbow LED"], answer: 0, explain: "The DHT11 brings temperature data in. The others are outputs." },
      { q: "What does a conditional do?", options: ["Checks if something is true and chooses an action", "Repeats forever", "Moves the fan"], answer: 0, explain: "If … then … else lets the program decide." },
      { q: "Why does the servo loop need pauses?", options: ["So the movement is smooth and easy to see", "To store the temperature", "To switch on the OLED"], answer: 0, explain: "Without pauses the servo moves too fast to see." },
    ],
    reflect: ["Name each component as an input or output and explain why.", "Where did you use a loop? What condition did you use?"],
  },
};

/* =============================== ARABIC =============================== */

const AR: Record<string, StudentLesson> = {
  "l-name-badge": {
    title: "بطاقة الاسم",
    tagline: "تعرّف إلى المايكروبت، الحاسوب الصغير، واجعله يقدّمك للآخرين!",
    discover: {
      hook: "هل تعلم أن الحواسيب تأتي بأشكال وأحجام مختلفة؟",
      story: [
        { emoji: "📱", text: "يلمس علي هاتفه فتظهر رسالة." },
        { emoji: "🧺", text: "يدير زرّ الغسالة فتبدأ بالدوران." },
        { emoji: "🧮", text: "يضغط ٧ + ٥ على الآلة الحاسبة فتُظهر ١٢." },
        { emoji: "🤔", text: "هل كل هذه الأجهزة حواسيب؟ هيا نكتشف!" },
      ],
      question: "أيّ هذه الأجهزة برأيك حاسوب؟ ولماذا؟",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "المُدخل", idea: "المعلومات التي تدخل إلى الحاسوب.", example: "الكتابة على لوحة المفاتيح. الضغط على الزر A." },
        { name: "المعالج", idea: "الدماغ الذي ينفّذ التعليمات.", example: "شريحة المايكروبت وهي تشغّل برنامجك." },
        { name: "المُخرج", idea: "ما يعطيه الحاسوب لنا.", example: "نص على الشاشة. وجه مبتسم على شبكة الأضواء." },
        { name: "التسلسل", idea: "وضع التعليمات بترتيب محدد. ينفّذها المايكروبت من الأعلى إلى الأسفل.", example: "«اسمي» ← اسمك ← وجه مبتسم." },
      ],
      interactives: ["ipo", "sequence"],
      predict: { q: "إذا وضعنا الكتل نفسها بترتيب مختلف، هل تتغيّر النتيجة؟", options: ["نعم، يعرض المايكروبت الأشياء بترتيب مختلف", "لا، يعرض دائمًا الشيء نفسه", "يتوقف المايكروبت عن العمل"], answer: 0, explain: "يتّبع المايكروبت الكتل من الأعلى إلى الأسفل، لذا فالترتيب الجديد يعطي نتيجة جديدة." },
    },
    build: {
      project: "برمج بطاقة اسمك",
      intro: "برمج المايكروبت ليقدّمك عندما يضغط أحدهم على الزر A.",
      steps: [
        "افتح MakeCode وابدأ مشروعًا جديدًا باسم «بطاقة الاسم».",
        "اسحب كتلة “on button A pressed” إلى مساحة العمل.",
        "أضف داخلها كتل “show string”: «اسمي»، ثم اسمك.",
        "أضف في النهاية كتلة “show icon” مع وجه مبتسم.",
        "تحقق من ترتيب الكتل، ثم جرّب برنامجك على المحاكي.",
        "نزّل برنامجك إلى المايكروبت واضغط A!",
      ],
      links: [
        { label: "مثال: الاسمان في تسلسل واحد", url: L.nb1, kind: "makecode" },
        { label: "مثال: زر لكل طالب", url: L.nb2, kind: "makecode" },
        { label: "فيديو: نقل البرنامج إلى المايكروبت", url: L.nbVideo, kind: "video" },
      ],
      tip: "تعملان في ثنائي؟ ضعا الاسمين في التسلسل، أو ليأخذ كل منكما زرًا.",
      challenge: "اجعل بطاقتك تروي قصة أطول: أضف لونك المفضل أو حيوانك أو هوايتك. لماذا اخترت هذا الترتيب؟",
    },
    check: [
      { q: "في بطاقة الاسم، ما هو المُدخل؟", options: ["الضغط على الزر A", "شبكة الأضواء", "الوجه المبتسم"], answer: 0, explain: "تضغط على الزر A لتشغيل البرنامج، لذلك هو المُدخل." },
      { q: "ما هو التسلسل؟", options: ["وضع التعليمات بترتيب محدد", "تكرار التعليمات", "تخزين رقم"], answer: 0, explain: "التسلسل هو ترتيب التعليمات. ينفّذها المايكروبت من الأعلى إلى الأسفل." },
    ],
    reflect: ["ماذا تعلمت عن طريقة عمل المايكروبت؟", "أيّ جزء من المايكروبت كان المُدخل؟ وأيّ جزء أظهر المُخرج؟"],
  },

  "l-emoji-story": {
    title: "قصة الإيموجي!",
    tagline: "احكِ قصة بالإيموجي باستخدام الأحداث والحلقات.",
    discover: {
      hook: "هل يمكنك أن تخمّن ما يحبه صديقك من الإيموجي فقط؟",
      story: [
        { emoji: "🅰️", text: "يضغط صديقك على الزر A في المايكروبت." },
        { emoji: "🎵", text: "تومض نوتة موسيقية مرة بعد مرة: أربع مرات!" },
        { emoji: "⏳", text: "ثم عدّ تنازلي: ٣… ٢… ١…" },
        { emoji: "💬", text: "ويظهر الجواب: «أحب الموسيقى!»" },
      ],
      question: "كيف عرف المايكروبت متى يبدأ القصة؟",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "الحدث", idea: "الحدث يخبر البرنامج متى ينفّذ مجموعة من التعليمات.", example: "الضغط على زر. هزّ المايكروبت. النقر على شخصية." },
        { name: "مُدخل أم حدث؟", idea: "المُدخل: تضغط على الزر A. الحدث: يلاحظ البرنامج الضغطة وينفّذ الكتل التي بداخله.", example: "كتلة “on button A pressed” هي كتلة حدث." },
        { name: "الحلقة", idea: "الحلقة تكرّر التعليمات نفسها، فلا نحتاج إلى كتابتها كل مرة.", example: "كرّر ٤ مرات: أظهر النوتة، توقف، امسح الشاشة." },
      ],
      interactives: ["events", "loops"],
      predict: { q: "نريد إظهار النوتة ١٠٠ مرة. ما الطريقة الأفضل؟", options: ["نسخ الكتل ١٠٠ مرة", "استخدام حلقة تكرار مضبوطة على ١٠٠", "الضغط على الزر A مئة مرة"], answer: 1, explain: "الحلقة تكرّر التعليمات عنا. النسخ يأخذ وقتًا ويجعل البرنامج فوضويًا وسهل الخطأ." },
    },
    build: {
      project: "برمج قصة الإيموجي!",
      intro: "اصنع قصة بالإيموجي يستطيع الآخرون تخمينها.",
      steps: [
        "افتح MakeCode وابدأ مشروعًا جديدًا باسم «قصة الإيموجي!».",
        "اختر حدثًا يبدأ قصتك: “on button A pressed” أو “on button B pressed”.",
        "داخل الحدث، أضف حلقة “repeat” فيها كتلة “show icon” (أو ارسم إيموجي خاصًا بك).",
        "اجعله يومض: أضف “pause” و“clear screen” داخل الحلقة.",
        "أضف عدًّا تنازليًا: ٣ ← توقف ← ٢ ← توقف ← ١ ← توقف.",
        "اختم بكتلة “show string” مثل «أحب الموسيقى!»",
        "جرّب على المحاكي، ثم نزّل إلى المايكروبت وبادِل صديقك وخمّنا!",
      ],
      links: [{ label: "مثال: قصة الإيموجي", url: L.es, kind: "makecode" }],
      tip: "في الثنائي، يمكن لكل واحد استخدام زر ليحكي شيئًا عن نفسه.",
      challenge: "جرّب حدثًا آخر مثل “on shake” لتبدأ قصة ثانية.",
    },
    check: [
      { q: "الضغط على الزر A لبدء قصتك هو…", options: ["حدث", "حلقة", "مُخرج"], answer: 0, explain: "ينتظر البرنامج ضغطة الزر ثم يعمل. هذا حدث." },
      { q: "لماذا نستخدم الحلقة؟", options: ["لتكرار التعليمات دون كتابتها مجددًا", "لتخزين رقم", "لتوصيل سلك"], answer: 0, explain: "الحلقات تكرّر التعليمات، فيبقى البرنامج قصيرًا ومرتبًا." },
    ],
    reflect: ["ماذا تعلمت اليوم؟", "ما الذي كان صعبًا؟ وكيف تغلّبت عليه؟", "أين نجد الأحداث والحلقات في الحياة اليومية؟"],
  },

  "l-step-counter": {
    title: "عدّاد الخطوات",
    tagline: "اصنع جهاز لياقة يعدّ خطواتك.",
    discover: {
      hook: "الحركة كل يوم تحافظ على صحة أجسامنا وعقولنا.",
      story: [
        { emoji: "🪑", text: "كثير من الناس يجلسون لساعات في الداخل أو على المكاتب." },
        { emoji: "⌚", text: "أجهزة اللياقة تعدّ الخطوات وتساعد الناس على الحركة." },
        { emoji: "🏙️", text: "في بعض المدن ممرات مشي ذكية وأيام للمشي إلى العمل." },
        { emoji: "👟", text: "اليوم ستصنع عدّاد خطوات خاصًا بك!" },
      ],
      question: "هل يمكن للتكنولوجيا أن تحسّن الصحة؟ كيف؟",
    },
    understand: {
      concepts: [
        { name: "مقياس التسارع", idea: "حسّاس حركة يقيس الحركة. يعرف متى يُهزّ المايكروبت أو يُمال.", example: "يسارًا، يمينًا، إلى الأمام، إلى الخلف، إلى الأعلى وإلى الأسفل." },
        { name: "المتغيّر", idea: "وعاء للمعلومات. له اسم وقيمة، ويمكن أن تتغيّر القيمة أثناء عمل البرنامج.", example: "النتيجة في لعبة. الدقائق على الساعة." },
        { name: "القيمة الابتدائية", idea: "قبل العدّ نعطي المتغيّر قيمة ابتدائية، مثل الخطوات = ٠.", example: "كل لعبة جديدة تبدأ بنتيجة ٠." },
      ],
      interactives: ["accelerometer", "variables"],
      predict: { q: "يبدأ steps من ٠. هززت المايكروبت ٥ مرات. ماذا سيعرض؟", options: ["٠", "٥", "١"], answer: 1, explain: "كل هزة تنفّذ “change steps by 1”، إذن ٠ + ٥ = ٥." },
    },
    build: {
      project: "برمج عدّاد الخطوات",
      intro: "استخدم حدث “on shake” ومتغيّر steps لعدّ حركتك.",
      steps: [
        "أنشئ متغيّرًا اسمه “steps” واضبطه على ٠ في “on start”.",
        "أضف كتلة الحدث “on shake”.",
        "داخلها: “change steps by 1” ثم “show number steps”.",
        "جرّب على المحاكي: انقر SHAKE وراقب الرقم يكبر.",
        "نزّل البرنامج إلى المايكروبت، ثم امشِ أو اركض في مكانك وعُدّ!",
      ],
      links: [
        { label: "مثال ١: عدّاد الخطوات", url: L.sc1, kind: "makecode" },
        { label: "مثال ٢: إعادة الضبط + المسافة", url: L.sc2, kind: "makecode" },
        { label: "فيديو: مقياس التسارع", url: L.scVideo, kind: "video" },
      ],
      tip: "اختياري: اصنع حاملًا من الكرتون لتلبس المايكروبت على معصمك.",
      challenge: "متقدّم: أعد الخطوات إلى ٠ بالزر B. ثم اعرض المسافة = الخطوات × ٦٥ سم عند الضغط على A + B.",
    },
    check: [
      { q: "أيّ حسّاس يكتشف الحركة؟", options: ["مقياس التسارع", "الزر A", "شبكة الأضواء"], answer: 0, explain: "مقياس التسارع يقيس الهزّ والإمالة." },
      { q: "للمتغيّر…", options: ["اسم وقيمة", "لون فقط", "صوت فقط"], answer: 0, explain: "لكل متغيّر اسم (مثل steps) وقيمة (مثل ١٢)." },
    ],
    reflect: ["ماذا اكتشفت؟", "ما التحديات التي واجهتك؟"],
  },

  "l-classroom-buddy": {
    title: "رفيق الصف",
    tagline: "اصنع روبوتًا مساعدًا يستشعر حرارة الغرفة ويتصرّف.",
    discover: {
      hook: "كيف يعرف جسمك أن الغرفة حارة جدًا أو باردة جدًا؟",
      story: [
        { emoji: "🌡️", text: "جلدك يشعر بالحرارة. هذا هو المُدخل." },
        { emoji: "🧠", text: "دماغك يقرر ماذا تفعل. هذا هو المعالج." },
        { emoji: "🪭", text: "تشغّل المروحة. هذا هو المُخرج." },
        { emoji: "🤖", text: "الروبوتات تعمل بالطريقة نفسها: حسّاسات ومعالج ومُخرجات." },
      ],
      question: "إذا شعر روبوت أن الصف حار جدًا، ماذا يمكنه أن يفعل؟",
      interactive: "sensors-io",
    },
    understand: {
      concepts: [
        { name: "الحسّاس (DHT11)", idea: "يقيس حرارة الهواء. يُدخل البيانات، لذلك هو مُدخل.", example: "موصول بالمنفذ P1 على IoT:bit." },
        { name: "الشرط", idea: "يتحقق إن كان شيء ما صحيحًا، ثم يختار البرنامج ما يفعله.", example: "إذا كانت تمطر، خذ مظلة." },
        { name: "المُشغِّل (السيرفو)", idea: "ينتج حركة عندما يتلقى أوامر. السيرفو يحرّك مروحة صغيرة.", example: "السيرفو إلى ٠°، ثم ٩٠°، ذهابًا وإيابًا." },
        { name: "الحلقة الدائمة", idea: "تستمر في فحص الحرارة مرة بعد مرة.", example: "اقرأ ← اعرض ← توقف ← كرّر." },
      ],
      interactives: ["conditional"],
      predict: { q: "القاعدة: إذا كانت الحرارة > ٢٠ ← وجه حزين + ضوء أحمر. الحسّاس يقرأ ١٨. ماذا يحدث؟", options: ["وجه حزين + ضوء أحمر", "وجه سعيد + ضوء أزرق", "لا شيء"], answer: 1, explain: "١٨ ليست أكبر من ٢٠، لذلك يعمل فرع «وإلا»: وجه سعيد + ضوء أزرق." },
    },
    build: {
      project: "اصنع رفيق الصف",
      intro: "وصّل عدّة Agritech وبرمج رفيقك خطوة بخطوة، جزءًا في كل حصة.",
      steps: [
        "الحصة ١: ضع المايكروبت في IoT:bit. وصّل DHT11 بالمنفذ P1 وشاشة OLED بمنفذ I²C (P19/P20).",
        "أضف الامتداد Environment-and-Science-IoT. في “on start” هيّئ شاشة OLED.",
        "في “forever”: اقرأ DHT11 في متغيّر اسمه temp، اعرضه على OLED باستخدام “join”، ثم توقف قليلًا.",
        "الحصة ٢: أضف “if temp > 20 then … else …”: وجه حزين + ضوء أحمر، وإلا وجه سعيد + ضوء أزرق (امتداد NeoPixel).",
        "الحصة ٣: أضف امتداد Servo. عندما يكون الجو حارًا، كرّر: السيرفو إلى ٠°، توقف، السيرفو إلى ٩٠°، توقف.",
        "جرّب وصحّح الأخطاء ونزّل البرنامج. دفّئ الحسّاس بيدك وراقب رفيقك يتفاعل!",
      ],
      links: [
        { label: "مثال: OLED + DHT11", url: L.cb1, kind: "makecode" },
        { label: "مثال: الشروط", url: L.cb2, kind: "makecode" },
        { label: "مثال: الشروط + الضوء", url: L.cb3, kind: "makecode" },
        { label: "مثال: الرفيق كاملًا", url: L.cb4, kind: "makecode" },
      ],
      tip: "إذا كان الرقم على OLED يرمش أو لا يتغيّر أبدًا، اجعل التوقف أطول.",
      challenge: "اختياري: شغّل لحنًا قصيرًا عندما تكون الغرفة غير مريحة.",
    },
    check: [
      { q: "أيّ جزء هو مُدخل؟", options: ["حسّاس DHT11", "محرك السيرفو", "ضوء Rainbow LED"], answer: 0, explain: "DHT11 يُدخل بيانات الحرارة. الباقي مُخرجات." },
      { q: "ماذا يفعل الشرط؟", options: ["يتحقق إن كان شيء صحيحًا ويختار ما يفعله", "يكرّر إلى الأبد", "يحرّك المروحة"], answer: 0, explain: "«إذا… فـ… وإلا» تجعل البرنامج يقرّر." },
      { q: "لماذا تحتاج حلقة السيرفو إلى توقفات؟", options: ["لتكون الحركة سلسة وسهلة الرؤية", "لتخزين الحرارة", "لتشغيل OLED"], answer: 0, explain: "من دون توقف يتحرك السيرفو بسرعة كبيرة فلا نراه." },
    ],
    reflect: ["سمِّ كل قطعة: مُدخل أم مُخرج؟ ولماذا؟", "أين استخدمت حلقة؟ وما الشرط الذي استخدمته؟"],
  },
};

/* =============================== FRENCH =============================== */

const FR: Record<string, StudentLesson> = {
  "l-name-badge": {
    title: "Badge prénom",
    tagline: "Découvre le micro:bit, un tout petit ordinateur, et fais-le te présenter !",
    discover: {
      hook: "Savais-tu que les ordinateurs ont des formes et des tailles très différentes ?",
      story: [
        { emoji: "📱", text: "Ali touche son téléphone et un message apparaît." },
        { emoji: "🧺", text: "Il tourne le bouton de la machine à laver et elle se met à tourner." },
        { emoji: "🧮", text: "Il tape 7 + 5 sur la calculatrice et elle affiche 12." },
        { emoji: "🤔", text: "Est-ce que ce sont tous des ordinateurs ? Découvrons-le !" },
      ],
      question: "Lequel de ces objets est un ordinateur, d’après toi ? Pourquoi ?",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "Entrée", idea: "L’information qui entre dans l’ordinateur.", example: "Taper sur un clavier. Appuyer sur le bouton A." },
        { name: "Processeur", idea: "Le cerveau qui suit les instructions.", example: "La puce du micro:bit qui exécute ton programme." },
        { name: "Sortie", idea: "Ce que l’ordinateur nous renvoie.", example: "Un texte à l’écran. Un smiley sur la grille de LED." },
        { name: "Séquence", idea: "Mettre les instructions dans un ordre précis. Le micro:bit les suit de haut en bas.", example: "« Je m’appelle » → ton prénom → un smiley." },
      ],
      interactives: ["ipo", "sequence"],
      predict: { q: "Si on met les mêmes blocs dans un autre ordre, le résultat change-t-il ?", options: ["Oui, le micro:bit affiche les choses dans un autre ordre", "Non, il affiche toujours la même chose", "Le micro:bit s’arrête"], answer: 0, explain: "Le micro:bit suit les blocs de haut en bas : un nouvel ordre donne un nouveau résultat." },
    },
    build: {
      project: "Programme ton badge prénom",
      intro: "Programme le micro:bit pour qu’il te présente quand on appuie sur le bouton A.",
      steps: [
        "Ouvre MakeCode et crée un nouveau projet appelé « Badge prénom ».",
        "Fais glisser un bloc “on button A pressed” dans l’espace de travail.",
        "Ajoute à l’intérieur des blocs “show string” : « Je m’appelle », puis ton prénom.",
        "Ajoute à la fin un bloc “show icon” avec un smiley.",
        "Vérifie l’ordre des blocs, puis teste ton code dans le simulateur.",
        "Télécharge ton code sur le micro:bit et appuie sur A !",
      ],
      links: [
        { label: "Exemple : les deux prénoms dans une séquence", url: L.nb1, kind: "makecode" },
        { label: "Exemple : un bouton par élève", url: L.nb2, kind: "makecode" },
        { label: "Vidéo : envoyer ton code sur le micro:bit", url: L.nbVideo, kind: "video" },
      ],
      tip: "Tu travailles en binôme ? Mettez les deux prénoms dans la séquence, ou prenez chacun un bouton.",
      challenge: "Raconte une histoire plus longue : ajoute ta couleur, ton animal ou ton loisir préféré. Pourquoi as-tu choisi cet ordre ?",
    },
    check: [
      { q: "Dans le badge prénom, quelle est l’entrée ?", options: ["Appuyer sur le bouton A", "La grille de LED", "Le smiley"], answer: 0, explain: "Tu appuies sur A pour lancer le programme : c’est l’entrée." },
      { q: "Qu’est-ce qu’une séquence ?", options: ["Des instructions dans un ordre précis", "Des instructions répétées", "Un nombre mis en mémoire"], answer: 0, explain: "La séquence, c’est l’ordre des instructions. Le micro:bit les suit de haut en bas." },
    ],
    reflect: ["Qu’as-tu appris sur le fonctionnement du micro:bit ?", "Quelle partie du micro:bit était l’entrée ? Laquelle montrait la sortie ?"],
  },

  "l-emoji-story": {
    title: "Histoire en émojis !",
    tagline: "Raconte une histoire en émojis avec des événements et des boucles.",
    discover: {
      hook: "Peux-tu deviner ce qu’aime ton ami, seulement avec des émojis ?",
      story: [
        { emoji: "🅰️", text: "Ton ami appuie sur le bouton A de son micro:bit." },
        { emoji: "🎵", text: "Une note de musique clignote encore et encore : quatre fois !" },
        { emoji: "⏳", text: "Puis un compte à rebours : 3… 2… 1…" },
        { emoji: "💬", text: "Et la réponse apparaît : « J’aime la musique ! »" },
      ],
      question: "Comment le micro:bit a-t-il su quand commencer l’histoire ?",
      interactive: "computer-or-not",
    },
    understand: {
      concepts: [
        { name: "Événement", idea: "Un événement dit au programme quand exécuter un groupe d’instructions.", example: "Appuyer sur un bouton. Secouer le micro:bit. Cliquer sur un lutin." },
        { name: "Entrée ou événement ?", idea: "Entrée : tu appuies sur A. Événement : le code remarque l’appui et exécute les blocs qu’il contient.", example: "“on button A pressed” est un bloc d’événement." },
        { name: "Boucle", idea: "Une boucle répète les mêmes instructions. Pas besoin de les réécrire à chaque fois.", example: "répéter 4 fois : note, pause, effacer l’écran." },
      ],
      interactives: ["events", "loops"],
      predict: { q: "On veut afficher la note 100 fois. Quelle est la meilleure solution ?", options: ["Copier les blocs 100 fois", "Utiliser une boucle “repeat” réglée sur 100", "Appuyer 100 fois sur A"], answer: 1, explain: "La boucle répète pour nous. Copier prendrait du temps, ce serait désordonné et facile de se tromper." },
    },
    build: {
      project: "Programme ton histoire en émojis !",
      intro: "Crée une histoire en émojis que les autres pourront deviner.",
      steps: [
        "Ouvre MakeCode et crée un projet appelé « Histoire en émojis ! ».",
        "Choisis un événement pour lancer l’histoire : “on button A pressed” ou “on button B pressed”.",
        "Dans l’événement, ajoute une boucle “repeat” avec un bloc “show icon” (ou dessine ton émoji).",
        "Fais-le clignoter : ajoute “pause” et “clear screen” dans la boucle.",
        "Ajoute un compte à rebours : 3 → pause → 2 → pause → 1 → pause.",
        "Termine par un bloc “show string”, par exemple « J’aime la musique ! »",
        "Teste dans le simulateur, télécharge sur ton micro:bit, échange avec un ami et devinez !",
      ],
      links: [{ label: "Exemple : histoire en émojis", url: L.es, kind: "makecode" }],
      tip: "En binôme, chacun peut utiliser un bouton pour parler de lui.",
      challenge: "Essaie un autre événement, comme “on shake”, pour lancer une deuxième histoire.",
    },
    check: [
      { q: "Appuyer sur A pour lancer ton histoire, c’est…", options: ["un événement", "une boucle", "une sortie"], answer: 0, explain: "Le code attend l’appui puis s’exécute : c’est un événement." },
      { q: "Pourquoi utilise-t-on une boucle ?", options: ["Pour répéter sans réécrire", "Pour garder un nombre", "Pour brancher un câble"], answer: 0, explain: "Les boucles répètent les instructions : le code reste court et clair." },
    ],
    reflect: ["Qu’ai-je appris aujourd’hui ?", "Qu’est-ce qui était difficile ? Comment ai-je réussi ?", "Où trouve-t-on des événements et des boucles dans la vie réelle ?"],
  },

  "l-step-counter": {
    title: "Podomètre",
    tagline: "Fabrique un appareil de sport qui compte tes pas.",
    discover: {
      hook: "Bouger chaque jour garde notre corps et notre esprit en bonne santé.",
      story: [
        { emoji: "🪑", text: "Beaucoup de gens restent assis des heures à l’intérieur ou à un bureau." },
        { emoji: "⌚", text: "Les montres connectées comptent les pas et aident à rester actif." },
        { emoji: "🏙️", text: "Certaines villes ont des chemins de marche intelligents et des journées « à pied au travail »." },
        { emoji: "👟", text: "Aujourd’hui, tu fabriques ton propre podomètre !" },
      ],
      question: "La technologie peut-elle améliorer la santé ? Comment ?",
    },
    understand: {
      concepts: [
        { name: "Accéléromètre", idea: "Un capteur qui mesure le mouvement. Il sait quand le micro:bit est secoué ou incliné.", example: "Gauche, droite, avant, arrière, haut et bas." },
        { name: "Variable", idea: "Une boîte pour ranger une information. Elle a un nom et une valeur, qui peut changer pendant le programme.", example: "Le score d’un jeu. Les minutes d’une horloge." },
        { name: "Valeur de départ", idea: "Avant de compter, on donne une valeur de départ à la variable, comme pas = 0.", example: "Chaque nouvelle partie commence à 0." },
      ],
      interactives: ["accelerometer", "variables"],
      predict: { q: "steps commence à 0. Tu secoues le micro:bit 5 fois. Qu’affiche-t-il ?", options: ["0", "5", "1"], answer: 1, explain: "Chaque secousse exécute “change steps by 1” : 0 + 5 = 5." },
    },
    build: {
      project: "Programme ton podomètre",
      intro: "Utilise l’événement “on shake” et une variable steps pour compter tes mouvements.",
      steps: [
        "Crée une variable “steps” et mets-la à 0 dans “on start”.",
        "Ajoute le bloc d’événement “on shake”.",
        "À l’intérieur : “change steps by 1”, puis “show number steps”.",
        "Teste dans le simulateur : clique sur SHAKE et regarde le nombre augmenter.",
        "Télécharge sur ton micro:bit, puis marche ou cours sur place et compte !",
      ],
      links: [
        { label: "Exemple 1 : podomètre", url: L.sc1, kind: "makecode" },
        { label: "Exemple 2 : remise à zéro + distance", url: L.sc2, kind: "makecode" },
        { label: "Vidéo : l’accéléromètre", url: L.scVideo, kind: "video" },
      ],
      tip: "Option : fabrique un support en carton pour porter ton micro:bit au poignet.",
      challenge: "Avancé : remets steps à 0 avec le bouton B. Puis affiche distance = pas × 65 cm quand on appuie sur A + B.",
    },
    check: [
      { q: "Quel capteur détecte le mouvement ?", options: ["L’accéléromètre", "Le bouton A", "La grille de LED"], answer: 0, explain: "L’accéléromètre mesure les secousses et l’inclinaison." },
      { q: "Une variable a…", options: ["un nom et une valeur", "seulement une couleur", "seulement un son"], answer: 0, explain: "Chaque variable a un nom (comme steps) et une valeur (comme 12)." },
    ],
    reflect: ["Qu’as-tu découvert ?", "Quelles difficultés as-tu rencontrées ?"],
  },

  /* French draft for Lesson 4: produced with AI assistance, NOT yet reviewed. Hidden from students until approved. */
  "l-classroom-buddy": {
    title: "Copain de classe",
    tagline: "Construis un robot qui sent la température de la salle et réagit.",
    discover: {
      hook: "Comment ton corps sait-il si une pièce est trop chaude ou trop froide ?",
      story: [
        { emoji: "🌡️", text: "Ta peau sent la chaleur. C’est l’entrée." },
        { emoji: "🧠", text: "Ton cerveau décide quoi faire. C’est le processeur." },
        { emoji: "🪭", text: "Tu allumes un ventilateur. C’est la sortie." },
        { emoji: "🤖", text: "Les robots fonctionnent pareil : capteurs, processeur et sorties." },
      ],
      question: "Si un robot sentait que la classe est trop chaude, que pourrait-il faire ?",
      interactive: "sensors-io",
    },
    understand: {
      concepts: [
        { name: "Capteur (DHT11)", idea: "Mesure la température de l’air. Il fait entrer des données : c’est une entrée.", example: "Branché sur P1 de l’IoT:bit." },
        { name: "Condition", idea: "Vérifie si quelque chose est vrai, puis le programme choisit une action.", example: "S’il pleut, prends un parapluie." },
        { name: "Actionneur (servo)", idea: "Produit un mouvement quand il reçoit des ordres. Le servo fait bouger un mini ventilateur.", example: "Servo à 0°, puis 90°, aller-retour." },
        { name: "Boucle infinie", idea: "Vérifie la température encore et encore.", example: "Lire → afficher → pause → recommencer." },
      ],
      interactives: ["conditional"],
      predict: { q: "Règle : si température > 20 → visage triste + lumière rouge. Le capteur lit 18. Que se passe-t-il ?", options: ["Visage triste + lumière rouge", "Visage content + lumière bleue", "Rien du tout"], answer: 1, explain: "18 n’est pas plus grand que 20 : la branche « sinon » s’exécute." },
    },
    build: {
      project: "Construis ton copain de classe",
      intro: "Branche le kit Agritech et programme ton copain étape par étape, une partie par séance.",
      steps: [
        "Séance 1 : insère le micro:bit dans l’IoT:bit. Branche le DHT11 sur P1 et l’écran OLED sur I²C (P19/P20).",
        "Ajoute l’extension Environment-and-Science-IoT. Dans “on start”, initialise l’OLED.",
        "Dans “forever” : lis le DHT11 dans une variable temp, affiche-la sur l’OLED avec “join”, puis fais une pause.",
        "Séance 2 : ajoute “if temp > 20 then … else …” : visage triste + rouge, sinon visage content + bleu (extension NeoPixel).",
        "Séance 3 : ajoute l’extension Servo. Quand il fait chaud, boucle : servo à 0°, pause, servo à 90°, pause.",
        "Teste, corrige et télécharge. Réchauffe le capteur avec ta main et regarde ton copain réagir !",
      ],
      links: [
        { label: "Exemple : OLED + DHT11", url: L.cb1, kind: "makecode" },
        { label: "Exemple : conditions", url: L.cb2, kind: "makecode" },
        { label: "Exemple : conditions + LED", url: L.cb3, kind: "makecode" },
        { label: "Exemple : copain complet", url: L.cb4, kind: "makecode" },
      ],
      tip: "Si le nombre sur l’OLED clignote ou ne change jamais, allonge la pause.",
      challenge: "Option : joue une petite mélodie quand la salle n’est pas confortable.",
    },
    check: [
      { q: "Quelle pièce est une entrée ?", options: ["Le capteur DHT11", "Le servomoteur", "La LED arc-en-ciel"], answer: 0, explain: "Le DHT11 fait entrer la température. Les autres sont des sorties." },
      { q: "Que fait une condition ?", options: ["Vérifie si c’est vrai et choisit une action", "Répète pour toujours", "Fait tourner le ventilateur"], answer: 0, explain: "Si… alors… sinon permet au programme de décider." },
      { q: "Pourquoi la boucle du servo a-t-elle besoin de pauses ?", options: ["Pour un mouvement fluide et visible", "Pour garder la température", "Pour allumer l’OLED"], answer: 0, explain: "Sans pause, le servo bouge trop vite pour être vu." },
    ],
    reflect: ["Nomme chaque composant : entrée ou sortie ? Pourquoi ?", "Où as-tu utilisé une boucle ? Quelle condition as-tu utilisée ?"],
  },
};

export const STUDENT_CONTENT: Record<Lang, Record<string, StudentLesson>> = { en: EN, ar: AR, fr: FR };
