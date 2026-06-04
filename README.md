# Todo Lens

Track **TODO**, **FIXME**, **HACK**, **NOTE**, and **XXX** comments across your entire workspace — all in one place.

## Features

- **Sidebar panel** — see every TODO comment grouped by file, click to jump directly to the line
- **Status bar** — total count visible at a glance, click to refresh
- **CodeLens** — inline annotations above each comment in the editor
- **Tag filter** — filter the panel by tag type (TODO, FIXME, etc.)
- **Assignee support** — parse `TODO(username): ...` syntax and display the assignee
- **Auto-refresh** — updates on file save, create, and delete

## Usage

1. Install the extension
2. Open any workspace — the **Todo Lens** panel appears in the activity bar
3. Click any item to jump to its location in the editor
4. Use the filter icon to narrow by tag type
5. The status bar shows the total count

## Configuration

| Setting | Default | Description |
|---|---|---|
| `todoLens.tags` | `["TODO","FIXME","HACK","NOTE","XXX"]` | Tags to track |
| `todoLens.include` | `"**/*"` | Files to include (glob) |
| `todoLens.exclude` | `"{**/node_modules/**,...}"` | Files to exclude (glob) |
| `todoLens.enableCodeLens` | `true` | Show CodeLens annotations |

## Comment syntax

```js
// TODO: implement this
// FIXME(alice): this crashes on null input
// HACK: workaround for upstream bug
// NOTE: this is intentional
/* TODO: works in block comments too */
# TODO: works in Python/shell too
```

## License

MIT
