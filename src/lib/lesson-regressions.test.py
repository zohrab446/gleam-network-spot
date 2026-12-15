"""Browser regression checks for CSS 32, React 5 and Java 17 (java-287)."""

import unittest

from playwright.sync_api import sync_playwright


class LessonRegressionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)
        cls.page = cls.browser.new_page(device_scale_factor=1.25)
        cls.page.goto("http://localhost:8080", wait_until="domcontentloaded")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def grade(self, level, files, remote_result=None, language="tr"):
        return self.page.evaluate(
            """async ({ level, files, remoteResult, language }) => {
              const { getLesson } = await import('/src/data/lessons.ts');
              const { localizeLesson } = await import('/src/data/i18n/index.ts');
              const { gradeSubmission } = await import('/src/lib/runner.ts');
              const runner = remoteResult ? { remote: async () => remoteResult } : {};
              const result = await gradeSubmission(localizeLesson(getLesson(level), language), files, runner);
              return {
                id: getLesson(level).id,
                passed: result.passed,
                checks: result.results.map((item) => ({ label: item.label, passed: item.passed })),
              };
            }""",
            {"level": level, "files": files, "remoteResult": remote_result, "language": language},
        )

    def web_files(self, level, editable_name, content):
        files = self.page.evaluate(
            """async (level) => {
              const { getLesson } = await import('/src/data/lessons.ts');
              const { filesToRecord } = await import('/src/lib/runner.ts');
              return filesToRecord(getLesson(level));
            }""",
            level,
        )
        files[editable_name] = content
        return files

    def test_js_75_accepts_isim_template_and_rejects_wrong_output(self):
        source = 'let isim = "Zeynep"; let age = 16; console.log(`Merhaba ${isim}, ${age} yaşındasın.`);'
        for language in ("tr", "en"):
            with self.subTest(language=language):
                correct = self.grade(75, self.web_files(75, "script.js", source), language=language)
                self.assertEqual(correct["id"], "js-75")
                self.assertTrue(correct["passed"], correct)
                wrong = self.grade(75, self.web_files(75, "script.js", source.replace('"Zeynep"', '"Ali"')), language=language)
                self.assertFalse(wrong["passed"], wrong)

    def test_css_32_accepts_exact_and_equivalent_borders_but_rejects_wrong_color(self):
        valid_css = [
            ".kutu { padding: 16px; border: 3px solid rgb(99, 102, 241); border-radius: 12px; }",
            ".kutu { border: 3px solid #6366f1; border-radius: 0.75rem; }",
        ]
        for css in valid_css:
            with self.subTest(css=css):
                result = self.grade(32, self.web_files(32, "style.css", css))
                self.assertEqual(result["id"], "css-32")
                self.assertTrue(result["passed"], result)

        wrong = self.grade(
            32,
            self.web_files(32, "style.css", ".kutu { border: 3px solid red; border-radius: 12px; }"),
        )
        self.assertFalse(wrong["passed"], wrong)

    def test_react_5_renders_props_and_rejects_wrong_text(self):
        valid_jsx = [
            """function Kart(props) { return <p>{props.baslik}</p>; }
function App() { return <Kart baslik="Merhaba Prop" />; }
ReactDOM.createRoot(document.getElementById("root")).render(<App />);""",
            """const Kart = ({ baslik }) => <p>{baslik}</p>;
export default function App() { return <Kart baslik={'Merhaba Prop'} />; }""",
        ]
        for jsx in valid_jsx:
            with self.subTest(jsx=jsx):
                result = self.grade(125, self.web_files(125, "App.jsx", jsx))
                self.assertEqual(result["id"], "react-125")
                self.assertTrue(result["passed"], result)

        wrong = self.grade(
            125,
            self.web_files(
                125,
                "App.jsx",
                """function Kart(props) { return <p>{props.baslik}</p>; }
function App() { return <Kart baslik="Yanlış metin" />; }""",
            ),
        )
        self.assertFalse(wrong["passed"], wrong)

    def test_java_17_requires_both_overloads_and_the_two_real_results(self):
        source = """public class Main {
  static int sum(int a, int b) { return a + b; }
  static double sum(double a, double b) { return a + b; }
  public static void main(String[] args) {
    System.out.println(sum(2, 3));
    System.out.println(sum(2.5, 1.5));
  }
}"""
        correct = self.grade(
            287,
            {"Main.java": source},
            {"stdout": "5\n4.0\n", "stderr": "", "compileError": "", "ok": True},
        )
        self.assertEqual(correct["id"], "java-287")
        self.assertTrue(correct["passed"], correct)

        wrong = self.grade(
            287,
            {"Main.java": source},
            {"stdout": "6\n4.5\n", "stderr": "", "compileError": "", "ok": True},
        )
        self.assertFalse(wrong["passed"], wrong)


if __name__ == "__main__":
    unittest.main(verbosity=2)
