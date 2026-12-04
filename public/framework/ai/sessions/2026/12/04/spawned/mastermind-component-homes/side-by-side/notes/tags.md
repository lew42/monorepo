# tags (old `ui/tags` + `ux/Tags`; no L42 twin)

**Verdict: keep old, and fix the chip.** L42 has no tag input. `L42Pill` is a static label: it has no remove mark (I passed `trail:"close"` and nothing rendered), and `L42Field` is a separate box, so the chips cannot sit inside the field.

- **Seen:** `tags-500-light-old.png`: chips with a × and an input in one bordered box, wrapping onto three lines. `tags-500-light-new.png`: plain chips with no ×, then a grey field below. The long tag name fits on one line on both sides at 500px.
- **Features:** old (`ux/Tags`) has add on Enter and remove on ×, through `onChange`. New has neither.
- **Carry over:** from `L42Pill`, the lower-case label and the lighter chip (old shouts in capitals); nothing else.
- **A11y:** the old × is a `<span>` with a pointer cursor (not focusable, no label): the one real gap, and it would be a `<button aria-label="remove">` in the merge. Neither side labels the input.
- **Users:** `ux/Tags` and `ui-tags-input` appear in 48 files, mostly indexes and docs; real callers are few. No L42 caller.
- **Caveat:** did not run add/remove interactively.
