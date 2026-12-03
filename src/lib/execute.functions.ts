import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { verifyExecute } from "./turnstile-middleware";
import {
  isRetryableWandboxHttp,
  isTransientWandboxMessage,
  WANDBOX_MAX_ATTEMPTS,
  wandboxCompiler,
  wandboxRetryDelayMs,
} from "./execute-policy";

const WANDBOX_URL = "https://wandbox.org/api/compile.json";

const RUNTIMES: Record<"cpp" | "java", { file: string; options?: string }> = {
  cpp: { file: "main.cpp", options: "warning,gnu++2b" },
  java: { file: "Main.java" },
};

/** Java'da wandbox ana dosyayı prog.java olarak yazar; sınıf adı uyuşmazlığını launcher ile çözüyoruz. */
const JAVA_LAUNCHER = "public class prog { public static void main(String[] a) throws Exception { Main.main(a); } }";

export type RemoteRunResult = {
  stdout: string;
  stderr: string;
  compileError: string;
  ok: boolean;
};

type WandboxResponse = {
  status?: string;
  compiler_error?: string;
  compiler_output?: string;
  program_output?: string;
  program_error?: string;
};

/** C++ ve Java kodunu ücretsiz uzak derleyicide çalıştırır. */
export const executeRemote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, verifyExecute])
  .inputValidator((data) =>
    z
      .object({
        language: z.enum(["cpp", "java"]),
        files: z.array(z.object({ name: z.string().max(64), content: z.string().max(40_000) })).min(1).max(4),
        stdin: z.string().max(4_000).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<RemoteRunResult> => {
    const runtime = RUNTIMES[data.language];
    const mainFile = data.files.find((f) => f.name === runtime.file) ?? data.files[0]!;
    const extras = data.files.filter((f) => f !== mainFile);

    const makeBody = (compiler: string): Record<string, unknown> => {
      if (data.language === "java") {
        const codes = [{ file: runtime.file, code: mainFile.content }, ...extras.map((f) => ({ file: f.name, code: f.content }))];
        return {
          compiler,
          code: JAVA_LAUNCHER,
          codes,
          stdin: data.stdin ?? "",
          "compiler-option-raw": codes.map((c) => c.file).join("\n"),
          // Türkçe karakterler (ş, ğ, ı) stdin/stdout'ta bozulmasın.
          "runtime-option-raw": "-Dfile.encoding=UTF-8\n-Dstdout.encoding=UTF-8\n-Dstderr.encoding=UTF-8\n-Dstdin.encoding=UTF-8",
        };
      }
      return {
        compiler,
        code: mainFile.content,
        codes: extras.map((f) => ({ file: f.name, code: f.content })),
        stdin: data.stdin ?? "",
        options: runtime.options,
      };
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    try {
      let lastHttpStatus = 0;
      for (let attempt = 0; attempt < WANDBOX_MAX_ATTEMPTS; attempt++) {
        try {
          const res = await fetch(WANDBOX_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", "User-Agent": "CodeQuest/1.0" },
            signal: controller.signal,
            body: JSON.stringify(makeBody(wandboxCompiler(data.language, attempt))),
          });
          lastHttpStatus = res.status;
          if (!res.ok) {
            if (isRetryableWandboxHttp(res.status) && attempt < WANDBOX_MAX_ATTEMPTS - 1) {
              await new Promise((r) => setTimeout(r, wandboxRetryDelayMs(attempt)));
              continue;
            }
            break;
          }

          const json = (await res.json()) as WandboxResponse;
          const rawCompileError = json.compiler_error ?? "";
          const rawProgramError = json.program_error ?? "";
          const transient = isTransientWandboxMessage(`${rawCompileError}\n${rawProgramError}`);
          if (transient) {
            if (attempt < WANDBOX_MAX_ATTEMPTS - 1) {
              await new Promise((r) => setTimeout(r, wandboxRetryDelayMs(attempt)));
              continue;
            }
            return {
              stdout: "",
              stderr: "",
              compileError: "Derleyici geçici olarak kullanılamıyor. Birkaç saniye sonra tekrar dene.",
              ok: false,
            };
          }

          const compileError = normalizeJavaPaths(rawCompileError.trim() && json.status !== "0" ? rawCompileError : "");
          const exitOk = json.status === "0";
          return {
            stdout: json.program_output ?? "",
            stderr: normalizeJavaPaths(rawProgramError),
            compileError,
            ok: !compileError && exitOk,
          };
        } catch (err) {
          if (controller.signal.aborted || attempt === WANDBOX_MAX_ATTEMPTS - 1) throw err;
          await new Promise((r) => setTimeout(r, wandboxRetryDelayMs(attempt)));
        }
      }
      console.error("[wandbox] retries exhausted", { status: lastHttpStatus });
      return {
        stdout: "",
        stderr: "",
        compileError:
          lastHttpStatus === 429
            ? "Derleyici şu an yoğun. Birkaç saniye sonra tekrar dene."
            : "Uzak derleyiciye ulaşılamadı. Biraz sonra tekrar dene.",
        ok: false,
      };
    } catch (err) {
      console.error("[wandbox] error", err);
      return {
        stdout: "",
        stderr: "",
        compileError: "Derleme zaman aşımına uğradı veya derleyiciye ulaşılamadı.",
        ok: false,
      };
    } finally {
      clearTimeout(timer);
    }
  });

/** Derleyici mesajlarındaki geçici dosya yollarını temizler. */
function normalizeJavaPaths(text: string): string {
  return text.replace(/\/[^\s:]*\/(prog|Main)\.(java|cpp)/g, "$1.$2").replace(/\bprog\.java\b/g, "Main.java");
}
