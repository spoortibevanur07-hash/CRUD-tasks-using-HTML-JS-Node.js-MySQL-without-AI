async function validateForm(event) {

    event.preventDefault();

    const userdata = {

        firstName: document.getElementById("FIRSTName").value,

        lastName: document.getElementById("LASTName").value,

        email: document.getElementById("emailId").value,

        password: document.getElementById("password").value

    };

    console.log(userdata);

    try {

        const response = await fetch("http://localhost:3000/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(userdata)

        });

        const result = await response.json();

        console.log(result);

        document.getElementById("message").innerText = result.message;

        if (response.ok) {
            document.getElementById("regId").reset();
        }

    } catch (error) {

        console.error("Error:", error);

        document.getElementById("message").innerText =
            "Server connection failed";

    }

    return false;
}

async function loadUsers() {

    const usersMessage = document.getElementById("usersMessage");
    const usersList = document.getElementById("usersList");

    usersMessage.innerText = "Loading users...";
    usersList.replaceChildren();

    try {

        const response = await fetch("http://localhost:3000/users");
        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Could not retrieve users");
        }

        if (users.length === 0) {
            usersMessage.innerText = "No users found.";
            return;
        }

        const table = document.createElement("table");
        const headerRow = table.insertRow();

        ["First name", "Last name", "Email"].forEach((heading) => {
            const headerCell = document.createElement("th");
            headerCell.scope = "col";
            headerCell.innerText = heading;
            headerRow.appendChild(headerCell);
        });

        users.forEach((user) => {
            const row = table.insertRow();

            [user.firstName, user.lastName, user.email].forEach((value) => {
                const cell = row.insertCell();
                cell.innerText = value;
            });
        });

        usersList.appendChild(table);
        usersMessage.innerText = `Loaded ${users.length} user(s).`;

    } catch (error) {

        console.error("Error:", error);
        usersMessage.innerText = `Could not load users: ${error.message}`;

    }
}