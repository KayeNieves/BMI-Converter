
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
