// ---------- Save and load (per user, in this browser) ----------

let currentUser = null;

function dataKey() {

    return "bmiData_" + currentUser.toLowerCase();

}

function saveData() {

    if (currentUser === null) return;

    try {
        localStorage.setItem(dataKey(), JSON.stringify({
            foods: foods,
            goal: document.getElementById("goal").value,
            weight: document.getElementById("weight").value,
            height: document.getElementById("height").value
        }));
    }
    catch (error) {
    }

}

function loadData() {

    document.getElementById("goal").value = 2000;
    document.getElementById("weight").value = "";
    document.getElementById("height").value = "";

    try {
        let saved = JSON.parse(localStorage.getItem(dataKey()));

        if (saved === null || typeof saved !== "object") { showFoods(); return; }

        if (Array.isArray(saved.foods)) {
            foods = saved.foods.filter(function (food) {
                return food && typeof food.name === "string" && Number.isFinite(food.calories);
            });
        }

        if (saved.goal) document.getElementById("goal").value = saved.goal;
        if (saved.weight) document.getElementById("weight").value = saved.weight;
        if (saved.height) document.getElementById("height").value = saved.height;
    }
    catch (error) {
    }

    showFoods();

    if (document.getElementById("weight").value !== "" && document.getElementById("height").value !== "") {
        calculateBMI();
    }

}

function calculateBMI() {

    let weight = document.getElementById("weight").value;
    let height = document.getElementById("height").value;

    if (weight <= 0 || height <= 0 || weight == "" || height == "") {
        document.getElementById("result").innerHTML = "<p>Please enter valid values.</p>";
        return;
    }

    height = height / 100;

    let bmi = weight / (height * height);

    let category = "";

    if (bmi < 18.5) {
        category = "Underweight";
    }
    else if (bmi < 25) {
        category = "Normal weight";
    }
    else if (bmi < 30) {
        category = "Overweight";
    }
    else {
        category = "Obese";
    }

    document.getElementById("result").innerHTML =
        "<h3>Your BMI: " + bmi.toFixed(2) + "</h3>" +
        "<p>Category: " + category + "</p>";

    saveData();

}

function resetBMI() {

    document.getElementById("weight").value = "";
    document.getElementById("height").value = "";
    document.getElementById("result").innerHTML = "";

    saveData();

}

let foodList = [
    { name: "Rice, cooked", serving: "1 cup", calories: 205 },
    { name: "Pasta, cooked", serving: "1 cup", calories: 220 },
    { name: "Bread, white", serving: "1 slice", calories: 75 },
    { name: "Oatmeal, cooked", serving: "1 cup", calories: 165 },
    { name: "Egg, boiled", serving: "1 large", calories: 78 },
    { name: "Chicken breast, cooked", serving: "100 g", calories: 165 },
    { name: "Salmon, cooked", serving: "100 g", calories: 206 },
    { name: "Banana", serving: "1 medium", calories: 105 },
    { name: "Apple", serving: "1 medium", calories: 95 },
    { name: "Avocado", serving: "1/2 fruit", calories: 160 },
    { name: "Broccoli, cooked", serving: "1 cup", calories: 55 },
    { name: "Milk, whole", serving: "1 cup", calories: 150 },
    { name: "Yogurt, plain", serving: "1 cup", calories: 150 },
    { name: "Cheddar cheese", serving: "1 slice (28 g)", calories: 113 },
    { name: "Peanut butter", serving: "1 tbsp", calories: 95 },
    { name: "Almonds", serving: "28 g", calories: 164 },
    { name: "Pizza, cheese", serving: "1 slice", calories: 285 },
    { name: "Orange juice", serving: "1 cup", calories: 110 },
    { name: "Soft drink", serving: "1 can (355 ml)", calories: 140 }
];

function showFoodList() {

    let list = document.getElementById("allFoods");
    list.innerHTML = "";

    for (let i = 0; i < foodList.length; i++) {

        let item = document.createElement("li");

        let info = document.createElement("div");
        info.className = "food-info";

        let name = document.createElement("strong");
        name.textContent = foodList[i].name;

        let details = document.createElement("span");
        details.textContent = foodList[i].serving + " - " + foodList[i].calories + " kcal";

        info.appendChild(name);
        info.appendChild(details);

        let addButton = document.createElement("button");
        addButton.className = "add-btn";
        addButton.textContent = "Add";
        addButton.onclick = function () {
            addListedFood(i);
        };

        item.appendChild(info);
        item.appendChild(addButton);
        list.appendChild(item);

    }

}

function addListedFood(index) {

    let food = foodList[index];

    foods.push({ name: food.name + " (" + food.serving + ")", calories: food.calories });
    lastAdded = foods.length - 1;
    document.getElementById("calorieMessage").textContent = "";

    showFoods();
    scrollFoodListToEnd();

}

let foods = [];
let lastAdded = -1;

function scrollFoodListToEnd() {

    let list = document.getElementById("foodList");
    list.scrollTop = list.scrollHeight;

}

function addFood() {

    let name = document.getElementById("foodName").value.trim();
    let caloriesText = document.getElementById("foodCalories").value;
    let calories = Number(caloriesText);

    if (name === "" || caloriesText === "" || !(calories > 0) || calories > 10000) {
        document.getElementById("calorieMessage").textContent = "Please enter a food name and calories from 1 to 10000.";
        return;
    }

    foods.push({ name: name, calories: calories });
    lastAdded = foods.length - 1;

    document.getElementById("foodName").value = "";
    document.getElementById("foodCalories").value = "";
    document.getElementById("calorieMessage").textContent = "";

    showFoods();
    scrollFoodListToEnd();

}

function deleteFood(index) {

    let food = foods[index];
    let row = document.getElementById("foodList").children[index];

    if (row) {
        if (row.classList.contains("leaving")) return;
        row.classList.add("leaving");
    }

    setTimeout(function () {
        let position = foods.indexOf(food);

        if (position !== -1) {
            foods.splice(position, 1);
        }

        showFoods();
    }, 220);

}

function showFoods() {

    let list = document.getElementById("foodList");
    list.innerHTML = "";

    if (foods.length === 0) {
        let empty = document.createElement("li");
        empty.className = "empty";
        empty.textContent = "No food added yet.";
        list.appendChild(empty);
    }

    for (let i = 0; i < foods.length; i++) {

        let item = document.createElement("li");

        if (i === lastAdded) {
            item.className = "new";
        }

        let text = document.createElement("span");
        text.textContent = foods[i].name + " - " + foods[i].calories + " kcal";

        let deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.onclick = function () {
            deleteFood(i);
        };

        item.appendChild(text);
        item.appendChild(deleteButton);
        list.appendChild(item);

    }

    lastAdded = -1;

    updateSummary();

}

function updateSummary() {

    let eaten = 0;

    for (let i = 0; i < foods.length; i++) {
        eaten += foods[i].calories;
    }

    let goal = Number(document.getElementById("goal").value);
    let summary = "<p>Eaten: <b>" + eaten + " kcal</b></p>";

    let barFill = document.getElementById("barFill");
    let barLabel = document.getElementById("barLabel");

    if (goal > 0) {

        let percent = Math.round(eaten / goal * 100);

        barFill.style.width = Math.min(eaten / goal * 100, 100) + "%";
        barFill.className = "bar-fill";

        if (eaten > goal) {
            barFill.className = "bar-fill over";
        }
        else if (percent >= 90) {
            barFill.className = "bar-fill warning";
        }

        barLabel.textContent = eaten + " / " + goal + " kcal (" + percent + "%)";

        let remaining = goal - eaten;

        summary += "<p>Goal: <b>" + goal + " kcal</b></p>";

        if (remaining >= 0) {
            summary += "<p class=\"remaining\">Remaining: <b>" + remaining + " kcal</b></p>";
        }
        else {
            summary += "<p class=\"remaining over\">Over by <b>" + Math.abs(remaining) + " kcal</b></p>";
        }

    }
    else {
        barFill.style.width = "0%";
        barFill.className = "bar-fill";
        barLabel.textContent = "Enter a daily goal to see the bar.";
        summary += "<p>Enter a daily goal to see your remaining calories.</p>";
    }

    document.getElementById("calorieSummary").innerHTML = summary;

    saveData();

}

function resetCalories() {

    foods = [];

    document.getElementById("foodName").value = "";
    document.getElementById("foodCalories").value = "";
    document.getElementById("calorieMessage").textContent = "";

    showFoods();

}

showFoods();
showFoodList();


// ---------- Login and Create Account ----------
// Accounts are stored in this browser only (localStorage). This is a front-end
// prototype for later; a real login needs a backend server.

let authMode = "login";
let authBusy = false;

function getUsers() {

    try {
        let saved = JSON.parse(localStorage.getItem("users"));

        if (Array.isArray(saved)) {
            return saved.filter(function (user) {
                return user && typeof user.username === "string" && typeof user.salt === "string" && typeof user.hash === "string";
            });
        }
    }
    catch (error) {
    }

    return [];

}

function saveUsers(users) {

    try {
        localStorage.setItem("users", JSON.stringify(users));
        return true;
    }
    catch (error) {
        return false;
    }

}

function findUser(users, username) {

    for (let i = 0; i < users.length; i++) {
        if (users[i].username.toLowerCase() === username.toLowerCase()) {
            return users[i];
        }
    }

    return null;

}

function bytesToHex(bytes) {

    let hex = "";

    for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, "0");
    }

    return hex;

}

function hexToBytes(hex) {

    let bytes = new Uint8Array(hex.length / 2);

    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }

    return bytes;

}

function makeSalt() {

    return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));

}

async function hashPassword(password, saltHex) {

    let key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);

    let bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: 100000, hash: "SHA-256" },
        key,
        256
    );

    return bytesToHex(new Uint8Array(bits));

}

function setAuthMessage(text, type) {

    let message = document.getElementById("authMessage");
    message.textContent = text;
    message.className = "auth-message";
    void message.offsetWidth;
    message.className = "auth-message " + type;

}

function showAuth(mode) {

    authMode = mode;
    let isSignup = mode === "signup";

    document.getElementById("tabs").className = isSignup ? "tabs signup" : "tabs";
    document.getElementById("loginTab").className = isSignup ? "tab" : "tab active";
    document.getElementById("signupTab").className = isSignup ? "tab active" : "tab";
    document.getElementById("confirmBox").hidden = !isSignup;
    document.getElementById("authSubmit").textContent = isSignup ? "Create Account" : "Log In";
    document.getElementById("authPassword").autocomplete = isSignup ? "new-password" : "current-password";
    document.getElementById("authPassword").value = "";
    document.getElementById("authConfirm").value = "";

    setAuthMessage("", "");

}

function showLoggedIn(name) {

    currentUser = name;
    loadData();

    document.getElementById("authCard").hidden = true;
    document.getElementById("app").hidden = false;
    document.getElementById("topBar").hidden = false;
    document.getElementById("userLabel").textContent = "Logged in as " + name;

}

function showLoggedOut() {

    document.getElementById("app").hidden = true;
    document.getElementById("topBar").hidden = true;
    document.getElementById("authCard").hidden = false;
    document.getElementById("userLabel").textContent = "";

    showAuth("login");

}

async function createAccount(username, password, confirmPassword) {

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        setAuthMessage("Username must be 3 to 20 letters, numbers, or underscores.", "error");
        return;
    }

    if (password.length < 8 || password.length > 128) {
        setAuthMessage("Password must be 8 to 128 characters.", "error");
        return;
    }

    if (password !== confirmPassword) {
        setAuthMessage("Passwords do not match.", "error");
        return;
    }

    let users = getUsers();

    if (findUser(users, username) !== null) {
        setAuthMessage("That username is already taken.", "error");
        return;
    }

    let salt = makeSalt();
    let hash = await hashPassword(password, salt);

    users.push({ username: username, salt: salt, hash: hash, created: new Date().toISOString() });

    if (!saveUsers(users)) {
        setAuthMessage("Could not save your account in this browser.", "error");
        return;
    }

    showAuth("login");
    document.getElementById("authUsername").value = username;
    setAuthMessage("Account created! Log in to continue.", "success");

}

async function loginUser(username, password) {

    if (username === "" || password === "") {
        setAuthMessage("Please enter your username and password.", "error");
        return;
    }

    let user = findUser(getUsers(), username);
    let hash = user === null ? "" : await hashPassword(password, user.salt);

    if (user === null || hash !== user.hash) {
        setAuthMessage("Incorrect username or password.", "error");
        return;
    }

    try {
        sessionStorage.setItem("currentUser", user.username);
    }
    catch (error) {
    }

    document.getElementById("authUsername").value = "";
    document.getElementById("authPassword").value = "";
    setAuthMessage("", "");
    showLoggedIn(user.username);

}

async function submitAuth() {

    if (authBusy) return;

    if (typeof crypto === "undefined" || !crypto.subtle) {
        setAuthMessage("Secure sign-in is not available in this browser. Open the page over https or localhost.", "error");
        return;
    }

    let username = document.getElementById("authUsername").value.trim();
    let password = document.getElementById("authPassword").value;
    let confirmPassword = document.getElementById("authConfirm").value;

    authBusy = true;

    try {
        if (authMode === "signup") {
            await createAccount(username, password, confirmPassword);
        }
        else {
            await loginUser(username, password);
        }
    }
    finally {
        authBusy = false;
    }

}

function logout() {

    try {
        sessionStorage.removeItem("currentUser");
    }
    catch (error) {
    }

    currentUser = null;

    resetCalories();
    resetBMI();

    document.getElementById("authUsername").value = "";
    showLoggedOut();

}

function initAuth() {

    let name = null;

    try {
        name = sessionStorage.getItem("currentUser");
    }
    catch (error) {
    }

    let user = name === null ? null : findUser(getUsers(), name);

    if (user !== null) {
        showLoggedIn(user.username);
    }
    else {
        showLoggedOut();
    }

    let fields = ["authUsername", "authPassword", "authConfirm"];

    for (let i = 0; i < fields.length; i++) {
        document.getElementById(fields[i]).addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                submitAuth();
            }
        });
    }

}

initAuth();

// ---------- Enter key shortcuts ----------

function initKeys() {

    let shortcuts = [
        { id: "weight", action: calculateBMI },
        { id: "height", action: calculateBMI },
        { id: "foodName", action: addFood },
        { id: "foodCalories", action: addFood }
    ];

    for (let i = 0; i < shortcuts.length; i++) {
        document.getElementById(shortcuts[i].id).addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                shortcuts[i].action();
            }
        });
    }

}

initKeys();