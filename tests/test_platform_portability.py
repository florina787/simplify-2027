"""Regression tests for Windows portability (found when the suite ran on Windows with a local Ollama server)."""
import os

from simplify import llm, observe


def test_observatory_resources_without_unix_resource_module(monkeypatch):
    # Windows has no `resource` module: the Observatory must report compute as UNAVAILABLE, not crash.
    monkeypatch.setattr(observe, "resource", None)
    c = observe.resources()["compute"]
    assert c["basis"] == "UNAVAILABLE"
    assert c["cpu_user_s"] is None and c["max_rss_mb"] is None


def test_suite_uses_the_deterministic_template_by_default():
    # A reachable local model would rephrase Copilot answers; the suite pins the template unless asked otherwise.
    if os.environ.get("SIMPLIFY_TEST_LIVE_LLM") == "1":
        return
    assert not llm.Ollama().available()
    assert llm.choose().name == "template"

