// ---------- State ----------

let foods = [];
let plan = [];
let lastAdded = null;
let lastPlanned = null;
let programMode = false;
let selectedDay = todayIndex();
let currentUser = null;
let clearTimer = null;
let foodMessageTimer = null;

const MEALS = [
    { id: "breakfast", label: "Breakfast" },
    { id: "lunch", label: "Lunch" },
    { id: "dinner", label: "Dinner" },
    { id: "snacks", label: "Snacks" }
];

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ACTIVITY_LEVELS = ["1.2", "1.375", "1.55", "1.725"];

// ---------- Helpers ----------

function el(tag, className, text) {

    let element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;

}

function todayIndex() {

    return (new Date().getDay() + 6) % 7;

}

function todayKey() {

    let now = new Date();

    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");

}

function defaultMeal() {

    let hour = new Date().getHours();

    if (hour < 10) return "breakfast";
    if (hour < 15) return "lunch";
    if (hour < 18) return "snacks";

    return "dinner";

}

function validMeal(meal) {

    for (let i = 0; i < MEALS.length; i++) {
        if (MEALS[i].id === meal) return meal;
    }

    return "snacks";

}

function mealLabel(meal) {

    for (let i = 0; i < MEALS.length; i++) {
        if (MEALS[i].id === meal) return MEALS[i].label;
    }

    return "Snacks";

}

function newId() {

    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

}

function formatServings(value) {

    return String(Number(value.toFixed(2)));

}

function prefersReducedMotion() {

    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

}

function animateOut(row, done) {

    if (row.classList.contains("leaving")) return;

    row.classList.add("leaving");
    setTimeout(done, 220);

}

// ---------- Save and load (per user, in this browser) ----------

function dataKey() {

    return "bmiData_" + currentUser.toLowerCase();

}

function saveData() {

    if (currentUser === null) return;

    try {
        localStorage.setItem(dataKey(), JSON.stringify({
            date: todayKey(),
            foods: foods,
            plan: plan,
            goal: document.getElementById("goal").value,
            weight: document.getElementById("weight").value,
            height: document.getElementById("height").value,
            age: document.getElementById("age").value,
            sex: document.getElementById("sex").value,
            activity: document.getElementById("activity").value
        }));
    }
    catch (error) {
    }

}

function cleanFood(food) {

    if (!food || typeof food.name !== "string" || !Number.isFinite(food.calories)) return null;

    return {
        id: typeof food.id === "string" ? food.id : newId(),
        name: food.name,
        calories: food.calories,
        meal: validMeal(food.meal),
        planId: typeof food.planId === "string" ? food.planId : ""
    };

}

function cleanPlanItem(item) {

    if (!item || typeof item.name !== "string") return null;
    if (!Number.isFinite(item.calories) || !Number.isFinite(item.servings) || !(item.servings > 0)) return null;
    if (!Number.isInteger(item.day) || item.day < 0 || item.day > 6) return null;

    return {
        id: typeof item.id === "string" ? item.id : newId(),
        day: item.day,
        name: item.name,
        serving: typeof item.serving === "string" ? item.serving : "",
        calories: item.calories,
        servings: item.servings,
        meal: validMeal(item.meal)
    };

}

function loadData() {

    document.getElementById("goal").value = 2000;
    document.getElementById("weight").value = "";
    document.getElementById("height").value = "";
    document.getElementById("age").value = "";
    document.getElementById("sex").value = "male";
    document.getElementById("activity").value = "1.375";
    document.getElementById("result").innerHTML = "";
    document.getElementById("goalNote").textContent = "";

    foods = [];
    plan = [];

    try {
        let saved = JSON.parse(localStorage.getItem(dataKey()));

        if (saved !== null && typeof saved === "object") {

            // Today's Food starts fresh on a new day
            if (Array.isArray(saved.foods) && (!saved.date || saved.date === todayKey())) {
                foods = saved.foods.map(cleanFood).filter(Boolean);
            }

            if (Array.isArray(saved.plan)) {
                plan = saved.plan.map(cleanPlanItem).filter(Boolean);
            }

            if (saved.goal) document.getElementById("goal").value = saved.goal;
            if (saved.weight) document.getElementById("weight").value = saved.weight;
            if (saved.height) document.getElementById("height").value = saved.height;
            if (saved.age) document.getElementById("age").value = saved.age;
            if (saved.sex === "male" || saved.sex === "female") document.getElementById("sex").value = saved.sex;
            if (ACTIVITY_LEVELS.indexOf(String(saved.activity)) !== -1) document.getElementById("activity").value = String(saved.activity);
        }
    }
    catch (error) {
    }

    selectedDay = todayIndex();
    renderDayTabs();
    setProgramMode(false);
    showFoods();
    showPlan();

    if (document.getElementById("weight").value !== "" && document.getElementById("height").value !== "") {
        calculateBMI();
    }

}

// ---------- BMI ----------

function bmiCategory(bmi) {

    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal weight";
    if (bmi < 30) return "Overweight";

    return "Obese";

}

function countUp(element, target) {

    if (prefersReducedMotion()) {
        element.textContent = target.toFixed(2);
        return;
    }

    let start = null;

    function step(time) {

        if (start === null) start = time;

        let progress = Math.min((time - start) / 800, 1);
        let eased = 1 - Math.pow(1 - progress, 3);

        element.textContent = (target * eased).toFixed(2);

        if (progress < 1 && element.isConnected) {
            requestAnimationFrame(step);
        }

    }

    requestAnimationFrame(step);

}

function calculateBMI() {

    let weight = Number(document.getElementById("weight").value);
    let height = Number(document.getElementById("height").value);
    let result = document.getElementById("result");

    if (!(weight > 0) || !(height > 0)) {
        result.innerHTML = "<p>Please enter valid values.</p>";
        return false;
    }

    let meters = height / 100;
    let bmi = weight / (meters * meters);
    let category = bmiCategory(bmi);
    let position = Math.min(Math.max((bmi - 10) / 30 * 100, 0), 100);

    result.innerHTML =
        "<h3>Your BMI: <span class=\"bmi-num\">0.00</span></h3>" +
        "<p>Category: " + category + "</p>" +
        "<div class=\"gauge\" role=\"img\" aria-label=\"BMI " + bmi.toFixed(2) + ", " + category + "\">" +
        "<div class=\"gauge-bar\">" +
        "<span class=\"w-under seg-under\"></span><span class=\"w-normal seg-normal\"></span>" +
        "<span class=\"w-over seg-over\"></span><span class=\"w-obese seg-obese\"></span>" +
        "<span class=\"gauge-marker\"></span>" +
        "</div>" +
        "<div class=\"gauge-labels\"><span class=\"w-under\">Under</span><span class=\"w-normal\">Normal</span>" +
        "<span class=\"w-over\">Over</span><span class=\"w-obese\">Obese</span></div>" +
        "</div>";

    let marker = result.querySelector(".gauge-marker");
    void marker.offsetWidth;
    marker.style.left = position + "%";

    countUp(result.querySelector(".bmi-num"), bmi);

    saveData();

    return true;

}

function resetBMI() {

    document.getElementById("weight").value = "";
    document.getElementById("height").value = "";
    document.getElementById("age").value = "";
    document.getElementById("sex").value = "male";
    document.getElementById("activity").value = "1.375";
    document.getElementById("result").innerHTML = "";
    document.getElementById("goalNote").textContent = "";

    saveData();

}

function setGoalNote(html, isError) {

    let note = document.getElementById("goalNote");

    note.innerHTML = html;
    note.className = isError ? "goal-note error" : "goal-note";

}

function suggestGoal() {

    let weight = Number(document.getElementById("weight").value);
    let height = Number(document.getElementById("height").value);
    let age = Number(document.getElementById("age").value);
    let sex = document.getElementById("sex").value;
    let activity = Number(document.getElementById("activity").value);

    if (!(weight > 0) || !(height > 0)) {
        setGoalNote("Enter your weight and height first.", true);
        return;
    }

    if (!(age >= 18 && age <= 100)) {
        setGoalNote("Enter an age from 18 to 100.", true);
        return;
    }

    calculateBMI();

    let bmi = weight / Math.pow(height / 100, 2);

    // Mifflin-St Jeor estimate of daily needs
    let bmr = 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);
    let maintenance = bmr * activity;

    let adjust = 0;
    let reason = "maintain your weight";

    if (bmi < 18.5) {
        adjust = 300;
        reason = "gain weight steadily";
    }
    else if (bmi >= 30) {
        adjust = -500;
        reason = "lose weight gradually";
    }
    else if (bmi >= 25) {
        adjust = -400;
        reason = "lose weight gradually";
    }

    let floor = sex === "male" ? 1500 : 1200;
    let goal = Math.max(Math.round((maintenance + adjust) / 50) * 50, floor);

    document.getElementById("goal").value = goal;
    updateSummary();

    setGoalNote(
        "Suggested goal: <b>" + goal + " kcal/day</b> to " + reason +
        " (maintenance is about " + (Math.round(maintenance / 50) * 50) + "). Estimate only, not medical advice.",
        false
    );

}

// ---------- Food data ----------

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

function setFoodMessage(text, isError) {

    let message = document.getElementById("foodMessage");

    message.textContent = text;
    message.className = isError ? "food-message error" : "food-message";

    clearTimeout(foodMessageTimer);
    foodMessageTimer = setTimeout(function () {
        message.textContent = "";
    }, 2500);

}

function getServings() {

    let servings = Number(document.getElementById("servings").value);

    if (!(servings >= 0.5 && servings <= 20)) {
        setFoodMessage("Servings must be from 0.5 to 20.", true);
        return null;
    }

    return servings;

}

function foodLabel(food, servings) {

    return food.name + " (" + food.serving + ")" + (servings !== 1 ? " x" + formatServings(servings) : "");

}

function showFoodList() {

    let list = document.getElementById("allFoods");
    let query = document.getElementById("foodSearch").value.trim().toLowerCase();
    let shown = 0;

    list.innerHTML = "";

    for (let i = 0; i < foodList.length; i++) {

        if (query !== "" && foodList[i].name.toLowerCase().indexOf(query) === -1) continue;

        shown++;

        let item = document.createElement("li");

        let info = el("div", "food-info");
        info.appendChild(el("strong", "", foodList[i].name));
        info.appendChild(el("span", "", foodList[i].serving + " - " + foodList[i].calories + " kcal"));

        let addButton = el("button", "add-btn", programMode ? "Add to Plan" : "Add");
        addButton.type = "button";
        addButton.onclick = function () {
            if (programMode) addToPlan(i);
            else addListedFood(i);
        };

        let actions = el("div", "food-actions");
        actions.appendChild(addButton);

        item.appendChild(info);
        item.appendChild(actions);
        list.appendChild(item);

    }

    if (shown === 0) {
        list.appendChild(el("li", "empty", "No foods match your search."));
    }

}

// ---------- Today's food ----------

function logFood(name, calories, meal, planId) {

    let food = { id: newId(), name: name, calories: calories, meal: validMeal(meal), planId: planId };

    foods.push(food);
    lastAdded = food;

    document.getElementById("calorieMessage").textContent = "";

    showFoods();
    scrollToNewFood();

    return food;

}

function scrollToNewFood() {

    let row = document.querySelector("#foodList li.new");

    if (row && row.scrollIntoView) {
        row.scrollIntoView({ block: "nearest" });
    }

}

function addListedFood(index) {

    let servings = getServings();

    if (servings === null) return;

    let food = foodList[index];
    let meal = document.getElementById("foodMeal").value;

    logFood(foodLabel(food, servings), Math.round(food.calories * servings), meal, "");
    showPlan();
    setFoodMessage("Added to " + mealLabel(meal) + ".", false);

}

function addFood() {

    let name = document.getElementById("foodName").value.trim();
    let caloriesText = document.getElementById("foodCalories").value;
    let calories = Number(caloriesText);

    if (name === "" || caloriesText === "" || !(calories > 0) || calories > 10000) {
        document.getElementById("calorieMessage").textContent = "Please enter a food name and calories from 1 to 10000.";
        return;
    }

    logFood(name, calories, document.getElementById("mealSelect").value, "");

    document.getElementById("foodName").value = "";
    document.getElementById("foodCalories").value = "";

}

function deleteFood(food, row) {

    animateOut(row, function () {
        removeFood(food);
    });

}

function removeFood(food) {

    let position = foods.indexOf(food);

    if (position !== -1) {
        foods.splice(position, 1);
    }

    showFoods();
    showPlan();

}

function showFoods() {

    let list = document.getElementById("foodList");
    list.innerHTML = "";

    if (foods.length === 0) {
        list.appendChild(el("li", "empty", "No food added yet."));
    }

    for (let m = 0; m < MEALS.length; m++) {

        let items = foods.filter(function (food) {
            return food.meal === MEALS[m].id;
        });

        if (items.length === 0) continue;

        let total = 0;

        for (let i = 0; i < items.length; i++) {
            total += items[i].calories;
        }

        let head = el("li", "meal-head");
        head.appendChild(el("span", "", MEALS[m].label));
        head.appendChild(el("span", "", total + " kcal"));
        list.appendChild(head);

        for (let i = 0; i < items.length; i++) {

            let food = items[i];
            let item = document.createElement("li");

            if (food === lastAdded) {
                item.className = "new";
            }

            let deleteButton = el("button", "delete-btn", "Delete");
            deleteButton.type = "button";
            deleteButton.onclick = function () {
                deleteFood(food, item);
            };

            item.appendChild(el("span", "", food.name + " - " + food.calories + " kcal"));
            item.appendChild(deleteButton);
            list.appendChild(item);

        }

    }

    lastAdded = null;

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
    showPlan();

}

// ---------- Meal prep ----------

function planItems(day) {

    return plan.filter(function (item) {
        return item.day === day;
    });

}

function isLogged(item) {

    return foods.some(function (food) {
        return food.planId === item.id;
    });

}

function planCalories(item) {

    return Math.round(item.calories * item.servings);

}

function planLabel(item) {

    return item.name + (item.serving !== "" ? " (" + item.serving + ")" : "") + (item.servings !== 1 ? " x" + formatServings(item.servings) : "");

}

function renderDayTabs() {

    let tabs = document.getElementById("dayTabs");

    if (tabs.children.length === 0) {

        for (let i = 0; i < 7; i++) {

            let tab = el("button", "day-tab", DAY_SHORT[i]);
            tab.type = "button";
            tab.setAttribute("aria-label", DAY_NAMES[i]);
            tab.onclick = function () {
                selectDay(i);
            };

            tabs.appendChild(tab);

        }

    }

    for (let i = 0; i < 7; i++) {

        let className = "day-tab";

        if (i === selectedDay) className += " active";
        if (i === todayIndex()) className += " today";

        tabs.children[i].className = className;

    }

}

function setProgramMode(on) {

    programMode = on;

    let button = document.getElementById("programBtn");

    button.textContent = on ? "Done" : "Create Meal Prep Program";
    button.className = on ? "primary wide" : "tint wide";

    document.getElementById("programBanner").hidden = !on;
    document.getElementById("foodCard").classList.toggle("program-mode", on);
    document.getElementById("programDay").value = String(selectedDay);

    showFoodList();
    showPlan();

}

function toggleProgram() {

    setProgramMode(!programMode);

}

function selectDay(day) {

    selectedDay = day;

    document.getElementById("programDay").value = String(day);

    resetClearButton();
    renderDayTabs();
    showPlan();

}

function addToPlan(index) {

    let servings = getServings();

    if (servings === null) return;

    let food = foodList[index];
    let item = {
        id: newId(),
        day: selectedDay,
        name: food.name,
        serving: food.serving,
        calories: food.calories,
        servings: servings,
        meal: validMeal(document.getElementById("foodMeal").value)
    };

    plan.push(item);
    lastPlanned = item;

    showPlan();
    saveData();
    setFoodMessage("Added to " + DAY_NAMES[selectedDay] + "'s plan.", false);

}

function togglePlanItem(item) {

    if (selectedDay !== todayIndex()) return;

    if (isLogged(item)) {

        let logged = foods.filter(function (food) {
            return food.planId === item.id;
        });

        for (let i = 0; i < logged.length; i++) {
            foods.splice(foods.indexOf(logged[i]), 1);
        }

        showFoods();
    }
    else {
        logFood(planLabel(item), planCalories(item), item.meal, item.id);
    }

    showPlan();

}

function logAllPlanned() {

    if (selectedDay !== todayIndex()) return;

    let items = planItems(selectedDay);

    for (let i = 0; i < items.length; i++) {
        if (!isLogged(items[i])) {
            logFood(planLabel(items[i]), planCalories(items[i]), items[i].meal, items[i].id);
        }
    }

    showPlan();

}

function removePlanItem(item, row) {

    animateOut(row, function () {
        plan = plan.filter(function (other) {
            return other !== item;
        });

        showPlan();
        saveData();
    });

}

function resetClearButton() {

    clearTimeout(clearTimer);
    clearTimer = null;
    document.getElementById("clearDayBtn").textContent = "Clear Day";

}

function clearDay() {

    if (clearTimer === null) {
        document.getElementById("clearDayBtn").textContent = "Sure?";
        clearTimer = setTimeout(resetClearButton, 3000);
        return;
    }

    resetClearButton();

    plan = plan.filter(function (item) {
        return item.day !== selectedDay;
    });

    showPlan();
    saveData();

}

function showPlan() {

    let list = document.getElementById("planList");
    let items = planItems(selectedDay);
    let isToday = selectedDay === todayIndex();
    let planned = 0;
    let logged = 0;
    let pending = 0;

    list.innerHTML = "";

    if (programMode) {
        document.getElementById("planHint").textContent = "Building " + DAY_NAMES[selectedDay] + "'s program. Add foods from the Food List.";
    }
    else {
        document.getElementById("planHint").textContent = isToday
            ? "Tick a food to log it to Today's Food."
            : DAY_NAMES[selectedDay] + " plan. You can tick foods on the day itself.";
    }

    if (items.length === 0) {
        list.appendChild(el("li", "empty", "Nothing planned. Tap Create Meal Prep Program in the Food List."));
    }

    for (let m = 0; m < MEALS.length; m++) {

        let group = items.filter(function (item) {
            return item.meal === MEALS[m].id;
        });

        if (group.length === 0) continue;

        let total = 0;

        for (let i = 0; i < group.length; i++) {
            total += planCalories(group[i]);
        }

        let head = el("li", "meal-head");
        head.appendChild(el("span", "", MEALS[m].label));
        head.appendChild(el("span", "", total + " kcal"));
        list.appendChild(head);

        for (let i = 0; i < group.length; i++) {

            let item = group[i];
            let done = isLogged(item);
            let kcal = planCalories(item);

            planned += kcal;

            if (done) logged += kcal;
            else pending++;

            let row = el("li", "plan-row" + (done ? " done" : "") + (item === lastPlanned ? " new" : ""));

            let check = el("button", "check-btn");
            check.type = "button";
            check.setAttribute("role", "checkbox");
            check.setAttribute("aria-checked", done ? "true" : "false");
            check.setAttribute("aria-label", "Log " + item.name);
            check.disabled = !isToday;
            check.onclick = function () {
                togglePlanItem(item);
            };

            let info = el("div", "food-info");
            info.appendChild(el("strong", "", item.name));
            info.appendChild(el("span", "", item.serving + (item.servings !== 1 ? " x" + formatServings(item.servings) : "")));

            let remove = el("button", "remove-btn", "\u00d7");
            remove.type = "button";
            remove.setAttribute("aria-label", "Remove " + item.name + " from plan");
            remove.onclick = function () {
                removePlanItem(item, row);
            };

            row.appendChild(check);
            row.appendChild(info);
            row.appendChild(el("span", "plan-kcal", kcal + " kcal"));
            row.appendChild(remove);
            list.appendChild(row);

        }

    }

    document.getElementById("planSummary").innerHTML =
        "<p>Planned: <b>" + planned + " kcal</b></p>" +
        "<p>Logged: <b>" + logged + " kcal</b></p>";

    document.getElementById("logAllBtn").disabled = !isToday || pending === 0;
    document.getElementById("clearDayBtn").disabled = items.length === 0;

    lastPlanned = null;

}

function initPlan() {

    document.getElementById("mealSelect").value = defaultMeal();
    document.getElementById("foodMeal").value = defaultMeal();

    renderDayTabs();
    showPlan();

}

initPlan();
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
        { id: "age", action: suggestGoal },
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

