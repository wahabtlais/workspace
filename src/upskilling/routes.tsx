import { Navigate, type RouteObject } from "react-router";
import { PlatformLayout, Welcome } from "./Layout";
import { LearnHome, LearnLayout, LegacyLessonRedirect, LessonComplete, LessonOverview } from "./learn/pages";
import { StudentAssessment } from "./learn/assessment";
import { LessonPlayer } from "./learn/Player";
import { LiveComplete, LiveGate, LiveIntro } from "./learn/live/pages";
import { LivePlayer } from "./learn/live/Live";
import { ProjectOverview, ProjectPlayer } from "./learn/project/ProjectLesson";
import { TeacherAttendance, TeacherAttendanceOverview, TeacherClassDetail, TeacherClasses, TeacherFeedback, TeacherLessonDetail, TeacherLessons, TeacherNotes, TeacherPrep, TeacherSafeguarding, TeacherSchedule, TeacherStudent, TeacherToday } from "./pages/Teacher";
import { TrainerCheckIns, TrainerGroup, TrainerHome, TrainerLessonDetail, TrainerLessons, TrainerObservation, TrainerObservations, TrainerSchedule, TrainerTeacherProfile, TrainerTeachers, TrainerTraining } from "./pages/Trainer";
import { StudioHome, StudioInsights, StudioLesson, StudioTranslations } from "./pages/Curriculum";
import { StudioAlignment, StudioAssessments, StudioFrameworks } from "./pages/Studio";
import { ProgrammeSchools } from "./pages/Programme";
import { QualityAssistant, QualityFeedback, QualityHome, QualityLessonDetail, QualityLessons, QualityOnboarding, QualityPlans, QualitySupervision, QualityTeacher, QualityTeaching, QualityTrainer, QualityTrainers } from "./pages/Quality";
import { PairProfile } from "./pages/ClassHub";
import { TeacherAssistant } from "./pages/TeacherAI";
import { TrainerClass, TrainerClasses } from "./pages/TrainerClasses";
import { LessonStudio } from "./pages/LessonStudio";
import { StudioNew } from "./pages/NewLesson";
import { ProgrammeCurriculum } from "./pages/ProgrammeCurriculum";
import { ProgrammeAssign, ProgrammeEquipment, ProgrammeProgress } from "./pages/Logistics";
import { PMOverview, ProgrammeAssessments, ProgrammeAttendanceOverview, ProgrammeDelivery, ProgrammeDonor, ProgrammeDonors, ProgrammeFollowUps, ProgrammePeople, ProgrammeProject, ProgrammeProjects, ProgrammeReportsHub, ProgrammeStudent, ProgrammeTeacher, SchoolProfile } from "./pages/PM";

/** School Upskilling Teaching & Learning Platform: one workspace per role. */
export const upskillingRoutes: RouteObject[] = [
  { path: "/start", element: <Welcome /> },
  // The Student Portal: one learning journey for every lesson the class follows. Lesson runtimes: six-stage
  // (Name Badge), classroom live coding (Dancing Ballerina), and the lesson player for lessons built from curriculum
  // activities (Emoji Story!, Step Counter, Classroom Buddy, lessons made in the Lesson Studio).
  // /learn was the earlier portal: its links lead to the same lessons here.
  { path: "/learn", element: <Navigate to="/learn-next" replace /> },
  { path: "/learn/:lessonId", element: <LegacyLessonRedirect /> },
  { path: "/learn-next", element: <LearnLayout />, children: [{ index: true, element: <LearnHome /> }, { path: "assessment", element: <StudentAssessment /> }, { path: "name-badge", element: <LessonOverview /> }, { path: "name-badge/complete", element: <LessonComplete /> }, { path: "ballerina", element: <LiveGate><LiveIntro /></LiveGate> }, { path: "ballerina/complete", element: <LiveGate><LiveComplete /></LiveGate> }, { path: "lesson/:lessonId", element: <ProjectOverview /> }] },
  { path: "/learn-next/lesson/:lessonId/play", element: <LearnLayout bare />, children: [{ index: true, element: <ProjectPlayer /> }] },
  { path: "/learn-next/name-badge/play", element: <LearnLayout bare />, children: [{ index: true, element: <LessonPlayer /> }] },
  { path: "/learn-next/ballerina/live", element: <LearnLayout bare />, children: [{ index: true, element: <LiveGate><LivePlayer /></LiveGate> }] },
  {
    path: "/teach", element: <PlatformLayout role="teacher" />, children: [
      { index: true, element: <TeacherToday /> },
      { path: "classes", element: <TeacherClasses /> },
      { path: "classes/:classId", element: <TeacherClassDetail /> },
      { path: "attendance", element: <TeacherAttendanceOverview /> },
      { path: "attendance/:sessionId", element: <TeacherAttendance /> },
      { path: "prep", element: <TeacherPrep /> },
      { path: "assistant", element: <TeacherAssistant /> },
      { path: "students/:studentId", element: <TeacherStudent /> },
      { path: "pairs/:pairId", element: <PairProfile base="/teach" /> },
      { path: "lessons", element: <TeacherLessons /> },
      { path: "lessons/:lessonId", element: <TeacherLessonDetail /> },
      { path: "lessons/:lessonId/student", element: <Navigate to=".." relative="path" replace state={{ tab: "student" }} /> },
      { path: "schedule", element: <TeacherSchedule /> },
      { path: "notes", element: <TeacherNotes /> },
      { path: "feedback", element: <TeacherFeedback /> },
      { path: "safeguarding", element: <TeacherSafeguarding /> },
    ],
  },
  {
    path: "/trainer", element: <PlatformLayout role="trainer" />, children: [
      { index: true, element: <TrainerHome /> },
      { path: "training", element: <TrainerTraining /> },
      { path: "training/:groupId", element: <TrainerGroup /> },
      { path: "teachers", element: <TrainerTeachers /> },
      { path: "teachers/:teacherId", element: <TrainerTeacherProfile /> },
      { path: "checkins", element: <TrainerCheckIns /> },
      { path: "observations", element: <TrainerObservations /> },
      { path: "observations/:obsId", element: <TrainerObservation /> },
      { path: "schedule", element: <TrainerSchedule /> },
      { path: "lessons", element: <TrainerLessons /> },
      { path: "lessons/:lessonId", element: <TrainerLessonDetail /> },
      { path: "classes", element: <TrainerClasses /> },
      { path: "classes/:classId", element: <TrainerClass /> },
      { path: "pairs/:pairId", element: <PairProfile base="/trainer" /> },
    ],
  },
  {
    path: "/quality", element: <PlatformLayout role="sum" />, children: [
      { index: true, element: <QualityHome /> },
      { path: "trainers", element: <QualityTrainers /> },
      { path: "trainers/:trainerId", element: <QualityTrainer /> },
      { path: "teachers/:teacherId", element: <QualityTeacher /> },
      { path: "onboarding", element: <QualityOnboarding /> },
      { path: "plans", element: <QualityPlans /> },
      { path: "supervision", element: <QualitySupervision /> },
      { path: "teaching", element: <QualityTeaching /> },
      { path: "feedback", element: <QualityFeedback /> },
      { path: "assistant", element: <QualityAssistant /> },
      { path: "lessons", element: <QualityLessons /> },
      { path: "lessons/:lessonId", element: <QualityLessonDetail /> },
    ],
  },
  {
    path: "/studio", element: <PlatformLayout role="curriculum" />, children: [
      { index: true, element: <StudioHome /> },
      { path: "new", element: <StudioNew /> },
      { path: "lessons/:lessonId", element: <LessonStudio /> },
      { path: "lessons/:lessonId/classic", element: <StudioLesson /> },
      { path: "assign", element: <ProgrammeCurriculum /> },
      { path: "frameworks", element: <StudioFrameworks /> },
      { path: "assessments", element: <StudioAssessments /> },
      { path: "alignment", element: <StudioAlignment /> },
      { path: "translations", element: <StudioTranslations /> },
      { path: "insights", element: <StudioInsights /> },
    ],
  },
  {
    path: "/programme", element: <PlatformLayout role="pm" />, children: [
      { index: true, element: <PMOverview /> },
      { path: "donors", element: <ProgrammeDonors /> },
      { path: "donors/:donorId", element: <ProgrammeDonor /> },
      { path: "projects", element: <ProgrammeProjects /> },
      { path: "projects/:projectId", element: <ProgrammeProject /> },
      { path: "schools", element: <ProgrammeSchools /> },
      { path: "schools/:schoolId", element: <SchoolProfile /> },
      { path: "people", element: <ProgrammePeople /> },
      { path: "people/teachers/:teacherId", element: <ProgrammeTeacher /> },
      { path: "people/students/:studentId", element: <ProgrammeStudent /> },
      { path: "delivery", element: <ProgrammeDelivery /> },
      { path: "attendance", element: <ProgrammeAttendanceOverview /> },
      { path: "assessments", element: <ProgrammeAssessments /> },
      { path: "follow-ups", element: <ProgrammeFollowUps /> },
      { path: "reports", element: <ProgrammeReportsHub /> },
      { path: "assign", element: <ProgrammeAssign /> },
      { path: "equipment", element: <ProgrammeEquipment /> },
      { path: "progress", element: <ProgrammeProgress /> },
      // Lessons are assigned by the Curriculum Manager now
      { path: "curriculum", element: <Navigate to="/programme/assign" replace /> },
      // Earlier addresses, kept so old links still work
      { path: "schedule", element: <Navigate to="/programme/delivery?tab=schedule" replace /> },
      { path: "implementation", element: <Navigate to="/programme/delivery" replace /> },
      { path: "training", element: <Navigate to="/programme/delivery?tab=training" replace /> },
      { path: "support", element: <Navigate to="/programme/delivery?tab=support" replace /> },
    ],
  },
];
