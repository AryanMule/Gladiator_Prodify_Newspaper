"""Retired app download and the offline sample renderer."""

from copy import deepcopy
from datetime import date
import re
import sqlite3
from xml.etree import ElementTree

from src.api.newspaper import build
from src.api.publication import metric_value, render_publication
from src.etl.config import DATABASE
from test_api import client, headers

def test_html_download_is_removed(client):
    assert client.get("/api/v1/newspaper/export", headers=headers(client, "CXO")).status_code == 404


def test_svg_and_content_escape_database_text():
    with sqlite3.connect(f"file:{DATABASE}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        paper = build(db, "DEVOPS", date(2026, 12, 24), date(2026, 12, 24), include_sources=False)
    changed = deepcopy(paper)
    changed["editions"][1]["stories"] = [{"text": "Merged PR #7: <img src=x onerror=alert(1)> & delivery", "sources": [{"file": "Project_data.xlsx", "record": "secret"}]}]
    changed["editions"][1]["charts"][0]["title"] = "<script>alert(1)</script>"
    result = render_publication(changed, edition_name="current", scope="A&B <team>")
    assert "<img src=x" not in result and "<script>alert(1)</script>" not in result
    assert "&lt;img src=x" in result and "A&amp;B &lt;team&gt;" in result
    assert "Project_data.xlsx" not in result and "secret" not in result
    for svg in re.findall(r"<svg\b.*?</svg>", result, flags=re.DOTALL):
        ElementTree.fromstring(svg)


def test_long_copy_missing_values_and_large_numbers():
    with sqlite3.connect(f"file:{DATABASE}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        paper = build(db, "CXO", date(2026, 12, 24), date(2026, 12, 24), include_sources=False)
    changed = deepcopy(paper)
    changed["editions"][1]["story"]["headline"] = "Long headline " + "analysis " * 45
    changed["editions"][1]["metrics"][0]["value"] = 123456789
    changed["editions"][1]["stories"][0]["text"] = "Completed: " + "Extremely long work title " * 25
    result = render_publication(changed, edition_name="current")
    assert "123,456,789" in result and "Extremely long work title" in result
    assert "overflow-wrap:anywhere" in result
    assert metric_value(-1234.5, "USD") == "-$1,234.5"
    changed["editions"][1]["metrics"] = []
    assert "No recorded key measures" in render_publication(changed, edition_name="current")
