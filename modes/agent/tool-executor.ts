import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { homedir } from "node:os";
import { spawnSync } from "node:child_process";
import type { AgentConfig, ActionLog } from "./types";
import { ActionTracker } from "./action-tracker";

const TEXT_EXT = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".mdx",
  ".css",
  ".html",
  ".yml",
  ".yaml",
  ".toml",
  ".txt",
]);

function isProbablyTextFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return TEXT_EXT.has(ext) || ext === "";
}

export class ToolExecutor {
  private overlay = new Map<string, string>();
  private deleted = new Set<string>();
  private readonly norm = (rel: string) =>
    path.posix.normalize(rel.split(path.sep).join("/")).replace(/^\.\//, "");

  constructor(
    private readonly tracker: ActionTracker,
    private readonly config: AgentConfig,
  ) {}

  private resolveSafe(rel: string): string {
    const abs = path.resolve(this.config.codebasePath, rel);
    const root = path.resolve(this.config.codebasePath);
    const relCheck = path.relative(root, abs);
    if (relCheck.startsWith("..") || path.isAbsolute(relCheck)) {
      throw new Error(`Path escapes workspace: ${rel}`);
    }
    if (path.isAbsolute(rel)) throw Error("Use repository-relative paths");
    this.assertNotExcluded(relCheck, "workspace");
    let current = root;
    for (const part of relCheck.split(path.sep).filter(Boolean)) {
      current = path.join(current, part);
      if (fs.lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink())
        throw Error("Symlink refused: " + rel);
    }
    return abs;
  }

  private excluded(relPath: string): boolean {
    const norm = this.norm(relPath);
    const segments = norm.toLowerCase().split("/");
    const base = segments[segments.length - 1] ?? "";

    for (const pat of this.config.excludePatterns) {
      if (pat === "*.log" && base.endsWith(".log")) return true;
      if (pat === ".env*" && segments.some((x) => x.startsWith(".env")))
        return true;
      if (pat.includes("*")) continue;
      if (segments.includes(pat) || norm === pat || norm.startsWith(`${pat}/`))
        return true;
    }
    return false;
  }

  private assertNotExcluded(rel: string, op: string): void {
    if (this.excluded(rel)) {
      throw new Error(`${op}: path is excluded by policy: ${rel}`);
    }
  }

  private diskText(rel: string) {
    const abs = this.resolveSafe(rel);
    const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
    if (!stat) return undefined;
    if (
      !stat.isFile() ||
      stat.nlink > 1 ||
      stat.size > this.config.maxFileSizeToRead
    )
      throw Error("Not a supported file or too large: " + rel);
    const data = fs.readFileSync(abs);
    if (data.includes(0) || !Buffer.from(data.toString()).equals(data))
      throw Error("Not UTF-8 text: " + rel);
    return data.toString();
  }
  getEffectiveText(rel: string): string | undefined {
    this.resolveSafe(rel);
    const key = this.norm(rel);
    if (this.deleted.has(key)) return undefined;
    return this.overlay.get(key) ?? this.diskText(rel);
  }

  readFile(rel: string): string {
    const text = this.getEffectiveText(rel);
    if (text === undefined) throw Error("File not found: " + rel);
    this.tracker.log({
      type: "code_analysis",
      path: this.norm(rel),
      details: { after: text, toolName: "read_file" },
      status: "executed",
    });
    return text;
  }

  createFile(rel: string, content: string): string {
    if (!this.config.tools.allowFileCreation)
      throw new Error("File creation disabled");
    this.assertNotExcluded(rel, "create_file");
    if (this.overlay.has(this.norm(rel))) throw Error("File already staged");
    const key = this.norm(rel);
    const abs = this.resolveSafe(rel);
    if (fs.existsSync(abs) && !this.deleted.has(key)) {
      throw new Error(`create_file: already exists: ${rel}`);
    }
    if (Buffer.byteLength(content) > this.config.maxFileSizeToRead)
      throw Error("Content too large");
    this.deleted.delete(key);
    this.overlay.set(key, content);
    this.tracker.log({
      type: "file_create",
      path: key,
      details: { after: content },
      status: "pending",
    });
    return `Staged new file: ${key}`;
  }

  modifyFile(rel: string, content: string): string {
    if (!this.config.tools.allowFileModification)
      throw new Error("File modification disabled");
    this.assertNotExcluded(rel, "modify_file");
    const before = this.getEffectiveText(rel);
    if (before === undefined)
      throw new Error(`modify_file: file not found: ${rel}`);
    const key = this.norm(rel);
    if (Buffer.byteLength(content) > this.config.maxFileSizeToRead)
      throw Error("Content too large");
    this.overlay.set(key, content);
    this.tracker.log({
      type: "file_modify",
      path: key,
      details: { before, after: content },
      status: "pending",
    });
    return `Staged update: ${key}`;
  }

  deleteFile(rel: string): string {
    if (!this.config.tools.allowFileModification)
      throw new Error("File deletion disabled");
    this.assertNotExcluded(rel, "delete_file");
    const before = this.getEffectiveText(rel);
    if (before === undefined)
      throw new Error(`delete_file: file not found: ${rel}`);
    const key = this.norm(rel);
    this.overlay.delete(key);
    this.deleted.add(key);
    this.tracker.log({
      type: "file_delete",
      path: key,
      details: { before },
      status: "pending",
    });
    return `Staged delete: ${key}`;
  }

  createFolder(rel: string): string {
    if (!this.config.tools.allowFolderCreation)
      throw new Error("Folder creation disabled");
    this.resolveSafe(rel);
    const key = this.norm(rel);
    this.tracker.log({
      type: "folder_create",
      path: key,
      details: { after: key },
      status: "pending",
    });
    return `Staged folder: ${key}`;
  }

  listFiles(rel: string, recursive: boolean): string {
    this.assertNotExcluded(rel, "list_files");
    const abs = this.resolveSafe(rel);
    if (!fs.existsSync(abs)) throw new Error(`list_files: not found: ${rel}`);

    const lines: string[] = [];
    const walk = (dir: string, prefix: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of entries) {
        const full = path.join(dir, ent.name);
        const relP = path.relative(this.config.codebasePath, full);
        if (ent.isSymbolicLink() || this.excluded(relP)) continue;
        if (ent.isDirectory()) {
          lines.push(`${prefix}${ent.name}/`);
          if (recursive) walk(full, `${prefix}${ent.name}/`);
        } else {
          lines.push(`${prefix}${ent.name}`);
        }
      }
    };

    if (fs.statSync(abs).isDirectory()) walk(abs, "");
    else lines.push(path.relative(this.config.codebasePath, abs));

    const out = lines.sort().join("\n");
    this.tracker.log({
      type: "code_analysis",
      path: this.norm(rel),
      details: { after: out, toolName: "list_files" },
      status: "executed",
    });
    return out || "(empty)";
  }

  searchFiles(
    rootRel: string,
    globPattern: string,
    contentQuery?: string,
  ): string {
    this.assertNotExcluded(rootRel, "search_files");
    const rootAbs = this.resolveSafe(rootRel);
    if (!fs.existsSync(rootAbs))
      throw new Error(`search_files: root not found: ${rootRel}`);

    const results: string[] = [];
    const regexFromGlob = (g: string): RegExp => {
      const escaped = g
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*\*/g, "§§")
        .replace(/\*/g, "[^/\\\\]*")
        .replace(/§§/g, ".*")
        .replace(/\?/g, ".");
      return new RegExp(`^${escaped}$`, "i");
    };
    const nameRe = regexFromGlob(globPattern.replace(/\\/g, "/"));

    const walk = (dir: string) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        const relP = path
          .relative(this.config.codebasePath, full)
          .split(path.sep)
          .join("/");
        if (ent.isSymbolicLink() || this.excluded(relP)) continue;
        if (ent.isDirectory()) walk(full);
        else if (nameRe.test(relP) || nameRe.test(ent.name)) {
          if (contentQuery) {
            if (!isProbablyTextFile(full)) continue;
            if (
              !ent.isFile() ||
              fs.statSync(full).size > this.config.maxFileSizeToRead
            )
              continue;
            const text = this.getEffectiveText(relP) ?? "";
            if (!text.includes(contentQuery)) continue;
          }
          results.push(relP);
        }
      }
    };

    if (fs.statSync(rootAbs).isDirectory()) walk(rootAbs);
    else {
      const relP = path
        .relative(this.config.codebasePath, rootAbs)
        .split(path.sep)
        .join("/");
      results.push(relP);
    }

    const out = [...new Set(results)].sort().join("\n");
    this.tracker.log({
      type: "code_analysis",
      path: this.norm(rootRel),
      details: { after: out || "(no matches)", toolName: "search_files" },
      status: "executed",
    });
    return out || "(no matches)";
  }

  analyzeCodebase(rootRel: string): string {
    const rootAbs = this.resolveSafe(rootRel);
    if (!fs.existsSync(rootAbs))
      throw new Error(`analyze_codebase: not found: ${rootRel}`);

    let files = 0;
    let dirs = 0;
    const walk = (dir: string) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        const relP = path.relative(this.config.codebasePath, full);
        if (ent.isSymbolicLink() || this.excluded(relP)) continue;
        if (ent.isDirectory()) {
          dirs++;
          walk(full);
        } else {
          files++;
        }
      }
    };
    if (fs.statSync(rootAbs).isDirectory()) walk(rootAbs);
    else files = 1;

    const summary = `Files: ${files} | Directories: ${dirs}`;
    this.tracker.log({
      type: "code_analysis",
      path: this.norm(rootRel),
      details: { after: summary, toolName: "analyze_codebase" },
      status: "executed",
    });
    return summary;
  }

  queueShell(command: string): string {
    if (!this.config.tools.allowShellExecution)
      throw new Error("Shell execution disabled");
    this.tracker.log({
      type: "tool_execute",
      path: "shell",
      details: { command, toolName: "execute_shell" },
      status: "pending",
    });
    return `Shell queued: ${command}`;
  }
  skillRoots(): string[] {
    const extra =
      process.env.SKILLS_DIRS?.split(/[;]/)
        .map((s) => s.trim())
        .filter(Boolean) ?? [];
    return [
      ...extra,
      path.join(homedir(), ".cursor/skills-cursor"),
      path.join(homedir(), ".claude/skills"),
    ];
  }

  listSkills(): string {
    const lines: string[] = [];
    for (const root of this.skillRoots()) {
      if (!fs.existsSync(root)) continue;
      const walk = (dir: string) => {
        for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, ent.name);
          if (ent.isDirectory()) walk(full);
          else if (ent.name === "SKILL.md") lines.push(full);
        }
      };
      walk(root);
    }
    const out = lines.sort().join("\n");
    this.tracker.log({
      type: "code_analysis",
      path: "skills",
      details: { after: out || "(none)", toolName: "list_skills" },
      status: "executed",
    });
    return out || "(none)";
  }

  readSkill(skillPath: string): string {
    const abs = path.isAbsolute(skillPath)
      ? path.normalize(skillPath)
      : path.normalize(path.resolve(this.config.codebasePath, skillPath));
    const allowed = this.skillRoots().some((root) => {
      if (!fs.existsSync(root)) return false;
      const r = fs.realpathSync(root);
      return (
        path.basename(abs) === "SKILL.md" &&
        fs.realpathSync(abs).startsWith(r + path.sep)
      );
    });
    if (!allowed) throw new Error("read_skill: outside skill roots");
    if (fs.statSync(abs).size > this.config.maxFileSizeToRead)
      throw Error("Skill too large");
    const text = fs.readFileSync(abs, "utf8");
    this.tracker.log({
      type: "code_analysis",
      path: abs,
      details: { after: text, toolName: "read_skill" },
      status: "executed",
    });
    return text;
  }

  applyApprovedFromTracker() {
    const errors: string[] = [],
      outcomes: string[] = [];
    const all = this.tracker.getActions();
    const approved = all.filter((a) => a.status === "approved");
    const files = new Map<string, ActionLog[]>();
    for (const a of approved)
      if (a.type.startsWith("file_")) {
        const key = this.norm(a.path);
        const group = files.get(key) ?? [];
        group.push(a);
        files.set(key, group);
      }
    const validate = (key: string, group: ActionLog[]) => {
      const original = group[0]!;
      if (this.diskText(key) !== original.details.before)
        throw Error("File changed since review: " + key);
    };
    const finish = (a: ActionLog) => {
      this.tracker.updateStatus(a.id, "executed", true);
      outcomes.push("Applied " + a.type + " " + a.path);
    };
    try {
      for (const [key, group] of files) validate(key, group);
      for (const a of approved.filter((x) => x.type === "folder_create")) {
        fs.mkdirSync(this.resolveSafe(a.path), { recursive: true });
        finish(a);
      }
      for (const [key, group] of files) {
        const final = group.at(-1)!;
        const target = this.resolveSafe(key);
        validate(key, group);
        if (final.type === "file_delete") fs.rmSync(target, { force: true });
        else {
          fs.mkdirSync(path.dirname(target), { recursive: true });
          const tmp = path.join(
            path.dirname(target),
            ".snoopy-" + randomUUID(),
          );
          try {
            const stat = fs.statSync(target, { throwIfNoEntry: false });
            fs.writeFileSync(tmp, final.details.after ?? "", {
              flag: "wx",
              mode: stat?.mode ?? 0o600,
            });
            validate(key, group);
            if (stat) fs.renameSync(tmp, target);
            else fs.linkSync(tmp, target);
          } finally {
            fs.rmSync(tmp, { force: true });
          }
        }
        group.forEach(finish);
      }
      for (const a of approved.filter((x) => x.type === "tool_execute")) {
        if (all.some((x) => x.status === "rejected" || x.status === "pending"))
          throw Error("Shell skipped because another action was not approved.");
        const r = spawnSync(a.details.command!, {
          shell: true,
          cwd: this.config.codebasePath,
          encoding: "utf8",
          timeout: 120000,
          maxBuffer: 1024 * 1024,
        });
        if (r.error || r.status !== 0) {
          const detail = (r.stderr || r.stdout || "")
            .slice(-1000)
            .replace(/[\x00-\x1f]/g, " ");
          throw Error(
            "Shell failed: " +
              (r.error?.message ?? r.signal ?? r.status) +
              " " +
              detail,
          );
        }
        finish(a);
      }
    } catch (error) {
      errors.push(String(error));
      for (const a of approved)
        if (a.status === "approved") {
          this.tracker.updateStatus(a.id, "rejected", false);
          outcomes.push("Failed or skipped " + a.type + " " + a.path);
        }
      errors.push(...outcomes);
    }
    return { errors, outcomes };
  }

  clearStaging(): void {
    this.overlay.clear();
    this.deleted.clear();
  }
}
