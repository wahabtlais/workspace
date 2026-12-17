import type { LessonStrategies, StrategyKey } from "../types";

/* Teaching strategies for the four Stage 1 lessons. They support the original learning outcomes:
   the code, questions and tasks come from each lesson plan’s activities (sequencing, events & loops,
   variables, conditionals). Not every lesson uses every strategy. MakeCode block names stay in English,
   as they appear in the editor. */

export const STRATEGY_INFO: Record<StrategyKey, { label: string; short: string; what: string }> = {
  primm: { label: "PRIMM", short: "Predict · Run · Investigate · Modify · Make", what: "Students read working code and predict what it does before running it, then investigate, change it, and finally make their own." },
  pair: { label: "Pair programming", short: "Driver & Navigator", what: "Two students share one computer. The driver uses the mouse, the navigator reads, checks and asks questions. They switch roles regularly." },
  live: { label: "Live coding", short: "Teacher codes, students predict", what: "The teacher builds the program step by step in front of the class, thinking aloud, making and fixing mistakes, and asking students to predict the next step." },
  explore: { label: "Interactive exploration", short: "Simulate · Experiment", what: "Students explore a concept with simulations and manipulable inputs and outputs before coding." },
};

export const STRATEGIES: Record<string, LessonStrategies> = {
  "l-name-badge": {
    rationale: {
      primm: "Sequencing is easiest to understand when students predict the order the LEDs will show before running the code.",
      pair: "First lesson with the micro:bit: pairs share devices and help each other with downloading.",
      explore: "“Computer or not?” and the Input → Processor → Output simulation introduce the vocabulary before coding.",
    },
    primm: {
      focus: { en: "Sequencing: blocks run from top to bottom", ar: "التسلسل: الكتل تعمل من الأعلى إلى الأسفل", fr: "La séquence : les blocs s’exécutent de haut en bas" },
      code: [
        { text: "on button A pressed", kind: "event" },
        { text: "show string \"Lea\"", kind: "basic", indent: 1 },
        { text: "show icon ♥", kind: "basic", indent: 1 },
        { text: "show icon 🙂", kind: "basic", indent: 1 },
      ],
      predict: {
        q: { en: "You press button A. What stays on the screen at the end?", ar: "تضغط الزر A. ماذا يبقى على الشاشة في النهاية؟", fr: "Tu appuies sur le bouton A. Qu’est-ce qui reste à l’écran à la fin ?" },
        options: [
          { en: "The heart", ar: "القلب", fr: "Le cœur" },
          { en: "The smiley", ar: "الوجه المبتسم", fr: "Le smiley" },
          { en: "The name “Lea”", ar: "الاسم «Lea»", fr: "Le prénom « Lea »" },
        ],
        answer: 1,
        why: { en: "The micro:bit runs the blocks in order, top to bottom. The smiley is the last block, so it stays on the screen.", ar: "ينفّذ المايكروبت الكتل بالترتيب من الأعلى إلى الأسفل. الوجه المبتسم هو الكتلة الأخيرة، لذلك يبقى على الشاشة.", fr: "Le micro:bit exécute les blocs dans l’ordre, de haut en bas. Le smiley est le dernier bloc, il reste donc à l’écran." },
      },
      run: { trigger: "A", frames: [{ show: "text:Lea" }, { show: "heart" }, { show: "happy" }] },
      investigate: [
        { en: "Which block runs first? How do you know?", ar: "أيّ كتلة تعمل أولًا؟ كيف عرفت؟", fr: "Quel bloc s’exécute en premier ? Comment le sais-tu ?" },
        { en: "What would happen if the blocks were not inside “on button A pressed”?", ar: "ماذا يحدث لو لم تكن الكتل داخل «on button A pressed»؟", fr: "Que se passerait-il si les blocs n’étaient pas dans « on button A pressed » ?" },
      ],
      modify: [
        { en: "Swap the heart and the smiley. Predict first, then run it again.", ar: "بدّل مكان القلب والوجه المبتسم. توقّع أولًا، ثم شغّل مجددًا.", fr: "Échange le cœur et le smiley. Prédis d’abord, puis relance." },
        { en: "Change the name to your own name.", ar: "غيّر الاسم إلى اسمك.", fr: "Remplace le prénom par le tien." },
      ],
      make: { en: "Make your own Name Badge: your name on button A, and an icon that shows how you feel on button B.", ar: "اصنع شارة اسمك: اسمك على الزر A، ورمز يُظهر شعورك على الزر B.", fr: "Crée ton badge : ton prénom sur le bouton A et une icône qui montre ce que tu ressens sur le bouton B." },
    },
    pair: {
      task: { en: "Build the Name Badge together on one computer, then test it on one micro:bit.", ar: "ابنيا شارة الاسم معًا على حاسوب واحد، ثم جرّباها على مايكروبت واحد.", fr: "Construisez le badge ensemble sur un seul ordinateur, puis testez-le sur un micro:bit." },
      driver: [
        { en: "Holds the mouse and drags the blocks", ar: "يمسك الفأرة ويسحب الكتل", fr: "Tient la souris et déplace les blocs" },
        { en: "Says out loud what they are doing", ar: "يقول بصوت عالٍ ما يفعله", fr: "Dit à voix haute ce qu’il ou elle fait" },
      ],
      navigator: [
        { en: "Reads the steps and checks every block", ar: "يقرأ الخطوات ويتحقق من كل كتلة", fr: "Lit les étapes et vérifie chaque bloc" },
        { en: "Spots mistakes and asks “what happens if…?”", ar: "يلاحظ الأخطاء ويسأل «ماذا يحدث لو…؟»", fr: "Repère les erreurs et demande « que se passe-t-il si… ? »" },
      ],
      switchMinutes: 5,
      talk: [
        { en: "Which block should come first?", ar: "أيّ كتلة يجب أن تأتي أولًا؟", fr: "Quel bloc doit venir en premier ?" },
        { en: "Shall we test it in the simulator before downloading?", ar: "هل نجرّبه في المحاكي قبل التنزيل؟", fr: "On teste dans le simulateur avant de télécharger ?" },
      ],
    },
  },

  "l-emoji-story": {
    rationale: {
      primm: "Predicting how many times a loop repeats makes the idea of a loop concrete before students use it in their story.",
      live: "Building the first events and loop live shows why a loop is better than copying blocks.",
      explore: "The events and loops simulations let students compare “copy” and “repeat” directly.",
    },
    primm: {
      focus: { en: "Loops: repeating blocks without copying them", ar: "الحلقات: تكرار الكتل من دون نسخها", fr: "Les boucles : répéter des blocs sans les copier" },
      code: [
        { text: "on button B pressed", kind: "event" },
        { text: "repeat 3 times", kind: "loop", indent: 1 },
        { text: "show icon ♪", kind: "basic", indent: 2 },
        { text: "clear screen", kind: "basic", indent: 2 },
      ],
      predict: {
        q: { en: "You press button B. How many times does the note flash?", ar: "تضغط الزر B. كم مرة تومض النوتة؟", fr: "Tu appuies sur le bouton B. Combien de fois la note clignote-t-elle ?" },
        options: [{ en: "1 time", ar: "مرة واحدة", fr: "1 fois" }, { en: "3 times", ar: "3 مرات", fr: "3 fois" }, { en: "Forever", ar: "إلى الأبد", fr: "Pour toujours" }],
        answer: 1,
        why: { en: "“repeat 3 times” runs the blocks inside it 3 times, then stops.", ar: "«repeat 3 times» تنفّذ الكتل التي بداخلها 3 مرات ثم تتوقف.", fr: "« repeat 3 times » exécute les blocs à l’intérieur 3 fois, puis s’arrête." },
      },
      run: { trigger: "B", frames: [{ show: "note" }, { show: "blank" }, { show: "note" }, { show: "blank" }, { show: "note" }, { show: "blank" }] },
      investigate: [
        { en: "Which blocks are inside the loop?", ar: "ما الكتل الموجودة داخل الحلقة؟", fr: "Quels blocs sont dans la boucle ?" },
        { en: "What would change if “show icon ♪” were outside the loop?", ar: "ماذا يتغيّر لو كانت «show icon ♪» خارج الحلقة؟", fr: "Qu’est-ce qui changerait si « show icon ♪ » était hors de la boucle ?" },
      ],
      modify: [
        { en: "Change 3 to 5. Predict first, then run.", ar: "غيّر 3 إلى 5. توقّع أولًا ثم شغّل.", fr: "Remplace 3 par 5. Prédis d’abord, puis lance." },
        { en: "Add “pause (ms) 500” inside the loop. What changes?", ar: "أضف «pause (ms) 500» داخل الحلقة. ما الذي يتغيّر؟", fr: "Ajoute « pause (ms) 500 » dans la boucle. Qu’est-ce qui change ?" },
      ],
      make: { en: "Add a loop to your Emoji Story so one emoji flashes when something exciting happens.", ar: "أضف حلقة إلى قصة الإيموجي لتومض إيموجي عندما يحدث شيء مثير.", fr: "Ajoute une boucle à ton histoire d’émojis pour qu’un émoji clignote quand il se passe quelque chose d’excitant." },
    },
    live: {
      title: { en: "Live: from one button to a whole story", ar: "مباشرة: من زر واحد إلى قصة كاملة", fr: "En direct : d’un bouton à toute une histoire" },
      steps: [
        { say: { en: "I start with an event: “on button A pressed”. Nothing inside it runs until A is pressed.", ar: "أبدأ بحدث: «on button A pressed». لا يعمل شيء بداخله حتى يُضغط A.", fr: "Je commence par un événement : « on button A pressed ». Rien ne s’exécute tant que A n’est pas pressé." }, code: [{ text: "on button A pressed", kind: "event" }], ask: { en: "What happens if I press B now?", ar: "ماذا يحدث إذا ضغطت B الآن؟", fr: "Que se passe-t-il si j’appuie sur B maintenant ?" } },
        { say: { en: "Inside the event I add “show icon 🙂”.", ar: "داخل الحدث أضيف «show icon 🙂».", fr: "Dans l’événement, j’ajoute « show icon 🙂 »." }, code: [{ text: "on button A pressed", kind: "event" }, { text: "show icon 🙂", kind: "basic", indent: 1 }], ask: { en: "What will we see when I press A?", ar: "ماذا سنرى عندما أضغط A؟", fr: "Que verra-t-on quand j’appuierai sur A ?" } },
        { say: { en: "I want it to flash 4 times, so I copy the two blocks four times…", ar: "أريدها أن تومض 4 مرات، فأنسخ الكتلتين أربع مرات…", fr: "Je veux qu’il clignote 4 fois, alors je copie les deux blocs quatre fois…" }, mistake: { en: "Copying works, but the code gets long and it is easy to get one copy wrong.", ar: "النسخ يعمل، لكن الشيفرة تصبح طويلة ويسهل الخطأ في إحدى النسخ.", fr: "Copier fonctionne, mais le code devient long et on peut facilement se tromper." }, ask: { en: "Is there a better way?", ar: "هل هناك طريقة أفضل؟", fr: "Y a-t-il une meilleure façon ?" } },
        { say: { en: "I use “repeat 4 times” instead, with a pause so we can see each flash.", ar: "أستخدم «repeat 4 times» بدلًا من ذلك، مع توقف قصير لنرى كل وميض.", fr: "J’utilise plutôt « repeat 4 times », avec une pause pour voir chaque clignotement." }, code: [{ text: "on button A pressed", kind: "event" }, { text: "repeat 4 times", kind: "loop", indent: 1 }, { text: "show icon 🙂", kind: "basic", indent: 2 }, { text: "pause (ms) 500", kind: "basic", indent: 2 }, { text: "clear screen", kind: "basic", indent: 2 }], ask: { en: "What happens if I remove the pause?", ar: "ماذا يحدث إذا حذفت التوقف؟", fr: "Que se passe-t-il si j’enlève la pause ?" } },
      ],
      extend: { en: "Your turn: add “on button B pressed” with a different emoji and a loop.", ar: "دورك: أضف «on button B pressed» مع إيموجي مختلفة وحلقة.", fr: "À toi : ajoute « on button B pressed » avec un autre émoji et une boucle." },
    },
  },

  "l-step-counter": {
    rationale: {
      primm: "A variable is invisible: predicting its value after each shake makes the name/value idea visible.",
      pair: "One student codes while the other walks and tests, which keeps both active.",
      live: "Teachers report students forget “show number”: modelling this mistake live helps.",
      explore: "The variables simulation shows the value changing inside a labelled box.",
    },
    primm: {
      focus: { en: "Variables: a name and a value that changes", ar: "المتغيّرات: اسم وقيمة تتغيّر", fr: "Les variables : un nom et une valeur qui change" },
      code: [
        { text: "on start", kind: "event" },
        { text: "set steps to 0", kind: "var", indent: 1 },
        { text: "on shake", kind: "input" },
        { text: "change steps by 1", kind: "var", indent: 1 },
        { text: "show number steps", kind: "basic", indent: 1 },
      ],
      predict: {
        q: { en: "You shake the micro:bit 3 times. What number is shown?", ar: "تهزّ المايكروبت 3 مرات. ما الرقم الذي يظهر؟", fr: "Tu secoues le micro:bit 3 fois. Quel nombre s’affiche ?" },
        options: [{ en: "1", ar: "1", fr: "1" }, { en: "3", ar: "3", fr: "3" }, { en: "0", ar: "0", fr: "0" }],
        answer: 1,
        why: { en: "steps starts at 0. Each shake adds 1 to its value: 1, 2, 3.", ar: "يبدأ steps من 0. كل هزّة تضيف 1 إلى قيمته: 1، 2، 3.", fr: "steps commence à 0. Chaque secousse ajoute 1 à sa valeur : 1, 2, 3." },
      },
      run: { trigger: "shake", frames: [{ show: "1" }, { show: "2" }, { show: "3" }] },
      investigate: [
        { en: "What is the name of the variable? What is its value after 3 shakes?", ar: "ما اسم المتغيّر؟ وما قيمته بعد 3 هزّات؟", fr: "Quel est le nom de la variable ? Quelle est sa valeur après 3 secousses ?" },
        { en: "What would happen without “set steps to 0”?", ar: "ماذا يحدث من دون «set steps to 0»؟", fr: "Que se passerait-il sans « set steps to 0 » ?" },
      ],
      modify: [
        { en: "Change “change steps by 1” to “by 2”. Predict the number after 3 shakes.", ar: "غيّر «change steps by 1» إلى «by 2». توقّع الرقم بعد 3 هزّات.", fr: "Remplace « change steps by 1 » par « by 2 ». Prédis le nombre après 3 secousses." },
        { en: "Add “on button A pressed → set steps to 0” to reset the counter.", ar: "أضف «on button A pressed ← set steps to 0» لإعادة تعيين العدّاد.", fr: "Ajoute « on button A pressed → set steps to 0 » pour remettre le compteur à zéro." },
      ],
      make: { en: "Make a distance counter: show steps × 65 to see how many centimetres you walked.", ar: "اصنع عدّاد مسافة: اعرض steps × 65 لترى كم سنتيمترًا مشيت.", fr: "Crée un compteur de distance : affiche steps × 65 pour voir combien de centimètres tu as marché." },
    },
    pair: {
      task: { en: "Build the Step Counter: the driver codes, the navigator walks and tests, then swap.", ar: "ابنيا عدّاد الخطوات: السائق يبرمج، والملّاح يمشي ويختبر، ثم تبادلا.", fr: "Construisez le podomètre : le pilote code, le navigateur marche et teste, puis échangez." },
      driver: [{ en: "Builds the blocks in MakeCode", ar: "يبني الكتل في MakeCode", fr: "Construit les blocs dans MakeCode" }, { en: "Explains each block before adding it", ar: "يشرح كل كتلة قبل إضافتها", fr: "Explique chaque bloc avant de l’ajouter" }],
      navigator: [{ en: "Counts real steps and compares with the micro:bit", ar: "يعدّ الخطوات الحقيقية ويقارنها بالمايكروبت", fr: "Compte les vrais pas et compare avec le micro:bit" }, { en: "Writes down the value after each test", ar: "يدوّن القيمة بعد كل اختبار", fr: "Note la valeur après chaque test" }],
      switchMinutes: 7,
      talk: [{ en: "Did the micro:bit count the same as you?", ar: "هل عدّ المايكروبت مثلك؟", fr: "Le micro:bit a-t-il compté comme toi ?" }, { en: "Why does a gentle step sometimes not count?", ar: "لماذا لا تُحسب الخطوة الخفيفة أحيانًا؟", fr: "Pourquoi un pas léger n’est-il parfois pas compté ?" }],
    },
    live: {
      title: { en: "Live: building the step counter", ar: "مباشرة: بناء عدّاد الخطوات", fr: "En direct : construire le podomètre" },
      steps: [
        { say: { en: "I make a variable called steps.", ar: "أُنشئ متغيّرًا اسمه steps.", fr: "Je crée une variable appelée steps." }, ask: { en: "What is its value before anything happens?", ar: "ما قيمته قبل أن يحدث أي شيء؟", fr: "Quelle est sa valeur avant que quoi que ce soit ne se passe ?" } },
        { say: { en: "In “on start” I set steps to 0, so we always start counting from zero.", ar: "في «on start» أضبط steps على 0، لنبدأ العدّ دائمًا من الصفر.", fr: "Dans « on start », je mets steps à 0 pour toujours commencer à zéro." }, code: [{ text: "on start", kind: "event" }, { text: "set steps to 0", kind: "var", indent: 1 }] },
        { say: { en: "On shake, I change steps by 1.", ar: "عند الهزّ، أغيّر steps بمقدار 1.", fr: "Quand on secoue, je change steps de 1." }, code: [{ text: "on shake", kind: "input" }, { text: "change steps by 1", kind: "var", indent: 1 }], mistake: { en: "I shake it… nothing! It is counting, but I forgot to show the value.", ar: "أهزّه… لا شيء! إنه يعدّ، لكنني نسيت إظهار القيمة.", fr: "Je secoue… rien ! Il compte, mais j’ai oublié d’afficher la valeur." }, ask: { en: "How can we see the value?", ar: "كيف نرى القيمة؟", fr: "Comment voir la valeur ?" } },
        { say: { en: "I add “show number steps”.", ar: "أضيف «show number steps».", fr: "J’ajoute « show number steps »." }, code: [{ text: "on shake", kind: "input" }, { text: "change steps by 1", kind: "var", indent: 1 }, { text: "show number steps", kind: "basic", indent: 1 }], ask: { en: "Predict: after 5 shakes, what will it show?", ar: "توقّع: بعد 5 هزّات، ماذا سيُظهر؟", fr: "Prédis : après 5 secousses, qu’affichera-t-il ?" } },
      ],
      extend: { en: "Your turn: add a button that resets steps to 0.", ar: "دورك: أضف زرًا يعيد steps إلى 0.", fr: "À toi : ajoute un bouton qui remet steps à 0." },
    },
  },

  "l-classroom-buddy": {
    rationale: {
      primm: "Conditionals are about choosing a branch: predicting which branch runs for a given temperature checks understanding before wiring.",
      pair: "Wiring the Agritech kit is easier and safer with one student connecting and one checking against the diagram.",
      explore: "The conditional simulation lets students move the temperature and threshold and see the branch change.",
    },
    primm: {
      focus: { en: "Conditionals: if … then … else", ar: "الشروط: إذا … فـ … وإلا", fr: "Les conditions : si … alors … sinon" },
      code: [
        { text: "forever", kind: "loop" },
        { text: "if temperature (°C) > 20 then", kind: "logic", indent: 1 },
        { text: "servo P2 angle 180", kind: "pin", indent: 2 },
        { text: "show icon 😮", kind: "basic", indent: 2 },
        { text: "else", kind: "logic", indent: 1 },
        { text: "servo P2 angle 90", kind: "pin", indent: 2 },
        { text: "show icon 🙂", kind: "basic", indent: 2 },
      ],
      predict: {
        q: { en: "The DHT11 reads 24 °C. What does the Classroom Buddy do?", ar: "يقرأ حسّاس DHT11 درجة 24. ماذا يفعل رفيق الصف؟", fr: "Le DHT11 mesure 24 °C. Que fait le copain de classe ?" },
        options: [{ en: "The fan moves and it looks surprised", ar: "تتحرك المروحة ويبدو متفاجئًا", fr: "Le ventilateur bouge et il a l’air surpris" }, { en: "The fan stays still and it smiles", ar: "تبقى المروحة ثابتة ويبتسم", fr: "Le ventilateur reste immobile et il sourit" }, { en: "It shows the number 24", ar: "يعرض الرقم 24", fr: "Il affiche le nombre 24" }],
        answer: 0,
        why: { en: "24 is greater than 20, so the condition is true and the “then” branch runs: the servo turns and the surprised face shows.", ar: "24 أكبر من 20، لذلك الشرط صحيح ويعمل فرع «then»: يدور المحرّك ويظهر الوجه المتفاجئ.", fr: "24 est plus grand que 20 : la condition est vraie et la branche « then » s’exécute : le servo tourne et le visage surpris s’affiche." },
      },
      run: { trigger: "start", frames: [{ show: "text:24C", label: { en: "temperature = 24 °C", ar: "الحرارة = 24", fr: "température = 24 °C" } }, { show: "surprised", label: { en: "then branch: fan moves", ar: "فرع then: المروحة تتحرك", fr: "branche then : le ventilateur bouge" } }] },
      investigate: [
        { en: "What is the condition in this code?", ar: "ما الشرط في هذه الشيفرة؟", fr: "Quelle est la condition dans ce code ?" },
        { en: "Which branch runs when it is 18 °C? Why?", ar: "أيّ فرع يعمل عندما تكون الحرارة 18؟ لماذا؟", fr: "Quelle branche s’exécute à 18 °C ? Pourquoi ?" },
      ],
      modify: [
        { en: "Change the threshold to 26. What happens at 24 °C now?", ar: "غيّر الحدّ إلى 26. ماذا يحدث الآن عند 24؟", fr: "Change le seuil à 26. Que se passe-t-il maintenant à 24 °C ?" },
        { en: "Add the Rainbow LED: red in the “then” branch, green in “else”.", ar: "أضف مصباح Rainbow LED: أحمر في فرع «then» وأخضر في «else».", fr: "Ajoute la LED arc-en-ciel : rouge dans « then », verte dans « else »." },
      ],
      make: { en: "Make your Classroom Buddy react to humidity as well: choose a threshold and an output.", ar: "اجعل رفيق الصف يتفاعل مع الرطوبة أيضًا: اختر حدًّا ومُخرجًا.", fr: "Fais réagir ton copain de classe à l’humidité aussi : choisis un seuil et une sortie." },
    },
    pair: {
      task: { en: "Wire and code the Classroom Buddy: one student connects the parts while the other checks the diagram; swap for coding.", ar: "وصّلا وبرمجا رفيق الصف: طالب يوصل القطع والآخر يتحقق من المخطط؛ ثم تبادلا للبرمجة.", fr: "Câblez et programmez le copain de classe : l’un branche, l’autre vérifie le schéma ; échangez pour coder." },
      driver: [{ en: "Connects one part at a time (DHT11 on P1, OLED on I²C, servo on P2)", ar: "يوصل قطعة واحدة في كل مرة (DHT11 على P1، OLED على I²C، المحرّك على P2)", fr: "Branche une pièce à la fois (DHT11 sur P1, OLED sur I²C, servo sur P2)" }],
      navigator: [{ en: "Checks each wire against the diagram before power is connected", ar: "يتحقق من كل سلك مقابل المخطط قبل توصيل الطاقة", fr: "Vérifie chaque fil avec le schéma avant de brancher l’alimentation" }, { en: "Reads the code aloud and checks the pin numbers match", ar: "يقرأ الشيفرة بصوت عالٍ ويتأكد من تطابق أرقام المنافذ", fr: "Lit le code à voix haute et vérifie les numéros de broches" }],
      switchMinutes: 10,
      talk: [{ en: "Which parts are inputs and which are outputs?", ar: "ما القطع التي هي مُدخلات وما التي هي مُخرجات؟", fr: "Quelles pièces sont des entrées, lesquelles des sorties ?" }, { en: "What temperature should count as “too hot” in our classroom?", ar: "ما الحرارة التي نعتبرها «حارة جدًا» في صفّنا؟", fr: "Quelle température est « trop chaude » dans notre classe ?" }],
    },
  },
};

export const DEFAULT_STRATEGIES: Record<string, StrategyKey[]> = {
  "l-name-badge": ["explore", "primm", "pair"],
  "l-emoji-story": ["explore", "primm", "live"],
  "l-step-counter": ["explore", "primm", "pair", "live"],
  "l-classroom-buddy": ["explore", "primm", "pair"],
};
