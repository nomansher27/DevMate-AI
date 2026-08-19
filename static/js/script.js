/* =========================================================
   DEVMATE AI
   Main Front-End Application Logic
========================================================= */


/* =========================
   DOM ELEMENTS
========================= */

const userInput =
    document.getElementById("userInput");

const sendBtn =
    document.getElementById("sendBtn");

const newChatBtn =
    document.getElementById("newChatBtn");

const chatArea =
    document.getElementById("chatArea");

const chatHistoryList =
    document.getElementById("chatHistoryList");

const chatTitle =
    document.getElementById("chatTitle");

const clearHistoryBtn =
    document.getElementById("clearHistoryBtn");

const exportChatBtn =
    document.getElementById("exportChatBtn");

const themeToggle =
    document.getElementById("themeToggle");

const mobileMenuBtn =
    document.getElementById("mobileMenuBtn");

const mobileCloseBtn =
    document.getElementById("mobileCloseBtn");

const sidebar =
    document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");

const previewOverlay =
    document.getElementById("previewOverlay");

const previewFrame =
    document.getElementById("previewFrame");

const closePreviewBtn =
    document.getElementById("closePreviewBtn");

const openPreviewTabBtn =
    document.getElementById("openPreviewTabBtn");


const actionCards =
    document.querySelectorAll(".action-card");

const frameworkButtons =
    document.querySelectorAll(".framework-btn");


/* =========================
   APP STATE
========================= */

let chatHistory = [];

let savedChats =
    JSON.parse(
        localStorage.getItem("devmateChats")
    ) || [];

let currentChatId = null;

let currentPreviewHTML = "";


/* =========================================================
   SEND MESSAGE
========================================================= */

async function sendMessage() {

    const message =
        userInput.value.trim();


    if (!message) {
        return;
    }


    if (!currentChatId) {

        createNewSavedChat(message);

    }


    chatArea.classList.add(
        "chat-started"
    );


    addMessageToScreen(
        "user",
        message
    );


    userInput.value = "";

    autoResizeTextarea();


    userInput.disabled = true;

    sendBtn.disabled = true;


    const thinkingMessage =
        createThinkingMessage();


    chatArea.appendChild(
        thinkingMessage
    );


    scrollToBottom();


    try {

        const response =
            await fetch(
                "/chat",
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            message:
                                message,

                            history:
                                chatHistory

                        })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            thinkingMessage
                .querySelector(
                    ".message-content"
                )
                .textContent =
                data.error ||
                "Something went wrong.";

            return;
        }


        const contentElement =
            thinkingMessage.querySelector(
                ".message-content"
            );


        contentElement.innerHTML =
            formatAIResponse(
                data.reply
            );


        addMessageTools(
            thinkingMessage,
            data.reply
        );


        activateCodeButtons(
            thinkingMessage
        );


        chatHistory.push({

            role:
                "user",

            content:
                message

        });


        chatHistory.push({

            role:
                "assistant",

            content:
                data.reply

        });


        if (
            chatHistory.length > 20
        ) {

            chatHistory =
                chatHistory.slice(-20);

        }


        updateCurrentSavedChat();

        saveChats();

        renderChatHistory();

        scrollToBottom();

    }

    catch (error) {

        thinkingMessage
            .querySelector(
                ".message-content"
            )
            .textContent =
            "Unable to connect to DevMate AI.";


        console.error(error);

    }

    finally {

        userInput.disabled =
            false;

        sendBtn.disabled =
            false;

        userInput.focus();

    }

}


/* =========================================================
   CREATE FIRST CHAT
========================================================= */

function createNewSavedChat(
    firstMessage
) {

    currentChatId =
        Date.now().toString();


    const chat = {

        id:
            currentChatId,

        title:
            createChatTitle(
                firstMessage
            ),

        messages:
            []

    };


    savedChats.unshift(chat);


    chatTitle.textContent =
        chat.title;


    saveChats();

    renderChatHistory();

}


/* =========================================================
   MESSAGE RENDERING
========================================================= */

function addMessageToScreen(
    role,
    content
) {

    const message =
        document.createElement(
            "div"
        );


    message.className =
        role === "user"
            ? "message user-message"
            : "message ai-message";


    const label =
        role === "user"
            ? "You"
            : "DevMate AI";


    message.innerHTML = `

        <div class="message-label">
            ${label}
        </div>

        <div class="message-content">
            ${
                role === "user"
                    ? escapeHTML(content)
                    : formatAIResponse(content)
            }
        </div>

    `;


    if (
        role === "assistant"
    ) {

        addMessageTools(
            message,
            content
        );

    }


    chatArea.appendChild(
        message
    );


    if (
        role === "assistant"
    ) {

        activateCodeButtons(
            message
        );

    }

}


/* =========================================================
   THINKING MESSAGE
========================================================= */

function createThinkingMessage() {

    const message =
        document.createElement(
            "div"
        );


    message.className =
        "message ai-message";


    message.innerHTML = `

        <div class="message-label">
            DevMate AI
        </div>

        <div class="message-content">

            <div class="typing">

                <span></span>
                <span></span>
                <span></span>

                <p>
                    DevMate is generating your code...
                </p>

            </div>

        </div>

    `;


    return message;

}


/* =========================================================
   FORMAT AI RESPONSE
========================================================= */

function formatAIResponse(
    text
) {

    let safe =
        escapeHTML(text);


    safe = safe.replace(

        /```([\w#+.-]+)?\n([\s\S]*?)```/g,

        function(
            match,
            language,
            code
        ) {

            const lang =
                language ||
                "code";


            const extension =
                getFileExtension(
                    lang
                );


            return `

                <div
                    class="code-block"
                    data-language="${escapeHTML(lang)}"
                >

                    <div class="code-header">

                        <span>
                            ${escapeHTML(
                                lang.toUpperCase()
                            )}
                        </span>

                        <div class="code-actions">

                            <button
                                class="copy-btn"
                                type="button"
                            >
                                Copy
                            </button>

                            <button
                                class="download-code-btn"
                                type="button"
                                data-extension="${extension}"
                            >
                                Download
                            </button>

                        </div>

                    </div>

                    <pre><code>${code.trim()}</code></pre>

                </div>

            `;

        }

    );


    safe = safe.replace(

        /^### (.*$)/gm,

        "<h3>$1</h3>"

    );


    safe = safe.replace(

        /^## (.*$)/gm,

        "<h2>$1</h2>"

    );


    safe = safe.replace(

        /^# (.*$)/gm,

        "<h1>$1</h1>"

    );


    safe = safe.replace(

        /\*\*(.*?)\*\*/g,

        "<strong>$1</strong>"

    );


    safe = safe.replace(

        /`([^`]+)`/g,

        "<code class='inline-code'>$1</code>"

    );


    safe = safe.replace(

        /\n/g,

        "<br>"

    );


    return safe;

}


/* =========================================================
   MESSAGE TOOLS
========================================================= */

function addMessageTools(
    messageElement,
    rawReply
) {

    const existing =
        messageElement.querySelector(
            ".ai-tools"
        );


    if (existing) {
        existing.remove();
    }


    const codeBlocks =
        extractCodeBlocks(
            rawReply
        );


    const tools =
        document.createElement(
            "div"
        );


    tools.className =
        "ai-tools";


    if (
        codeBlocks.some(
            block =>
                isPreviewLanguage(
                    block.language
                )
        )
    ) {

        const previewBtn =
            document.createElement(
                "button"
            );


        previewBtn.className =
            "ai-tool-btn";


        previewBtn.textContent =
            "▶ Live Preview";


        previewBtn.addEventListener(
            "click",
            function() {

                openLivePreview(
                    codeBlocks
                );

            }
        );


        tools.appendChild(
            previewBtn
        );

    }


    const copyReplyBtn =
        document.createElement(
            "button"
        );


    copyReplyBtn.className =
        "ai-tool-btn";


    copyReplyBtn.textContent =
        "Copy Response";


    copyReplyBtn.addEventListener(
        "click",
        async function() {

            await navigator.clipboard
                .writeText(
                    rawReply
                );


            copyReplyBtn.textContent =
                "Copied ✓";


            setTimeout(
                () => {

                    copyReplyBtn.textContent =
                        "Copy Response";

                },
                1500
            );

        }
    );


    tools.appendChild(
        copyReplyBtn
    );


    messageElement.appendChild(
        tools
    );

}


/* =========================================================
   CODE BUTTONS
========================================================= */

function activateCodeButtons(
    container
) {

    const copyButtons =
        container.querySelectorAll(
            ".copy-btn"
        );


    copyButtons.forEach(
        function(button) {

            if (
                button.dataset.ready
            ) {
                return;
            }


            button.dataset.ready =
                "true";


            button.addEventListener(
                "click",
                async function() {

                    const code =
                        button
                            .closest(
                                ".code-block"
                            )
                            .querySelector(
                                "code"
                            )
                            .innerText;


                    await navigator.clipboard
                        .writeText(
                            code
                        );


                    button.textContent =
                        "Copied ✓";


                    setTimeout(
                        () => {

                            button.textContent =
                                "Copy";

                        },
                        1500
                    );

                }
            );

        }
    );


    const downloadButtons =
        container.querySelectorAll(
            ".download-code-btn"
        );


    downloadButtons.forEach(
        function(button) {

            if (
                button.dataset.ready
            ) {
                return;
            }


            button.dataset.ready =
                "true";


            button.addEventListener(
                "click",
                function() {

                    const block =
                        button.closest(
                            ".code-block"
                        );


                    const code =
                        block
                            .querySelector(
                                "code"
                            )
                            .innerText;


                    const extension =
                        button.dataset.extension ||
                        "txt";


                    downloadTextFile(

                        `devmate-code.${extension}`,

                        code

                    );

                }
            );

        }
    );

}


/* =========================================================
   LIVE PREVIEW
========================================================= */

function extractCodeBlocks(
    text
) {

    const blocks = [];

    const regex =
        /```([\w#+.-]+)?\n([\s\S]*?)```/g;


    let match;


    while (
        (
            match =
                regex.exec(text)
        ) !== null
    ) {

        blocks.push({

            language:
                (
                    match[1] ||
                    "code"
                ).toLowerCase(),

            code:
                match[2].trim()

        });

    }


    return blocks;

}


function isPreviewLanguage(
    language
) {

    return [
        "html",
        "css",
        "javascript",
        "js"
    ].includes(
        language.toLowerCase()
    );

}


function openLivePreview(
    codeBlocks
) {

    let html = "";

    let css = "";

    let js = "";


    codeBlocks.forEach(
        block => {

            const lang =
                block.language
                    .toLowerCase();


            if (
                lang === "html"
            ) {

                html +=
                    block.code;

            }


            else if (
                lang === "css"
            ) {

                css +=
                    "\n" +
                    block.code;

            }


            else if (
                lang === "javascript" ||
                lang === "js"
            ) {

                js +=
                    "\n" +
                    block.code;

            }

        }
    );


    if (!html) {

        html =
            `

            <!DOCTYPE html>

            <html>

            <head>

                <meta charset="UTF-8">

                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1.0"
                >

            </head>

            <body>

                <h2>
                    No HTML block was generated.
                </h2>

            </body>

            </html>

            `;

    }


    let previewDocument =
        html;


    if (
        css.trim()
    ) {

        if (
            previewDocument.includes(
                "</head>"
            )
        ) {

            previewDocument =
                previewDocument.replace(

                    "</head>",

                    `<style>${css}</style></head>`

                );

        }

        else {

            previewDocument =
                `<style>${css}</style>${previewDocument}`;

        }

    }


    if (
        js.trim()
    ) {

        if (
            previewDocument.includes(
                "</body>"
            )
        ) {

            previewDocument =
                previewDocument.replace(

                    "</body>",

                    `<script>${js}<\/script></body>`

                );

        }

        else {

            previewDocument +=
                `<script>${js}<\/script>`;

        }

    }


    currentPreviewHTML =
        previewDocument;


    previewFrame.srcdoc =
        previewDocument;


    previewOverlay
        .classList
        .remove(
            "hidden"
        );

}


function closeLivePreview() {

    previewOverlay
        .classList
        .add(
            "hidden"
        );


    previewFrame.srcdoc =
        "";

}


closePreviewBtn
    .addEventListener(
        "click",
        closeLivePreview
    );


previewOverlay
    .addEventListener(
        "click",
        function(event) {

            if (
                event.target ===
                previewOverlay
            ) {

                closeLivePreview();

            }

        }
    );


openPreviewTabBtn
    .addEventListener(
        "click",
        function() {

            if (
                !currentPreviewHTML
            ) {
                return;
            }


            const blob =
                new Blob(

                    [
                        currentPreviewHTML
                    ],

                    {
                        type:
                            "text/html"
                    }

                );


            const url =
                URL.createObjectURL(
                    blob
                );


            window.open(
                url,
                "_blank"
            );


            setTimeout(
                () =>
                    URL.revokeObjectURL(
                        url
                    ),
                60000
            );

        }
    );


/* =========================================================
   FILE EXTENSIONS
========================================================= */

function getFileExtension(
    language
) {

    const lang =
        language.toLowerCase();


    const extensions = {

        html:
            "html",

        css:
            "css",

        javascript:
            "js",

        js:
            "js",

        jsx:
            "jsx",

        react:
            "jsx",

        json:
            "json",

        python:
            "py",

        py:
            "py",

        bash:
            "sh",

        shell:
            "sh",

        text:
            "txt"

    };


    return (
        extensions[lang] ||
        "txt"
    );

}


/* =========================================================
   DOWNLOAD FILE
========================================================= */

function downloadTextFile(
    filename,
    content
) {

    const blob =
        new Blob(

            [content],

            {
                type:
                    "text/plain;charset=utf-8"
            }

        );


    const url =
        URL.createObjectURL(
            blob
        );


    const link =
        document.createElement(
            "a"
        );


    link.href =
        url;


    link.download =
        filename;


    document.body
        .appendChild(
            link
        );


    link.click();


    link.remove();


    URL.revokeObjectURL(
        url
    );

}


/* =========================================================
   CHAT HISTORY
========================================================= */

function renderChatHistory() {

    chatHistoryList.innerHTML =
        "";


    if (
        savedChats.length === 0
    ) {

        chatHistoryList.innerHTML = `

            <div class="empty-history">

                <span>💬</span>

                <p>
                    No saved chats yet
                </p>

            </div>

        `;


        return;
    }


    savedChats.forEach(
        function(chat) {

            const row =
                document.createElement(
                    "div"
                );


            row.className =
                "history-row";


            const chatButton =
                document.createElement(
                    "button"
                );


            chatButton.className =
                "history-item";


            if (
                chat.id ===
                currentChatId
            ) {

                chatButton
                    .classList
                    .add(
                        "active-history"
                    );

            }


            chatButton.textContent =
                chat.title;


            chatButton.title =
                chat.title;


            chatButton.addEventListener(
                "click",
                function() {

                    loadChat(
                        chat.id
                    );

                }
            );


            const deleteButton =
                document.createElement(
                    "button"
                );


            deleteButton.className =
                "delete-chat-btn";


            deleteButton.innerHTML =
                "✕";


            deleteButton.title =
                "Delete chat";


            deleteButton.addEventListener(
                "click",
                function(event) {

                    event.stopPropagation();

                    deleteChat(
                        chat.id
                    );

                }
            );


            row.appendChild(
                chatButton
            );


            row.appendChild(
                deleteButton
            );


            chatHistoryList
                .appendChild(
                    row
                );

        }
    );

}


/* =========================================================
   LOAD CHAT
========================================================= */

function loadChat(
    chatId
) {

    const chat =
        savedChats.find(

            item =>
                item.id ===
                chatId

        );


    if (!chat) {
        return;
    }


    currentChatId =
        chat.id;


    chatHistory =
        [
            ...chat.messages
        ];


    chatTitle.textContent =
        chat.title;


    clearMessages();


    chatArea
        .classList
        .add(
            "chat-started"
        );


    chat.messages.forEach(
        function(message) {

            addMessageToScreen(

                message.role,

                message.content

            );

        }
    );


    renderChatHistory();


    closeMobileSidebar();


    scrollToBottom();

}


/* =========================================================
   DELETE CHAT
========================================================= */

function deleteChat(
    chatId
) {

    const chat =
        savedChats.find(

            item =>
                item.id ===
                chatId

        );


    if (!chat) {
        return;
    }


    const confirmed =
        confirm(

            `Delete "${chat.title}"?`

        );


    if (!confirmed) {
        return;
    }


    savedChats =
        savedChats.filter(

            item =>
                item.id !==
                chatId

        );


    if (
        currentChatId ===
        chatId
    ) {

        resetCurrentChat();

    }


    saveChats();

    renderChatHistory();

}


/* =========================================================
   CLEAR ALL HISTORY
========================================================= */

clearHistoryBtn
    .addEventListener(
        "click",
        function() {

            if (
                savedChats.length === 0
            ) {
                return;
            }


            const confirmed =
                confirm(

                    "Clear all DevMate chat history?"

                );


            if (!confirmed) {
                return;
            }


            savedChats = [];

            saveChats();

            resetCurrentChat();

            renderChatHistory();

        }
    );


/* =========================================================
   NEW CHAT
========================================================= */

function startNewChat() {

    resetCurrentChat();

    renderChatHistory();

    closeMobileSidebar();

}


function resetCurrentChat() {

    currentChatId =
        null;


    chatHistory =
        [];


    chatTitle.textContent =
        "DevMate AI";


    clearMessages();


    chatArea
        .classList
        .remove(
            "chat-started"
        );


    userInput.value =
        "";


    autoResizeTextarea();


    userInput.focus();

}


newChatBtn
    .addEventListener(
        "click",
        startNewChat
    );


/* =========================================================
   CLEAR MESSAGES
========================================================= */

function clearMessages() {

    const messages =
        chatArea.querySelectorAll(
            ".message"
        );


    messages.forEach(
        message =>
            message.remove()
    );

}


/* =========================================================
   SAVE CHAT
========================================================= */

function updateCurrentSavedChat() {

    const activeChat =
        savedChats.find(

            chat =>
                chat.id ===
                currentChatId

        );


    if (!activeChat) {
        return;
    }


    activeChat.messages =
        [
            ...chatHistory
        ];

}


function saveChats() {

    localStorage.setItem(

        "devmateChats",

        JSON.stringify(
            savedChats
        )

    );

}


/* =========================================================
   CHAT TITLE
========================================================= */

function createChatTitle(
    message
) {

    const cleaned =
        message
            .replace(
                /\s+/g,
                " "
            )
            .trim();


    const words =
        cleaned.split(" ");


    let title =
        words
            .slice(0, 5)
            .join(" ");


    if (
        words.length > 5
    ) {

        title += "...";

    }


    return title;

}


/* =========================================================
   EXPORT CURRENT CHAT
========================================================= */

exportChatBtn
    .addEventListener(
        "click",
        function() {

            if (
                chatHistory.length === 0
            ) {

                alert(
                    "Start a conversation before exporting."
                );

                return;

            }


            let content =
                "DevMate AI Conversation\n";

            content +=
                "=======================\n\n";


            chatHistory.forEach(
                function(message) {

                    const speaker =
                        message.role ===
                        "user"
                            ? "You"
                            : "DevMate AI";


                    content +=
                        `${speaker}:\n${message.content}\n\n`;

                }
            );


            const title =
                (
                    chatTitle.textContent ||
                    "devmate-chat"
                )
                    .replace(
                        /[^a-z0-9]+/gi,
                        "-"
                    )
                    .toLowerCase();


            downloadTextFile(

                `${title}.txt`,

                content

            );

        }
    );


/* =========================================================
   FRAMEWORK PROMPTS
========================================================= */

frameworkButtons.forEach(
    function(button) {

        button.addEventListener(
            "click",
            function() {

                const framework =
                    button.getAttribute(
                        "data-framework"
                    );


                const prompts = {

                    HTML:
                        "Create a professional webpage using semantic HTML5. Focus strongly on accessibility, clean structure and proper HTML elements. Avoid unrelated frameworks unless I request them.",

                    CSS:
                        "Create a professional responsive design using plain CSS. Focus on layout, typography, spacing, colors, animations, responsiveness and modern UI/UX. Avoid Tailwind unless I request it.",

                    JavaScript:
                        "Create a professional JavaScript example focused on DOM manipulation, events, validation, interactivity and clean front-end logic. Use plain JavaScript unless I request another framework.",

                    "Tailwind CSS":
                        "Create a polished responsive interface using Tailwind CSS. Use professional utility classes, strong spacing, typography, responsive breakpoints and modern UI/UX.",

                    React:
                        "Create a professional React application or component using reusable components, props, state, hooks and modern clean UI/UX practices.",

                    Express:
                        "Create a professional beginner-friendly Express.js example with routes, middleware, request handling, API structure, error handling and clear explanations."

                };


                userInput.value =
                    prompts[framework] ||
                    "";


                autoResizeTextarea();

                userInput.focus();

                closeMobileSidebar();

            }
        );

    }
);


/* =========================================================
   QUICK ACTION CARDS
========================================================= */

actionCards.forEach(
    function(card) {

        card.addEventListener(
            "click",
            function() {

                userInput.value =
                    card.getAttribute(
                        "data-prompt"
                    );


                autoResizeTextarea();

                userInput.focus();

            }
        );

    }
);


/* =========================================================
   THEME
========================================================= */

function applySavedTheme() {

    const savedTheme =
        localStorage.getItem(
            "devmateTheme"
        );


    if (
        savedTheme ===
        "light"
    ) {

        document.body
            .classList
            .add(
                "light-theme"
            );


        themeToggle.textContent =
            "☾";

    }

    else {

        document.body
            .classList
            .remove(
                "light-theme"
            );


        themeToggle.textContent =
            "☀";

    }

}


themeToggle
    .addEventListener(
        "click",
        function() {

            const isLight =
                document.body
                    .classList
                    .toggle(
                        "light-theme"
                    );


            localStorage.setItem(

                "devmateTheme",

                isLight
                    ? "light"
                    : "dark"

            );


            themeToggle.textContent =
                isLight
                    ? "☾"
                    : "☀";

        }
    );


/* =========================================================
   MOBILE SIDEBAR
========================================================= */

function openMobileSidebar() {

    sidebar
        .classList
        .add(
            "mobile-open"
        );


    sidebarOverlay
        .classList
        .remove(
            "hidden"
        );

}


function closeMobileSidebar() {

    sidebar
        .classList
        .remove(
            "mobile-open"
        );


    sidebarOverlay
        .classList
        .add(
            "hidden"
        );

}


mobileMenuBtn
    .addEventListener(
        "click",
        openMobileSidebar
    );


mobileCloseBtn
    .addEventListener(
        "click",
        closeMobileSidebar
    );


sidebarOverlay
    .addEventListener(
        "click",
        closeMobileSidebar
    );


/* =========================================================
   INPUT BEHAVIOR
========================================================= */

sendBtn
    .addEventListener(
        "click",
        sendMessage
    );


userInput
    .addEventListener(
        "keydown",
        function(event) {

            if (
                event.key ===
                "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendMessage();

            }

        }
    );


userInput
    .addEventListener(
        "input",
        autoResizeTextarea
    );


function autoResizeTextarea() {

    userInput.style.height =
        "auto";


    userInput.style.height =
        Math.min(
            userInput.scrollHeight,
            130
        ) + "px";

}


/* =========================================================
   SCROLL
========================================================= */

function scrollToBottom() {

    setTimeout(
        function() {

            chatArea.scrollTo({

                top:
                    chatArea.scrollHeight,

                behavior:
                    "smooth"

            });

        },
        50
    );

}


/* =========================================================
   SECURITY
========================================================= */

function escapeHTML(
    text
) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        text;


    return div.innerHTML;

}


/* =========================================================
   START APPLICATION
========================================================= */

applySavedTheme();

renderChatHistory();

autoResizeTextarea();

userInput.focus();