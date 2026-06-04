import * as vscode from "vscode";
import { TodoItem } from "./todoScanner";

export class TodoCodeLensProvider implements vscode.CodeLensProvider {
  private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  private itemsByFile = new Map<string, TodoItem[]>();

  update(items: TodoItem[]): void {
    this.itemsByFile.clear();
    for (const item of items) {
      const key = item.file.toString();
      if (!this.itemsByFile.has(key)) this.itemsByFile.set(key, []);
      this.itemsByFile.get(key)!.push(item);
    }
    this._onDidChangeCodeLenses.fire();
  }

  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const items = this.itemsByFile.get(document.uri.toString());
    if (!items || items.length === 0) return [];

    return items.map((item) => {
      const range = new vscode.Range(item.line, item.col, item.line, item.col);
      return new vscode.CodeLens(range, {
        title: `$(${tagEmoji(item.tag)}) ${item.tag}${item.assignee ? ` @${item.assignee}` : ""}: ${item.text}`,
        command: "todoLens.openItem",
        arguments: [item],
      });
    });
  }
}

function tagEmoji(tag: string): string {
  switch (tag) {
    case "FIXME": return "bug";
    case "HACK":  return "warning";
    case "NOTE":  return "info";
    default:      return "circle-outline";
  }
}
