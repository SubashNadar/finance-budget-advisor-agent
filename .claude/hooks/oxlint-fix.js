// PostToolUse hook (Write|Edit): runs oxlint --fix on frontend JS/JSX files that were
// just written or edited, so lint issues surface immediately instead of at `npm run lint` time.
const { execSync } = require("child_process");

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  let payload;
  try {
    payload = JSON.parse(input);
  } catch {
    return; // no valid JSON on stdin, nothing to do
  }

  const filePath = payload?.tool_input?.file_path || "";
  if (!/frontend[\\/]src[\\/].*\.jsx?$/i.test(filePath)) {
    return; // not a frontend source file, skip
  }

  try {
    execSync(`npx oxlint --fix "${filePath}"`, { cwd: "frontend", stdio: "inherit" });
  } catch {
    // oxlint exits non-zero when it finds unfixable issues; that's fine, don't block the hook.
  }
});
