# CleanX handoffs

[Lifecycle and status definitions](../AGENTS.md#handoff-lifecycle) · [CI checks](../AGENTS.md#continuous-integration)

Status describes the linked scope on `main`. Confirm deployment or store availability separately.

| Topic                                             | Status      | Where to resume                                                                                                                |
| ------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| [Controls](../README.md#controls)                 | Implemented | Trace a setting from [defaults](../src/shared/settings.ts) to the popup and content script. Check restoration after disabling. |
| [X page compatibility](../docs/selector-notes.md) | Implemented | Compare affected selectors against the local browser fixtures and record live checks separately.                               |
| [Store review](../docs/validation.md)             | Partial     | Local checks are documented. Complete the outstanding signed-in X and publisher checks before a submission.                    |
