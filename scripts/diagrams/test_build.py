"""Tests of build.py. Run: scripts/diagrams/.venv/bin/python -m unittest discover -s scripts/diagrams"""
import tempfile
import unittest
from pathlib import Path

import build

BOX = 'style="html=1;whiteSpace=wrap;fontSize=11;{s}" vertex="1" parent="{p}"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>'


def box(cid, x, y, w=80, h=40, text="", s="", p="1"):
    return f'<mxCell id="{cid}" value="{text}" ' + BOX.format(s=s, p=p, x=x, y=y, w=w, h=h)


def edge(cid, a, b, points="", s=""):
    return f'<mxCell id="{cid}" value="" style="{s}" edge="1" parent="1" source="{a}" target="{b}"><mxGeometry relative="1" as="geometry">{points}</mxGeometry></mxCell>'


def problems(*cells, width=15.5):
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder, "t.drawio")
        path.write_text(f'<mxfile><diagram><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>{"".join(cells)}</root></mxGraphModel></diagram></mxfile>')
        cells_read = build.load(path)
        svg, found, _ = build.render(path, width)
        return cells_read, svg, found


class Build(unittest.TestCase):
    def test_a_child_is_placed_relative_to_its_parent(self):
        cells, _, _ = problems(box("g", 100, 50, 300, 200), box("a", 10, 20, p="g"), box("b", 5, 5, 20, 20, p="a"))
        self.assertEqual((cells["a"].x, cells["a"].y), (110, 70))
        self.assertEqual((cells["b"].x, cells["b"].y), (115, 75))

    def test_a_clean_drawing_has_no_problem(self):
        _, svg, found = problems(box("a", 0, 0, text="One"), box("b", 200, 0, text="Two"), edge("e", "a", "b"))
        self.assertEqual(found, [])
        self.assertIn("<svg", svg)

    def test_long_text_wraps_and_is_an_error_when_it_does_not_fit(self):
        self.assertGreater(len(build.layout("one two three four five six", {"fontSize": "11"}, 60)), 1)
        _, _, found = problems(box("a", 0, 0, 40, 14, text="one two three four five six"))
        self.assertTrue(any("does not fit" in m for _, m in found))

    def test_a_bare_ampersand_keeps_the_text_after_it(self):
        lines = build.layout("?cursor=1&algo=social", {"html": "1", "fontSize": "11"}, None)
        self.assertEqual("".join(run[0] for run in lines[0][0]), "?cursor=1&algo=social")

    def test_a_line_through_a_box_is_an_error_and_a_crossing_is_a_warning(self):
        three = [box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)]
        _, _, found = problems(*three, edge("e", "a", "c"))
        self.assertTrue(any(level == "ERROR" and "goes through" in m for level, m in found))
        _, _, found = problems(box("a", 0, 0), box("b", 200, 200), box("c", 0, 200), box("d", 200, 0), edge("e", "a", "b"), edge("f", "c", "d"))
        self.assertEqual([level for level, m in found if "cross" in m], ["WARN"])

    def test_text_that_is_too_small_in_print_is_an_error(self):
        _, _, found = problems(box("a", 0, 0, text="One"), box("b", 2000, 0, text="Two"))
        self.assertTrue(any("pt at 15.5 cm" in m for _, m in found))

    def test_an_unknown_shape_stops_the_build(self):
        with self.assertRaises(ValueError):
            problems(box("a", 0, 0, s="shape=mxgraph.aws4.lambda;"))


if __name__ == "__main__":
    unittest.main()
