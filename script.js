const form = document.getElementById("user-form");
const apiBaseUrl = window.location.protocol === "file:" ? "http://localhost:3000" : "";
const formTitle = document.getElementById("form-title");
const formNotice = document.getElementById("form-notice");
const submitButton = document.getElementById("submit-button");
const cancelEditButton = document.getElementById("cancel-edit");
const passwordInput = form.elements.password;
const passwordHint = document.getElementById("password-hint");
const directoryMessage = document.getElementById("directory-message");
const tableWrap = document.getElementById("table-wrap");
const userRows = document.getElementById("user-rows");
const userCount = document.getElementById("user-count");
let editingUserId = null;
let users = [];

async function request(url, options) {
    let response;
    try {
        response = await fetch(`${apiBaseUrl}${url}`, options);
    } catch (error) {
        if (error instanceof TypeError) {
            throw new Error('Cannot reach the API. Start the backend with "node server.js", then reload the page.');
        }
        throw error;
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(`The server returned an invalid response (${response.status}).`);
    }

    if (!response.ok) {
        const error = new Error(result.message || `Request failed (${response.status}).`);
        error.fields = result.errors || {};
        throw error;
    }
    return result;
}

function clearFieldErrors() {
    form.querySelectorAll(".field-error").forEach((element) => {
        element.textContent = "";
    });
    form.querySelectorAll("input").forEach((input) => {
        input.removeAttribute("aria-invalid");
    });
}

function showFieldErrors(errors) {
    Object.entries(errors).forEach(([field, message]) => {
        const input = form.elements.namedItem(field);
        const errorMessage = form.querySelector(`[data-error="${field}"]`);
        if (input && errorMessage) {
            input.setAttribute("aria-invalid", "true");
            errorMessage.textContent = message;
        } else {
            formNotice.textContent = message;
        }
    });
}

function setFormMode(user) {
    editingUserId = user ? user.id : null;
    form.reset();
    clearFieldErrors();
    formNotice.textContent = "";

    if (user) {
        form.elements.firstName.value = user.firstName;
        form.elements.lastName.value = user.lastName;
        form.elements.email.value = user.email;
        passwordInput.required = false;
        passwordInput.value = "";
        passwordInput.placeholder = "Leave blank to keep current password";
        passwordHint.textContent = "Optional — leave blank to keep it";
        formTitle.textContent = "Update account";
        submitButton.innerHTML = 'Save changes <span aria-hidden="true">→</span>';
        cancelEditButton.hidden = false;
    } else {
        passwordInput.required = true;
        passwordInput.placeholder = "Create a strong password";
        passwordHint.textContent = "At least 8 characters";
        formTitle.textContent = "Create an account";
        submitButton.innerHTML = 'Create account <span aria-hidden="true">→</span>';
        cancelEditButton.hidden = true;
    }
}

function makeCell(text, className) {
    const cell = document.createElement("td");
    if (className) {
        cell.className = className;
    }
    cell.textContent = text;
    return cell;
}

function renderUsers() {
    userRows.replaceChildren();
    userCount.textContent = String(users.length);
    tableWrap.hidden = users.length === 0;

    if (users.length === 0) {
        directoryMessage.textContent = "Your directory is waiting for its first person. Add someone to get started.";
        directoryMessage.hidden = false;
        return;
    }

    directoryMessage.hidden = true;
    users.forEach((user) => {
        const row = document.createElement("tr");
        const personCell = document.createElement("td");
        const person = document.createElement("div");
        const avatar = document.createElement("span");
        const name = document.createElement("span");
        const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

        person.className = "person-cell";
        avatar.className = "avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = initials;
        name.className = "person-name";
        name.textContent = `${user.firstName} ${user.lastName}`;
        person.append(avatar, name);
        personCell.appendChild(person);
        row.append(personCell, makeCell(user.email, "email-cell"));

        const actions = document.createElement("td");
        actions.className = "row-actions";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "text-action";
        editButton.dataset.action = "edit";
        editButton.dataset.id = String(user.id);
        editButton.textContent = "Edit";
        editButton.setAttribute("aria-label", `Edit ${user.firstName} ${user.lastName}`);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "text-action delete-action";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = String(user.id);
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute("aria-label", `Delete ${user.firstName} ${user.lastName}`);

        actions.append(editButton, deleteButton);
        row.appendChild(actions);
        userRows.appendChild(row);
    });
}

async function loadUsers() {
    directoryMessage.hidden = false;
    directoryMessage.textContent = "Loading your directory…";
    tableWrap.hidden = true;

    try {
        const result = await request("/api/users");
        users = result.data;
        renderUsers();
    } catch (error) {
        users = [];
        userRows.replaceChildren();
        userCount.textContent = "—";
        directoryMessage.textContent = error.message;
        directoryMessage.hidden = false;
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFieldErrors();
    formNotice.textContent = "";

    if (!form.reportValidity()) {
        return;
    }

    const data = {
        firstName: form.elements.firstName.value.trim(),
        lastName: form.elements.lastName.value.trim(),
        email: form.elements.email.value.trim(),
        password: passwordInput.value
    };

    if (data.firstName.length === 0 || data.lastName.length === 0) {
        showFieldErrors({
            ...(data.firstName.length === 0 ? { firstName: "First name is required." } : {}),
            ...(data.lastName.length === 0 ? { lastName: "Last name is required." } : {})
        });
        return;
    }
    if (!data.password && editingUserId !== null) {
        delete data.password;
    } else if (data.password.length < 8 || data.password.length > 128) {
        showFieldErrors({ password: "Password must be between 8 and 128 characters." });
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = editingUserId === null ? "Creating…" : "Saving…";

    try {
        const isEditing = editingUserId !== null;
        const result = await request(
            isEditing ? `/api/users/${editingUserId}` : "/api/users",
            {
                method: isEditing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            }
        );
        setFormMode(null);
        formNotice.textContent = result.message;
        await loadUsers();
    } catch (error) {
        showFieldErrors(error.fields || {});
        formNotice.textContent = error.message;
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = editingUserId === null
            ? 'Create account <span aria-hidden="true">→</span>'
            : 'Save changes <span aria-hidden="true">→</span>';
    }
});

userRows.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }

    const user = users.find((item) => item.id === Number(button.dataset.id));
    if (!user) {
        return;
    }

    if (button.dataset.action === "edit") {
        setFormMode(user);
        document.getElementById("create").scrollIntoView({ behavior: "smooth", block: "start" });
        form.elements.firstName.focus({ preventScroll: true });
        return;
    }

    if (button.dataset.action === "delete") {
        const name = `${user.firstName} ${user.lastName}`;
        if (!window.confirm(`Remove ${name} from your directory? This cannot be undone.`)) {
            return;
        }

        button.disabled = true;
        try {
            const result = await request(`/api/users/${user.id}`, { method: "DELETE" });
            if (editingUserId === user.id) {
                setFormMode(null);
            }
            formNotice.textContent = result.message;
            await loadUsers();
        } catch (error) {
            directoryMessage.textContent = error.message;
            directoryMessage.hidden = false;
        } finally {
            button.disabled = false;
        }
    }
});

cancelEditButton.addEventListener("click", () => setFormMode(null));
document.getElementById("refresh-button").addEventListener("click", loadUsers);

loadUsers();
