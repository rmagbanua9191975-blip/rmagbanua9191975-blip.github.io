import { DataService } from "../data/service.js";

export function renderQuestions(container, questions = [], answers = {}) {
  container.innerHTML = "";
  for (const question of questions) {
    const field = document.createElement("div");
    field.className = "field";
    field.dataset.questionId = question.id;
    field.dataset.required = String(Boolean(question.required));
    const id = `question-${question.id}`;
    const label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = question.label || question.id;
    if (question.required) label.append(document.createTextNode(" (required)"));
    field.append(label);

    let input;
    if (question.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 4;
    } else if (question.type === "select") {
      input = document.createElement("select");
      input.append(new Option("Select...", ""));
      for (const option of question.options || []) input.append(new Option(option, option));
    } else if (question.type === "multiselect") {
      input = document.createElement("div");
      input.className = "stack";
      for (const option of question.options || []) {
        const choice = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.name = id;
        checkbox.value = option;
        checkbox.checked = Array.isArray(answers[question.id]) && answers[question.id].includes(option);
        choice.append(checkbox, document.createTextNode(option));
        input.append(choice);
      }
    } else if (question.type === "yesno") {
      input = document.createElement("select");
      input.append(new Option("Select...", ""), new Option("Yes", "yes"), new Option("No", "no"));
    } else {
      input = document.createElement("input");
      input.type = question.type === "number" ? "number" : question.type === "date" ? "date" : question.type === "file" ? "file" : "text";
    }
    if (question.type !== "multiselect") {
      input.id = id;
      input.name = question.id;
      input.required = Boolean(question.required);
      if (question.type !== "file" && answers[question.id] != null) input.value = answers[question.id];
    }
    field.append(input);
    const error = document.createElement("div");
    error.className = "error-text";
    error.id = `${id}-error`;
    error.hidden = true;
    field.append(error);
    container.append(field);
  }
}

export async function readAnswers(container) {
  const answers = {};
  const fields = container.querySelectorAll(".field");
  let valid = true;
  for (const field of fields) {
    const input = field.querySelector("input, textarea, select");
    const error = field.querySelector(".error-text");
    if (!input) continue;
    if (input.type === "checkbox") continue;
    const required = input.required;
    let value = input.type === "file" ? null : input.value;
    if (input.type === "file" && input.files?.length) {
      try {
        value = await DataService.putFile(input.files[0], { name: input.files[0].name });
      } catch (errorValue) {
        valid = false;
        if (error) {
          error.textContent = errorValue.message;
          error.hidden = false;
        }
        input.setAttribute("aria-describedby", error?.id || "");
        continue;
      }
    }
    if (required && (value === null || String(value).trim() === "")) {
      valid = false;
      if (error) {
        error.textContent = "This field is required.";
        error.hidden = false;
      }
      input.setAttribute("aria-describedby", error?.id || "");
      input.setAttribute("aria-invalid", "true");
    } else {
      if (error) error.hidden = true;
      input.removeAttribute("aria-invalid");
      answers[input.name] = value;
    }
  }
  for (const field of fields) {
    const checkboxes = [...field.querySelectorAll('input[type="checkbox"]')];
    if (!checkboxes.length) continue;
    const values = checkboxes.filter((item) => item.checked).map((item) => item.value);
    const error = field.querySelector(".error-text");
    const required = field.dataset.required === "true";
    if (required && values.length === 0) {
      valid = false;
      if (error) {
        error.textContent = "Select at least one option.";
        error.hidden = false;
      }
      for (const checkbox of checkboxes) {
        checkbox.setAttribute("aria-invalid", "true");
        checkbox.setAttribute("aria-describedby", error?.id || "");
      }
    } else {
      if (error) error.hidden = true;
      for (const checkbox of checkboxes) {
        checkbox.removeAttribute("aria-invalid");
        checkbox.removeAttribute("aria-describedby");
      }
    }
    answers[field.dataset.questionId] = values;
  }
  return { valid, answers };
}
