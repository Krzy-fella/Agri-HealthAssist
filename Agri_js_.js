document.addEventListener("DOMContentLoaded", function () {
    const resultKey = "agriHealthResult";
    const questions = document.getElementById("questions");
    const container = document.getElementById("container");

    if (container) {
        const heading = document.createElement("h1");
        const resultText = document.createElement("div");
        const backLink = document.createElement("a");
        heading.textContent = "Results";
        resultText.style.whiteSpace = "pre-wrap";
        resultText.style.overflowWrap = "anywhere";
        backLink.textContent = "Back to home";
        backLink.href = "Agri-Health.html";

        try {
            const saved = JSON.parse(sessionStorage.getItem(resultKey) || "null");
            if (saved && typeof saved.result === "string" && saved.result.trim() &&
                    ["human", "agriculture"].includes(saved.category)) {
                heading.textContent = saved.category === "human"
                    ? "Human health results" : "Agriculture results";
                // Use textContent so model output can never execute as HTML.
                resultText.textContent = saved.result;
                backLink.textContent = "Back to questionnaire";
                backLink.href = saved.category === "human"
                    ? "human_health.html" : "Agriculture.html";
            } else {
                resultText.textContent = "No results yet. Complete a questionnaire and click Submit.";
            }
        } catch (error) {
            resultText.textContent = "No saved result is available. Please submit a questionnaire again.";
        }
        container.replaceChildren(heading, resultText, backLink);
    }

    if (!questions) {
        return;
    }

    const category = location.pathname.toLowerCase().endsWith("/human_health.html")
        ? "human" : "agriculture";
    const forms = Array.from(questions.querySelectorAll("form"))
        .filter(function (form) { return form.id !== "submit"; });
    const submit = document.getElementById("Submit");
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    submit.parentElement.appendChild(status);

    // Keep the separate forms and existing markup, including repeated field names.
    forms.forEach(function (form, formIndex) {
        form.noValidate = true;
        form.querySelectorAll('input[type="radio"]').forEach(function (radio, radioIndex) {
            const label = radio.nextElementSibling;
            if (label && label.tagName === "LABEL") {
                if (!radio.hasAttribute("value")) {
                    const text = label.textContent.trim();
                    radio.value = /^yes\b/i.test(text) ? "yes" : text;
                }
                // Repair duplicate IDs and misplaced "for" attributes at runtime.
                radio.id = "answer-" + formIndex + "-" + radioIndex;
                label.htmlFor = radio.id;
            }
        });
    });

    if (category === "human") {
        // The allergy and medication detail fields are required only for "yes".
        [forms[8], forms[10]].forEach(function (form) {
            const details = form.querySelector('input[type="text"]');
            function updateRequirement() {
                const selected = form.querySelector('input[type="radio"]:checked');
                details.required = Boolean(selected && selected.value.toLowerCase() === "yes");
            }
            form.addEventListener("change", updateRequirement);
            updateRequirement();
        });
    }

    function collectAnswers() {
        const answers = [];
        forms.forEach(function (form, formIndex) {
            let question = "";
            let fieldIndex = 0;
            // Questions are direct text nodes in the user's existing forms.
            for (const node of form.childNodes) {
                if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
                    question = node.textContent.trim().replace(/\s+/g, " ");
                } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "INPUT") {
                    fieldIndex += 1;
                    if (["submit", "button", "reset"].includes(node.type) ||
                            (["radio", "checkbox"].includes(node.type) && !node.checked)) {
                        continue;
                    }
                    answers.push({
                        question: question || "Question " + (formIndex + 1),
                        name: node.name || node.id || "field-" + fieldIndex,
                        type: node.type,
                        value: node.value
                    });
                }
            }
        });
        return answers;
    }

    let submitting = false;
    questions.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (submitting) {
            return;
        }
        for (const form of forms) {
            if (!form.reportValidity()) {
                return;
            }
        }
        if (location.protocol === "file:") {
            status.textContent = "Start the Python server, then open http://127.0.0.1:5000 to submit.";
            return;
        }

        submitting = true;
        submit.disabled = true;
        submit.value = "Analyzing...";
        status.textContent = "Analyzing your answers. Please wait.";
        const controller = new AbortController();
        const timeout = setTimeout(function () { controller.abort(); }, 70000);
        try {
            sessionStorage.removeItem(resultKey);
            const response = await fetch("/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ category: category, answers: collectAnswers() }),
                signal: controller.signal
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "The analysis could not be completed.");
            }
            if (typeof data.result !== "string" || !data.result.trim()) {
                throw new Error("The AI returned no results. Please try again.");
            }
            sessionStorage.setItem(resultKey, JSON.stringify({
                category: category,
                result: data.result
            }));
            window.location.href = "resuts.html";
        } catch (error) {
            if (error.name === "AbortError") {
                status.textContent = "The analysis timed out. Please try again.";
            } else if (error instanceof TypeError || error instanceof SyntaxError) {
                status.textContent = "Could not reach the analysis server. Start Python and open http://127.0.0.1:5000.";
            } else {
                status.textContent = error.message || "Unable to save the result. Please try again.";
            }
        } finally {
            clearTimeout(timeout);
            submitting = false;
            submit.disabled = false;
            submit.value = "Submit";
        }
    });
});
