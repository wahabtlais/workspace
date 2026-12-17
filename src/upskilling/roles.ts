import { BarChart3, BookOpen, CalendarDays, ClipboardCheck, ClipboardList, Compass, Eye, FileText, FolderKanban, GraduationCap, HandCoins, Home, Languages, LayoutDashboard, Library, ListChecks, MessageSquare, MessagesSquare, Package, Scale, Send, School, ShieldAlert, ShieldCheck, Sparkles, UserCheck, Users, Waypoints } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Persona } from "@/data/types";
import type { TKey } from "./i18n";

export type UpRole = "student" | "teacher" | "trainer" | "sum" | "curriculum" | "pm";

/** The six School Upskilling roles (fictional people). */
export const UP_PERSONAS: (Persona & { upRole: UpRole })[] = [
  { id: "p-up-student", upRole: "student", name: "Lea Haddad", title: "Student · Grade 6A, Cedar Hill Public School", role: "up_student", surface: "platform", grants: [], scope: { studentId: "cls-ch-6A-s01", classIds: ["cls-ch-6A"] }, summary: "Assigned lessons: Discover → Understand → Build, with PRIMM, pair programming and live coding, in English, Arabic or French", demoMoment: "Predicts what the Classroom Buddy code does, runs it on the simulated micro:bit, then modifies it" },
  { id: "p-up-teacher", upRole: "teacher", name: "Rima Khalil", title: "Teacher · Cedar Hill Public School", role: "up_teacher", surface: "platform", grants: ["pupil-data"], scope: { teacherId: "t-rima", schoolIds: ["sch-ch"], classIds: ["cls-ch-6A", "cls-ch-6B"] }, summary: "Prepares and teaches Stage 1; records attendance and student notes; answers follow-up requests", demoMoment: "Prepares today’s lesson with the assistant, presents full screen, takes attendance in seconds" },
  { id: "p-up-trainer", upRole: "trainer", name: "Hiba Sleiman", title: "Teacher Trainer · Cedar Hill & Al-Amal", role: "su_trainer", surface: "platform", grants: ["learner-PII"], scope: { schoolIds: ["sch-ch", "sch-aa"] }, summary: "Training plan per group, weekly check-ins, classroom observations and feedback", demoMoment: "Adjusts a training plan, logs a check-in, writes and shares an observation" },
  { id: "p-up-sum", upRole: "sum", name: "Rania Mattar", title: "School Upskilling Manager", role: "up_sum", surface: "platform", grants: [], scope: {}, summary: "Onboards and supervises trainers, reviews training plans, watches teaching quality across schools", demoMoment: "Spots that PRIMM is a recurring difficulty, plans a trainer workshop and sends feedback to the Curriculum Manager" },
  { id: "p-up-curriculum", upRole: "curriculum", name: "Yasmin Awad", title: "Curriculum Manager", role: "curriculum", surface: "platform", grants: [], scope: {}, summary: "Frameworks, lessons, interactive activities, assessments, alignment and translations, with AI help and human review", demoMoment: "Builds a PRIMM activity, reviews assessment results by concept and checks alignment against an uploaded document" },
  { id: "p-up-pm", upRole: "pm", name: "Maya Saleh", title: "Project Manager · School Upskilling", role: "su_pm", surface: "platform", grants: ["learner-PII"], scope: {}, summary: "Donors, projects, schools, students, attendance follow-ups, delivery and reports", demoMoment: "Follows a project from donor to school to student, reviews an attendance follow-up, drafts a donor update" },
];

export const ROLE_HOME: Record<UpRole, string> = { student: "/learn-next", teacher: "/teach", trainer: "/trainer", sum: "/quality", curriculum: "/studio", pm: "/programme" };
export const ROLE_LABEL: Record<UpRole, TKey> = { student: "role_student", teacher: "role_teacher", trainer: "role_trainer", sum: "role_sum", curriculum: "role_curriculum", pm: "role_pm" };
export interface NavItem { to: string; label: TKey; icon: LucideIcon; end?: boolean }

export const ROLE_NAV: Record<Exclude<UpRole, "student">, NavItem[]> = {
  // Teaching first: today, classes (learning, pairs, attendance), lessons. Preparation lives in each lesson,
  // student notes in each class; their pages still exist and are linked from there.
  teacher: [
    { to: "/teach", label: "nav_today", icon: Home, end: true },
    { to: "/teach/classes", label: "nav_classes", icon: Users },
    { to: "/teach/lessons", label: "nav_plans", icon: BookOpen },
    { to: "/teach/assistant", label: "nav_assistant", icon: Sparkles },
    { to: "/teach/attendance", label: "nav_attendance", icon: UserCheck },
    { to: "/teach/schedule", label: "nav_schedule", icon: CalendarDays },
    { to: "/teach/feedback", label: "nav_feedback", icon: MessageSquare },
    { to: "/teach/safeguarding", label: "nav_safeguarding", icon: ShieldAlert },
  ],
  trainer: [
    { to: "/trainer", label: "nav_home", icon: Home, end: true },
    { to: "/trainer/training", label: "nav_training", icon: GraduationCap },
    { to: "/trainer/teachers", label: "nav_teachers", icon: Users },
    { to: "/trainer/classes", label: "nav_classes", icon: School },
    { to: "/trainer/checkins", label: "nav_checkins", icon: MessagesSquare },
    { to: "/trainer/observations", label: "nav_observations", icon: Eye },
    { to: "/trainer/schedule", label: "nav_calendar", icon: CalendarDays },
    { to: "/trainer/lessons", label: "nav_plans", icon: BookOpen },
  ],
  sum: [
    { to: "/quality", label: "nav_overview", icon: LayoutDashboard, end: true },
    { to: "/quality/trainers", label: "nav_trainers", icon: Users },
    { to: "/quality/onboarding", label: "nav_onboarding", icon: ListChecks },
    { to: "/quality/plans", label: "nav_trainingPlans", icon: GraduationCap },
    { to: "/quality/supervision", label: "nav_supervision", icon: CalendarDays },
    { to: "/quality/teaching", label: "nav_quality", icon: ShieldCheck },
    { to: "/quality/feedback", label: "nav_cmFeedback", icon: MessageSquare },
    { to: "/quality/assistant", label: "nav_assistant", icon: Sparkles },
  ],
  curriculum: [
    { to: "/studio", label: "nav_curriculum", icon: Library, end: true },
    { to: "/studio/new", label: "nav_newLesson", icon: Sparkles },
    { to: "/studio/assign", label: "nav_curriculumVersions", icon: Send },
    { to: "/studio/frameworks", label: "nav_frameworks", icon: Waypoints },
    { to: "/studio/assessments", label: "nav_assessments", icon: ClipboardCheck },
    { to: "/studio/alignment", label: "nav_alignment", icon: Scale },
    { to: "/studio/translations", label: "nav_translations", icon: Languages },
    { to: "/studio/insights", label: "nav_insights", icon: MessageSquare },
  ],
  pm: [
    { to: "/programme", label: "nav_overview", icon: LayoutDashboard, end: true },
    { to: "/programme/progress", label: "nav_schoolProgress", icon: ListChecks },
    { to: "/programme/assign", label: "nav_assignCurriculum", icon: Library },
    { to: "/programme/equipment", label: "nav_equipment", icon: Package },
    { to: "/programme/donors", label: "nav_donors", icon: HandCoins },
    { to: "/programme/projects", label: "nav_projects", icon: FolderKanban },
    { to: "/programme/schools", label: "nav_schools", icon: School },
    { to: "/programme/people", label: "nav_people", icon: Users },
    { to: "/programme/delivery", label: "nav_delivery", icon: ClipboardList },
    { to: "/programme/attendance", label: "nav_attendance", icon: UserCheck },
    { to: "/programme/assessments", label: "nav_assessments", icon: ClipboardCheck },
    { to: "/programme/follow-ups", label: "nav_followups", icon: Compass },
    { to: "/programme/reports", label: "nav_reports", icon: BarChart3 },
  ],
};

export const ROLE_ICON: Record<UpRole, LucideIcon> = { student: GraduationCap, teacher: Users, trainer: Eye, sum: ShieldCheck, curriculum: FileText, pm: LayoutDashboard };

export function upRoleOf(personaId: string): UpRole | undefined {
  return UP_PERSONAS.find((p) => p.id === personaId)?.upRole;
}
export function personaFor(role: UpRole) {
  return UP_PERSONAS.find((p) => p.upRole === role)!;
}
