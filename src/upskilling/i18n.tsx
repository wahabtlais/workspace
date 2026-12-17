import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUp } from "./store";
import type { Lang } from "./types";
import { ttIn, type Vars } from "./translate";

/* Platform UI strings in English, Arabic and French.
   Arabic switches the whole layout to right-to-left. Student screens are fully translated;
   staff workspaces translate navigation and shared labels (lesson plans stay in their source language). */

const en = {
  // shell & roles
  appName: "School Upskilling", platform: "Teaching & Learning Platform", language: "Language", switchRole: "Switch role", menu: "Menu",
  role_student: "Student", role_teacher: "Teacher", role_trainer: "Teacher Trainer", role_curriculum: "Curriculum Manager", role_pm: "Project Manager",
  role_sum: "School Upskilling Manager",
  nav_prep: "Prep assistant", nav_calendar: "Calendar", nav_trainers: "Trainers", nav_onboarding: "Onboarding", nav_trainingPlans: "Training plans",
  nav_supervision: "Supervision", nav_quality: "Teaching quality", nav_cmFeedback: "Curriculum feedback", nav_assistant: "AI assistant",
  nav_frameworks: "Frameworks", nav_assessments: "Assessments", nav_alignment: "Alignment", nav_donors: "Donors", nav_projects: "Projects",
  nav_people: "People", nav_delivery: "Curriculum delivery", nav_followups: "Follow-ups", searchWorkspace: "Search this workspace",
  // teaching strategies (student)
  s_primm: "PRIMM", s_pair: "Pair programming", s_live: "Live coding", s_predict: "Predict", s_run: "Run", s_investigate: "Investigate", s_modify: "Modify", s_make: "Make",
  s_predictQ: "What will happen? Choose before you run the code.", s_runIt: "Run the code", s_yourPrediction: "Your prediction", s_wasRight: "Your prediction was right!",
  s_wasDifferent: "It did something different. That’s how we learn: why?", s_investigateHint: "Talk with your partner and answer these.", s_modifyHint: "Change the code. Predict again before you run it.",
  s_makeHint: "Your turn to make something new.", s_driver: "Driver", s_navigator: "Navigator", s_driverDoes: "Uses the mouse and keyboard", s_navigatorDoes: "Reads the steps, spots mistakes, thinks ahead",
  s_switch: "Switch roles!", s_switchIn: "Switch in", s_startTimer: "Start timer", s_pause: "Pause", s_talk: "Talk about it", s_watch: "Watch & predict",
  s_whatNext: "What do you think comes next?", s_showStep: "Show the next step", s_mistake: "Spot the mistake", s_step: "Step", s_ofLabel: "of", s_noteCode: "Code so far",
  s_tryThis: "Try this", s_done: "Done",
  // nav
  nav_home: "Home", nav_lessons: "My lessons", nav_today: "Today", nav_classes: "My classes", nav_plans: "Lessons & sessions", nav_attendance: "Attendance",
  nav_notes: "Student notes", nav_feedback: "My feedback", nav_safeguarding: "Report a concern", nav_schedule: "Schedule",
  nav_training: "Training", nav_teachers: "Teachers", nav_checkins: "Check-ins", nav_observations: "Observations",
  nav_curriculum: "Curriculum", nav_translations: "Translations", nav_insights: "Feedback & insights",
  nav_overview: "Overview", nav_schools: "Schools", nav_progress: "Implementation", nav_support: "Teacher support", nav_reports: "Reports", nav_curriculumVersions: "Assign lessons", nav_schoolProgress: "School progress", nav_assignCurriculum: "Curriculum & teachers", nav_equipment: "Equipment", nav_newLesson: "New lesson",
  // student
  hi: "Hi", todaysLesson: "Today’s lesson", yourLessons: "Your lessons", start: "Start", continue: "Continue", review: "Review", done: "Done",
  locked: "Not open yet", lockedHint: "Your teacher will open this lesson in class.", sessions: "sessions", session: "session",
  stage_discover: "Discover", stage_understand: "Understand", stage_build: "Build", stage_check: "Check", stage_reflect: "Reflect",
  stageHint_discover: "The story behind the project", stageHint_understand: "Explore the big ideas", stageHint_build: "Code it in MakeCode",
  stageHint_check: "Quick quiz (optional)", stageHint_reflect: "Think about your learning",
  next: "Next", back: "Back", finish: "Finish lesson", thinkAbout: "Think about it", tryIt: "Try it!", keyIdeas: "Key ideas", example: "Example",
  predict: "Predict first", checkAnswer: "Check", correct: "Correct!", notQuite: "Not quite. Look again:", tryAgain: "Try again",
  openMakeCode: "Open in MakeCode", watchVideo: "Watch video", stepsLabel: "Steps", tip: "Tip", challenge: "Challenge", stepDone: "I did this step",
  reflectPlaceholder: "Write or say your thoughts…", saveReflection: "Save my reflection", saved: "Saved",
  lessonComplete: "Lesson complete!", wellDone: "Well done", backToLessons: "Back to my lessons", score: "Score",
  fallbackNotice: "This lesson is not available in your language yet, so it is shown in English.",
  project: "Project", optional: "optional", progressLabel: "Progress",
  // interactives
  i_computer_title: "Computer or not?", i_computer_hint: "Tap a thing. Does it take input, process it, and give output?",
  i_isComputer: "It’s a computer!", i_notComputer: "Not a computer", i_input: "Input", i_processor: "Processor", i_output: "Output",
  i_ipo_title: "Input → Processor → Output", i_ipo_hint: "Press a button and follow the information.",
  i_sequence_title: "Put the blocks in order", i_sequence_hint: "Move the blocks, then press A to run them from top to bottom.",
  i_pressA: "Press A", i_pressB: "Press B", i_shake: "Shake", i_reset: "Reset", i_run: "Run", i_up: "Move up", i_down: "Move down",
  i_events_title: "Which event runs?", i_events_hint: "Each event block waits for its own input. Try them!",
  i_loops_title: "Loop or copy?", i_loops_hint: "Choose how many times the note flashes.", i_times: "times",
  i_copyBlocks: "Without a loop", i_loopBlocks: "With a loop", i_blocks: "blocks",
  i_accel_title: "Tilt the micro:bit", i_accel_hint: "Drag the slider to tilt it. The accelerometer measures the movement.",
  i_var_title: "The steps variable", i_var_hint: "Shake to walk. Watch the value inside the variable change.",
  i_stepLength: "Step length", i_distance: "Distance", i_value: "value", i_name: "name",
  i_io_title: "Input or output?", i_io_hint: "Sort each part of the Classroom Buddy.",
  i_cond_title: "Room Buddy decides", i_cond_hint: "Change the room temperature and the threshold. Watch which branch runs.",
  i_temp: "Room temperature", i_threshold: "Threshold", i_fanOn: "Fan moving", i_fanOff: "Fan still", i_then: "then", i_else: "else",
  i_scrolling: "Scrolling",
  common_open: "Open", common_view: "View", common_save: "Save", common_cancel: "Cancel", common_submit: "Submit", common_all: "All",
} as const;

export type TKey = keyof typeof en;

const ar: Partial<Record<TKey, string>> = {
  appName: "تطوير المهارات المدرسية", platform: "منصة التعليم والتعلّم", language: "اللغة", switchRole: "تبديل الدور", menu: "القائمة",
  role_student: "طالب", role_teacher: "معلّم", role_trainer: "مدرّب المعلمين", role_curriculum: "مدير المناهج", role_pm: "مدير المشروع",
  role_sum: "مدير تطوير المهارات المدرسية",
  nav_prep: "مساعد التحضير", nav_calendar: "التقويم", nav_trainers: "المدرّبون", nav_onboarding: "التهيئة", nav_trainingPlans: "خطط التدريب",
  nav_supervision: "الإشراف", nav_quality: "جودة التعليم", nav_cmFeedback: "ملاحظات المنهج", nav_assistant: "المساعد الذكي",
  nav_frameworks: "الأطر", nav_assessments: "التقييمات", nav_alignment: "المواءمة", nav_donors: "المانحون", nav_projects: "المشاريع",
  nav_people: "الأشخاص", nav_delivery: "تنفيذ المنهج", nav_followups: "المتابعات", searchWorkspace: "ابحث في مساحة العمل",
  s_primm: "PRIMM", s_pair: "البرمجة الثنائية", s_live: "البرمجة المباشرة", s_predict: "توقّع", s_run: "شغّل", s_investigate: "تحقّق", s_modify: "عدّل", s_make: "اصنع",
  s_predictQ: "ماذا سيحدث؟ اختر قبل أن تشغّل الكود.", s_runIt: "شغّل الكود", s_yourPrediction: "توقّعك", s_wasRight: "توقّعك كان صحيحًا!",
  s_wasDifferent: "حدث شيء مختلف. هكذا نتعلّم: لماذا؟", s_investigateHint: "تحدّث مع زميلك وأجيبا عن هذه الأسئلة.", s_modifyHint: "غيّر الكود. توقّع مجددًا قبل التشغيل.",
  s_makeHint: "دورك لتصنع شيئًا جديدًا.", s_driver: "السائق", s_navigator: "الملاح", s_driverDoes: "يستخدم الفأرة ولوحة المفاتيح", s_navigatorDoes: "يقرأ الخطوات ويكتشف الأخطاء ويفكّر مسبقًا",
  s_switch: "بدّلا الأدوار!", s_switchIn: "التبديل بعد", s_startTimer: "ابدأ المؤقّت", s_pause: "إيقاف مؤقت", s_talk: "تحدّثا عن ذلك", s_watch: "شاهد وتوقّع",
  s_whatNext: "ما الخطوة التالية برأيك؟", s_showStep: "أظهر الخطوة التالية", s_mistake: "اكتشف الخطأ", s_step: "خطوة", s_ofLabel: "من", s_noteCode: "الكود حتى الآن",
  s_tryThis: "جرّب هذا", s_done: "تم",
  nav_home: "الرئيسية", nav_lessons: "دروسي", nav_today: "اليوم", nav_classes: "صفوفي", nav_plans: "خطط الدروس", nav_attendance: "الحضور",
  nav_notes: "ملاحظات الطلاب", nav_feedback: "ملاحظاتي", nav_safeguarding: "الإبلاغ عن قلق", nav_schedule: "الجدول",
  nav_training: "التدريب", nav_teachers: "المعلمون", nav_checkins: "اللقاءات الأسبوعية", nav_observations: "الملاحظات الصفية",
  nav_curriculum: "المنهج", nav_translations: "الترجمات", nav_insights: "الملاحظات والرؤى",
  nav_overview: "نظرة عامة", nav_schools: "المدارس", nav_progress: "التنفيذ", nav_support: "دعم المعلمين", nav_reports: "التقارير", nav_curriculumVersions: "إسناد الدروس", nav_schoolProgress: "تقدّم المدارس", nav_assignCurriculum: "المناهج والمعلمون", nav_equipment: "المعدات", nav_newLesson: "درس جديد",
  hi: "مرحبًا", todaysLesson: "درس اليوم", yourLessons: "دروسك", start: "ابدأ", continue: "تابع", review: "راجع", done: "مكتمل",
  locked: "غير مفتوح بعد", lockedHint: "سيفتح معلّمك هذا الدرس في الصف.", sessions: "حصص", session: "حصة",
  stage_discover: "اكتشف", stage_understand: "افهم", stage_build: "اصنع", stage_check: "تحقّق", stage_reflect: "تأمّل",
  stageHint_discover: "القصة وراء المشروع", stageHint_understand: "استكشف الأفكار الكبيرة", stageHint_build: "برمجه في MakeCode",
  stageHint_check: "اختبار قصير (اختياري)", stageHint_reflect: "فكّر في ما تعلّمته",
  next: "التالي", back: "السابق", finish: "أنهِ الدرس", thinkAbout: "فكّر في الأمر", tryIt: "جرّبها!", keyIdeas: "أفكار أساسية", example: "مثال",
  predict: "توقّع أولًا", checkAnswer: "تحقّق", correct: "صحيح!", notQuite: "ليس تمامًا. انظر مجددًا:", tryAgain: "حاول مجددًا",
  openMakeCode: "افتح في MakeCode", watchVideo: "شاهد الفيديو", stepsLabel: "الخطوات", tip: "نصيحة", challenge: "تحدٍّ", stepDone: "أنجزت هذه الخطوة",
  reflectPlaceholder: "اكتب أفكارك…", saveReflection: "احفظ تأمّلي", saved: "تم الحفظ",
  lessonComplete: "أنهيت الدرس!", wellDone: "أحسنت", backToLessons: "العودة إلى دروسي", score: "النتيجة",
  fallbackNotice: "هذا الدرس غير متوفر بلغتك بعد، لذلك يظهر بالإنجليزية.",
  project: "المشروع", optional: "اختياري", progressLabel: "التقدّم",
  i_computer_title: "حاسوب أم لا؟", i_computer_hint: "اضغط على شيء. هل يأخذ مُدخلًا ويعالجه ويعطي مُخرجًا؟",
  i_isComputer: "إنه حاسوب!", i_notComputer: "ليس حاسوبًا", i_input: "المُدخل", i_processor: "المعالج", i_output: "المُخرج",
  i_ipo_title: "مُدخل ← معالج ← مُخرج", i_ipo_hint: "اضغط زرًا وتتبّع المعلومة.",
  i_sequence_title: "رتّب الكتل", i_sequence_hint: "حرّك الكتل، ثم اضغط A لتشغيلها من الأعلى إلى الأسفل.",
  i_pressA: "اضغط A", i_pressB: "اضغط B", i_shake: "هُزّ", i_reset: "إعادة", i_run: "شغّل", i_up: "إلى الأعلى", i_down: "إلى الأسفل",
  i_events_title: "أيّ حدث يعمل؟", i_events_hint: "كل كتلة حدث تنتظر مُدخلها الخاص. جرّبها!",
  i_loops_title: "حلقة أم نسخ؟", i_loops_hint: "اختر كم مرة تومض النوتة.", i_times: "مرات",
  i_copyBlocks: "من دون حلقة", i_loopBlocks: "مع حلقة", i_blocks: "كتلة",
  i_accel_title: "أمِل المايكروبت", i_accel_hint: "حرّك المؤشر لإمالته. مقياس التسارع يقيس الحركة.",
  i_var_title: "متغيّر الخطوات", i_var_hint: "هُزّ لتمشي. راقب القيمة داخل المتغيّر تتغيّر.",
  i_stepLength: "طول الخطوة", i_distance: "المسافة", i_value: "القيمة", i_name: "الاسم",
  i_io_title: "مُدخل أم مُخرج؟", i_io_hint: "صنّف كل قطعة من رفيق الصف.",
  i_cond_title: "رفيق الغرفة يقرّر", i_cond_hint: "غيّر حرارة الغرفة والحدّ. راقب أيّ فرع يعمل.",
  i_temp: "حرارة الغرفة", i_threshold: "الحدّ", i_fanOn: "المروحة تتحرك", i_fanOff: "المروحة متوقفة", i_then: "فـ", i_else: "وإلا",
  i_scrolling: "نص متحرّك",
  common_open: "افتح", common_view: "عرض", common_save: "حفظ", common_cancel: "إلغاء", common_submit: "إرسال", common_all: "الكل",
};

const fr: Partial<Record<TKey, string>> = {
  appName: "Renforcement scolaire", platform: "Plateforme d’enseignement et d’apprentissage", language: "Langue", switchRole: "Changer de rôle", menu: "Menu",
  role_student: "Élève", role_teacher: "Enseignant·e", role_trainer: "Formateur·rice", role_curriculum: "Responsable des programmes", role_pm: "Chef·fe de projet",
  role_sum: "Responsable du renforcement scolaire",
  nav_prep: "Assistant de préparation", nav_calendar: "Calendrier", nav_trainers: "Formateurs", nav_onboarding: "Intégration", nav_trainingPlans: "Plans de formation",
  nav_supervision: "Supervision", nav_quality: "Qualité pédagogique", nav_cmFeedback: "Retours sur le programme", nav_assistant: "Assistant IA",
  nav_frameworks: "Référentiels", nav_assessments: "Évaluations", nav_alignment: "Alignement", nav_donors: "Bailleurs", nav_projects: "Projets",
  nav_people: "Personnes", nav_delivery: "Mise en œuvre du programme", nav_followups: "Suivis", searchWorkspace: "Rechercher dans l’espace",
  s_primm: "PRIMM", s_pair: "Programmation en binôme", s_live: "Codage en direct", s_predict: "Prédire", s_run: "Exécuter", s_investigate: "Examiner", s_modify: "Modifier", s_make: "Créer",
  s_predictQ: "Que va-t-il se passer ? Choisis avant d’exécuter le code.", s_runIt: "Exécuter le code", s_yourPrediction: "Ta prédiction", s_wasRight: "Ta prédiction était juste !",
  s_wasDifferent: "Il s’est passé autre chose. C’est comme ça qu’on apprend : pourquoi ?", s_investigateHint: "Discute avec ton binôme et répondez ensemble.", s_modifyHint: "Change le code. Prédis encore avant d’exécuter.",
  s_makeHint: "À toi de créer quelque chose de nouveau.", s_driver: "Pilote", s_navigator: "Copilote", s_driverDoes: "Utilise la souris et le clavier", s_navigatorDoes: "Lit les étapes, repère les erreurs, anticipe",
  s_switch: "Changez de rôle !", s_switchIn: "Changement dans", s_startTimer: "Lancer le minuteur", s_pause: "Pause", s_talk: "Parlez-en", s_watch: "Regarde et prédis",
  s_whatNext: "À ton avis, quelle est la prochaine étape ?", s_showStep: "Montrer l’étape suivante", s_mistake: "Trouve l’erreur", s_step: "Étape", s_ofLabel: "sur", s_noteCode: "Le code jusqu’ici",
  s_tryThis: "Essaie ceci", s_done: "Terminé",
  nav_home: "Accueil", nav_lessons: "Mes leçons", nav_today: "Aujourd’hui", nav_classes: "Mes classes", nav_plans: "Fiches de leçon", nav_attendance: "Présences",
  nav_notes: "Notes sur les élèves", nav_feedback: "Mes retours", nav_safeguarding: "Signaler une inquiétude", nav_schedule: "Emploi du temps",
  nav_training: "Formation", nav_teachers: "Enseignants", nav_checkins: "Points hebdo", nav_observations: "Observations",
  nav_curriculum: "Programme", nav_translations: "Traductions", nav_insights: "Retours et analyses",
  nav_overview: "Vue d’ensemble", nav_schools: "Écoles", nav_progress: "Mise en œuvre", nav_support: "Suivi des enseignants", nav_reports: "Rapports", nav_curriculumVersions: "Attribuer les leçons", nav_schoolProgress: "Avancement des écoles", nav_assignCurriculum: "Programmes et enseignants", nav_equipment: "Équipement", nav_newLesson: "Nouvelle leçon",
  hi: "Salut", todaysLesson: "Leçon du jour", yourLessons: "Tes leçons", start: "Commencer", continue: "Continuer", review: "Revoir", done: "Terminé",
  locked: "Pas encore ouverte", lockedHint: "Ton enseignant·e ouvrira cette leçon en classe.", sessions: "séances", session: "séance",
  stage_discover: "Découvrir", stage_understand: "Comprendre", stage_build: "Construire", stage_check: "Vérifier", stage_reflect: "Réfléchir",
  stageHint_discover: "L’histoire derrière le projet", stageHint_understand: "Explore les grandes idées", stageHint_build: "Programme-le dans MakeCode",
  stageHint_check: "Petit quiz (facultatif)", stageHint_reflect: "Pense à ce que tu as appris",
  next: "Suivant", back: "Retour", finish: "Terminer la leçon", thinkAbout: "Réfléchis", tryIt: "Essaie !", keyIdeas: "Idées clés", example: "Exemple",
  predict: "Prédis d’abord", checkAnswer: "Vérifier", correct: "Bravo, c’est juste !", notQuite: "Pas tout à fait. Regarde encore :", tryAgain: "Réessayer",
  openMakeCode: "Ouvrir dans MakeCode", watchVideo: "Voir la vidéo", stepsLabel: "Étapes", tip: "Astuce", challenge: "Défi", stepDone: "J’ai fait cette étape",
  reflectPlaceholder: "Écris tes idées…", saveReflection: "Enregistrer ma réflexion", saved: "Enregistré",
  lessonComplete: "Leçon terminée !", wellDone: "Bravo", backToLessons: "Retour à mes leçons", score: "Score",
  fallbackNotice: "Cette leçon n’est pas encore disponible dans ta langue : elle s’affiche en anglais.",
  project: "Projet", optional: "facultatif", progressLabel: "Progression",
  i_computer_title: "Ordinateur ou pas ?", i_computer_hint: "Touche un objet. Prend-il une entrée, la traite-t-il et donne-t-il une sortie ?",
  i_isComputer: "C’est un ordinateur !", i_notComputer: "Pas un ordinateur", i_input: "Entrée", i_processor: "Processeur", i_output: "Sortie",
  i_ipo_title: "Entrée → Processeur → Sortie", i_ipo_hint: "Appuie sur un bouton et suis l’information.",
  i_sequence_title: "Remets les blocs dans l’ordre", i_sequence_hint: "Déplace les blocs, puis appuie sur A pour les exécuter de haut en bas.",
  i_pressA: "Appuyer sur A", i_pressB: "Appuyer sur B", i_shake: "Secouer", i_reset: "Remettre à zéro", i_run: "Lancer", i_up: "Monter", i_down: "Descendre",
  i_events_title: "Quel événement s’exécute ?", i_events_hint: "Chaque bloc d’événement attend sa propre entrée. Essaie-les !",
  i_loops_title: "Boucle ou copie ?", i_loops_hint: "Choisis combien de fois la note clignote.", i_times: "fois",
  i_copyBlocks: "Sans boucle", i_loopBlocks: "Avec une boucle", i_blocks: "blocs",
  i_accel_title: "Incline le micro:bit", i_accel_hint: "Fais glisser le curseur pour l’incliner. L’accéléromètre mesure le mouvement.",
  i_var_title: "La variable steps", i_var_hint: "Secoue pour marcher. Regarde la valeur de la variable changer.",
  i_stepLength: "Longueur du pas", i_distance: "Distance", i_value: "valeur", i_name: "nom",
  i_io_title: "Entrée ou sortie ?", i_io_hint: "Classe chaque pièce du copain de classe.",
  i_cond_title: "Le copain décide", i_cond_hint: "Change la température et le seuil. Regarde quelle branche s’exécute.",
  i_temp: "Température de la salle", i_threshold: "Seuil", i_fanOn: "Ventilateur en marche", i_fanOff: "Ventilateur arrêté", i_then: "alors", i_else: "sinon",
  i_scrolling: "Défilement",
  common_open: "Ouvrir", common_view: "Voir", common_save: "Enregistrer", common_cancel: "Annuler", common_submit: "Envoyer", common_all: "Tous",
};

const DICT: Record<Lang, Partial<Record<TKey, string>>> = { en, ar, fr };

export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: "en", label: "English", short: "EN" },
  { id: "ar", label: "العربية", short: "ع" },
  { id: "fr", label: "Français", short: "FR" },
];

/* Phrases: interface text written in English in the code, translated in ./phrases (see ./translate). */
export { andList, isolate, ph, tt, ttIn, type Vars } from "./translate";

export function useT() {
  const lang = useUp((s) => s.lang);
  const t = (k: TKey) => DICT[lang][k] ?? en[k];
  return { t, lang, tt: (s: string, v?: Vars) => ttIn(lang, s, v), dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const) };
}

/** Locale-aware date formatting for the platform. */
export function fmtDate(iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  const locale = lang === "ar" ? "ar-LB" : lang === "fr" ? "fr-FR" : "en-GB";
  return new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString(locale, opts);
}

export function LangSwitch({ tone = "light", size = "md" }: { tone?: "light" | "dark"; size?: "md" | "lg" }) {
  const lang = useUp((s) => s.lang);
  const setLang = useUp((s) => s.setLang);
  const { t } = useT();
  return (
    <div role="group" aria-label={t("language")} className={cn("inline-flex items-center gap-0.5 rounded-lg border p-0.5", tone === "dark" ? "border-white/15" : "border-line bg-surface")}>
      <Languages className={cn("mx-1 size-3.5", tone === "dark" ? "text-white/50" : "text-subtle")} aria-hidden />
      {LANGS.map((l) => (
        <button key={l.id} onClick={() => setLang(l.id)} aria-pressed={lang === l.id} lang={l.id} title={l.label}
          className={cn("rounded-md font-medium transition", size === "lg" ? "px-3 py-1.5 text-[14px]" : "px-2 py-1 text-[12px]",
            lang === l.id ? (tone === "dark" ? "bg-cb-green text-cb-deep" : "bg-cb-deep text-white") : tone === "dark" ? "text-white/70 hover:text-white" : "text-muted hover:text-fg")}>
          {size === "lg" ? l.label : l.short}
        </button>
      ))}
    </div>
  );
}
