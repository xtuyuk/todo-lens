import * as vscode from "vscode";
import * as path from "path";
import { TodoItem, scanWorkspace } from "./todoScanner";

export class FileNode extends vscode.TreeItem {
  constructor(
    public readonly uri: vscode.Uri,
    public readonly items: TodoItem[]
  ) {
    super(path.basename(uri.fsPath), vscode.TreeItemCollapsibleState.Expanded);
    this.description = vscode.workspace.asRelativePath(path.dirname(uri.fsPath));
    this.tooltip = uri.fsPath;
    this.iconPath = vscode.ThemeIcon.File;
    this.resourceUri = uri;
  }
}

export class TodoNode extends vscode.TreeItem {
  constructor(public readonly item: TodoItem) {
    super(item.text, vscode.TreeItemCollapsibleState.None);
    this.description = item.assignee ? `@${item.assignee} · L${item.line + 1}` : `L${item.line + 1}`;
    this.tooltip = `${item.tag}: ${item.text}`;
    this.iconPath = tagIcon(item.tag);
    this.command = {
      command: "todoLens.openItem",
      title: "Open",
      arguments: [item],
    };
    this.contextValue = "todoItem";
  }
}

function tagIcon(tag: string): vscode.ThemeIcon {
  switch (tag) {
    case "FIXME": return new vscode.ThemeIcon("bug", new vscode.ThemeColor("list.errorForeground"));
    case "HACK":  return new vscode.ThemeIcon("warning", new vscode.ThemeColor("list.warningForeground"));
    case "NOTE":  return new vscode.ThemeIcon("info");
    default:      return new vscode.ThemeIcon("circle-outline");
  }
}

type TreeNode = FileNode | TodoNode;

export class TodoProvider implements vscode.TreeDataProvider<TreeNode> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeNode | undefined | null>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private items: TodoItem[] = [];
  private filterTag: string | undefined;

  async refresh(): Promise<void> {
    const config = vscode.workspace.getConfiguration("todoLens");
    const tags = config.get<string[]>("tags", ["TODO", "FIXME", "HACK", "NOTE", "XXX"]);
    this.items = await scanWorkspace(tags);
    this._onDidChangeTreeData.fire(null);
  }

  setFilter(tag: string | undefined): void {
    this.filterTag = tag;
    this._onDidChangeTreeData.fire(null);
  }

  get totalCount(): number {
    return this.items.length;
  }

  get filteredItems(): TodoItem[] {
    return this.filterTag
      ? this.items.filter((i) => i.tag === this.filterTag)
      : this.items;
  }

  getTreeItem(element: TreeNode): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeNode): TreeNode[] {
    if (element instanceof FileNode) {
      return element.items.map((i) => new TodoNode(i));
    }
    if (element) return [];

    const grouped = new Map<string, TodoItem[]>();
    for (const item of this.filteredItems) {
      const key = item.file.toString();
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(item);
    }

    return Array.from(grouped.entries()).map(
      ([, items]) => new FileNode(items[0].file, items)
    );
  }
}
