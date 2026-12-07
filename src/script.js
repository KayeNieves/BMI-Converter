// ---------- State ----------

let foods = [];
let plan = [];
let lastAdded = null;
let lastPlanned = null;
let openPanel = "";
let copyTargets = [];
let selectedDay = todayIndex();
let currentUser = null;
let clearTimer = null;
let clearTodayTimer = null;
let currentScreen = "today";
let loadedDate = todayKey();
let toastTimer = null;
let water = { entries: [] };
let waterSettings = { reminders: false, hours: 2, notify: false };
let waterLastDrink = 0;
let waterLastReminder = 0;
let sessionStart = Date.now();
let waterTimer = null;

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
            activity: document.getElementById("activity").value,
            water: { date: todayKey(), entries: water.entries },
            waterSettings: waterSettings,
            lastDrink: waterLastDrink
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
    water = { entries: [] };
    waterSettings = { reminders: false, hours: 2, notify: false };
    waterLastDrink = 0;
    waterLastReminder = 0;

    hideReminder();

    try {
        let saved = JSON.parse(localStorage.getItem(dataKey()));

        if (saved !== null && typeof saved === "object") {

            // Today's Food and water start fresh on a new day
            if (Array.isArray(saved.foods) && (!saved.date || saved.date === todayKey())) {
                foods = saved.foods.map(cleanFood).filter(Boolean);
            }

            if (Array.isArray(saved.plan)) {
                plan = saved.plan.map(cleanPlanItem).filter(Boolean);
            }

            if (saved.water && saved.water.date === todayKey() && Array.isArray(saved.water.entries)) {
                water.entries = saved.water.entries.filter(function (amount) {
                    return Number.isFinite(amount) && amount > 0 && amount <= 2000;
                }).slice(0, 300);
            }

            if (saved.waterSettings && typeof saved.waterSettings === "object") {
                waterSettings.reminders = saved.waterSettings.reminders === true;
                waterSettings.notify = saved.waterSettings.notify === true;

                if ([1, 2, 3, 4].indexOf(saved.waterSettings.hours) !== -1) {
                    waterSettings.hours = saved.waterSettings.hours;
                }
            }

            if (Number.isFinite(saved.lastDrink)) waterLastDrink = saved.lastDrink;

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

    loadedDate = todayKey();
    selectedDay = todayIndex();

    showGreeting();
    renderDayTabs();
    setPanel("");
    showFoods();
    showPlan();
    showWaterSettings();
    showWater();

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

    showWater();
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

    showWater();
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
    showWater();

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

function showToast(text, isError) {

    let toast = document.getElementById("toast");

    toast.textContent = text;
    toast.className = isError ? "toast error" : "toast";
    toast.hidden = false;

    // restart the entrance animation for back-to-back toasts
    toast.style.animation = "none";
    void toast.offsetWidth;
    toast.style.animation = "";

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.hidden = true;
    }, 2600);

}

function setFoodMessage(text, isError) {

    showToast(text, isError);

}

function readServings(inputId, report) {

    let servings = Number(document.getElementById(inputId).value);

    if (!(servings >= 0.5 && servings <= 20)) {
        report("Servings must be from 0.5 to 20.");
        return null;
    }

    return servings;

}

function foodLabel(food, servings) {

    return food.name + " (" + food.serving + ")" + (servings !== 1 ? " x" + formatServings(servings) : "");

}

function renderFoodRows(list, query, label, onAdd) {

    let text = query.trim().toLowerCase();
    let shown = 0;

    list.innerHTML = "";

    for (let i = 0; i < foodList.length; i++) {

        if (text !== "" && foodList[i].name.toLowerCase().indexOf(text) === -1) continue;

        shown++;

        let item = document.createElement("li");

        let info = el("div", "food-info");
        info.appendChild(el("strong", "", foodList[i].name));
        info.appendChild(el("span", "", foodList[i].serving + " - " + foodList[i].calories + " kcal"));

        let addButton = el("button", "add-btn", label);
        addButton.type = "button";
        addButton.onclick = function () {
            onAdd(i);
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

function showFoodList() {

    renderFoodRows(document.getElementById("allFoods"), document.getElementById("foodSearch").value, "Add", addListedFood);

}

function showPlanFoods() {

    renderFoodRows(document.getElementById("planFoods"), document.getElementById("planSearch").value, "Add", addToPlan);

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

    let servings = readServings("servings", function (text) {
        setFoodMessage(text, true);
    });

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
        document.getElementById("calorieMessage").textContent = "Enter a food name and calories from 1 to 10000.";
        return;
    }

    let meal = document.getElementById("mealSelect").value;

    logFood(name, calories, meal, "");

    document.getElementById("foodName").value = "";
    document.getElementById("foodCalories").value = "";

    closeSheet();
    showToast("Added to " + mealLabel(meal) + ".");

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
    let pending = planItems(todayIndex()).filter(function (item) {
        return !isLogged(item);
    });

    list.innerHTML = "";

    if (foods.length === 0 && pending.length === 0) {
        list.appendChild(el("li", "empty", "Nothing logged yet. Tap + Add, or pick from the Foods tab."));
    }

    if (pending.length > 0) {

        let bar = el("li", "pending-bar");
        bar.appendChild(el("span", "", pending.length + (pending.length === 1 ? " planned food left today" : " planned foods left today")));

        let logAll = el("button", "log-btn", "Log All");
        logAll.type = "button";
        logAll.onclick = function () {
            logAllPlanned();
        };

        bar.appendChild(logAll);
        list.appendChild(bar);

    }

    for (let m = 0; m < MEALS.length; m++) {

        let items = foods.filter(function (food) {
            return food.meal === MEALS[m].id;
        });

        let waiting = pending.filter(function (item) {
            return item.meal === MEALS[m].id;
        });

        if (items.length === 0 && waiting.length === 0) continue;

        let total = 0;
        let waitingTotal = 0;

        for (let i = 0; i < items.length; i++) {
            total += items[i].calories;
        }

        for (let i = 0; i < waiting.length; i++) {
            waitingTotal += planCalories(waiting[i]);
        }

        let head = el("li", "meal-head");
        head.appendChild(el("span", "", MEALS[m].label));
        head.appendChild(el("span", "", total + " kcal" + (waitingTotal > 0 ? " + " + waitingTotal + " planned" : "")));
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

        for (let i = 0; i < waiting.length; i++) {

            let planned = waiting[i];

            let logButton = el("button", "log-btn", "Log");
            logButton.type = "button";
            logButton.onclick = function () {
                logPlanItem(planned);
                showPlan();
            };

            let row = el("li", "planned");
            row.appendChild(el("span", "", planLabel(planned) + " - " + planCalories(planned) + " kcal"));
            row.appendChild(logButton);
            list.appendChild(row);

        }

    }

    lastAdded = null;

    updateSummary();

}

const RING_LENGTH = 2 * Math.PI * 52;

function updateSummary() {

    let eaten = 0;

    for (let i = 0; i < foods.length; i++) {
        eaten += foods[i].calories;
    }

    let goal = Number(document.getElementById("goal").value);
    let ring = document.getElementById("ringProgress");

    document.getElementById("statEaten").textContent = eaten;

    if (goal > 0) {

        let share = eaten / goal;
        let remaining = goal - eaten;

        ring.style.strokeDashoffset = RING_LENGTH * (1 - Math.min(share, 1));
        ring.setAttribute("class", "ring-progress" + (eaten > goal ? " over" : share >= 0.9 ? " warn" : ""));

        document.getElementById("ringValue").textContent = Math.abs(remaining);
        document.getElementById("ringLabel").textContent = remaining >= 0 ? "kcal left" : "kcal over";
        document.getElementById("statGoal").textContent = goal;
        document.getElementById("statLeft").textContent = remaining >= 0 ? remaining : "+" + Math.abs(remaining);

    }
    else {

        ring.style.strokeDashoffset = RING_LENGTH;
        ring.setAttribute("class", "ring-progress");

        document.getElementById("ringValue").textContent = "-";
        document.getElementById("ringLabel").textContent = "set a goal";
        document.getElementById("statGoal").textContent = "-";
        document.getElementById("statLeft").textContent = "-";

    }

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

function selectDay(day) {

    selectedDay = day;
    copyTargets = [];

    resetClearButton();
    renderDayTabs();
    refreshPanelTitles();

    if (openPanel === "copy") renderCopyChips();

    showPlan();

}

function setPlanMessage(text, isError) {

    showToast(text, isError);

}

function pushPlanItem(name, serving, calories, servings) {

    let item = {
        id: newId(),
        day: selectedDay,
        name: name,
        serving: serving,
        calories: calories,
        servings: servings,
        meal: validMeal(document.getElementById("planMeal").value)
    };

    plan.push(item);
    lastPlanned = item;

    showPlan();
    showFoods();
    saveData();
    setPlanMessage("Added to " + DAY_NAMES[selectedDay] + ".", false);

}

function addToPlan(index) {

    let servings = readServings("planServings", function (text) {
        setPlanMessage(text, true);
    });

    if (servings === null) return;

    let food = foodList[index];

    pushPlanItem(food.name, food.serving, food.calories, servings);

}

function addCustomToPlan() {

    let name = document.getElementById("planName").value.trim();
    let caloriesText = document.getElementById("planCalories").value;
    let calories = Number(caloriesText);

    if (name === "" || caloriesText === "" || !(calories > 0) || calories > 10000) {
        setPlanMessage("Enter a food name and calories from 1 to 10000.", true);
        return;
    }

    let servings = readServings("planServings", function (text) {
        setPlanMessage(text, true);
    });

    if (servings === null) return;

    pushPlanItem(name, "", calories, servings);

    document.getElementById("planName").value = "";
    document.getElementById("planCalories").value = "";

}

function logPlanItem(item) {

    if (isLogged(item)) return;

    logFood(planLabel(item), planCalories(item), item.meal, item.id);

}

function togglePlanItem(item) {

    if (item.day !== todayIndex()) return;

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
        logPlanItem(item);
    }

    showPlan();

}

function logAllPlanned() {

    let items = planItems(todayIndex());

    for (let i = 0; i < items.length; i++) {
        logPlanItem(items[i]);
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

    document.getElementById("planHint").textContent = isToday
        ? "Tick a food to log it to Today's Food."
        : DAY_NAMES[selectedDay] + " plan. You can tick foods on the day itself.";

    if (items.length === 0) {
        list.appendChild(el("li", "empty", "Nothing planned. Tap + Add Food to start."));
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
    document.getElementById("copyPanelBtn").disabled = items.length === 0;

    if (items.length === 0 && openPanel === "copy") {
        setPanel("");
    }

    lastPlanned = null;

}

function refreshPanelTitles() {

    document.getElementById("addPanelTitle").textContent = "Adding to " + DAY_NAMES[selectedDay];
    document.getElementById("copyPanelTitle").textContent = "Copy " + DAY_NAMES[selectedDay] + " to:";

}

function setPanel(name) {

    openPanel = name;
    copyTargets = [];

    document.getElementById("addPanel").hidden = name !== "add";
    document.getElementById("copyPanel").hidden = name !== "copy";

    document.getElementById("addPanelBtn").classList.toggle("active", name === "add");
    document.getElementById("copyPanelBtn").classList.toggle("active", name === "copy");
    document.getElementById("addPanelBtn").setAttribute("aria-expanded", name === "add" ? "true" : "false");
    document.getElementById("copyPanelBtn").setAttribute("aria-expanded", name === "copy" ? "true" : "false");

    refreshPanelTitles();

    if (name === "add") showPlanFoods();
    if (name === "copy") renderCopyChips();

}

function togglePanel(name) {

    setPanel(openPanel === name ? "" : name);

}

function renderCopyChips() {

    let chips = document.getElementById("copyChips");
    chips.innerHTML = "";

    for (let day = 0; day < 7; day++) {

        if (day === selectedDay) continue;

        let selected = copyTargets.indexOf(day) !== -1;
        let filled = planItems(day).length > 0;

        let chip = el("button", "chip" + (selected ? " selected" : "") + (filled ? " filled" : ""), DAY_SHORT[day]);
        chip.type = "button";
        chip.setAttribute("aria-pressed", selected ? "true" : "false");
        chip.title = filled ? DAY_NAMES[day] + " already has a plan (it will be replaced)" : DAY_NAMES[day];
        chip.onclick = function () {
            toggleCopyTarget(day);
        };

        chips.appendChild(chip);

    }

}

function toggleCopyTarget(day) {

    let position = copyTargets.indexOf(day);

    if (position === -1) copyTargets.push(day);
    else copyTargets.splice(position, 1);

    renderCopyChips();

}

function pickCopyDays(kind) {

    copyTargets = [];

    for (let day = 0; day < 7; day++) {
        if (day === selectedDay) continue;
        if (kind === "all" || day < 5) copyTargets.push(day);
    }

    renderCopyChips();

}

function copyDay() {

    let source = planItems(selectedDay);

    if (source.length === 0) {
        setPlanMessage("Nothing to copy. Add foods to this day first.", true);
        return;
    }

    if (copyTargets.length === 0) {
        setPlanMessage("Pick at least one day to copy to.", true);
        return;
    }

    let targets = copyTargets.slice().sort(function (a, b) {
        return a - b;
    });

    plan = plan.filter(function (item) {
        return targets.indexOf(item.day) === -1;
    });

    for (let t = 0; t < targets.length; t++) {
        for (let i = 0; i < source.length; i++) {
            plan.push({
                id: newId(),
                day: targets[t],
                name: source[i].name,
                serving: source[i].serving,
                calories: source[i].calories,
                servings: source[i].servings,
                meal: source[i].meal
            });
        }
    }

    let names = targets.map(function (day) {
        return DAY_SHORT[day];
    }).join(", ");

    setPanel("");
    showPlan();
    showFoods();
    saveData();
    setPlanMessage("Copied to " + names + ".", false);

}

function initPlan() {

    document.getElementById("mealSelect").value = defaultMeal();
    document.getElementById("foodMeal").value = defaultMeal();
    document.getElementById("planMeal").value = defaultMeal();

    renderDayTabs();
    setPanel("");
    showPlan();

}

// ---------- Navigation ----------

const SCREENS = ["today", "plan", "foods", "profile"];

function showScreen(name) {

    if (SCREENS.indexOf(name) === -1) return;

    currentScreen = name;

    for (let i = 0; i < SCREENS.length; i++) {

        let active = SCREENS[i] === name;
        let tab = document.getElementById("tab-" + SCREENS[i]);

        document.getElementById("screen-" + SCREENS[i]).hidden = !active;
        tab.classList.toggle("active", active);

        if (active) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");

    }

    try {
        sessionStorage.setItem("screen", name);
    }
    catch (error) {
    }

    window.scrollTo(0, 0);

}

function editGoal() {

    showScreen("profile");

    let goal = document.getElementById("goal");

    goal.focus();
    goal.select();

}

function stepValue(id, delta) {

    let input = document.getElementById(id);
    let value = Number(input.value);

    if (!(value > 0)) value = 1;

    input.value = formatServings(Math.min(20, Math.max(0.5, value + delta)));

}

// ---------- Add food sheet ----------

function openSheet() {

    document.getElementById("calorieMessage").textContent = "";
    document.getElementById("mealSelect").value = defaultMeal();
    document.getElementById("sheet").hidden = false;

    setTimeout(function () {
        document.getElementById("foodName").focus();
    }, 50);

}

function closeSheet() {

    document.getElementById("sheet").hidden = true;

}

function sheetBackdrop(event) {

    if (event.target.id === "sheet") closeSheet();

}

function browseFoods() {

    closeSheet();
    showScreen("foods");
    document.getElementById("foodSearch").focus();

}

function resetClearToday() {

    clearTimeout(clearTodayTimer);
    clearTodayTimer = null;
    document.getElementById("clearTodayBtn").textContent = "Clear today";

}

function clearToday() {

    if (clearTodayTimer === null) {
        document.getElementById("clearTodayBtn").textContent = "Tap again to clear";
        clearTodayTimer = setTimeout(resetClearToday, 3000);
        return;
    }

    resetClearToday();
    resetCalories();
    showToast("Today's food cleared.");

}

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") closeSheet();

});

// ---------- Hydration ----------

const GLASS_ML = 250;

const WATER_TIPS = [
    "Start your day with a glass of water.",
    "A glass before each meal is an easy habit.",
    "Sip steadily through the day instead of all at once.",
    "Keep a bottle where you can see it.",
    "Drink a little extra when it is hot or when you exercise.",
    "Fruits, vegetables and soups also count toward your water."
];

function waterTotal() {

    let total = 0;

    for (let i = 0; i < water.entries.length; i++) {
        total += water.entries[i];
    }

    return total;

}

function waterIsActive() {

    return Number(document.getElementById("activity").value) >= 1.55;

}

function waterGoal() {

    let weight = Number(document.getElementById("weight").value);

    if (!(weight > 0)) return 2000;

    let goal = Math.round((weight * 35 + (waterIsActive() ? 500 : 0)) / 50) * 50;

    return Math.min(4500, Math.max(1500, goal));

}

function showWater() {

    let total = waterTotal();
    let goal = waterGoal();
    let share = Math.min(total / goal, 1);
    let weight = Number(document.getElementById("weight").value);
    let reached = total >= goal;

    document.getElementById("waterMl").textContent = total;
    document.getElementById("waterGoal").textContent = goal;
    document.getElementById("waterGlasses").textContent = Math.floor(total / GLASS_ML) + " of " + Math.ceil(goal / GLASS_ML) + " glasses";
    document.getElementById("waterFill").style.transform = "translateY(" + (114 - share * 104) + "px)";
    document.getElementById("waterUndo").disabled = water.entries.length === 0;
    document.getElementById("waterCard").classList.toggle("done", reached);

    document.getElementById("waterStatus").textContent = reached
        ? "Goal reached"
        : (waterSettings.reminders ? "Reminder every " + waterSettings.hours + "h" : "Reminders off");

    document.getElementById("waterNote").textContent = weight > 0
        ? "Ideal for you: about " + goal + " ml a day (35 ml per kg" + (waterIsActive() ? ", plus 500 ml for an active lifestyle" : "") + "). Needs vary, so treat this as an estimate."
        : "Ideal: about 2000 ml (8 glasses) a day. Add your weight in Profile for a personal goal.";

    document.getElementById("waterTip").textContent = WATER_TIPS[new Date().getDate() % WATER_TIPS.length];

    if (reached) hideReminder();

}

function addWater(amount) {

    let before = waterTotal();

    water.entries.push(amount);
    waterLastDrink = Date.now();

    hideReminder();
    showWater();
    saveData();

    if (before < waterGoal() && waterTotal() >= waterGoal()) {
        showToast("Daily water goal reached. Nice work!");
    }
    else {
        showToast("+" + amount + " ml. " + waterTotal() + " of " + waterGoal() + " ml today.");
    }

}

function undoWater() {

    if (water.entries.length === 0) return;

    water.entries.pop();

    showWater();
    saveData();

}

function showReminder() {

    document.getElementById("waterReminderText").textContent = "You have had " + waterTotal() + " of " + waterGoal() + " ml today.";
    document.getElementById("waterReminder").hidden = false;

}

function hideReminder() {

    document.getElementById("waterReminder").hidden = true;

}

function dismissReminder() {

    hideReminder();

}

function remindWater() {

    waterLastReminder = Date.now();

    showReminder();
    showToast("Time for a glass of water.");

    if (waterSettings.notify && typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
            new Notification("Time for some water", {
                body: "You have had " + waterTotal() + " of " + waterGoal() + " ml today."
            });
        }
        catch (error) {
        }
    }

}

function checkWater() {

    if (currentUser === null) return;

    if (loadedDate !== todayKey()) {
        loadData();
        return;
    }

    if (!waterSettings.reminders) return;
    if (waterTotal() >= waterGoal()) return;

    let hour = new Date().getHours();

    if (hour < 7 || hour >= 22) return;

    let last = Math.max(waterLastDrink, waterLastReminder, sessionStart);

    if (Date.now() - last >= waterSettings.hours * 3600000) {
        remindWater();
    }

}

function startWaterTimer() {

    stopWaterTimer();
    waterTimer = setInterval(checkWater, 60000);

}

function stopWaterTimer() {

    clearInterval(waterTimer);
    waterTimer = null;

}

document.addEventListener("visibilitychange", function () {

    if (!document.hidden) checkWater();

});

function showWaterSettings() {

    let supported = typeof Notification !== "undefined";
    let granted = supported && Notification.permission === "granted";
    let denied = supported && Notification.permission === "denied";
    let button = document.getElementById("notifyBtn");
    let note = document.getElementById("notifyNote");

    document.getElementById("waterRemindersToggle").checked = waterSettings.reminders;
    document.getElementById("waterEvery").value = String(waterSettings.hours);

    if (!supported) {
        button.disabled = true;
        button.textContent = "Browser alerts not supported";
        note.textContent = "Reminders still appear inside the app.";
    }
    else if (denied) {
        button.disabled = true;
        button.textContent = "Browser alerts blocked";
        note.textContent = "Allow notifications for this site in your browser settings to turn them on.";
    }
    else if (granted && waterSettings.notify) {
        button.disabled = false;
        button.textContent = "Turn off browser alerts";
        note.textContent = "Alerts work while this page is open in your browser. Reminders run between 7 AM and 10 PM.";
    }
    else {
        button.disabled = false;
        button.textContent = "Enable browser alerts";
        note.textContent = "Reminders work while this page is open. Browser alerts also show when you are on another tab.";
    }

}

function setWaterReminders(on) {

    waterSettings.reminders = on;
    waterLastReminder = Date.now();

    showWaterSettings();
    showWater();
    saveData();
    showToast(on ? "Water reminders on." : "Water reminders off.");

}

function setWaterEvery(hours) {

    waterSettings.hours = Number(hours);
    waterLastReminder = Date.now();

    showWater();
    saveData();

}

function requestWaterNotifications() {

    if (typeof Notification === "undefined") return;

    if (waterSettings.notify && Notification.permission === "granted") {
        waterSettings.notify = false;
        showWaterSettings();
        saveData();
        return;
    }

    Notification.requestPermission().then(function (permission) {

        waterSettings.notify = permission === "granted";

        if (waterSettings.notify) {
            waterSettings.reminders = true;
            showToast("Browser alerts on.");
        }

        showWaterSettings();
        showWater();
        saveData();

    });

}

function showGreeting() {

    if (currentUser === null) return;

    let hour = new Date().getHours();
    let part = hour < 12 ? "Good morning" : (hour < 18 ? "Good afternoon" : "Good evening");

    document.getElementById("greeting").textContent = part + ", " + currentUser;
    document.getElementById("todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    document.getElementById("userName").textContent = currentUser;
    document.getElementById("avatarLetter").textContent = currentUser.charAt(0).toUpperCase();
    document.getElementById("profileLetter").textContent = currentUser.charAt(0).toUpperCase();

}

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

    sessionStart = Date.now();
    startWaterTimer();

    let screen = "today";

    try {
        screen = sessionStorage.getItem("screen") || "today";
    }
    catch (error) {
    }

    showScreen(SCREENS.indexOf(screen) === -1 ? "today" : screen);

}

function showLoggedOut() {

    stopWaterTimer();
    closeSheet();

    document.getElementById("app").hidden = true;
    document.getElementById("authCard").hidden = false;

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

    stopWaterTimer();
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