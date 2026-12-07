# ⚖️ BMI Calculator

**A little math for a healthier you!**

Welcome to my BMI Calculator, a simple web-based application that calculates your Body Mass Index (BMI) based on your weight and height.

## ✨ Features

- **Calculate BMI** – Get your BMI instantly.
- **Weight Classification** – Identify your BMI category.
- **Reset Function** – Clear your inputs and start again.
- **Simple Interface** – Clean, beginner-friendly design.
- **Calorie Tracker** – Set a daily calorie goal, log the food you eat, and see how many calories you have left.
- **Food List** – Browse a list of common foods with their calories and add them with one click.
- **Calorie Bar** – A progress bar that fills as you eat and changes color near and over your goal.
- **Side-by-Side Layout** – The BMI calculator, calorie tracker, and food list sit next to each other so everything fits on one screen.

## 🛠️ Built With

- HTML – Structure
- CSS – Styling
- JavaScript – Functionality

## 📂 Project Structure

```text
BMI-Calculator/
│
├── README.md
└── src/
    ├── index.html
    ├── style.css
    └── script.js
```

## 🧮 BMI Formula

BMI is calculated using:

`BMI = Weight (kg) / Height (m)²`

### BMI Categories

| BMI Range | Classification |
|---|---|
| Below 18.5 | Underweight |
| 18.5–24.9 | Normal Weight |
| 25–29.9 | Overweight |
| 30 and above | Obese |

## 🍽️ Calorie Tracker

1. Enter your **Daily Calorie Goal** (it starts at 2000).
2. Pick a food from the **Food List** card and click **Add**, or type your own food and calories and click **Add** in the tracker.
3. **Today's Food** shows everything you logged, with a **Delete** button for each item.
4. The **calorie bar** fills as you eat: green while you are on track, orange from 90% of your goal, and red once you go over.
5. The summary shows the calories eaten, your goal, and how many are **remaining** (or how many you are over).
6. Click **Reset** to clear the list for a new day.

The calories in the Food List are estimates per serving.

### Planned Improvements

- Save the food list with localStorage
- Search the Food List
- Add your own foods to the Food List
- Choose the number of servings
- Meal categories (breakfast, lunch, dinner, snacks)
- Suggest a daily goal from your BMI inputs

## 🚀 How to Run

1. Clone or download this repository.
2. Open the project folder.
3. Open `src/index.html` in your web browser.
4. Enter your weight and height.
5. Click **Calculate** and see your results!
6. Use the **Calorie Tracker** below it to log your food for the day.

---

*Made with 💻, a little math, and curiosity.*