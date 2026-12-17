export type Requirement = { technology: string; required: number; proven: number | null; confidence: "Düşük" | "Orta" | "Yüksek"; source: string };
export type Job = { id: string; company: string; title: string; location: string; type: string; description: string; requirements: Requirement[] };

export function requirementCoverage(requirements: Requirement[]) {
  const total = requirements.reduce((sum, requirement) => sum + requirement.required, 0);
  const supported = requirements.reduce((sum, requirement) => sum + Math.min(requirement.required, Math.max(0, requirement.proven ?? 0)), 0);
  return total > 0 ? Math.round((supported / total) * 100) : null;
}

export function canAccessCompany(roles: readonly string[]) {
  return roles.includes("sirket") || roles.includes("admin");
}

export function shareableFields(consent: Record<string, boolean>, evidence: Record<string, string>) {
  return Object.fromEntries(Object.entries(evidence).filter(([key]) => consent[key] === true));
}
