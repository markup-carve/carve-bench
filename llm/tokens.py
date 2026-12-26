"""Average tokens per table and format, for the tables with merged cells. Run tables.mjs first."""
import json
from pathlib import Path

import tiktoken
from tokenizers import Tokenizer

HERE = Path(__file__).parent
FORMATS = ("html", "html-min", "markdown", "ltem", "carve")
MODELS = {
    "Qwen3": "Qwen/Qwen3-8B",
    "Llama 3.2": "unsloth/Llama-3.2-3B-Instruct",
    "Mistral 7B v0.3": "mistralai/Mistral-7B-Instruct-v0.3",
    "DeepSeek V3": "deepseek-ai/DeepSeek-V3",
    "Gemma 3": "unsloth/gemma-3-4b-it",
}


def counters():
    openai = tiktoken.get_encoding("o200k_base")
    yield "o200k", lambda text: len(openai.encode(text, disallowed_special=()))
    for name, repository in MODELS.items():
        tokenizer = Tokenizer.from_pretrained(repository)
        yield name, lambda text, t=tokenizer: len(t.encode(text, add_special_tokens=False).ids)


tables = [t for t in json.loads((HERE / "data/tables.json").read_text("utf-8")).values() if t["merged"]]
report = {"tables": len(tables), "averageTokens": {}}
for name, count in counters():
    report["averageTokens"][name] = {f: round(sum(count(t[f]) for t in tables) / len(tables), 1) for f in FORMATS}
    print(name, report["averageTokens"][name])
(HERE / "results/tokens.json").write_text(json.dumps(report, indent=2) + "\n", "utf-8")
