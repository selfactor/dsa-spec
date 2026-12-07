# Language bindings

TypeScript, Rust, and Go are authoring languages. JSON is the canonical declaration. The bindings below are illustrative signatures for authoring tools. The specification does not publish SDKs.

| Definition | TypeScript | Rust | Go |
| --- | --- | --- | --- |
| Model | `defineModel` | `define_model` | `DefineModel` |
| Prompt | `definePrompt` | `define_prompt` | `DefinePrompt` |
| Tool | `defineTool` | `define_tool` | `DefineTool` |
| Agent | `defineAgent` | `define_agent` | `DefineAgent` |
| Effect | `defineEffect` | `define_effect` | `DefineEffect` |
| Handler | `defineHandler` | `define_handler` | `DefineHandler` |
| Hook | `defineHook` | `define_hook` | `DefineHook` |
| Subagent | `defineSubagent` | `define_subagent` | `DefineSubagent` |
| Package | `definePackage` | `define_package` | `DefinePackage` |
| Settings | `defineSettings` | `define_settings` | `DefineSettings` |

Each TypeScript helper takes a JSON-compatible object and returns a validated object of the same definition type or throws a validation error. Each Rust helper takes `serde_json::Value` and returns `Result<serde_json::Value, DefinitionError>`. Each Go helper takes `json.RawMessage` and returns `(json.RawMessage, error)`. A typed facade may use stronger local types if it produces the same values. The binding validates the corresponding [declaration schema](/dsa/0.1.0/specification/declarations#schema-index). Declaring behavior embeds an entrypoint reference only. The language selected in the site header changes sample presentation, including the defaults for file viewers.

## Behavior entrypoints

The counting example exposes the same behavior in all three languages. Select the file that matches the package's declared entrypoint. [Open the counting tool](agents/tools/count.ts).

<div data-file-viewer>

```typescript
// agents/tools/count.ts
export function countItems(items: readonly string[]): number {
  return items.length;
}
```

```rust
// agents/tools/count.rs
pub fn count_items(items: &[String]) -> usize {
    items.len()
}
```

```go
// agents/tools/count.go
package tools

func CountItems(items []string) int {
	return len(items)
}
```

</div>
