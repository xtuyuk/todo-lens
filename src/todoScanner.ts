import * as vscode from "vscode";
import * as path from "path";

export interface TodoItem {
  tag: string;
  text: string;
  file: vscode.Uri;
  line: number;
  col: number;
  assignee?: string;
}

export async function scanWorkspace(tags: string[]): Promise<TodoItem[]> {
  const config = vscode.workspace.getConfiguration("todoLens");
  const include = config.get<string>("include", "**/*");
  const exclude = config.get<string>(
    "exclude",
    "{**/node_modules/**,**/dist/**,**/out/**,.git/**}"
  );

  const files = await vscode.workspace.findFiles(include, exclude, 5000);
  const tagPattern = tags.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const regex = new RegExp(
    `(?://|#|<!--)\\s*(${tagPattern})(?:\\(([^)]+)\\))?:?\\s*(.+?)(?:\\s*-->)?$`,
    "gim"
  );

  const results: TodoItem[] = [];

  await Promise.all(
    files.map(async (uri) => {
      try {
        const bytes = await vscode.workspace.fs.readFile(uri);
        const text = Buffer.from(bytes).toString("utf8");
        const lines = text.split("\n");

        for (let i = 0; i < lines.length; i++) {
          regex.lastIndex = 0;
          const match = regex.exec(lines[i]);
          if (match) {
            results.push({
              tag: match[1].toUpperCase(),
              assignee: match[2],
              text: match[3].trim(),
              file: uri,
              line: i,
              col: match.index,
            });
          }
        }
      } catch {
        // skip unreadable files (binary, permission denied, etc.)
      }
    })
  );

  results.sort((a, b) => {
    const fa = path.basename(a.file.fsPath);
    const fb = path.basename(b.file.fsPath);
    return fa.localeCompare(fb) || a.line - b.line;
  });

  return results;
}
