import type { Phrases } from ".";

/* Values that come from the data and are translated where they are shown: ideas (concepts), weekdays, statuses, modes. */
export const SHARED: Phrases = {
  // ideas taught and assessed
  "Input / output": ["المُدخلات / المُخرجات", "Entrées / sorties"],
  "Input and output": ["المُدخلات والمُخرجات", "Entrées et sorties"],
  "Input": ["المُدخل", "Entrée"],
  "Output": ["المُخرج", "Sortie"],
  "Processor": ["المعالج", "Processeur"],
  "Sequencing": ["التسلسل", "Séquence"],
  "Events": ["الأحداث", "Événements"],
  "Loops": ["الحلقات", "Boucles"],
  "Variables": ["المتغيّرات", "Variables"],
  "Sensors": ["المستشعرات", "Capteurs"],
  "Conditionals": ["الشروط", "Conditions"],
  "Actuators": ["المُشغِّلات", "Actionneurs"],
  "Accelerometer": ["مقياس التسارع", "Accéléromètre"],
  "Animation": ["التحريك", "Animation"],
  "Debugging": ["تصحيح الأخطاء", "Débogage"],
  "Motion": ["الحركة", "Mouvement"],
  "Random numbers": ["الأعداد العشوائية", "Nombres aléatoires"],
  // class days
  "Monday": ["الاثنين", "Lundi"],
  "Tuesday": ["الثلاثاء", "Mardi"],
  "Wednesday": ["الأربعاء", "Mercredi"],
  "Thursday": ["الخميس", "Jeudi"],
  "Friday": ["الجمعة", "Vendredi"],
  // class session status
  "planned": ["مخطّطة", "prévue"],
  "delivered": ["مُنجزة", "faite"],
  "missed": ["فائتة", "manquée"],
  "rescheduled": ["أُعيدت جدولتها", "reportée"],
  // check-in mode
  "Call": ["مكالمة", "Appel"],
  // lesson formats
  "Classroom live coding": ["برمجة مباشرة في الصف", "Codage en direct en classe"],
  "Six-stage lesson": ["درس من ست مراحل", "Leçon en six étapes"],
  "Story lesson": ["درس قصصي", "Leçon-histoire"],
  "Three-session build": ["مشروع على ثلاث حصص", "Projet en trois séances"],
  "Two-session project": ["مشروع على حصتين", "Projet en deux séances"],
};
