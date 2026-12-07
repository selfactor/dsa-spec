# Packaging

> Changes from Standard Agent Spec 0.2.0: The DSA package manifest is JSON. A runtime MUST validate it before it loads any executable entrypoint.

A packed Domain Specific Agent is a shareable package. A runtime MUST be able to discover, validate, display, and approve a package using only its data. The [package schema](/dsa/0.1.0/schema/package.schema.json) defines the manifest. The [declaration rules](/dsa/0.1.0/specification/declarations), [installer approvals](/dsa/0.1.0/specification/installer-approvals), and [installer settings](/dsa/0.1.0/specification/settings) apply to packed agents.

## Portability requirements

The archive MUST contain a UTF-8 `dsa.json` at its package root, any declared behavior entrypoints, and assets referenced from within the package. Package formats MAY wrap the archive in an ecosystem-specific distribution format. A runtime MUST validate definitions and resolve declared dependencies before enabling the agent. A package MUST NOT require private runtime RPCs, storage schemas, bindings, undocumented events, or a product-side substitute for runtime behavior. Optional runtime extensions MUST preserve a conforming baseline.

## Entry Point Exports

The manifest’s `exports` object maps public export names to locally declared agent names. Code entrypoints are distinct and each is declared by its tool, effect, handler, or hook. The runtime MUST NOT execute package code during discovery. The host MAY load executable entrypoints lazily after validation and any applicable approval.

```typescript
const declaration = definePackage({
  "name": "@example/catalog",
  "version": "0.3.1",
  "specVersion": "0.1.0",
  "models": [
    {
      "name": "catalog_model",
      "provider": "example-provider",
      "model": "catalog-small"
    }
  ],
  "prompts": [
    {
      "name": "catalog_summary",
      "model": "catalog_model",
      "toolDescription": "Summarize the catalog",
      "prompt": "Summarize the supplied catalog."
    }
  ],
  "agents": [
    {
      "name": "catalog_assistant",
      "sideA": {
        "prompt": "catalog_summary"
      },
      "sideB": {
        "human": true
      }
    }
  ],
  "exports": {
    "catalog_assistant": "catalog_assistant"
  }
});
```

```rust
let declaration = define_package(serde_json::json!({
  "name": "@example/catalog",
  "version": "0.3.1",
  "specVersion": "0.1.0",
  "models": [
    {
      "name": "catalog_model",
      "provider": "example-provider",
      "model": "catalog-small"
    }
  ],
  "prompts": [
    {
      "name": "catalog_summary",
      "model": "catalog_model",
      "toolDescription": "Summarize the catalog",
      "prompt": "Summarize the supplied catalog."
    }
  ],
  "agents": [
    {
      "name": "catalog_assistant",
      "sideA": {
        "prompt": "catalog_summary"
      },
      "sideB": {
        "human": true
      }
    }
  ],
  "exports": {
    "catalog_assistant": "catalog_assistant"
  }
}))?;
```

```go
declaration, err := dsa.DefinePackage(json.RawMessage(`{
  "name": "@example/catalog",
  "version": "0.3.1",
  "specVersion": "0.1.0",
  "models": [
    {
      "name": "catalog_model",
      "provider": "example-provider",
      "model": "catalog-small"
    }
  ],
  "prompts": [
    {
      "name": "catalog_summary",
      "model": "catalog_model",
      "toolDescription": "Summarize the catalog",
      "prompt": "Summarize the supplied catalog."
    }
  ],
  "agents": [
    {
      "name": "catalog_assistant",
      "sideA": {
        "prompt": "catalog_summary"
      },
      "sideB": {
        "human": true
      }
    }
  ],
  "exports": {
    "catalog_assistant": "catalog_assistant"
  }
}`))
if err != nil {
    return err
}
```

```json schema=package
{
  "name": "@example/catalog",
  "version": "0.3.1",
  "specVersion": "0.1.0",
  "models": [
    {
      "name": "catalog_model",
      "provider": "example-provider",
      "model": "catalog-small"
    }
  ],
  "prompts": [
    {
      "name": "catalog_summary",
      "model": "catalog_model",
      "toolDescription": "Summarize the catalog",
      "prompt": "Summarize the supplied catalog."
    }
  ],
  "agents": [
    {
      "name": "catalog_assistant",
      "sideA": {
        "prompt": "catalog_summary"
      },
      "sideB": {
        "human": true
      }
    }
  ],
  "exports": {
    "catalog_assistant": "catalog_assistant"
  }
}
```

## Namespace Isolation

Definitions have unique names within their kind and package. Tools, prompts, and exposed agents share a callable namespace. A reference without a package qualifier resolves in the current package. Exported agents may be referenced through a declared dependency.

### Visibility Rules

Only names listed in `exports` are public entry agents. A runtime MUST reject references from one package to another package’s private definitions.

### Qualified Names

A qualified name joins the package identifier and public agent export with a slash, for example `@example/catalog/catalog_assistant`. Dependency resolution MUST bind each qualified reference to the installed package version selected for that dependency.

### Package Signature

A distribution MAY attach a verifiable signature to the complete package. The runtime MAY apply installer-specific trust rules. A signature does not supply installer approvals.

## Discovery

The manifest version is the package’s semantic version. `specVersion` identifies the specification release used to validate the package. An installer MUST reject an unsupported specification version before invoking behavior.

## Naming Conventions

The name of a public entry agent SHOULD use a stable, human-readable identifier.

## Packed Thread Endpoints

The [thread endpoint contract](/dsa/0.1.0/specification/threads/endpoints) applies to exported agents. Runtime discovery and invocation MUST enforce namespace isolation and installer policy.
