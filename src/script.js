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

    if (goal > 0) {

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