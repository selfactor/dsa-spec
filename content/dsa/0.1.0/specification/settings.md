# Installer settings

## Canonical declaration

The [settings schema](/dsa/0.1.0/schema/settings.schema.json) defines the JSON form. The [declaration rules](/dsa/0.1.0/specification/declarations) apply before execution.

```typescript
const declaration = defineSettings({
  "fields": {
    "max_items": {
      "type": "integer",
      "label": "Maximum items",
      "default": 20,
      "constraints": {
        "minimum": 1,
        "maximum": 100
      }
    }
  },
  "slots": {
    "guidance": {
      "type": "file",
      "label": "Catalog guidance"
    }
  }
});
```

```rust
let declaration = define_settings(serde_json::json!({
  "fields": {
    "max_items": {
      "type": "integer",
      "label": "Maximum items",
      "default": 20,
      "constraints": {
        "minimum": 1,
        "maximum": 100
      }
    }
  },
  "slots": {
    "guidance": {
      "type": "file",
      "label": "Catalog guidance"
    }
  }
}))?;
```

```go
declaration, err := dsa.DefineSettings(json.RawMessage(`{
  "fields": {
    "max_items": {
      "type": "integer",
      "label": "Maximum items",
      "default": 20,
      "constraints": {
        "minimum": 1,
        "maximum": 100
      }
    }
  },
  "slots": {
    "guidance": {
      "type": "file",
      "label": "Catalog guidance"
    }
  }
}`))
if err != nil {
    return err
}
```

```json schema=settings
{
  "fields": {
    "max_items": {
      "type": "integer",
      "label": "Maximum items",
      "default": 20,
      "constraints": {
        "minimum": 1,
        "maximum": 100
      }
    }
  },
  "slots": {
    "guidance": {
      "type": "file",
      "label": "Catalog guidance"
    }
  }
}
```


> Changes from Standard Agent Spec 0.2.0: Packages declare a settings surface and installers provide values in ordered layers.

A package MAY declare [settings](/dsa/0.1.0/schema/settings.schema.json) on its [manifest](/dsa/0.1.0/distribution/packaging). Each field has a key, type and label. A field MAY also have a default, a required flag and constraints expressed as draft 2020-12 JSON Schema. Both the field type and constraints apply. The runtime MUST reject a default that fails validation. A named slot has a key, label, and type. A text slot takes guidance or rules as plain text. A file slot resolves a file supplied by the installer. An installed value or slot MUST NOT add a tool, change an entrypoint, or grant callable approval.

## Resolving values

The runtime starts with declared defaults and applies installer-provided layers in declared order. For a repeated key, the last supplied value replaces the earlier value as a whole. At installation and at load time, the runtime MUST reject unknown field and slot keys in every layer and values that violate the corresponding declaration. The resolution MUST fail when a required value has no default or installer value. File slots MUST resolve within the installer-provided file scope.

Settings hold installer-owned configuration. [Variables](/dsa/0.1.0/specification/tools#3-variable-declarations) supply named runtime inputs, including credentials. Secrets MUST use variables with `type: "secret"`. A key MUST NOT be declared as both a setting and a variable within the same package. Settings and slot values MUST NOT be interpreted as variable declarations.

## Compatibility

Removing, renaming, or retyping a field or slot, narrowing its accepted values, or adding a required setting or slot without a default MUST increment the package major version. Adding an optional field or slot with a default MUST increment the minor version unless the release also requires a major change.

An upgrade MUST retain the installer’s layers. Before applying a non-major upgrade, the runtime MUST refuse it if the new schema rejects the installer’s existing values or slots. Before applying a major upgrade that changes the settings surface, the runtime MUST ask the installer for approval. If the installer needs to migrate values, the runtime MUST validate the replacement layers before activating the upgrade. A refused upgrade keeps the currently installed package and its layers.
