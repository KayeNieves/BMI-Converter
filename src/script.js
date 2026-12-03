function calculateBMI() {

    let weight = document.getElementById("weight").value;
    let height = document.getElementById("height").value;

    if (weight <= 0 || height <= 0 || weight == "" || height == "") {
        document.getElementById("result").innerHTML = "Please enter valid values.";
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

}

function resetBMI() {

    document.getElementById("weight").value = "";
    document.getElementById("height").value = "";
    document.getElementById("result").innerHTML = "";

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
    document.getElementById("calorieMessage").textContent = "";

    showFoods();

}

let foods = [];

function addFood() {

    let name = document.getElementById("foodName").value.trim();
    let caloriesText = document.getElementById("foodCalories").value;
    let calories = Number(caloriesText);

    if (name === "" || caloriesText === "" || !(calories > 0) || calories > 10000) {
        document.getElementById("calorieMessage").textContent = "Please enter a food name and calories from 1 to 10000.";
        return;
    }

    foods.push({ name: name, calories: calories });

    document.getElementById("foodName").value = "";
    document.getElementById("foodCalories").value = "";
    document.getElementById("calorieMessage").textContent = "";

    showFoods();

}

function deleteFood(index) {

    foods.splice(index, 1);
    showFoods();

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

    updateSummary();

}

function updateSummary() {

    let eaten = 0;

    for (let i = 0; i < foods.length; i++) {
        eaten += foods[i].calories;
    }

    let goal = Number(document.getElementById("goal").value);
    let summary = "<p>Eaten: " + eaten + " kcal</p>";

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

        summary += "<p>Goal: " + goal + " kcal</p>";

        if (remaining >= 0) {
            summary += "<p><b>Remaining: " + remaining + " kcal</b></p>";
        }
        else {
            summary += "<p><b>Over by " + Math.abs(remaining) + " kcal</b></p>";
        }

    }
    else {
        barFill.style.width = "0%";
        barFill.className = "bar-fill";
        barLabel.textContent = "Enter a daily goal to see the bar.";
        summary += "<p>Enter a daily goal to see your remaining calories.</p>";
    }

    document.getElementById("calorieSummary").innerHTML = summary;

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