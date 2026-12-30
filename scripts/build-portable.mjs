import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";

/**
 * Assembles dist/phc-dss-portable — a folder that runs on a machine with no
 * Node installation and no internet, by bundling a private copy of the Node
 * runtime alongside a standalone Next.js build.
 *
 * Run `npm run build` first; this script consumes .next/ rather than building.
 */

const ROOT = resolve(import.meta.dirname, "..");
const OUT = join(ROOT, "dist", "phc-dss-portable");
const STANDALONE = join(ROOT, ".next", "standalone");

function fail(message) {
  console.error(`\n  ERROR: ${message}\n`);
  process.exit(1);
}

if (!existsSync(join(STANDALONE, "server.js"))) {
  fail("No standalone build found. Run `npm run build` first.");
}

// A Turbopack build emits a standalone folder that looks complete but is
// missing the compiled Next.js server runtime. It only appears to work when
// launched from inside the project, where the real node_modules one level up
// silently fills the gaps, and then fails with MODULE_NOT_FOUND on any other
// machine. Webpack's tracing is the only one we trust for a portable bundle.
if (!existsSync(join(STANDALONE, "node_modules", "next", "package.json"))) {
  fail(
    "The standalone build is missing node_modules/next, so it would fail on any\n" +
      "       machine that does not have Node installed.\n" +
      "       Build with webpack instead:  npm run build",
  );
}

if (basename(process.execPath).toLowerCase() !== "node.exe") {
  fail(
    `This script must run under Node (found "${process.execPath}").\n` +
      `       Run it with: npm run build:portable`,
  );
}

// Start from a clean slate so a previous bundle can never leave stale files behind.
rmSync(join(ROOT, "dist"), { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// 1. The standalone server plus its traced, runtime-only node_modules.
cpSync(STANDALONE, OUT, { recursive: true });

// 2. Client assets and public files, which standalone leaves behind.
const staticSrc = join(ROOT, ".next", "static");
if (existsSync(staticSrc)) {
  cpSync(staticSrc, join(OUT, ".next", "static"), { recursive: true });
}
if (existsSync(join(ROOT, "public"))) {
  cpSync(join(ROOT, "public"), join(OUT, "public"), { recursive: true });
}

// 3. A private copy of the Node runtime, so nothing needs to be installed.
const runtimeDir = join(OUT, "runtime");
mkdirSync(runtimeDir, { recursive: true });
cpSync(process.execPath, join(runtimeDir, "node.exe"));

// 4. Patient records live here, inside the folder, so they travel with it.
//    Wipe it first: output-file tracing can pull the local database into
//    standalone, and a bundle must never ship the build machine's records.
rmSync(join(OUT, ".data"), { recursive: true, force: true });
mkdirSync(join(OUT, ".data"), { recursive: true });

// 5. Refuse to ship a bundle that still contains a database file.
const leaked = listFiles(OUT).filter((f) => f.name.endsWith(".sqlite"));
if (leaked.length > 0) {
  console.error(
    `\n  ABORTED: the bundle would ship ${leaked.length} database file(s): ` +
      `${leaked.map((f) => f.path).join(", ")}\n` +
      `  Patient records must never be copied into a distributable folder.\n`,
  );
  process.exit(1);
}

const nodeVersion = process.versions.node;

writeFileSync(
  join(OUT, "START.bat"),
  `@echo off
setlocal
title PHC DSS
cd /d "%~dp0"

rem ---------------------------------------------------------------- start checks
if not exist "runtime\\node.exe" goto incomplete
if not exist ".next\\static" goto incomplete
if not exist "server.js" goto incomplete

if not exist ".data" mkdir ".data" 2>nul

rem ------------------------------------------------------------------- run it
set PORT=3000
if not "%PHC_DSS_PORT%"=="" set PORT=%PHC_DSS_PORT%

echo.
echo   PHC DSS - Primary Healthcare Decision Support System
echo   -----------------------------------------------------------
echo   Address:    http://localhost:%PORT%
echo   Records:    %CD%\\.data\\phc-dss.sqlite
echo   Stop with:  Ctrl+C
echo.
echo   Patient records are stored in the .data folder inside this one.
echo   To move them to another computer, stop the app first and then copy
echo   the entire folder.
echo.

rem Open the browser once the server has had a moment to come up.
start "" /b cmd /c "ping -n 4 127.0.0.1 >nul ^& start "" "http://localhost:%PORT%"""

"runtime\\node.exe" "server.js"
set EXITCODE=%ERRORLEVEL%

if not "%EXITCODE%"=="0" (
  echo.
  echo   The server stopped unexpectedly ^(exit code %EXITCODE%^).
  if "%EXITCODE%"=="1" (
    echo   Port %PORT% is probably already in use. To pick another port:
    echo     set PHC_DSS_PORT=3001
    echo     START.bat
  ) else (
    echo   If .data is not writable, copy this whole folder to your Desktop.
  )
  echo.
  pause
)
exit /b %EXITCODE%

:incomplete
echo.
echo   This folder is incomplete - runtime\\node.exe or the built app is missing.
echo   Copy the entire phc-dss-portable folder across; do not pick single files.
echo.
pause
exit /b 1
`,
  "utf8",
);

writeFileSync(
  join(OUT, "HOW-TO-RUN.txt"),
  `PHC DSS - Primary Healthcare Decision Support System
====================================================

HOW TO START
------------
1. Copy this whole folder to the computer.
2. Double-click START.bat
3. Your browser opens automatically at http://localhost:3000

There is nothing to install. No Node.js, no database server, no internet
connection. The Node runtime and the application are already inside this
folder.

Sign in with any demo account, password: demo-pass
    admin@phc.local
    dr.ekpenyong@phc.local

TO STOP
-------
Click the console window and press Ctrl+C. Stopping cleanly is what folds
recent changes into the database file, so always stop before copying.

TO MOVE THIS TO ANOTHER COMPUTER
--------------------------------
Stop the app, copy the whole folder, paste it there, and double-click
START.bat again. The patient records in .data travel with the folder.

Do not run two copies against the same .data folder at the same time.

Built with Node ${nodeVersion}.
`,
  "utf8",
);

let total = 0;
let files = 0;
for (const entry of listFiles(OUT)) {
  total += entry.bytes;
  files += 1;
}
console.log(
  `\n  Portable bundle ready: ${OUT}\n` +
    `  ${files.toLocaleString()} files, ${(total / 1024 / 1024).toFixed(1)} MB\n` +
    `  Copy that folder to any Windows x64 machine - nothing to install.\n`,
);

function listFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...listFiles(full));
    else out.push({ bytes: st.size, name, path: join(dir, name) });
  }
  return out;
}
