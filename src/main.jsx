import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router-dom";
import "./index.css";
import Routes from "./Routes.jsx";
import Home from "./components/Home/Home.jsx";
import Favourites from "./components/Favourites/Favourites.jsx";
import { Route } from "react-router-dom";
import Github from "./components/Github/Github.jsx";
import { dataInfo } from "./components/SearchBox/SearchBox.jsx";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<Routes />}>
      <Route path="" element={<Home />} />
      <Route path="/Favourites" element={<Favourites />} />
      <Route loader={dataInfo} path="/Github/:username" element={<Github />} />
    </Route>
  )
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
