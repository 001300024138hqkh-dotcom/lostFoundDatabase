const accountButton = document.getElementById("accountButton");
const accountDropdown = document.getElementById("accountDropdown");
const accountName = document.getElementById("accountName");
const dropdownAccountName = document.getElementById("dropdownAccountName");
const dropdownArrow = document.querySelector(".dropdown-arrow");


// Check whether the user is logged in

fetch("/api/user")
    .then(response => response.json())
    .then(user => {

        if (user.loggedIn) {

            // User is logged in
            accountName.textContent = user.loginId;
            dropdownAccountName.textContent = user.loginId;
            dropdownArrow.textContent = "▼";
        } else {

            // User is not logged in
            accountName.textContent = "ログイン";

            // Clicking the button should go to the login page
            accountButton.addEventListener("click", () => {
                window.location.href = "/login";
            });
        }
    });


// Open / close dropdown

accountButton.addEventListener("click", () => {

    fetch("/api/user")
        .then(response => response.json())
        .then(user => {

            if (user.loggedIn) {
                accountDropdown.classList.toggle("active");
            }

        });

});