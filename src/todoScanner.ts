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

  const BINARY_EXT = new Set([
    "png","jpg","jpeg","gif","webp","svg","ico","bmp","tiff",
    "mp4","mp3","wav","mov","avi","mkv","webm",
    "zip","tar","gz","7z","rar",
    "pdf","exe","dll","so","dylib","wasm",
    "ttf","otf","woff","woff2",
    "psd","ai","sketch","fig",
  ]);

  const allFiles = await vscode.workspace.findFiles(include, exclude, 5000);
  const files = allFiles.filter((uri) => {
    const ext = uri.fsPath.split(".").pop()?.toLowerCase() ?? "";
    return !BINARY_EXT.has(ext);
  });
  const tagPattern = tags.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

  const results: TodoItem[] = [];

  await Promise.all(
    files.map(async (uri) => {
      try {
        const bytes = await vscode.workspace.fs.readFile(uri);
        const text = Buffer.from(bytes).toString("utf8");
        const lines = text.split("\n");

        for (let i = 0; i < lines.length; i++) {
          const regex = new RegExp(
            `(?://+|#+|/\\*+|<!--)\\s*(${tagPattern})(?:\\(([^)]+)\\))?:?\\s*(.+?)\\s*$`,
            "i"
          );
          const match = regex.exec(lines[i]);
          if (match) {
            results.push({
              tag: match[1].toUpperCase(),
              assignee: match[2],
              text: match[3].trim(),
              file: uri,
              line: i,
              col: lines[i].indexOf(match[1]),
            });
          }
        }
      } catch {
        // skip unreadable files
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
