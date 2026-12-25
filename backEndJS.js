//Setup packages
const express = require("express");
const port = 3000;
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const bcrypt = require("bcryptjs");
const path = require("path");

const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

//Setup Database
const db = require("./database/database.js");

app.use(express.static(path.join(__dirname, "Public")));


//Creating Sessions

const session = require("express-session");

app.use(session({
    secret: "your-secret-key",
    resave: false,
    saveUninitialized: false
}));

//Check if user has a session
function requireLogin(req, res, next) {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    next();
}

//Adding images

const imagesDir = path.join(__dirname, "Public", "images");

// Create the directory if it does not exist.
fs.mkdirSync(imagesDir, { recursive: true });

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB maximum
    },

    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("JPEG、PNG、WebP形式の画像のみ使用できます。")
            );
        }

        callback(null, true);
    }
});

//Verifying image

function detectImageType(buffer) {
    // JPEG
    if (
        buffer.length >= 3 &&
        buffer[0] === 0xFF &&
        buffer[1] === 0xD8 &&
        buffer[2] === 0xFF
    ) {
        return {
            mime: "image/jpeg",
            extension: ".jpg"
        };
    }

    // PNG
    if (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(
            Buffer.from([
                0x89, 0x50, 0x4E, 0x47,
                0x0D, 0x0A, 0x1A, 0x0A
            ])
        )
    ) {
        return {
            mime: "image/png",
            extension: ".png"
        };
    }

    // WebP
    if (
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
        return {
            mime: "image/webp",
            extension: ".webp"
        };
    }

    return null;
}



//Creating pages
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "Public", "Views", "homePage.html"));
});

app.get("/list", requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, "Public", "Views", "list.html"));
});

app.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "Public", "Views", "loginPage.html"));
});

//Generating bcrypt hash
/*
async function createHash() {
    const hash = await bcrypt.hash("123", 10);
    console.log(`student: ${hash}`);
    const hash = await bcrypt.hash("456", 10);
    console.log(`teacher: ${hash}`);
}

createHash();*/

//Test user
const testUser = [
    {
        loginId: "ABC",
        role: "student",
        passwordHash: "$2b$10$O9qxTBD1QmhAmyAZ6PLP0OlsKN0yNUxhY7sCgGang04mmx3u3VKc2"
    },
    {
        loginId: "DEF",
        passwordHash: "$2b$10$gEpWulCjy4h74gWtyIOaoumDrqh.z0pytnH8hllaQHy9NFhASEycK",
        role: "teacher"
    }
];




app.post("/login", async (req, res) => {
    const { loginId, password } = req.body;

    // Find the user whose login ID matches the input
    const user = testUser.find(
        user => user.loginId === loginId
    );

    console.log("Entered login ID:", loginId);
    console.log("User found:", !!user);

    // Reject the login if no matching user exists
    if (!user) {
        console.log("LOGIN ID FAILED");
        return res.send("ログイン情報が正しくありません。");
    }

    // Check whether the password matches the stored hash
    const passwordCorrect = await bcrypt.compare(
        password,
        user.passwordHash
    );

    console.log("Password correct:", passwordCorrect);

    if (!passwordCorrect) {
        console.log("PASSWORD FAILED");
        return res.send("ログイン情報が正しくありません。");
    }

    console.log("LOGIN SUCCESSFUL");

    // Store the authenticated user's details in the session
    req.session.user = {
        loginId: user.loginId,
        role: user.role
    };

    res.redirect("/");
});


//Logout feature
app.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).send("ログアウトに失敗しました。");
        }

        res.redirect("/login");
    });
});

//Endpoint to access login details 
app.get("/api/user", (req, res) => {
    if (!req.session.user) {
        return res.json({
            loggedIn: false
        });
    }

    res.json({
        loggedIn: true,
        role: req.session.user.role,
        loginId: req.session.user.loginId
    });
});

//Create teacher only permissions
function requireTeacher(req, res, next) {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    if (req.session.user.role !== "teacher") {
        return res.status(403).send("この操作を行う権限がありません。");
    }

    next();
}

// Retrieve item list with pagination

app.get("/api/items", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "ログインしてください。"
        });
    }

    try {
        const itemsPerPage = 5;

        // 1. Retrieve query parameters
        let page = Number.parseInt(req.query.page, 10) || 1;

        const search = req.query.search || "";
        const name = req.query.name || "";
        const location = req.query.location || "";
        const tag = req.query.tag || "";

        // 2. Construct SQL conditions
        const conditions = [];
        const values = [];

        if (search) {
            conditions.push(`
                (
                    name LIKE ?
                    OR location LIKE ?
                    OR tag LIKE ?
                )
            `);

            const keyword = `%${search}%`;

            values.push(keyword, keyword, keyword);
        }

        if (name) {
            conditions.push("name LIKE ?");
            values.push(`%${name}%`);
        }

        if (location) {
            conditions.push("location = ?");
            values.push(location);
        }

        if (tag) {
            conditions.push("tag = ?");
            values.push(tag);
        }

        // 3. Construct WHERE clause
        const whereClause = conditions.length > 0
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        // 4. Count matching records
        const totalItems = db.prepare(`
            SELECT COUNT(*) AS count
            FROM items
            ${whereClause}
        `).get(...values).count;

        // 5. Calculate pagination
        const totalPages = Math.ceil(totalItems / itemsPerPage);

        page = Math.max(1, Math.min(
            page,
            Math.max(totalPages, 1)
        ));

        const offset = (page - 1) * itemsPerPage;

        // 6. Retrieve the requested page
        const items = db.prepare(`
            SELECT *
            FROM items
            ${whereClause}
            ORDER BY deadline ASC, id ASC
            LIMIT ? OFFSET ?
        `).all(...values, itemsPerPage, offset);

        // 7. Preserve frontend compatibility
        const formattedItems = items.map(item => ({
            ...item,
            tags: [item.tag]
        }));

        // 8. Send response
        res.json({
            items: formattedItems,
            currentPage: page,
            totalPages: totalPages,
            totalItems: totalItems,
            itemsPerPage: itemsPerPage
        });

    } catch (error) {
        console.error("Error retrieving items:", error);

        res.status(500).json({
            error: "落とし物を取得できませんでした。"
        });
    }
});


// Add item
    app.post(
        "/api/items",
        requireTeacher,

        (req, res, next) => {
            upload.single("image")(req, res, (err) => {
                if (err) {
                    return res.status(400).json({
                        error: err.message
                    });
                }

                next();
            });
        },

        async (req, res) => {
            let imageUrl = null;

            try {
                const { name, location, deadline, tags } = req.body;

                // Validate required fields
                if (
                    typeof name !== "string" ||
                    !name.trim() ||
                    typeof location !== "string" ||
                    !location.trim() ||
                    typeof deadline !== "string" ||
                    !deadline.trim() ||
                    typeof tags !== "string" ||
                    !tags.trim()
                ) {
                    return res.status(400).json({
                        error: "すべての項目を入力してください。"
                    });
                }

                // Process uploaded image
                if (req.file) {
                    const imageType = detectImageType(req.file.buffer);

                    if (
                        !imageType ||
                        imageType.mime !== req.file.mimetype
                    ) {
                        return res.status(400).json({
                            error: "有効なJPEG、PNG、WebP画像を選択してください。"
                        });
                    }

                    const filename =
                        crypto.randomUUID() + imageType.extension;

                    const imagePath = path.join(imagesDir, filename);

                    await fs.promises.writeFile(
                        imagePath,
                        req.file.buffer,
                        { flag: "wx" }
                    );

                    imageUrl = `/images/${filename}`;
                }

                // Insert item into SQLite
                const result = db.prepare(`
                    INSERT INTO items (name, location, deadline, tag, image)
                    VALUES (?, ?, ?, ?, ?)
                `).run(
                    name.trim(),
                    location.trim(),
                    deadline.trim(),
                    tags.trim(),
                    imageUrl
                );

                // Format response for frontend
                const newItem = {
                    id: Number(result.lastInsertRowid),
                    name: name.trim(),
                    location: location.trim(),
                    deadline: deadline.trim(),
                    tags: [tags.trim()],
                    image: imageUrl
                };

                res.status(201).json(newItem);

            } catch (error) {
                console.error("Error adding item:", error);

                // Remove uploaded image if database insertion failed
                if (imageUrl) {
                    const filename = path.basename(imageUrl);
                    const imagePath = path.join(imagesDir, filename);

                    try {
                        await fs.promises.unlink(imagePath);
                    } catch (cleanupError) {
                        console.error("Could not remove uploaded image:", cleanupError);
                    }
                }

                res.status(500).json({
                    error: "落とし物を登録できませんでした。"
                });
            }
        }
    );

// Edit item
app.put(
    "/api/items/:id",
    requireTeacher,

    (req, res, next) => {
        upload.single("image")(req, res, (err) => {
            if (err) {
                return res.status(400).json({
                    error: err.message
                });
            }

            next();
        });
    },

    async (req, res) => {
        const itemId = Number(req.params.id);
        let newImageUrl = null;

        try {
            // Find the existing item
            const existingItem = db.prepare(`
                SELECT * FROM items WHERE id = ?
            `).get(itemId);

            if (!existingItem) {
                return res.status(404).json({
                    error: "落とし物が見つかりません。"
                });
            }

            const { name, location, deadline, tags } = req.body;

            // Validate required fields
            if (
                typeof name !== "string" ||
                !name.trim() ||
                typeof location !== "string" ||
                !location.trim() ||
                typeof deadline !== "string" ||
                !deadline.trim() ||
                typeof tags !== "string" ||
                !tags.trim()
            ) {
                return res.status(400).json({
                    error: "すべての項目を入力してください。"
                });
            }

            // Process a new image, if one was uploaded
            if (req.file) {
                const imageType = detectImageType(req.file.buffer);

                if (
                    !imageType ||
                    imageType.mime !== req.file.mimetype
                ) {
                    return res.status(400).json({
                        error: "有効なJPEG、PNG、WebP画像を選択してください。"
                    });
                }

                const filename =
                    crypto.randomUUID() + imageType.extension;

                const imagePath = path.join(imagesDir, filename);

                await fs.promises.writeFile(
                    imagePath,
                    req.file.buffer,
                    { flag: "wx" }
                );

                newImageUrl = `/images/${filename}`;
            }

            // Keep the existing image if no new image was uploaded
            const imageUrl = newImageUrl || existingItem.image;

            // Update the database record
            db.prepare(`
                UPDATE items
                SET name = ?, location = ?, deadline = ?, tag = ?, image = ?
                WHERE id = ?
            `).run(
                name.trim(),
                location.trim(),
                deadline.trim(),
                tags.trim(),
                imageUrl,
                itemId
            );

            // Remove the old image if it was replaced
            if (newImageUrl && existingItem.image) {
                const oldFilename = path.basename(existingItem.image);
                const oldImagePath = path.join(imagesDir, oldFilename);

                try {
                    await fs.promises.unlink(oldImagePath);
                } catch (error) {
                    if (error.code !== "ENOENT") {
                        console.error("Could not remove old image:", error);
                    }
                }
            }

            res.json({
                message: "落とし物を更新しました。"
            });

        } catch (error) {
            console.error("Error updating item:", error);

            // Clean up a newly uploaded image if the update failed
            if (newImageUrl) {
                const filename = path.basename(newImageUrl);
                const imagePath = path.join(imagesDir, filename);

                try {
                    await fs.promises.unlink(imagePath);
                } catch (cleanupError) {
                    console.error("Could not remove new image:", cleanupError);
                }
            }

            res.status(500).json({
                error: "落とし物を更新できませんでした。"
            });
        }
    }
);


    // Delete item
    app.delete("/api/items/:id", requireTeacher, async (req, res) => {
        const itemId = Number(req.params.id);

        try {
            // Find the item in SQLite
            const item = db.prepare(`
                SELECT * FROM items WHERE id = ?
            `).get(itemId);

            if (!item) {
                return res.status(404).json({
                    error: "落とし物が見つかりません。"
                });
            }

            // Delete the database record
            db.prepare(`
                DELETE FROM items WHERE id = ?
            `).run(itemId);

            // Delete the associated image, if one exists
            if (item.image) {
                const filename = path.basename(item.image);
                const imagePath = path.join(imagesDir, filename);

                try {
                    await fs.promises.unlink(imagePath);
                } catch (error) {
                    if (error.code !== "ENOENT") {
                        console.error("Could not delete image:", error);
                    }
                }
            }

            res.json({
                message: "落とし物を削除しました。"
            });

        } catch (error) {
            console.error("Error deleting item:", error);

            res.status(500).json({
                error: "落とし物を削除できませんでした。"
            });
        }
    });




app.listen(port, function () {
    console.log(`Example app listening on port ${port}!`);
});