import fs from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

// A project can narrow local capabilities. It cannot specify commands or providers.
const schema = z
  .object({
    disableShell: z.boolean().optional(),
    readOnly: z.boolean().optional(),
    excludeNames: z.array(z.string().regex(/^[^*/\\]+$/)).optional(),
    maxSteps: z.number().int().positive().optional(),
    maxTokens: z.number().int().positive().optional(),
  })
  .strict();
export function policy(root = process.cwd()) {
  const file = resolve(root, ".snoopy-policy.json");
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return {};
  if (!stat.isFile() || stat.size > 16384)
    throw Error("Invalid Snoopy policy file");
  return schema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}
