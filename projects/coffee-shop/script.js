// Each drink lists its layers from the bottom of the glass up, in ml.
const drinks = [
  { name: "Espresso",   price: 2.8, layers: { espresso: 40 }, note: "Just the shot. About 25 seconds to pull, three sips to finish." },
  { name: "Americano",  price: 3.2, layers: { espresso: 40, water: 160 }, note: "The same shot, stretched with hot water." },
  { name: "Flat white", price: 3.8, layers: { espresso: 40, milk: 120, foam: 16 }, note: "Smooth milk and only a thin line of foam." },
  { name: "Cappuccino", price: 3.8, layers: { espresso: 40, milk: 70, foam: 70 }, note: "As much foam as milk. That’s the whole trick." },
  { name: "Latte",      price: 4.0, layers: { espresso: 40, milk: 180, foam: 18 }, note: "The milkiest one, and the softest." },
  { name: "Mocha",      price: 4.4, layers: { chocolate: 30, espresso: 40, milk: 145, foam: 24 }, note: "A latte that starts with melted chocolate." },
];

const ingredients = {
  chocolate: ["Chocolate", "#5d2415"],
  espresso: ["Espresso", "#2b1210"],
  water: ["Hot water", "#a8552b"],
  milk: ["Steamed milk", "#e8b98c"],
  foam: ["Foam", "#fff6ee"],
};

const glassSize = 260; // ml
const $ = (id) => document.getElementById(id);
const keys = Object.keys(ingredients);

$("glass").innerHTML = keys.map((k) => `<div class="layer" style="height:0;background:${ingredients[k][1]}"></div>`).join("");
$("labels").innerHTML = keys.map((k) => `<span style="height:0">${ingredients[k][0]}</span>`).join("");
$("picker").innerHTML = drinks.map((d, i) => `<button type="button" data-i="${i}">${d.name}<span>€${d.price.toFixed(2)}</span></button>`).join("");

function pour(i) {
  keys.forEach((k, n) => {
    const height = ((drinks[i].layers[k] || 0) / glassSize) * 100 + "%";
    $("glass").children[n].style.height = height;
    $("labels").children[n].style.height = height;
  });
  $("note").textContent = drinks[i].note;
  for (const b of $("picker").children) b.setAttribute("aria-pressed", b.dataset.i == i);
}
$("picker").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (button) pour(+button.dataset.i);
});
pour(5);

// Beans: one bag, four patterns
const beans = [
  { name: "Early bird", taste: "Cocoa and hazelnut", price: 11, color: "#e79a45", art: `<circle cx="100" cy="95" r="46" fill="#D7263D"/><path d="M0 95h200v130H0z" fill="#F9B9C6"/><path d="M0 118h200M0 141h200M0 164h200" stroke="#D7263D" stroke-width="7"/>` },
  { name: "Long lunch", taste: "Red apple, caramel", price: 12, color: "#f9b9c6", art: `<g fill="#D7263D"><circle cx="50" cy="50" r="28"/><circle cx="150" cy="50" r="28"/><circle cx="100" cy="100" r="28"/><circle cx="0" cy="100" r="28"/><circle cx="200" cy="100" r="28"/><circle cx="50" cy="150" r="28"/><circle cx="150" cy="150" r="28"/></g>` },
  { name: "Rainy day", taste: "Dark plum, molasses", price: 12, color: "#8fb7c9", art: `<g stroke="#FFF6EE" stroke-width="11" stroke-linecap="round"><path d="M40 20l-14 38M95 34l-14 38M150 18l-14 38M185 62l-14 38M58 92l-14 38M118 98l-14 38M160 132l-14 38"/></g>` },
  { name: "Night shift", taste: "Decaf, milk chocolate", price: 13, color: "#d7263d", art: `<path d="M128 24a52 52 0 1 0 34 88 58 58 0 0 1-34-88z" fill="#FFF6EE"/><g fill="#E79A45"><circle cx="40" cy="40" r="6"/><circle cx="168" cy="50" r="8"/><circle cx="30" cy="130" r="8"/><circle cx="178" cy="140" r="5"/></g>` },
];
$("cards").innerHTML = beans.map((b) => `
  <article class="card">
    <div class="bag" style="--c:${b.color}"><svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b.art}</svg><h3>${b.name}</h3></div>
    <p>${b.taste}<b>€${b.price}</b></p>
  </article>`).join("");

// Opening hours, with today marked (Sunday is day 0)
const hours = [["Monday", "Closed, roasting"], ["Tuesday to Friday", "7:30 to 18:00"], ["Saturday", "8:30 to 18:00"], ["Sunday", "9:00 to 15:00"]];
const today = [3, 0, 1, 1, 1, 1, 2][new Date().getDay()];
$("hours").innerHTML = hours.map(([day, time], i) => `<div${i === today ? ' class="today" aria-current="date"' : ""}><dt>${day}</dt><dd>${time}</dd></div>`).join("");

// Awning: nine stripes with a rounded edge
$("awning").innerHTML = Array.from({ length: 9 }, (_, i) =>
  `<path d="M${10 + i * 60} 132h60v34a30 30 0 0 1-60 0z" fill="${i % 2 ? "#FFF6EE" : "#2B1210"}"/>`).join("");
