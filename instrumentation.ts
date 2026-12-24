export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { reportEnvIssues } = await import("@/lib/env")
  reportEnvIssues()
}
