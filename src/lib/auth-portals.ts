export type AuthPortal = "student" | "instructor" | "hr";

export function portalDestination(portal: AuthPortal, roles: readonly string[]) {
  if (portal === "student") return "/dashboard";
  if (roles.includes("admin")) return portal === "instructor" ? "/egitim-yonetimi" : "/sirket";
  if (portal === "instructor" && roles.includes("egitmen")) return "/egitim-yonetimi";
  if (portal === "hr" && roles.includes("sirket")) return "/sirket";
  return null;
}