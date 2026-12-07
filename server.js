const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { MongoClient, ObjectId } = require("mongodb");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const DATABASE_NAME = "luma";
const TOKEN_COOKIE_NAME = "luma_token";


// ========================================
// REQUIRED ENVIRONMENT VARIABLES
// ========================================

const requiredEnvironmentVariables = [
    "GEMINI_API_KEY",
    "MONGODB_URI",
    "JWT_SECRET"
];

const missingEnvironmentVariables =
    requiredEnvironmentVariables.filter(
        (variableName) =>
            !process.env[variableName]
    );

if (missingEnvironmentVariables.length > 0) {
    console.error(
        `Missing environment variables: ${missingEnvironmentVariables.join(", ")}`
    );
}


// ========================================
// GEMINI
// ========================================

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});


// ========================================
// MONGODB
// ========================================

const mongoClient = new MongoClient(
    process.env.MONGODB_URI
);

let database;
let usersCollection;
let generationsCollection;

async function connectToDatabase() {
    await mongoClient.connect();

    database =
        mongoClient.db(DATABASE_NAME);

    usersCollection =
        database.collection("users");

    generationsCollection =
        database.collection("generations");

    await usersCollection.createIndex(
        {
            email: 1
        },
        {
            unique: true
        }
    );

    await generationsCollection.createIndex({
        userId: 1,
        createdAt: -1
    });

    console.log(
        "Connected to MongoDB Atlas."
    );
}


// ========================================
// MIDDLEWARE
// ========================================

app.use(
    express.json({
        limit: "1mb"
    })
);

app.use(
    express.static(
        path.join(
            __dirname,
            "public"
        )
    )
);


// ========================================
// GENERAL HELPERS
// ========================================

function cleanText(
    value,
    maximumLength = 2000
) {
    if (typeof value !== "string") {
        return "";
    }

    return value
        .trim()
        .slice(0, maximumLength);
}


function normalizeEmail(value) {
    return cleanText(
        value,
        254
    ).toLowerCase();
}


function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
    );
}


function normalizeOption(
    value,
    allowedValues,
    fallback
) {
    const cleanedValue =
        cleanText(
            value,
            50
        );

    return allowedValues.includes(
        cleanedValue
    )
        ? cleanedValue
        : fallback;
}


function serializeUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt
    };
}


function serializeGeneration(item) {
    return {
        id: item._id.toString(),
        title: item.title,
        topic: item.topic,
        contentType: item.contentType,
        tone: item.tone,
        length: item.length,
        content: item.content,
        saved: Boolean(item.saved),
        createdAt: item.createdAt,
        updatedAt:
            item.updatedAt || null,
        savedAt:
            item.savedAt || null
    };
}


// ========================================
// COOKIE HELPERS
// ========================================

function parseCookies(request) {
    const cookieHeader =
        request.headers.cookie || "";

    return cookieHeader
        .split(";")
        .map((cookie) =>
            cookie.trim()
        )
        .filter(Boolean)
        .reduce(
            (
                cookies,
                cookie
            ) => {
                const separatorIndex =
                    cookie.indexOf("=");

                if (separatorIndex === -1) {
                    return cookies;
                }

                const name =
                    cookie.slice(
                        0,
                        separatorIndex
                    );

                const value =
                    cookie.slice(
                        separatorIndex + 1
                    );

                cookies[name] =
                    decodeURIComponent(value);

                return cookies;
            },
            {}
        );
}


function createAuthenticationToken(user) {
    return jwt.sign(
        {
            userId:
                user._id.toString(),

            email:
                user.email
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );
}


function setAuthenticationCookie(
    response,
    token
) {
    const isProduction =
        process.env.NODE_ENV ===
        "production";

    const cookieParts = [
        `${TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}`,
        "HttpOnly",
        "Path=/",
        "SameSite=Lax",
        `Max-Age=${7 * 24 * 60 * 60}`
    ];

    if (isProduction) {
        cookieParts.push("Secure");
    }

    response.setHeader(
        "Set-Cookie",
        cookieParts.join("; ")
    );
}


function clearAuthenticationCookie(
    response
) {
    const isProduction =
        process.env.NODE_ENV ===
        "production";

    const cookieParts = [
        `${TOKEN_COOKIE_NAME}=`,
        "HttpOnly",
        "Path=/",
        "SameSite=Lax",
        "Max-Age=0"
    ];

    if (isProduction) {
        cookieParts.push("Secure");
    }

    response.setHeader(
        "Set-Cookie",
        cookieParts.join("; ")
    );
}


// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

async function requireAuthentication(
    request,
    response,
    next
) {
    try {
        const cookies =
            parseCookies(request);

        const token =
            cookies[
                TOKEN_COOKIE_NAME
            ];

        if (!token) {
            return response
                .status(401)
                .json({
                    message:
                        "Please log in to continue."
                });
        }

        const decodedToken =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );

        if (
            !ObjectId.isValid(
                decodedToken.userId
            )
        ) {
            clearAuthenticationCookie(
                response
            );

            return response
                .status(401)
                .json({
                    message:
                        "Your session is invalid. Please log in again."
                });
        }

        const user =
            await usersCollection.findOne({
                _id:
                    new ObjectId(
                        decodedToken.userId
                    )
            });

        if (!user) {
            clearAuthenticationCookie(
                response
            );

            return response
                .status(401)
                .json({
                    message:
                        "Your account could not be found."
                });
        }

        request.user = user;

        next();

    } catch (error) {
        clearAuthenticationCookie(
            response
        );

        return response
            .status(401)
            .json({
                message:
                    "Your session has expired. Please log in again."
            });
    }
}


// ========================================
// GENERATION RATE LIMIT
// ========================================

const requestTracker =
    new Map();

const RATE_LIMIT_WINDOW =
    60 * 1000;

const RATE_LIMIT_MAX = 10;

function generationRateLimit(
    request,
    response,
    next
) {
    const identifier =
        request.user?._id?.toString() ||
        request.ip ||
        "unknown";

    const currentTime =
        Date.now();

    const previousRequests =
        requestTracker.get(
            identifier
        ) || [];

    const recentRequests =
        previousRequests.filter(
            (timestamp) =>
                currentTime -
                    timestamp <
                RATE_LIMIT_WINDOW
        );

    if (
        recentRequests.length >=
        RATE_LIMIT_MAX
    ) {
        return response
            .status(429)
            .json({
                message:
                    "You're generating too quickly. Please wait a moment and try again."
            });
    }

    recentRequests.push(
        currentTime
    );

    requestTracker.set(
        identifier,
        recentRequests
    );

    next();
}


// ========================================
// AI PROMPT
// ========================================

function buildPrompt({
    topic,
    contentType,
    tone,
    length
}) {
    const lengthInstructions = {
        Short:
            "Keep the result concise, approximately 60 to 100 words when appropriate.",

        Medium:
            "Use a moderate length, approximately 120 to 220 words when appropriate.",

        Long:
            "Create a detailed result, approximately 250 to 400 words when appropriate."
    };

    const typeInstructions = {
        "LinkedIn Post":
            "Write a polished LinkedIn post that sounds natural, credible, and suitable for a professional audience.",

        Email:
            "Write a complete email body with an appropriate greeting and closing. Do not invent recipient names.",

        "Blog Section":
            "Write a well-structured blog section with clear paragraphs and an engaging opening.",

        "Product Description":
            "Write a clear and persuasive product description focused on benefits without inventing unsupported facts.",

        Caption:
            "Write an engaging social media caption that feels natural and concise."
    };

    return `
You are the writing engine inside a professional AI content workspace called Luma.

Create content using the user's instructions below.

CONTENT TYPE:
${contentType}

TONE:
${tone}

LENGTH:
${length}

TOPIC AND INSTRUCTIONS:
${topic}

REQUIREMENTS:
- ${typeInstructions[contentType]}
- ${lengthInstructions[length]}
- Use a ${tone.toLowerCase()} tone.
- Return only the finished content.
- Do not explain your process.
- Do not wrap the entire result in quotation marks.
- Do not invent personal achievements, statistics, companies, people, dates, prices, or factual claims that the user did not provide.
`.trim();
}


// ========================================
// HEALTH CHECK
// ========================================

app.get(
    "/api/health",
    (request, response) => {
        response.json({
            status: "ok",
            database:
                database
                    ? "connected"
                    : "disconnected",

            service:
                "Luma AI Content Workspace"
        });
    }
);


// ========================================
// REGISTER
// ========================================

app.post(
    "/api/auth/register",
    async (
        request,
        response
    ) => {
        try {
            const name =
                cleanText(
                    request.body.name,
                    80
                );

            const email =
                normalizeEmail(
                    request.body.email
                );

            const password =
                typeof request.body.password ===
                "string"
                    ? request.body.password
                    : "";

            if (name.length < 2) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Please enter your full name."
                    });
            }

            if (
                !isValidEmail(
                    email
                )
            ) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Please enter a valid email address."
                    });
            }

            if (
                password.length < 8
            ) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Your password must be at least 8 characters."
                    });
            }

            if (
                password.length > 128
            ) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Your password is too long."
                    });
            }

            const existingUser =
                await usersCollection.findOne({
                    email
                });

            if (existingUser) {
                return response
                    .status(409)
                    .json({
                        message:
                            "An account with this email already exists."
                    });
            }

            const passwordHash =
                await bcrypt.hash(
                    password,
                    12
                );

            const currentTime =
                new Date();

            const newUser = {
                name,
                email,
                passwordHash,

                preferences: {
                    tone:
                        "Professional",

                    length:
                        "Medium"
                },

                createdAt:
                    currentTime,

                updatedAt:
                    currentTime
            };

            const result =
                await usersCollection.insertOne(
                    newUser
                );

            newUser._id =
                result.insertedId;

            const token =
                createAuthenticationToken(
                    newUser
                );

            setAuthenticationCookie(
                response,
                token
            );

            return response
                .status(201)
                .json({
                    user:
                        serializeUser(
                            newUser
                        )
                });

        } catch (error) {
            console.error(
                "Registration error:",
                error
            );

            if (
                error?.code === 11000
            ) {
                return response
                    .status(409)
                    .json({
                        message:
                            "An account with this email already exists."
                    });
            }

            return response
                .status(500)
                .json({
                    message:
                        "Your account could not be created. Please try again."
                });
        }
    }
);


// ========================================
// LOGIN
// ========================================

app.post(
    "/api/auth/login",
    async (
        request,
        response
    ) => {
        try {
            const email =
                normalizeEmail(
                    request.body.email
                );

            const password =
                typeof request.body.password ===
                "string"
                    ? request.body.password
                    : "";

            if (
                !email ||
                !password
            ) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Please enter your email and password."
                    });
            }

            const user =
                await usersCollection.findOne({
                    email
                });

            if (!user) {
                return response
                    .status(401)
                    .json({
                        message:
                            "The email or password is incorrect."
                    });
            }

            const passwordMatches =
                await bcrypt.compare(
                    password,
                    user.passwordHash
                );

            if (!passwordMatches) {
                return response
                    .status(401)
                    .json({
                        message:
                            "The email or password is incorrect."
                    });
            }

            const token =
                createAuthenticationToken(
                    user
                );

            setAuthenticationCookie(
                response,
                token
            );

            return response.json({
                user:
                    serializeUser(user)
            });

        } catch (error) {
            console.error(
                "Login error:",
                error
            );

            return response
                .status(500)
                .json({
                    message:
                        "You could not be logged in. Please try again."
                });
        }
    }
);


// ========================================
// LOGOUT
// ========================================

app.post(
    "/api/auth/logout",
    (
        request,
        response
    ) => {
        clearAuthenticationCookie(
            response
        );

        response.json({
            message:
                "You have been logged out."
        });
    }
);


// ========================================
// CURRENT USER
// ========================================

app.get(
    "/api/auth/me",
    requireAuthentication,
    (
        request,
        response
    ) => {
        response.json({
            user:
                serializeUser(
                    request.user
                ),

            preferences:
                request.user
                    .preferences || {
                    tone:
                        "Professional",

                    length:
                        "Medium"
                }
        });
    }
);


// ========================================
// SAVE USER PREFERENCES
// ========================================

app.put(
    "/api/preferences",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        const tone =
            normalizeOption(
                request.body.tone,
                [
                    "Professional",
                    "Friendly",
                    "Casual",
                    "Persuasive"
                ],
                "Professional"
            );

        const length =
            normalizeOption(
                request.body.length,
                [
                    "Short",
                    "Medium",
                    "Long"
                ],
                "Medium"
            );

        await usersCollection.updateOne(
            {
                _id:
                    request.user._id
            },
            {
                $set: {
                    preferences: {
                        tone,
                        length
                    },

                    updatedAt:
                        new Date()
                }
            }
        );

        response.json({
            preferences: {
                tone,
                length
            }
        });
    }
);


// ========================================
// GENERATE CONTENT
// ========================================

app.post(
    "/api/generate",
    requireAuthentication,
    generationRateLimit,
    async (
        request,
        response
    ) => {
        try {
            const topic =
                cleanText(
                    request.body.topic,
                    2000
                );

            const contentType =
                normalizeOption(
                    request.body.contentType,
                    [
                        "LinkedIn Post",
                        "Email",
                        "Blog Section",
                        "Product Description",
                        "Caption"
                    ],
                    "LinkedIn Post"
                );

            const tone =
                normalizeOption(
                    request.body.tone,
                    [
                        "Professional",
                        "Friendly",
                        "Casual",
                        "Persuasive"
                    ],
                    "Professional"
                );

            const length =
                normalizeOption(
                    request.body.length,
                    [
                        "Short",
                        "Medium",
                        "Long"
                    ],
                    "Medium"
                );

            if (!topic) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Please tell Luma what you want to create."
                    });
            }

            if (
                topic.length < 5
            ) {
                return response
                    .status(400)
                    .json({
                        message:
                            "Please provide a little more detail."
                    });
            }

            const prompt =
                buildPrompt({
                    topic,
                    contentType,
                    tone,
                    length
                });

            const aiResponse =
                await ai.models.generateContent({
                    model:
                        "gemini-3.5-flash-lite",

                    contents:
                        prompt
                });

            const generatedText =
                aiResponse.text?.trim();

            if (!generatedText) {
                throw new Error(
                    "The AI returned an empty result."
                );
            }

            const currentTime =
                new Date();

            const generation = {
                userId:
                    request.user._id,

                title:
                    topic.length > 55
                        ? `${topic.slice(
                              0,
                              55
                          )}...`
                        : topic,

                topic,
                contentType,
                tone,
                length,

                content:
                    generatedText,

                saved:
                    false,

                createdAt:
                    currentTime,

                updatedAt:
                    currentTime,

                savedAt:
                    null
            };

            const result =
                await generationsCollection.insertOne(
                    generation
                );

            generation._id =
                result.insertedId;

            return response
                .status(201)
                .json(
                    serializeGeneration(
                        generation
                    )
                );

        } catch (error) {
            console.error(
                "Generation error:",
                error
            );

            const errorMessage =
                String(
                    error?.message || ""
                ).toLowerCase();

            if (
                error?.status === 429 ||
                errorMessage.includes(
                    "quota"
                ) ||
                errorMessage.includes(
                    "rate limit"
                )
            ) {
                return response
                    .status(429)
                    .json({
                        message:
                            "The free AI usage limit has been reached temporarily. Please wait and try again."
                    });
            }

            if (
                error?.status === 404 ||
                errorMessage.includes(
                    "not_found"
                )
            ) {
                return response
                    .status(502)
                    .json({
                        message:
                            "The selected AI model is currently unavailable."
                    });
            }

            if (
                errorMessage.includes(
                    "api key"
                ) ||
                errorMessage.includes(
                    "authentication"
                )
            ) {
                return response
                    .status(500)
                    .json({
                        message:
                            "The AI service could not be authenticated."
                    });
            }

            return response
                .status(500)
                .json({
                    message:
                        "Content could not be generated right now. Please try again."
                });
        }
    }
);


// ========================================
// GET HISTORY
// ========================================

app.get(
    "/api/history",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        const history =
            await generationsCollection
                .find({
                    userId:
                        request.user._id
                })
                .sort({
                    createdAt: -1
                })
                .limit(100)
                .toArray();

        response.json(
            history.map(
                serializeGeneration
            )
        );
    }
);


// ========================================
// UPDATE GENERATED CONTENT
// ========================================

app.put(
    "/api/history/:id",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        if (
            !ObjectId.isValid(
                request.params.id
            )
        ) {
            return response
                .status(400)
                .json({
                    message:
                        "Invalid content ID."
                });
        }

        const content =
            cleanText(
                request.body.content,
                10000
            );

        if (!content) {
            return response
                .status(400)
                .json({
                    message:
                        "Content cannot be empty."
                });
        }

        const generationId =
            new ObjectId(
                request.params.id
            );

        const result =
            await generationsCollection.findOneAndUpdate(
                {
                    _id:
                        generationId,

                    userId:
                        request.user._id
                },
                {
                    $set: {
                        content,
                        updatedAt:
                            new Date()
                    }
                },
                {
                    returnDocument:
                        "after"
                }
            );

        const updatedGeneration =
            result?.value || result;

        if (
            !updatedGeneration ||
            !updatedGeneration._id
        ) {
            return response
                .status(404)
                .json({
                    message:
                        "The draft could not be found."
                });
        }

        response.json(
            serializeGeneration(
                updatedGeneration
            )
        );
    }
);


// ========================================
// DELETE ONE HISTORY ITEM
// ========================================

app.delete(
    "/api/history/:id",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        if (
            !ObjectId.isValid(
                request.params.id
            )
        ) {
            return response
                .status(400)
                .json({
                    message:
                        "Invalid content ID."
                });
        }

        const result =
            await generationsCollection.deleteOne({
                _id:
                    new ObjectId(
                        request.params.id
                    ),

                userId:
                    request.user._id
            });

        if (
            result.deletedCount === 0
        ) {
            return response
                .status(404)
                .json({
                    message:
                        "The history item could not be found."
                });
        }

        response.json({
            message:
                "History item deleted."
        });
    }
);


// ========================================
// CLEAR USER HISTORY
// ========================================

app.delete(
    "/api/history",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        await generationsCollection.deleteMany({
            userId:
                request.user._id
        });

        response.json({
            message:
                "Your history was cleared."
        });
    }
);


// ========================================
// GET SAVED CONTENT
// ========================================

app.get(
    "/api/saved",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        const savedItems =
            await generationsCollection
                .find({
                    userId:
                        request.user._id,

                    saved:
                        true
                })
                .sort({
                    savedAt: -1
                })
                .toArray();

        response.json(
            savedItems.map(
                serializeGeneration
            )
        );
    }
);


// ========================================
// SAVE CONTENT
// ========================================

app.post(
    "/api/saved",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        const id =
            cleanText(
                request.body.id,
                100
            );

        if (
            !ObjectId.isValid(id)
        ) {
            return response
                .status(400)
                .json({
                    message:
                        "Invalid content ID."
                });
        }

        const result =
            await generationsCollection.findOneAndUpdate(
                {
                    _id:
                        new ObjectId(id),

                    userId:
                        request.user._id
                },
                {
                    $set: {
                        saved:
                            true,

                        savedAt:
                            new Date()
                    }
                },
                {
                    returnDocument:
                        "after"
                }
            );

        const savedGeneration =
            result?.value || result;

        if (
            !savedGeneration ||
            !savedGeneration._id
        ) {
            return response
                .status(404)
                .json({
                    message:
                        "The draft could not be found."
                });
        }

        response
            .status(201)
            .json(
                serializeGeneration(
                    savedGeneration
                )
            );
    }
);


// ========================================
// REMOVE SAVED STATUS
// ========================================

app.delete(
    "/api/saved/:id",
    requireAuthentication,
    async (
        request,
        response
    ) => {
        if (
            !ObjectId.isValid(
                request.params.id
            )
        ) {
            return response
                .status(400)
                .json({
                    message:
                        "Invalid content ID."
                });
        }

        const result =
            await generationsCollection.updateOne(
                {
                    _id:
                        new ObjectId(
                            request.params.id
                        ),

                    userId:
                        request.user._id
                },
                {
                    $set: {
                        saved:
                            false,

                        savedAt:
                            null
                    }
                }
            );

        if (
            result.matchedCount === 0
        ) {
            return response
                .status(404)
                .json({
                    message:
                        "The saved draft could not be found."
                });
        }

        response.json({
            message:
                "Draft removed from saved content."
        });
    }
);


// ========================================
// UNKNOWN API ROUTE
// ========================================

app.use(
    "/api",
    (
        request,
        response
    ) => {
        response
            .status(404)
            .json({
                message:
                    "API route not found."
            });
    }
);


// ========================================
// FRONTEND FALLBACK
// ========================================

app.get(
    /.*/,
    (
        request,
        response
    ) => {
        response.sendFile(
            path.join(
                __dirname,
                "public",
                "index.html"
            )
        );
    }
);


// ========================================
// GLOBAL ERROR HANDLER
// ========================================

app.use(
    (
        error,
        request,
        response,
        next
    ) => {
        console.error(
            "Server error:",
            error
        );

        response
            .status(500)
            .json({
                message:
                    "Something went wrong on the server."
            });
    }
);


// ========================================
// START APPLICATION
// ========================================

async function startApplication() {
    try {
        await connectToDatabase();

        app.listen(
            PORT,
            () => {
                console.log(
                    `Luma running at http://localhost:${PORT}`
                );
            }
        );

    } catch (error) {
        console.error(
            "Luma could not start:",
            error
        );

        process.exit(1);
    }
}


async function closeApplication() {
    try {
        await mongoClient.close();
    } finally {
        process.exit(0);
    }
}


process.on(
    "SIGINT",
    closeApplication
);

process.on(
    "SIGTERM",
    closeApplication
);


startApplication();