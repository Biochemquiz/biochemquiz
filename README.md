# BioChemHub

Biochemistry games, quizzes and lab calculators for students.
Site: https://biochemquiz.github.io/biochemquiz/

## Add a question

1. Open https://biochemquiz.github.io/biochemquiz/admin.html
2. Fill in the form and press **Add question**.
3. Press **Publish**. The site updates in a minute or two.

The first time you publish, the **Connect** tab explains how to create the GitHub access key.
**Settings** holds the Instagram name and contact email.
**Matching games** adds a new game from a list of pairs.
**Import from Sheets** brings in many questions at once from a published Google Sheet or a CSV file.

## Files

| File | What it holds |
| --- | --- |
| `data/questions.json` | Topics and questions. `answer` counts from 0. |
| `data/games.json` | Matching games, as pairs |
| `assets/games.js` | Diagram, sorting, ordering and sprint games |
| `assets/structures.js`, `assets/molecules.js` | Chemical structures, generated with RDKit |
| `data/site.json` | Instagram name, contact email, form address |
| `index.html`, `assets/app.js` | The public site |
| `admin.html`, `assets/admin.js` | The editor |
| `assets/tools.js` | Lab calculators |

There is no build step. To run it on your computer: `python server.py`.
Fonts (Bricolage Grotesque, Atkinson Hyperlegible: OFL) and KaTeX (MIT) are included in `assets`.
