document.addEventListener("DOMContentLoaded", () => {

    const $ = (selector) =>
        document.querySelector(selector);

    const $$ = (selector) =>
        document.querySelectorAll(selector);


    // ========================================
    // ELEMENTS
    // ========================================

    const authShell =
        $("#auth-shell");

    const appShell =
        $("#app-shell");

    const loginForm =
        $("#login-form");

    const registerForm =
        $("#register-form");

    const loginTab =
        $("#login-tab");

    const registerTab =
        $("#register-tab");

    const loginMessage =
        $("#login-message");

    const registerMessage =
        $("#register-message");


    const navItems =
        $$(".nav-item");

    const views =
        $$("[data-view-panel]");

    const goCreateButtons =
        $$("[data-go-create]");


    const topicInput =
        $("#topic");

    const characterCounter =
        $("#character-counter");

    const generatorForm =
        $("#generator-form");

    const formMessage =
        $("#form-message");

    const generateButton =
        $("#generate-btn");

    const generateLabel =
        $(".generate-label");


    const resultEmpty =
        $("#result-empty");

    const resultLoading =
        $("#result-loading");

    const resultContent =
        $("#result-content");

    const resultEditor =
        $("#result-editor");

    const resultType =
        $("#result-type");

    const resultTone =
        $("#result-tone");

    const resultLength =
        $("#result-length");

    const wordCount =
        $("#word-count");

    const saveStatus =
        $("#save-status");

    const savedBadge =
        $("#saved-badge");


    const copyButton =
        $("#copy-btn");

    const regenerateButton =
        $("#regenerate-btn");

    const exportButton =
        $("#export-btn");

    const saveButton =
        $("#save-btn");


    const historyGrid =
        $("#history-grid");

    const historyEmpty =
        $("#history-empty");

    const clearHistoryButton =
        $("#clear-history-btn");


    const savedGrid =
        $("#saved-grid");

    const savedEmpty =
        $("#saved-empty");


    const defaultTone =
        $("#default-tone");

    const defaultLength =
        $("#default-length");

    const settingsSaveButton =
        $("#settings-save-btn");


    const profileAvatar =
        $("#profile-avatar");

    const userName =
        $("#user-name");

    const userEmail =
        $("#user-email");

    const userMenuButton =
        $("#user-menu-button");

    const userMenu =
        $("#user-menu");

    const logoutButton =
        $("#logout-btn");

    const settingsAccountName =
        $("#settings-account-name");


    const toast =
        $("#toast");

    const modal =
        $("#modal-backdrop");

    const modalCancel =
        $("#modal-cancel");

    const modalConfirm =
        $("#modal-confirm");


    // ========================================
    // STATE
    // ========================================

    let currentUser = null;

    let currentItem = null;

    let historyItems = [];

    let savedItems = [];

    let selectedContentType =
        "LinkedIn Post";

    let selectedTone =
        "Professional";

    let selectedLength =
        "Medium";

    let toastTimer;


    // ========================================
    // START
    // ========================================

    bindEvents();

    initializeApp();


    async function initializeApp() {

        try {

            const data =
                await apiRequest(
                    "/api/auth/me"
                );

            currentUser =
                data.user;

            await showWorkspace(
                data.preferences
            );

        } catch (error) {

            showAuthentication(
                "login"
            );

        }

    }


    // ========================================
    // EVENTS
    // ========================================

    function bindEvents() {

        loginTab.addEventListener(
            "click",
            () =>
                showAuthentication(
                    "login"
                )
        );

        registerTab.addEventListener(
            "click",
            () =>
                showAuthentication(
                    "register"
                )
        );


        $$("[data-show-login]")
            .forEach((button) => {

                button.addEventListener(
                    "click",
                    () =>
                        showAuthentication(
                            "login"
                        )
                );

            });


        $$("[data-show-register]")
            .forEach((button) => {

                button.addEventListener(
                    "click",
                    () =>
                        showAuthentication(
                            "register"
                        )
                );

            });


        $$(".password-toggle")
            .forEach((button) => {

                button.addEventListener(
                    "click",
                    () => {

                        const input =
                            $(
                                `#${button.dataset.target}`
                            );

                        const showing =
                            input.type ===
                            "text";

                        input.type =
                            showing
                                ? "password"
                                : "text";

                        button.textContent =
                            showing
                                ? "Show"
                                : "Hide";

                    }
                );

            });


        loginForm.addEventListener(
            "submit",
            handleLogin
        );


        registerForm.addEventListener(
            "submit",
            handleRegistration
        );


        logoutButton.addEventListener(
            "click",
            handleLogout
        );


        userMenuButton.addEventListener(
            "click",
            (event) => {

                event.stopPropagation();

                userMenu.classList.toggle(
                    "hidden"
                );

            }
        );


        document.addEventListener(
            "click",
            () => {

                userMenu.classList.add(
                    "hidden"
                );

            }
        );


        navItems.forEach((button) => {

            button.addEventListener(
                "click",
                () => {

                    switchView(
                        button.dataset.view
                    );

                }
            );

        });


        goCreateButtons.forEach(
            (button) => {

                button.addEventListener(
                    "click",
                    () => {

                        if (currentUser) {
                            switchView(
                                "create"
                            );
                        }

                    }
                );

            }
        );


        $$("[data-group]")
            .forEach((button) => {

                button.addEventListener(
                    "click",
                    () => {

                        setChoice(
                            button.dataset.group,
                            button.dataset.value
                        );

                    }
                );

            });


        topicInput.addEventListener(
            "input",
            updateCharacterCounter
        );


        generatorForm.addEventListener(
            "submit",
            async (event) => {

                event.preventDefault();

                await generateContent();

            }
        );


        resultEditor.addEventListener(
            "input",
            () => {

                updateWordCount();

                if (currentItem) {
                    saveStatus.textContent =
                        "Unsaved edits";
                }

            }
        );


        resultEditor.addEventListener(
            "blur",
            async () => {

                await saveCurrentEdits(
                    false
                );

            }
        );


        copyButton.addEventListener(
            "click",
            copyContent
        );


        regenerateButton.addEventListener(
            "click",
            async () => {

                await generateContent();

            }
        );


        exportButton.addEventListener(
            "click",
            exportContent
        );


        saveButton.addEventListener(
            "click",
            toggleSaved
        );


        clearHistoryButton.addEventListener(
            "click",
            () => {

                modal.classList.remove(
                    "hidden"
                );

            }
        );


        modalCancel.addEventListener(
            "click",
            closeModal
        );


        modal.addEventListener(
            "click",
            (event) => {

                if (
                    event.target ===
                    modal
                ) {
                    closeModal();
                }

            }
        );


        modalConfirm.addEventListener(
            "click",
            clearAllHistory
        );


        settingsSaveButton
            .addEventListener(
                "click",
                savePreferences
            );


        document.addEventListener(
            "keydown",
            (event) => {

                if (
                    event.key ===
                    "Escape"
                ) {
                    closeModal();

                    userMenu.classList.add(
                        "hidden"
                    );
                }


                if (
                    (
                        event.ctrlKey ||
                        event.metaKey
                    ) &&
                    event.key ===
                        "Enter" &&
                    !appShell.classList
                        .contains("hidden")
                ) {

                    generatorForm
                        .requestSubmit();

                }

            }
        );

    }


    // ========================================
    // LOGIN / REGISTER VIEW
    // ========================================

    function showAuthentication(
        mode
    ) {

        authShell.classList.remove(
            "hidden"
        );

        appShell.classList.add(
            "hidden"
        );


        const loginMode =
            mode === "login";


        loginForm.classList.toggle(
            "hidden",
            !loginMode
        );

        registerForm.classList.toggle(
            "hidden",
            loginMode
        );


        loginTab.classList.toggle(
            "active",
            loginMode
        );

        registerTab.classList.toggle(
            "active",
            !loginMode
        );


        loginMessage.textContent =
            "";

        registerMessage.textContent =
            "";

    }


    // ========================================
    // LOGIN
    // ========================================

    async function handleLogin(
        event
    ) {

        event.preventDefault();

        loginMessage.textContent =
            "";


        const email =
            $("#login-email")
                .value
                .trim();

        const password =
            $("#login-password")
                .value;


        const submitButton =
            loginForm.querySelector(
                ".auth-submit"
            );

        submitButton.disabled =
            true;


        try {

            const data =
                await apiRequest(
                    "/api/auth/login",
                    {
                        method: "POST",

                        body: {
                            email,
                            password
                        }
                    }
                );


            currentUser =
                data.user;


            loginForm.reset();


            await showWorkspace();

        } catch (error) {

            loginMessage.textContent =
                error.message;

        } finally {

            submitButton.disabled =
                false;

        }

    }


    // ========================================
    // REGISTER
    // ========================================

    async function handleRegistration(
        event
    ) {

        event.preventDefault();

        registerMessage.textContent =
            "";


        const name =
            $("#register-name")
                .value
                .trim();

        const email =
            $("#register-email")
                .value
                .trim();

        const password =
            $("#register-password")
                .value;

        const confirmPassword =
            $("#register-confirm")
                .value;


        if (
            password !==
            confirmPassword
        ) {

            registerMessage.textContent =
                "Passwords do not match.";

            return;

        }


        const submitButton =
            registerForm.querySelector(
                ".auth-submit"
            );

        submitButton.disabled =
            true;


        try {

            const data =
                await apiRequest(
                    "/api/auth/register",
                    {
                        method: "POST",

                        body: {
                            name,
                            email,
                            password
                        }
                    }
                );


            currentUser =
                data.user;


            registerForm.reset();


            await showWorkspace();


            showToast(
                "Welcome to Luma!"
            );

        } catch (error) {

            registerMessage.textContent =
                error.message;

        } finally {

            submitButton.disabled =
                false;

        }

    }


    // ========================================
    // LOGOUT
    // ========================================

    async function handleLogout() {

        try {

            await apiRequest(
                "/api/auth/logout",
                {
                    method: "POST"
                }
            );

        } catch (error) {

            console.error(error);

        }


        currentUser = null;
        currentItem = null;

        historyItems = [];
        savedItems = [];


        showEmptyResult();


        showAuthentication(
            "login"
        );

    }


    // ========================================
    // SHOW WORKSPACE
    // ========================================

    async function showWorkspace(
        preferences
    ) {

        authShell.classList.add(
            "hidden"
        );

        appShell.classList.remove(
            "hidden"
        );


        userName.textContent =
            currentUser.name;

        userEmail.textContent =
            currentUser.email;

        profileAvatar.textContent =
            getInitials(
                currentUser.name
            );


        settingsAccountName
            .textContent =
            currentUser.name;


        if (preferences) {

            setChoice(
                "tone",
                preferences.tone
            );

            setChoice(
                "length",
                preferences.length
            );


            defaultTone.value =
                preferences.tone;

            defaultLength.value =
                preferences.length;

        } else {

            try {

                const account =
                    await apiRequest(
                        "/api/auth/me"
                    );


                const userPreferences =
                    account.preferences;


                setChoice(
                    "tone",
                    userPreferences.tone
                );

                setChoice(
                    "length",
                    userPreferences.length
                );


                defaultTone.value =
                    userPreferences.tone;

                defaultLength.value =
                    userPreferences.length;

            } catch (error) {

                console.error(error);

            }

        }


        updateCharacterCounter();

        updateWordCount();


        await Promise.all([
            loadHistory(),
            loadSaved()
        ]);


        switchView(
            "create"
        );

    }


    // ========================================
    // API HELPER
    // ========================================

    async function apiRequest(
        url,
        options = {}
    ) {

        const config = {
            credentials:
                "same-origin",

            ...options,

            headers: {
                ...(
                    options.body
                        ? {
                            "Content-Type":
                                "application/json"
                        }
                        : {}
                ),

                ...(
                    options.headers ||
                    {}
                )
            }
        };


        if (
            config.body &&
            typeof config.body !==
                "string"
        ) {

            config.body =
                JSON.stringify(
                    config.body
                );

        }


        const response =
            await fetch(
                url,
                config
            );


        let data = {};

        try {

            data =
                await response.json();

        } catch (error) {

            data = {};

        }


        if (!response.ok) {

            if (
                response.status ===
                    401 &&
                currentUser
            ) {

                currentUser =
                    null;

                showAuthentication(
                    "login"
                );

            }


            throw new Error(
                data.message ||
                "Something went wrong."
            );

        }


        return data;

    }


    // ========================================
    // NAVIGATION
    // ========================================

    function switchView(
        viewName
    ) {

        navItems.forEach(
            (button) => {

                button.classList.toggle(
                    "active",
                    button.dataset.view ===
                        viewName
                );

            }
        );


        views.forEach(
            (view) => {

                view.classList.toggle(
                    "active-view",
                    view.dataset
                        .viewPanel ===
                        viewName
                );

            }
        );


        if (
            viewName ===
            "history"
        ) {

            loadHistory();

        }


        if (
            viewName ===
            "saved"
        ) {

            loadSaved();

        }

    }


    // ========================================
    // CHOICES
    // ========================================

    function setChoice(
        group,
        value
    ) {

        $$(
            `[data-group="${group}"]`
        ).forEach(
            (button) => {

                button.classList.toggle(
                    "active",
                    button.dataset
                        .value ===
                        value
                );

            }
        );


        if (
            group ===
            "contentType"
        ) {
            selectedContentType =
                value;
        }


        if (
            group ===
            "tone"
        ) {
            selectedTone =
                value;
        }


        if (
            group ===
            "length"
        ) {
            selectedLength =
                value;
        }

    }


    // ========================================
    // PROMPT COUNTER
    // ========================================

    function updateCharacterCounter() {

        characterCounter.textContent =
            `${topicInput.value.length} / 2000`;

        formMessage.textContent =
            "";

    }


    // ========================================
    // GENERATE
    // ========================================

    async function generateContent() {

        const topic =
            topicInput
                .value
                .trim();


        if (
            topic.length < 5
        ) {

            formMessage.textContent =
                "Please give Luma a little more detail.";

            topicInput.focus();

            return;

        }


        formMessage.textContent =
            "";


        generateButton.disabled =
            true;

        generateLabel.textContent =
            "Generating...";


        resultEmpty.classList.add(
            "hidden"
        );

        resultContent.classList.add(
            "hidden"
        );

        resultLoading.classList.remove(
            "hidden"
        );


        try {

            currentItem =
                await apiRequest(
                    "/api/generate",
                    {
                        method: "POST",

                        body: {
                            topic,

                            contentType:
                                selectedContentType,

                            tone:
                                selectedTone,

                            length:
                                selectedLength
                        }
                    }
                );


            showGeneratedResult(
                currentItem
            );


            await Promise.all([
                loadHistory(),
                loadSaved()
            ]);


            showToast(
                "Your new draft is ready."
            );

        } catch (error) {

            showEmptyResult();

            formMessage.textContent =
                error.message;

        } finally {

            generateButton.disabled =
                false;

            generateLabel.textContent =
                "Generate my draft";

            resultLoading.classList.add(
                "hidden"
            );

        }

    }


    // ========================================
    // DISPLAY RESULT
    // ========================================

    function showGeneratedResult(
        item
    ) {

        currentItem =
            item;


        resultEditor.value =
            item.content || "";


        resultType.textContent =
            item.contentType;

        resultTone.textContent =
            item.tone;

        resultLength.textContent =
            item.length;


        resultEmpty.classList.add(
            "hidden"
        );

        resultLoading.classList.add(
            "hidden"
        );

        resultContent.classList.remove(
            "hidden"
        );


        saveStatus.textContent =
            "Edit your draft anytime";


        updateWordCount();

        updateSavedState();

    }


    function showEmptyResult() {

        currentItem =
            null;


        resultContent.classList.add(
            "hidden"
        );

        resultLoading.classList.add(
            "hidden"
        );

        resultEmpty.classList.remove(
            "hidden"
        );


        savedBadge.classList.remove(
            "visible"
        );

    }


    // ========================================
    // WORD COUNT
    // ========================================

    function updateWordCount() {

        const content =
            resultEditor
                .value
                .trim();


        const count =
            content
                ? content
                    .split(/\s+/)
                    .length
                : 0;


        wordCount.textContent =
            `${count} ${
                count === 1
                    ? "word"
                    : "words"
            }`;

    }


    // ========================================
    // SAVE EDITS
    // ========================================

    async function saveCurrentEdits(
        showMessage = true
    ) {

        if (!currentItem) {
            return;
        }


        const content =
            resultEditor
                .value
                .trim();


        if (
            !content ||
            content ===
                currentItem.content
        ) {
            return;
        }


        try {

            currentItem =
                await apiRequest(
                    `/api/history/${currentItem.id}`,
                    {
                        method: "PUT",

                        body: {
                            content
                        }
                    }
                );


            saveStatus.textContent =
                "Changes saved";


            await Promise.all([
                loadHistory(),
                loadSaved()
            ]);


            if (showMessage) {

                showToast(
                    "Draft changes saved."
                );

            }

        } catch (error) {

            saveStatus.textContent =
                "Could not save changes";


            if (showMessage) {

                showToast(
                    error.message
                );

            }

        }

    }


    // ========================================
    // COPY
    // ========================================

    async function copyContent() {

        const content =
            resultEditor
                .value
                .trim();


        if (!content) {
            return;
        }


        try {

            await navigator
                .clipboard
                .writeText(
                    content
                );


            showToast(
                "Copied to clipboard."
            );

        } catch (error) {

            resultEditor.select();

            document.execCommand(
                "copy"
            );


            showToast(
                "Copied to clipboard."
            );

        }

    }


    // ========================================
    // EXPORT
    // ========================================

    function exportContent() {

        if (!currentItem) {
            return;
        }


        const blob =
            new Blob(
                [
                    resultEditor.value
                ],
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
            document
                .createElement(
                    "a"
                );


        const safeType =
            currentItem
                .contentType
                .toLowerCase()
                .replace(
                    /[^a-z0-9]+/g,
                    "-"
                );


        link.href =
            url;

        link.download =
            `luma-${safeType}.txt`;


        document.body
            .appendChild(
                link
            );


        link.click();

        link.remove();


        URL.revokeObjectURL(
            url
        );


        showToast(
            "Draft exported."
        );

    }


    // ========================================
    // SAVED
    // ========================================

    async function toggleSaved() {

        if (!currentItem) {
            return;
        }


        await saveCurrentEdits(
            false
        );


        const isSaved =
            savedItems.some(
                (item) =>
                    item.id ===
                    currentItem.id
            );


        try {

            if (isSaved) {

                await apiRequest(
                    `/api/saved/${currentItem.id}`,
                    {
                        method:
                            "DELETE"
                    }
                );

                showToast(
                    "Removed from saved content."
                );

            } else {

                await apiRequest(
                    "/api/saved",
                    {
                        method:
                            "POST",

                        body: {
                            id:
                                currentItem.id
                        }
                    }
                );

                showToast(
                    "Saved to your favorites."
                );

            }


            await loadSaved();

            updateSavedState();

        } catch (error) {

            showToast(
                error.message
            );

        }

    }


    function updateSavedState() {

        const isSaved =
            currentItem &&
            savedItems.some(
                (item) =>
                    item.id ===
                    currentItem.id
            );


        saveButton.textContent =
            isSaved
                ? "♥ Saved"
                : "♡ Save";


        savedBadge.classList.toggle(
            "visible",
            Boolean(isSaved)
        );

    }


    // ========================================
    // HISTORY
    // ========================================

    async function loadHistory() {

        try {

            historyItems =
                await apiRequest(
                    "/api/history"
                );


            renderLibrary(
                historyGrid,
                historyItems,
                "history"
            );


            historyEmpty.classList.toggle(
                "hidden",
                historyItems.length >
                    0
            );


            clearHistoryButton
                .style
                .display =
                historyItems.length
                    ? ""
                    : "none";

        } catch (error) {

            historyItems =
                [];

        }

    }


    // ========================================
    // SAVED LIST
    // ========================================

    async function loadSaved() {

        try {

            savedItems =
                await apiRequest(
                    "/api/saved"
                );


            renderLibrary(
                savedGrid,
                savedItems,
                "saved"
            );


            savedEmpty.classList.toggle(
                "hidden",
                savedItems.length >
                    0
            );


            updateSavedState();

        } catch (error) {

            savedItems =
                [];

        }

    }


    // ========================================
    // LIBRARY RENDERING
    // ========================================

    function renderLibrary(
        grid,
        items,
        source
    ) {

        grid.innerHTML =
            "";


        items.forEach(
            (item) => {

                const card =
                    document
                        .createElement(
                            "article"
                        );


                card.className =
                    "library-card";


                const top =
                    document
                        .createElement(
                            "div"
                        );

                top.className =
                    "library-card-top";


                const itemType =
                    document
                        .createElement(
                            "span"
                        );

                itemType.className =
                    "library-type";

                itemType.textContent =
                    item
                        .contentType
                        .toUpperCase();


                const date =
                    document
                        .createElement(
                            "span"
                        );

                date.className =
                    "library-date";

                date.textContent =
                    formatDate(
                        item.createdAt
                    );


                top.append(
                    itemType,
                    date
                );


                const title =
                    document
                        .createElement(
                            "h3"
                        );

                title.textContent =
                    item.title;


                const preview =
                    document
                        .createElement(
                            "p"
                        );

                preview.className =
                    "library-preview";

                preview.textContent =
                    item.content;


                const meta =
                    document
                        .createElement(
                            "div"
                        );

                meta.className =
                    "library-meta";


                const toneTag =
                    document
                        .createElement(
                            "span"
                        );

                toneTag.textContent =
                    item.tone;


                const lengthTag =
                    document
                        .createElement(
                            "span"
                        );

                lengthTag.textContent =
                    item.length;


                meta.append(
                    toneTag,
                    lengthTag
                );


                const actions =
                    document
                        .createElement(
                            "div"
                        );

                actions.className =
                    "library-actions";


                const openButton =
                    document
                        .createElement(
                            "button"
                        );

                openButton.type =
                    "button";

                openButton.textContent =
                    "Open";


                openButton.addEventListener(
                    "click",
                    () =>
                        openLibraryItem(
                            item
                        )
                );


                const secondButton =
                    document
                        .createElement(
                            "button"
                        );

                secondButton.type =
                    "button";


                if (
                    source ===
                    "history"
                ) {

                    secondButton.className =
                        "delete-item";

                    secondButton.textContent =
                        "Delete";


                    secondButton
                        .addEventListener(
                            "click",
                            () =>
                                deleteHistoryItem(
                                    item.id
                                )
                        );

                } else {

                    secondButton.className =
                        "remove-saved";

                    secondButton.textContent =
                        "Remove";


                    secondButton
                        .addEventListener(
                            "click",
                            () =>
                                removeSavedItem(
                                    item.id
                                )
                        );

                }


                actions.append(
                    openButton,
                    secondButton
                );


                card.append(
                    top,
                    title,
                    preview,
                    meta,
                    actions
                );


                grid.appendChild(
                    card
                );

            }
        );

    }


    // ========================================
    // OPEN LIBRARY ITEM
    // ========================================

    function openLibraryItem(
        item
    ) {

        topicInput.value =
            item.topic || "";


        setChoice(
            "contentType",
            item.contentType
        );

        setChoice(
            "tone",
            item.tone
        );

        setChoice(
            "length",
            item.length
        );


        updateCharacterCounter();


        showGeneratedResult(
            item
        );


        switchView(
            "create"
        );


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }


    // ========================================
    // DELETE HISTORY ITEM
    // ========================================

    async function deleteHistoryItem(
        id
    ) {

        try {

            await apiRequest(
                `/api/history/${id}`,
                {
                    method:
                        "DELETE"
                }
            );


            if (
                currentItem &&
                currentItem.id ===
                    id
            ) {

                showEmptyResult();

            }


            await Promise.all([
                loadHistory(),
                loadSaved()
            ]);


            showToast(
                "Generation deleted."
            );

        } catch (error) {

            showToast(
                error.message
            );

        }

    }


    // ========================================
    // REMOVE SAVED ITEM
    // ========================================

    async function removeSavedItem(
        id
    ) {

        try {

            await apiRequest(
                `/api/saved/${id}`,
                {
                    method:
                        "DELETE"
                }
            );


            await loadSaved();


            updateSavedState();


            showToast(
                "Removed from saved content."
            );

        } catch (error) {

            showToast(
                error.message
            );

        }

    }


    // ========================================
    // CLEAR HISTORY
    // ========================================

    async function clearAllHistory() {

        try {

            await apiRequest(
                "/api/history",
                {
                    method:
                        "DELETE"
                }
            );


            closeModal();


            showEmptyResult();


            await Promise.all([
                loadHistory(),
                loadSaved()
            ]);


            showToast(
                "Your history was cleared."
            );

        } catch (error) {

            closeModal();


            showToast(
                error.message
            );

        }

    }


    // ========================================
    // PREFERENCES
    // ========================================

    async function savePreferences() {

        const tone =
            defaultTone.value;

        const length =
            defaultLength.value;


        try {

            await apiRequest(
                "/api/preferences",
                {
                    method:
                        "PUT",

                    body: {
                        tone,
                        length
                    }
                }
            );


            setChoice(
                "tone",
                tone
            );

            setChoice(
                "length",
                length
            );


            showToast(
                "Preferences saved."
            );

        } catch (error) {

            showToast(
                error.message
            );

        }

    }


    // ========================================
    // USER INITIALS
    // ========================================

    function getInitials(
        name
    ) {

        if (!name) {
            return "U";
        }


        return name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(
                (part) =>
                    part[0]
            )
            .join("")
            .toUpperCase();

    }


    // ========================================
    // DATE
    // ========================================

    function formatDate(
        value
    ) {

        const date =
            new Date(value);


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {
            return "";
        }


        return new Intl
            .DateTimeFormat(
                undefined,
                {
                    month: "short",
                    day: "numeric",
                    year: "numeric"
                }
            )
            .format(date);

    }


    // ========================================
    // MODAL
    // ========================================

    function closeModal() {

        modal.classList.add(
            "hidden"
        );

    }


    // ========================================
    // TOAST
    // ========================================

    function showToast(
        message
    ) {

        if (!message) {
            return;
        }


        toast.textContent =
            message;


        toast.classList.add(
            "show"
        );


        clearTimeout(
            toastTimer
        );


        toastTimer =
            setTimeout(
                () => {

                    toast.classList.remove(
                        "show"
                    );

                },
                2600
            );

    }

});