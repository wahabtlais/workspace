import type { RouteObject } from "react-router";
import Grading from "@/pages/learning/Grading";
import LearningAnalytics from "@/pages/learning/Analytics";
import LearningOverview from "@/pages/learning/Overview";
import { TeachLesson, TeachList } from "@/pages/learning/Teach";
import { Announcements, Certificates, Courses, Progress_ } from "@/pages/learning/LearningPages";

export const learningRoutes: RouteObject[] = [
  { path: "learning", element: <LearningOverview /> },
  { path: "learning/courses", element: <Courses /> },
  { path: "learning/progress", element: <Progress_ /> },
  { path: "learning/teach", element: <TeachList /> },
  { path: "learning/teach/:curId/:lessonKey", element: <TeachLesson /> },
  { path: "learning/analytics", element: <LearningAnalytics /> },
  { path: "learning/grading", element: <Grading /> },
  { path: "learning/certificates", element: <Certificates /> },
  { path: "learning/announcements", element: <Announcements /> },
];
