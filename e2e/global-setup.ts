import { spawn } from "node:child_process";

export default async function globalSetup() {
  const functions = spawn(
    "yarn",
    ["supabase", "functions", "serve", "--env-file", "supabase/functions/e2e.env"],
    { stdio: ["ignore", "pipe", "pipe"], detached: true },
  );

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("supabase functions serve did not start in time"));
    }, 120_000);
    const onOutput = (chunk: Buffer) => {
      if (chunk.toString().includes("Serving functions")) {
        clearTimeout(timer);
        resolve();
      }
    };
    functions.stdout.on("data", onOutput);
    functions.stderr.on("data", onOutput);
    functions.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`supabase functions serve exited with code ${String(code)}`));
    });
  });

  return () => {
    if (functions.pid !== undefined) process.kill(-functions.pid);
  };
}
