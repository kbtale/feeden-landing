import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";

const target = document.getElementById("app");

if (target) {
  target.innerHTML = "";
  mount(App, { target });
}
