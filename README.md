
Note: the only thing i didnt code myself was the agri_logic_.py thank you

# Agri-Health Care: connected submissions

Both questionnaires now send all answers to agri_logic_.py, which calls the
existing gpt-4o-mini model. The answer is displayed on resuts.html (the original
filename is kept).

## Run locally (PowerShell)

From D:\Agri-Health Care:

    python -m pip install -r requirements.txt
    $env:OPENAI_API_KEY = "your-api-key"
    python agri_logic_.py

If OPENAI_API_KEY is already configured in your terminal, skip the second line.
Open http://127.0.0.1:5000 in your browser and keep the Python terminal running.
Use this address instead of opening an HTML file directly or using Live Server.

The verification environment created during this edit can also run the app
without installing anything on the full C: drive:

    & ".\.codex-work\.venv\Scripts\python.exe" ".\agri_logic_.py"

## What changed

- Agriculture.html and human_health.html: one added script tag each.
- Agri-Health.html: two form destinations now use relative HTTP links with GET.
- All three existing CSS files are unchanged.
- Agri_js_.js: collects answers from every separate form, keeps repeated names
  as separate answers, includes unnamed inputs, uses meaningful radio values,
  validates required answers, sends JSON to Python, and renders the response.
- Allergy and medication details are required only when the user chooses yes.
- agri_logic_.py: serves the existing pages and handles POST /analyze.
- resuts.html: loads the shared script and makes the existing beige container
  readable for a full response. No chart or additional service is required.
- requirements.txt lists the two Python dependencies.

The API key stays on the Python server. The browser keeps only the latest result
in sessionStorage for the current tab, allowing refresh of the results page.
Raw form answers are sent to the server and OpenAI; they are not saved to a file.
Errors keep the user on the questionnaire with their inputs intact.

The source pages use several separate forms and duplicate field names. The
script preserves them rather than rebuilding their HTML. If you later reorder
the human-health questions, update the two conditional-detail form indexes in
Agri_js_.js. Newly nested form controls would also require updating collectAnswers.

This server is configured for local use at 127.0.0.1:5000, with debug disabled.

Implementation references:
- OpenAI Chat Completions: https://developers.openai.com/api/reference/python/resources/chat/subresources/completions/methods/create
- Flask routing and local server: https://flask.palletsprojects.com/en/stable/quickstart/
