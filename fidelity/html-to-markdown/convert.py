"""The Python converters, over corpus/cases.json; prints their Markdown as JSON."""
import json
from importlib.metadata import version

import html2text
import html_to_markdown
import markdownify


def each(convert, cases):
    out = []
    for case in cases:
        try:
            out.append(convert(case["html"]))
        except Exception as error:  # noqa: BLE001 - a failure is a result
            out.append(f"ERROR {error}")
    return out


def with_html2text(html):
    converter = html2text.HTML2Text()
    converter.body_width = 0
    return converter.handle(html)


def with_html_to_markdown(html):
    result = html_to_markdown.convert(html)
    return result if isinstance(result, str) else result.content


cases = json.load(open("corpus/cases.json", encoding="utf-8"))
print(json.dumps({
    f"markdownify {version('markdownify')}": each(lambda html: markdownify.markdownify(html, heading_style="ATX"), cases),
    f"html2text {version('html2text')}": each(with_html2text, cases),
    f"html-to-markdown {version('html-to-markdown')} (Python)": each(with_html_to_markdown, cases),
}, ensure_ascii=False))
