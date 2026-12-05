document.addEventListener("DOMContentLoaded", function () {

    const form = document.querySelector(".order-form");
    if (!form) return;

    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const PHONE_PATTERN = /^09\d{9}$/;   // 11 digits starting with 09

    const price = Number(form.dataset.price);

    // These live outside the <form>, so look them up on the whole page
    const sizeToggle     = document.getElementById("sizeToggle");
    const quantityInput  = document.getElementById("quantity");
    const totalDisplay   = document.querySelector(".total-price");
    const increaseButton = document.querySelector(".increase");
    const decreaseButton = document.querySelector(".decrease");

    const status       = form.querySelector(".form-status");
    const alertDialog  = document.getElementById("formAlert");
    const alertMessage = document.getElementById("formAlertMessage");
    const alertList    = document.getElementById("formAlertList");

    let firstInvalid = null;
    let selectedSize = "";

    // ---------- Popup ----------
    alertDialog.addEventListener("close", function () {
        if (firstInvalid) firstInvalid.focus();
    });

    function showAlert(intro, messages) {
        alertMessage.textContent = intro;
        alertList.innerHTML = "";
        messages.forEach(function (text) {
            const li = document.createElement("li");
            li.textContent = text;
            alertList.appendChild(li);
        });
        alertDialog.showModal();
    }

    // ---------- Error helpers ----------
    function getFeedback(el) {
        const field = el.closest(".form-field");
        return field ? field.querySelector(".invalid-feedback") : null;
    }

    function setError(el, message) {
        el.classList.add("is-invalid");
        const feedback = getFeedback(el);
        if (feedback) {
            feedback.textContent = message;
            feedback.classList.add("d-block");
        }
    }

    function clearError(el) {
        el.classList.remove("is-invalid");
        const feedback = getFeedback(el);
        if (feedback) feedback.classList.remove("d-block");
    }

    // ---------- Size (combobox): remember the clicked item's text ----------
    if (sizeToggle) {
        sizeToggle.closest(".form-field").querySelectorAll(".menu-item").forEach(function (item) {
            item.addEventListener("click", function () {
                selectedSize = item.textContent.trim();
                clearError(sizeToggle);
            });
        });
    }

    // ---------- Quantity and total ----------
    function updateTotal() {
        if (!quantityInput || !totalDisplay) return;

        let quantity = Number(quantityInput.value);

        if (!Number.isInteger(quantity) || quantity < 1) {
            quantity = 1;
            quantityInput.value = 1;
        }
        if (quantity > 99) {
            quantity = 99;
            quantityInput.value = 99;
        }

        totalDisplay.textContent = "₱" + (price * quantity).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    if (increaseButton && quantityInput) {
        increaseButton.addEventListener("click", function () {
            if (Number(quantityInput.value) < 99) {
                quantityInput.value = Number(quantityInput.value) + 1;
            }
            updateTotal();
        });
    }

    if (decreaseButton && quantityInput) {
        decreaseButton.addEventListener("click", function () {
            if (Number(quantityInput.value) > 1) {
                quantityInput.value = Number(quantityInput.value) - 1;
            }
            updateTotal();
        });
    }

    if (quantityInput) quantityInput.addEventListener("input", updateTotal);

    // ---------- Validation rules, in the order they appear on the page ----------
    const rules = [
        {
            el: sizeToggle,
            isEmpty: function () { return selectedSize === ""; },
            emptyMsg: "Please choose a size.",
            badMsg: function () { return ""; }
        },
        {
            el: form.querySelector("#customerName"),
            isEmpty: function (el) { return el.value.trim() === ""; },
            emptyMsg: "Please enter your name.",
            badMsg: function () { return ""; }
        },
        {
            el: form.querySelector("#customerEmail"),
            isEmpty: function (el) { return el.value.trim() === ""; },
            emptyMsg: "Please enter your email address.",
            badMsg: function (el) {
                return EMAIL_PATTERN.test(el.value.trim())
                    ? "" : "Please enter a valid email address, like name@example.com.";
            }
        },
        {
            el: form.querySelector("#customerPhone"),
            isEmpty: function (el) { return el.value.trim() === ""; },
            emptyMsg: "Please enter your contact number.",
            badMsg: function (el) {
                return PHONE_PATTERN.test(el.value.trim())
                    ? "" : "Contact number must be 11 digits and start with 09 (e.g. 09123456789).";
            }
        },
        {
            el: form.querySelector("#customerAddress"),
            isEmpty: function (el) { return el.value.trim() === ""; },
            emptyMsg: "Please enter your delivery address.",
            badMsg: function () { return ""; }
        },
        {
            el: form.querySelector("#agreeTerms"),
            isEmpty: function (el) { return !el.checked; },
            emptyMsg: "You must agree to the terms and conditions.",
            badMsg: function () { return ""; }
        }
    ].filter(function (rule) { return rule.el; });   // ignore fields missing from the page

    function validate() {
        const problems = [];
        let emptyCount = 0;
        firstInvalid = null;

        rules.forEach(function (rule) {
            clearError(rule.el);

            const empty = rule.isEmpty(rule.el);
            const message = empty ? rule.emptyMsg : rule.badMsg(rule.el);

            if (message) {
                if (empty) emptyCount++;
                problems.push(message);
                setError(rule.el, message);
                if (!firstInvalid) firstInvalid = rule.el;
            }
        });

        return { problems: problems, allEmpty: emptyCount === rules.length };
    }

    // ---------- Live feedback ----------
    rules.forEach(function (rule) {
        const eventName = rule.el.type === "checkbox" ? "change" : "input";

        rule.el.addEventListener(eventName, function () {
            // Phone: allow digits only
            if (rule.el.id === "customerPhone") {
                rule.el.value = rule.el.value.replace(/\D/g, "").slice(0, 11);
            }
            clearError(rule.el);
        });
    });

    // Check email and phone format when the user leaves the field
    ["#customerEmail", "#customerPhone"].forEach(function (selector) {
        const rule = rules.find(function (r) { return r.el.matches(selector); });
        if (!rule) return;

        rule.el.addEventListener("blur", function () {
            if (!rule.isEmpty(rule.el)) {
                const message = rule.badMsg(rule.el);
                if (message) setError(rule.el, message);
            }
        });
    });

    // ---------- Submit ----------
    form.addEventListener("submit", function (event) {

        event.preventDefault();
        updateTotal();

        const result = validate();

        if (result.problems.length > 0) {
            if (result.allEmpty) {
                showAlert("Please fill in your order details before placing your order.", []);
            } else {
                showAlert("Please fix the following:", result.problems);
            }
            return;
        }

        const product  = form.dataset.product;
        const quantity = quantityInput ? Number(quantityInput.value) : 1;

        const name    = form.querySelector("#customerName").value.trim();
        const email   = form.querySelector("#customerEmail").value.trim();
        const phone   = form.querySelector("#customerPhone").value.trim();
        const address = form.querySelector("#customerAddress").value.trim();

        const total = price * quantity;

        const subject = encodeURIComponent("KalapaTEE Order - " + product);

        const body = encodeURIComponent(
            "KALAPATEE ORDER DETAILS\n\n" +
            "Product: " + product + "\n" +
            "Price: ₱" + price.toFixed(2) + "\n" +
            "Size: " + selectedSize + "\n" +
            "Quantity: " + quantity + "\n" +
            "Total: ₱" + total.toFixed(2) + "\n\n" +
            "CUSTOMER INFORMATION\n\n" +
            "Name: " + name + "\n" +
            "Email: " + email + "\n" +
            "Contact Number: " + phone + "\n" +
            "Delivery Address: " + address + "\n\n" +
            "Thank you for choosing KalapaTEE!"
        );

        const recipient = "orders@examplewebsite142.com";

        if (status) {
            status.textContent = "Opening your email application. Please send your order there.";
        }

        window.location.href = "mailto:" + recipient + "?subject=" + subject + "&body=" + body;
    });

    updateTotal();
});
