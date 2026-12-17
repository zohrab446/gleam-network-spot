import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/kurslar")({
  component: CoursesLayout,
});

function CoursesLayout() {
  return <Outlet />;
}
