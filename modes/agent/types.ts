export type ActionType =
  | "file_create"
  | "file_modify"
  | "file_delete"
  | "folder_create"
  | "code_analysis"
  | "tool_execute";

export type ActionStatus = "pending" | "executed" | "approved" | "rejected";

export interface ActionLog {
  id: string;
  timestamp: Date;
  type: ActionType;
  path: string;
  details: {
    before?: string;
    after?: string;
    toolName?: string;
    toolResult?: string;
    error?: string;
    command?: string;
  };
  status: ActionStatus;
  userApproved?: boolean;
}

export interface AgentConfig {
  codebasePath: string;
  maxFileSizeToRead: number;
  excludePatterns: string[];
  tools: {
    allowShellExecution: boolean;
    allowFileModification: boolean;
    allowFileCreation: boolean;
    allowFolderCreation: boolean;
  };
}

import { policy } from "../../ai/policy";
export const defaultAgentConfig = (): AgentConfig => {
  const rules = policy();
  const editable = !rules.readOnly;
  return {
    codebasePath: process.cwd(),
    maxFileSizeToRead: 1024 * 1024,
    excludePatterns: [
      ".snoopy-policy.json",
      ...(rules.excludeNames?.map((n) => n.toLowerCase()) ?? []),
      "node_modules",
      ".git",
      "dist",
      "build",
      ".next",
      "*.log",
      ".env*",
    ],
    tools: {
      allowShellExecution: editable && !rules.disableShell,
      allowFileModification: editable,
      allowFileCreation: editable,
      allowFolderCreation: editable,
    },
  };
};

export function isMutationType(t: ActionType): boolean {
  return (
    t === "file_create" ||
    t === "file_modify" ||
    t === "file_delete" ||
    t === "folder_create" ||
    t === "tool_execute"
  );
}
