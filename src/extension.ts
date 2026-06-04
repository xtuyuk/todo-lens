import * as vscode from "vscode";
import { TodoProvider, TodoNode } from "./todoProvider";
import { TodoCodeLensProvider } from "./todoCodeLens";
import { TodoItem } from "./todoScanner";

export function activate(context: vscode.ExtensionContext): void {
  const provider = new TodoProvider();
  const codeLens = new TodoCodeLensProvider();

  const treeView = vscode.window.createTreeView("todoLens.todoView", {
    treeDataProvider: provider,
    showCollapseAll: true,
  });

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 10);
  statusBar.command = "todoLens.refresh";
  statusBar.show();

  async function refresh(): Promise<void> {
    await provider.refresh();
    codeLens.update(provider.filteredItems);
    const count = provider.totalCount;
    statusBar.text = `$(checklist) ${count} TODO${count !== 1 ? "s" : ""}`;
    statusBar.tooltip = "Click to refresh Todo Lens";
  }

  context.subscriptions.push(
    treeView,
    statusBar,

    vscode.commands.registerCommand("todoLens.refresh", refresh),

    vscode.commands.registerCommand("todoLens.openItem", async (item: TodoItem) => {
      const doc = await vscode.workspace.openTextDocument(item.file);
      const editor = await vscode.window.showTextDocument(doc);
      const pos = new vscode.Position(item.line, item.col);
      editor.selection = new vscode.Selection(pos, pos);
      editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
    }),

    vscode.commands.registerCommand("todoLens.filterByTag", async () => {
      const config = vscode.workspace.getConfiguration("todoLens");
      const tags = config.get<string[]>("tags", ["TODO", "FIXME", "HACK", "NOTE", "XXX"]);
      const picked = await vscode.window.showQuickPick(tags, { placeHolder: "Filter by tag" });
      if (picked) {
        provider.setFilter(picked);
        codeLens.update(provider.filteredItems);
        treeView.title = `TODOs [${picked}]`;
      }
    }),

    vscode.commands.registerCommand("todoLens.clearFilter", () => {
      provider.setFilter(undefined);
      codeLens.update(provider.filteredItems);
      treeView.title = "TODOs";
    }),

    vscode.languages.registerCodeLensProvider({ scheme: "file" }, codeLens),

    vscode.workspace.onDidSaveTextDocument(() => refresh()),
    vscode.workspace.onDidCreateFiles(() => refresh()),
    vscode.workspace.onDidDeleteFiles(() => refresh()),
  );

  refresh();
}

export function deactivate(): void {}
