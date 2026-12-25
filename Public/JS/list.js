const params = new URLSearchParams(window.location.search);
const searchText = params.get("search");

let results = foundItems;

if (searchText) {
    const keyword = searchText.toLowerCase();

    results = foundItems.filter(item =>
        item.name.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        item.tags.some(tag => tag.toLowerCase().includes(keyword))
    );
}

const itemList = document.getElementById("itemList");

// Clear the existing list before displaying results
itemList.innerHTML = "";

results.forEach(item => {
    const itemElement = document.createElement("div");

    itemElement.classList.add("item");

    itemElement.innerHTML = `
        <span>${item.name}</span>
        <span>${item.location}</span>
        <span>${item.deadline}</span>
        <span class="tags">
            ${item.tags.map(tag => `<span class="tag">${tag}</span>`).join("")}
        </span>
    `;

    itemList.appendChild(itemElement);
});