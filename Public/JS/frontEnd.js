//setup
let foundItems = [];
let currentUser = null;

const itemList = document.getElementById("itemList");

const filterButton = document.getElementById("filterButton");
const filterPanel = document.getElementById("filterPanel");

const itemFilter = document.getElementById("itemFilter");
const locationFilter = document.getElementById("locationFilter");
const tagFilter = document.getElementById("tagFilter");

const applyFilter = document.getElementById("applyFilter");
const clearFilter = document.getElementById("clearFilter");

const teacherControls = document.getElementById("teacherControls");
const toggleAddForm = document.getElementById("toggleAddForm");
const addItemForm = document.getElementById("addItemForm");
const cancelAddForm = document.getElementById("cancelAddForm");

const teacherActionsHeader = document.getElementById("teacherActionsHeader");


let editingItemId = null;


// Display a message when an operation fails.
function showError(message) {
    alert(message);
}


// Retrieve the logged-in user's details.
async function loadUser() {
    const response = await fetch("/api/user");

    if (!response.ok) {
        throw new Error("ユーザ情報を取得できませんでした。");
    }

    const data = await response.json();

    if (!data.loggedIn) {
        window.location.href = "/login";
        return false;
    }

    currentUser = data;

    // Only teachers see the add-item form and delete buttons.
    const isTeacher = currentUser.role === "teacher";
    teacherControls.hidden = !isTeacher;
    toggleAddForm.hidden = !isTeacher;

    if (teacherActionsHeader) {
        teacherActionsHeader.hidden = !isTeacher;
    }
    const itemListContainer = document.querySelector(".item-list");
    itemListContainer.classList.toggle("student-view", !isTeacher);

    return true;
}

//Search form event listener
const searchForm = document.getElementById("searchForm");

if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const searchText = document.getElementById("searchBar").value.trim();

        const params = new URLSearchParams();
        if (searchText) {
            params.set("search", searchText);
        }

        window.history.pushState({}, "", `/list?${params.toString()}`);

        loadItems(1);
    });
}


// Retrieve the latest items from the backend.

async function loadItems(page = 1) {
    const params = new URLSearchParams();

    // Get search text from the URL
    const searchBar = document.getElementById("searchBar");
    const urlParams = new URLSearchParams(window.location.search);

    const searchText = searchBar
        ? searchBar.value.trim()
        : urlParams.get("search") || "";

    // Add pagination and filter parameters
    params.set("page", page);
    params.set("search", searchText);
    params.set("name", itemFilter.value);
    params.set("location", locationFilter.value);
    params.set("tag", tagFilter.value);

    try {
        const response = await fetch(`/api/items?${params}`);

        if (response.status === 401) {
            window.location.href = "/login";
            return;
        }

        if (!response.ok) {
            throw new Error("落とし物一覧を取得できませんでした。");
        }

        const result = await response.json();

        foundItems = result.items;

        currentPage = result.currentPage;
        totalPages = result.totalPages;

        displayItems(foundItems);
        displayPagination(result);

    } catch (error) {
        console.error("Error loading items:", error);
        alert(error.message);
    }
}




//Pagination function
function displayPagination(result) {
    const pagination = document.getElementById("pagination");

    // Clear existing pagination controls
    pagination.innerHTML = "";

    // Display the number of items
    const startItem = result.totalItems === 0
        ? 0
        : (result.currentPage - 1) * result.itemsPerPage + 1;

    const endItem = Math.min(
        result.currentPage * result.itemsPerPage,
        result.totalItems
    );

    const info = document.createElement("p");

    info.textContent =
        `${result.totalItems}件中 ${startItem}〜${endItem}件を表示`;

    info.className = "pagination-info";

    pagination.appendChild(info);

    // Don't display navigation if there is only one page
    if (result.totalPages <= 1) {
        return;
    }

    const buttonContainer = document.createElement("div");
    buttonContainer.className = "pagination-buttons";

    // Previous button
    const previousButton = document.createElement("button");

    previousButton.textContent = "前へ";
    previousButton.disabled = result.currentPage === 1;

    previousButton.addEventListener("click", () => {
        loadItems(result.currentPage - 1);
    });

    buttonContainer.appendChild(previousButton);

    // Page number buttons
    for (let i = 1; i <= result.totalPages; i++) {
        const pageButton = document.createElement("button");

        pageButton.textContent = i;

        if (i === result.currentPage) {
            pageButton.classList.add("active");
        }

        pageButton.addEventListener("click", () => {
            loadItems(i);
        });

        buttonContainer.appendChild(pageButton);
    }

    // Next button
    const nextButton = document.createElement("button");

    nextButton.textContent = "次へ";
    nextButton.disabled = result.currentPage === result.totalPages;

    nextButton.addEventListener("click", () => {
        loadItems(result.currentPage + 1);
    });

    buttonContainer.appendChild(nextButton);

    pagination.appendChild(buttonContainer);
}



// Display the items currently matching the filters.

function displayItems(items) {
    itemList.innerHTML = "";

    if (items.length === 0) {
        const message = document.createElement("div");
        message.className = "no-results";
        message.textContent = "条件に一致する落とし物はありません。";
        itemList.appendChild(message);
        return;
    }

    items.forEach(item => {
        // Each item is now a form.
        const itemElement = document.createElement("form");
        itemElement.className = "item";

        // Prevent the browser from navigating when the form is submitted.
        itemElement.addEventListener("submit", event => {
            event.preventDefault();
        });

        // First column: image, name and tag.
        const nameElement = document.createElement("div");
        nameElement.className = "item-name-cell";

        if (item.image) {
            const image = document.createElement("img");

            image.src = item.image;
            image.alt = `${item.name}の画像`;
            image.className = "item-thumbnail";
            image.loading = "lazy";

            image.addEventListener("click", () => {
                openImageModal(item.image, item.name);
            });

            nameElement.appendChild(image);
        }

        const nameText = document.createElement("span");
        nameText.textContent = item.name;
        nameElement.appendChild(nameText);

        // Display tags underneath the item name.
        const tagsElement = document.createElement("span");
        tagsElement.className = "tags";

        (item.tags || []).forEach(tag => {
            const tagElement = document.createElement("span");
            tagElement.className = "tag";
            tagElement.textContent = tag;
            tagsElement.appendChild(tagElement);
        });

        nameElement.appendChild(tagsElement);

        // Second column: location.
        const locationElement = document.createElement("span");
        locationElement.textContent = item.location;

        // Third column: deadline.
        const deadlineElement = document.createElement("span");
        deadlineElement.textContent = item.deadline;

        // Fourth column: teacher controls.
        let actionElement = null

        if (currentUser?.role === "teacher"){
        actionElement = document.createElement("div");
        actionElement.className = "item-actions";
        }

        if (currentUser?.role === "teacher") {

            // Edit button.
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-item-button";
            editButton.textContent = "編集";

            editButton.addEventListener("click", () => {

                // Do not allow another item to be edited simultaneously.
                if (editingItemId !== null) {
                    alert("現在編集中の項目を先に保存するか、キャンセルしてください。");
                    return;
                }

                editingItemId = item.id;

                enableItemEditing(item, itemElement);
            });

            // Delete button.
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-item-button";
            deleteButton.textContent = "削除";

            deleteButton.addEventListener("click", async () => {
                const confirmed = confirm(
                    `「${item.name}」を削除しますか？`
                );

                if (!confirmed) return;

                try {
                    const response = await fetch(
                        `/api/items/${item.id}`,
                        { method: "DELETE" }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.error || "削除に失敗しました。"
                        );
                    }

                    await loadItems();

                } catch (error) {
                    showError(error.message);
                }
            });

            actionElement.append(editButton, deleteButton);
        }

        // Assemble the four columns.
        itemElement.append(
            nameElement,
            locationElement,
            deadlineElement);

        if(actionElement){
            itemElement.appendChild(actionElement);
        }

        itemList.appendChild(itemElement);
    });
}

//Enabling inline editing

function enableItemEditing(item, itemElement) {

    // Clear the normal display contents.
    itemElement.innerHTML = "";

    // Add a class so CSS can identify an editing row.
    itemElement.classList.add("editing");

    // Helper function for creating labelled input fields.
    function createField(labelText, input, id) {
        const field = document.createElement("div");
        field.className = "inline-edit-field";

        const label = document.createElement("label");
        label.textContent = labelText;
        label.htmlFor = id;

        input.id = id;
        input.classList.add("inline-edit-input");

        field.append(label, input);

        return field;
    }

    // Helper function for creating dropdowns.
    function createDropdown(labelText, name, options, selectedValue, id) {
        const select = document.createElement("select");
        select.name = name;
        select.required = true;

        options.forEach(optionData => {
            const option = document.createElement("option");

            option.value = optionData.value;
            option.textContent = optionData.text;

            select.appendChild(option);
        });

        select.value = selectedValue;

        return createField(labelText, select, id);
    }

    // --------------------------------------------------
    // First column: name, image and tag.
    // --------------------------------------------------

    const nameElement = document.createElement("div");
    nameElement.className = "item-name-cell";

    // Existing image preview.
    if (item.image) {
        const image = document.createElement("img");

        image.src = item.image;
        image.alt = `${item.name}の画像`;
        image.className = "item-thumbnail";

        image.addEventListener("click", () => {
            openImageModal(item.image, item.name);
        });

        nameElement.appendChild(image);
    }

    // Name input.
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.name = "name";
    nameInput.value = item.name;
    nameInput.required = true;

    nameElement.appendChild(
        createField("品名", nameInput, `edit-name-${item.id}`)
    );

    // Image input.
    const imageInput = document.createElement("input");
    imageInput.type = "file";
    imageInput.name = "image";
    imageInput.accept = "image/jpeg,image/png,image/webp";

    nameElement.appendChild(
        createField("画像を変更", imageInput, `edit-image-${item.id}`)
    );

    // Tag dropdown.
    const tagOptions = [
        { value: "", text: "選択してください" },
        { value: "貴重品", text: "貴重品" },
        { value: "その他", text: "その他" },
        { value: "文房具", text: "文房具" },
        { value: "電子機器", text: "電子機器" },
        { value: "飲み物", text: "飲み物" },
        { value: "スポーツ", text: "スポーツ" }
    ];

    const tagElement = createDropdown(
        "タグ",
        "tags",
        tagOptions,
        item.tags?.[0] || "",
        `edit-tag-${item.id}`
    );

    nameElement.appendChild(tagElement);

    // --------------------------------------------------
    // Second column: location.
    // --------------------------------------------------

    const locationOptions = [
        { value: "", text: "選択してください" },
        ...[
            "CR11", "CR12", "CR13", "CR14", "CR15",
            "CR21", "CR22", "CR23", "CR24", "CR25",
            "CR31", "CR32", "CR33", "CR34", "CR35",
            "選択1", "選択2", "選択3",
            "コール1", "コール2",
            "体育館", "図書室", "校庭"
        ].map(location => ({
            value: location,
            text: location
        }))
    ];

    const locationElement = createDropdown(
        "発見場所",
        "location",
        locationOptions,
        item.location,
        `edit-location-${item.id}`
    );

    // --------------------------------------------------
    // Third column: deadline.
    // --------------------------------------------------

    const deadlineInput = document.createElement("input");
    deadlineInput.type = "date";
    deadlineInput.name = "deadline";
    deadlineInput.value = item.deadline;
    deadlineInput.required = true;

    const deadlineElement = createField(
        "回収期限",
        deadlineInput,
        `edit-deadline-${item.id}`
    );

    // --------------------------------------------------
    // Fourth column: save and cancel buttons.
    // --------------------------------------------------

    const actionElement = document.createElement("div");
    actionElement.className = "item-actions";

    // Save button.
    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.className = "save-item-button";
    saveButton.textContent = "保存";

    // Cancel button.
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "cancel-inline-edit-button";
    cancelButton.textContent = "キャンセル";

    cancelButton.addEventListener("click", () => {
        editingItemId = null;

        // Restore the original display.
        displayItems(foundItems);
    });

    actionElement.append(saveButton, cancelButton);

    // Assemble the editing row.
    itemElement.append(
        nameElement,
        locationElement,
        deadlineElement,
        actionElement
    );

    // --------------------------------------------------
    // Handle form submission.
    // --------------------------------------------------

    itemElement.addEventListener("submit", async event => {
        event.preventDefault();

        if (editingItemId !== item.id) return;

        const formData = new FormData();

        // Add the text fields.
        formData.append("name", nameInput.value);
        formData.append("location", locationElement.querySelector("select").value);
        formData.append("deadline", deadlineInput.value);
        formData.append("tags", tagElement.querySelector("select").value);

        // Add the image only if a new one was selected.
        if (imageInput.files.length > 0) {
            formData.append("image", imageInput.files[0]);
        }

        saveButton.disabled = true;
        saveButton.textContent = "保存中...";

        await saveItemChanges(item.id, formData, saveButton);
    });
}
//Saving changes

async function saveItemChanges(itemId, formData, saveButton) {

    try {
        const response = await fetch(
            `/api/items/${itemId}`,
            {
                method: "PUT",
                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "更新に失敗しました。"
            );
        }

        // Exit editing mode.
        editingItemId = null;

        // Refresh the current page of items.
        await loadItems(currentPage);

        alert("落とし物を更新しました。");

    } catch (error) {
        // Keep the row in editing mode if saving fails.
        showError(error.message);

    } finally {
        // Re-enable the button if the row still exists.
        saveButton.disabled = false;
        saveButton.textContent = "保存";
    }
}


//Making thumbnails clickable
// Image modal elements.
const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const modalImageName = document.getElementById("modalImageName");
const closeImageModal = document.getElementById("closeImageModal");

// Open the image modal.
function openImageModal(imageSrc, imageName) {
    modalImage.src = imageSrc;
    modalImage.alt = `${imageName}の画像`;
    modalImageName.textContent = imageName;

    imageModal.hidden = false;
}

// Close the image modal.
function closeModal() {
    imageModal.hidden = true;
    modalImage.src = "";
}

// Close button.
closeImageModal.addEventListener("click", closeModal);

// Close when clicking the background.
imageModal.addEventListener("click", (event) => {
    if (event.target === imageModal) {
        closeModal();
    }
});

// Close when pressing Escape.
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !imageModal.hidden) {
        closeModal();
    }
});


// Show / hide the filter panel.
filterButton.addEventListener("click", () => {
    filterPanel.classList.toggle("activeFilter");
});


// Apply filters.
applyFilter.addEventListener("click", () => {
    loadItems(1);
});


// Reset filters and remove the URL search term.
clearFilter.addEventListener("click", () => {
    itemFilter.value = "";
    locationFilter.value = "";
    tagFilter.value = "";

    window.history.replaceState({}, "", "/list");

    loadItems(1);
});


// Show / hide the add-item form.
toggleAddForm.addEventListener("click", () => {
    addItemForm.hidden = !addItemForm.hidden;
});


// Cancel adding an item.
cancelAddForm.addEventListener("click", () => {
    addItemForm.reset();
    addItemForm.hidden = true;
});

// Add active class
toggleAddForm.addEventListener("click", () => {
    addItemForm.classList.toggle("active");
});

cancelAddForm.addEventListener("click", () => {
    addItemForm.classList.remove("active");
});


// Submit a new item to the backend.

addItemForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Includes the text fields and the selected image file.
    const formData = new FormData(addItemForm);

    //debug
    for (const [key, value] of formData.entries()) {
    console.log(
        key,
        value instanceof File
            ? {
                name: value.name,
                type: value.type,
                size: value.size
            }
            : value
    );
}

    try {
        const response = await fetch("/api/items", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "登録に失敗しました。");
            return;
        }

        addItemForm.reset();
        addItemForm.hidden = true;

        // Reload the list from the backend.
        await loadItems();
    } catch (error) {
        console.error("Error adding item:", error);
        alert("サーバーとの通信に失敗しました。");
    }
});

cancelAddForm.addEventListener("click", () => {
    addItemForm.reset();
    addItemForm.hidden = true;
});

document.querySelector("newItemDeadline")

// Start the page.
async function initialisePage() {
    try {
        const loggedIn = await loadUser();

        if (loggedIn) {
            await loadItems();
        }
    } catch (error) {
        showError(error.message);
    }
}

initialisePage();
