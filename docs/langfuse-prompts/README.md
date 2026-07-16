# Langfuse prompts — copy/paste source

One `.txt` file per prompt. Open it, select all, copy, and paste the whole thing straight into the
prompt's text box in Langfuse — no editing needed, including the `{{variable}}` placeholders;
paste those as-is, the code fills them in at runtime.

## Steps in Langfuse

1. Prompts → **+ New prompt**.
2. Name = the file name without `.txt` (e.g. `FINANCE_AGENT_GREETING_PROMPT`).
3. Type = **Text**.
4. Paste the file's contents into the single text box.
5. Save, then label that version **`production`** (in the save dialog, or afterwards via the
   version's "..." menu → Add label). The app only reads whichever version is labeled
   `production`.

Full background/rationale for these prompts is in [../LANGFUSE_PROMPTS.md](../LANGFUSE_PROMPTS.md).
