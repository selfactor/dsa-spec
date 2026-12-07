# Declarations

> Changes from Standard Agent Spec 0.2.0: JSON is the normative declaration format. Executable behavior is referenced separately. Declarations support namespaced extensions.

The canonical declaration is a JSON value in UTF-8. A package MUST provide its [manifest](/dsa/0.1.0/distribution/packaging) and definitions as data. A consumer MUST be able to read, validate, display, and approve a package without importing or executing package code. An authoring binding or data syntax MAY produce the JSON at build time. A YAML input MUST decode to the same JSON data model and MUST reject duplicate keys and non-JSON values. Bindings MUST preserve field names and values.

The runtime MUST validate against the applicable draft 2020-12 schema and enforce cross-definition references and runtime rules in this specification. It MUST reject unknown fields on declared objects outside extension maps. Maps and schemas explicitly described as open, such as provider-option values and tool argument schemas, follow their own key contracts. Packages MUST NOT depend on undeclared definitions or executable discovery.

## Entrypoints

Only behavior runs as package code. A tool, handler, hook or effect declares an [entrypoint](/dsa/0.1.0/schema/entrypoint.schema.json) with a language, a package-relative path and an exported symbol. The path MUST resolve inside the package after link resolution. Runtimes MUST reject unsupported entrypoint languages before any behavior executes. Runtime host interfaces and durable wire values are defined by the spec. A runtime can use any implementation language.

## Extensions

Each definition and the package manifest MAY declare [extensions](/dsa/0.1.0/schema/extensions.schema.json). Each top-level key is an owner namespace such as `selfactor`, `agentbuilder`, or a reverse-DNS name. Use lowercase namespace segments separated by dots. A runtime MUST ignore namespaces it does not own. Extension values MUST NOT affect validation, execution, results, or what reaches a model. A runtime MAY preserve them for display or tooling. A tool MAY use the deprecated `annotations` alias. A declaration that supplies both fields is a definition-time error.

## Schema index

| Definition | JSON Schema |
| --- | --- |
| Model | [model.schema.json](/dsa/0.1.0/schema/model.schema.json) |
| Prompt | [prompt.schema.json](/dsa/0.1.0/schema/prompt.schema.json) |
| Tool | [tool.schema.json](/dsa/0.1.0/schema/tool.schema.json) |
| Effect | [effect.schema.json](/dsa/0.1.0/schema/effect.schema.json) |
| Handler | [handler.schema.json](/dsa/0.1.0/schema/handler.schema.json) |
| Hook | [hook.schema.json](/dsa/0.1.0/schema/hook.schema.json) |
| Agent | [agent.schema.json](/dsa/0.1.0/schema/agent.schema.json) |
| Subagent | [subagent.schema.json](/dsa/0.1.0/schema/subagent.schema.json) |
| Settings | [settings.schema.json](/dsa/0.1.0/schema/settings.schema.json) |
| Package | [package.schema.json](/dsa/0.1.0/schema/package.schema.json) |

## Planned

Typed prompt output schemas, installer-rebindable model capability slots, trust labels, declarative triggers, host and scope binding, memory scoped to a binding, packaged examples with usage records, and an additional non-human second-side capability are outside v0.1.
