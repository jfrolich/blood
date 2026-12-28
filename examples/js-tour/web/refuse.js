// Builds each file of `../broken` on its own and keeps what the compiler says about it. Then runs the
// example that is a program, and keeps what it prints.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const from = "../broken/app";
const work = "target/broken";
rmSync(`${work}/app`, { recursive: true, force: true });
for (const name of ["js", "react"]) cpSync(`../../../pkg/${name}`, `${work}/pkg/${name}`, { recursive: true });
writeFileSync(`${work}/workspace.blood`, 'Workspace { members: ["pkg/js", "pkg/react", "app"] }\n');
let all = "";
for (const file of readdirSync(from)) {
  const name = file.replace(".blood", "");
  rmSync(`${work}/app/app`, { recursive: true, force: true });
  mkdirSync(`${work}/app/app`, { recursive: true });
  cpSync("../broken/package.blood", `${work}/app/package.blood`);
  cpSync(`${from}/${file}`, `${work}/app/app/${file}`);
  const run = spawnSync(process.env.BLOOD ?? "blood", ["build", `app.${name}`, "--emit", "js", "-o", "out"], { cwd: work, encoding: "utf8" });
  if (run.error) throw run.error;
  if (run.status === 0) throw new Error(`${file} builds, but it should be refused`);
  all += `== ${name}\n${(run.stdout + run.stderr).replaceAll("app/app/", "")}`;
}
writeFileSync("target/refused.txt", all);

const input = "a page, a server or a command\n";
const ran = spawnSync("node", ["run.js"], { input, encoding: "utf8" });
if (ran.status !== 0) throw new Error(ran.stderr);
writeFileSync("target/ran.txt", `$ echo "${input.trim()}" | node run.js\n${ran.stdout}`);
