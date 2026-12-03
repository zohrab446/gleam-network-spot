export const WANDBOX_MAX_ATTEMPTS = 5;

const JAVA_COMPILERS = ["openjdk-jdk-21+35", "openjdk-jdk-22+36"] as const;

/** İlk üç deneme ana Java sürümünü, son iki deneme yedek sürümü kullanır. */
export function wandboxCompiler(language: "cpp" | "java", attempt: number): string {
  if (language === "cpp") return "gcc-head";
  return JAVA_COMPILERS[attempt < 3 ? 0 : 1];
}

export function isRetryableWandboxHttp(status: number): boolean {
  return status === 429 || status >= 500;
}

/** Wandbox'ın kodla ilgisi olmayan geçici çalışma ortamı hatalarını tanır. */
export function isTransientWandboxMessage(message: string): boolean {
  return /OCI runtime error|crun:|Resource temporarily unavailable|temporarily unavailable|timed out/i.test(message);
}

export function wandboxRetryDelayMs(attempt: number): number {
  return Math.min(400 * 2 ** attempt, 2000);
}
