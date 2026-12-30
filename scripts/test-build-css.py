"""Mini-regression for the local-first CSS build."""
import importlib.util
from pathlib import Path
from sys import dont_write_bytecode
import sys
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("build_palla", Path(__file__).with_name("build-app.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
css = module.minify_css("html :is(#a, #b) :not(.hidden) { display: inline-flex !important; }")
assert "html :is(#a,#b) :not(.hidden)" in css, css
assert "display: inline-flex !important" in css, css
assert "html:is(" not in css
print("PASS CSS descendant pseudo-selector and declarations retained")
