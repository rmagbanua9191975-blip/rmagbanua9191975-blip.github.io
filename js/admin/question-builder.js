export function renderQuestionBuilder(container, questions = []) {
  container.innerHTML = "";
  container.dataset.questions = "yes";
  const state = questions.map((question, index) => ({
    id: question.id || `question-${index + 1}`,
    label: question.label || "",
    type: question.type || "text",
    required: Boolean(question.required),
    help: question.help || "",
    options: question.options || []
  }));

  function redraw() {
    container.innerHTML = state.map((question, index) => `
      <fieldset class="card question-builder-row" data-question-index="${index}">
        <legend>Question ${index + 1}</legend>
        <div class="field"><label>Label</label><input data-builder-label value="${escapeHtml(question.label)}"></div>
        <div class="field"><label>Type</label><select data-builder-type>${["text","textarea","number","select","multiselect","date","yesno","file"].map((type) => `<option ${question.type === type ? "selected" : ""}>${type}</option>`).join("")}</select></div>
        <label><input type="checkbox" data-builder-required ${question.required ? "checked" : ""}> Required</label>
        <div class="field"><label>Help text</label><input data-builder-help value="${escapeHtml(question.help)}"></div>
        ${["select", "multiselect"].includes(question.type) ? `<div class="field"><label>Options (comma separated)</label><input data-builder-options value="${escapeHtml(question.options.join(", "))}"></div>` : ""}
        <div class="row">
          <button type="button" class="secondary" data-builder-up ${index === 0 ? "disabled" : ""}>Move up</button>
          <button type="button" class="secondary" data-builder-down ${index === state.length - 1 ? "disabled" : ""}>Move down</button>
          <button type="button" class="secondary" data-builder-remove>Remove</button>
        </div>
      </fieldset>
    `).join("") + '<button type="button" id="add-builder-question" class="secondary">Add question</button>';
    container.querySelectorAll("[data-builder-label]").forEach((input) => input.addEventListener("input", () => sync()));
    container.querySelectorAll("[data-builder-type]").forEach((select) => select.addEventListener("change", syncAndRedraw));
    container.querySelectorAll("[data-builder-required]").forEach((input) => input.addEventListener("change", sync));
    container.querySelectorAll("[data-builder-help]").forEach((input) => input.addEventListener("input", sync));
    container.querySelectorAll("[data-builder-options]").forEach((input) => input.addEventListener("input", sync));
    container.querySelectorAll("[data-builder-up]").forEach((button) => button.addEventListener("click", () => moveQuestion(Number(button.closest("[data-question-index]").dataset.questionIndex), -1)));
    container.querySelectorAll("[data-builder-down]").forEach((button) => button.addEventListener("click", () => moveQuestion(Number(button.closest("[data-question-index]").dataset.questionIndex), 1)));
    container.querySelectorAll("[data-builder-remove]").forEach((button) => button.addEventListener("click", () => removeQuestion(Number(button.closest("[data-question-index]").dataset.questionIndex))));
    container.querySelector("#add-builder-question").addEventListener("click", () => {
      sync();
      state.push({ id: `question-${Date.now().toString(36)}`, label: "", type: "text", required: false, help: "", options: [] });
      redraw();
    });
  }

  function syncAndRedraw() {
    sync();
    redraw();
  }

  function sync() {
    container.querySelectorAll("[data-question-index]").forEach((row) => {
      const index = Number(row.dataset.questionIndex);
      state[index].label = row.querySelector("[data-builder-label]").value;
      state[index].type = row.querySelector("[data-builder-type]").value;
      state[index].required = row.querySelector("[data-builder-required]").checked;
      state[index].help = row.querySelector("[data-builder-help]").value;
      const options = row.querySelector("[data-builder-options]");
      if (options) state[index].options = options.value.split(",").map((option) => option.trim()).filter(Boolean);
    });
  }

  function moveQuestion(index, direction) {
    sync();
    const target = index + direction;
    if (target < 0 || target >= state.length) return;
    [state[index], state[target]] = [state[target], state[index]];
    redraw();
  }

  function removeQuestion(index) {
    sync();
    state.splice(index, 1);
    redraw();
  }

  redraw();
  container.readQuestions = () => {
    sync();
    return state.map((question) => ({
      ...question,
      id: (question.id || question.label).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    }));
  };
  container.validateQuestions = () => {
    const result = container.readQuestions();
    const ids = new Set();
    for (const question of result) {
      if (!question.label.trim()) return "Every question needs a label.";
      if (ids.has(question.id)) return "Question ids must be unique.";
      ids.add(question.id);
      if (["select", "multiselect"].includes(question.type) && !question.options.length) return "Select questions need at least one option.";
    }
    return null;
  };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}
