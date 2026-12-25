const searchForm = document.getElementById("searchForm");
const searchBar = document.getElementById("searchBar");

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const searchText = searchBar.value.trim();

    if (searchText === "") {
        window.location.href = "/list";
        return;
    }

    window.location.href = `/list?search=${encodeURIComponent(searchText)}`;
});

