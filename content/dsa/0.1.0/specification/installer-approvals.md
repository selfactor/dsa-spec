# Installer approvals

> Changes from Standard Agent Spec 0.2.0: The runtime gates classified effects against installer policy before execution.

## Effect classes

Every callable tool MUST declare an `effect`. A prompt or agent exposed as a tool MUST also declare one. A handler or effect that crosses the outbound boundary MUST declare one. The absence of a required class is a definition-time error. Classify the entire operation, including work it delegates. An operation with several effects MUST declare its highest class in the order read, write, external, spend.

| Class | Meaning |
| --- | --- |
| `read` | Does not change state outside the thread or transmit data to another party. |
| `write` | Changes local or installer-owned state outside the thread. |
| `external` | Sends, posts, or calls an external party. |
| `spend` | Commits money or a separately metered resource. |

## Policy lookup

The runtime MUST consult the installer-owned policy before invoking any non-read callable, including calls from code, queue entries, nested calls, and retries. A callable scheduled for later execution MUST be gated when it runs. The package MUST NOT ship, edit, or override the policy. An exact rule scoped to package, agent, and callable takes priority over an effect-class rule. A missing rule MUST deny the callable. A runtime MUST gate the outbound operation itself even if a parent operation was approved.

Behavior entrypoints MUST use runtime-mediated operations when crossing the outbound boundary. The host MUST prevent a package from evading an approval through an equivalent direct call. A hook that needs an outbound operation MUST invoke a declared callable through the same gate.

An `allow` decision permits the invocation. An `ask` decision MUST suspend the invocation through [Decisions](/dsa/0.1.0/specification/threads/decisions) until the installer or their delegate approves or denies that invocation. An approval MUST bind the invocation identity and inputs. Replayed or changed invocations need their own authorization. A `deny` decision MUST return a tool error visible to the model when model-invoked, or the equivalent failure to the calling handler or effect. The callable MUST NOT run on denial.

A runtime MUST provide dry-run mode. A non-read invocation in dry-run mode MUST return `would` without executing its body, performing an external operation, or requesting approval.

The runtime MUST record each gate outcome with the actor, agent, package identity and version, callable, effect class, and decision. The audit record MUST identify a suspended invocation and its later resolution. Dry-run decisions MUST also be recorded.

[Human-in-the-loop composition](/dsa/0.1.0/specification/agents#7-human-in-the-loop-composition) remains an authoring pattern. The installer’s policy controls approval independently of the package’s thread and agents.
