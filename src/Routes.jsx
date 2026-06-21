import React, { useEffect, useState } from "react";
import Header from "./components/Header/Header";
import { Outlet } from "react-router-dom";
import Footer from "./components/Footer/Footer";
import { FavContextProvider } from "./contexts/FavouriteContext";

function Routes() {
  const [favourites, setFavourites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("fav")) || [];
    } catch {
      return [];
    }
  });

  const addFav = (avatar_url, username, name, followers, following, repos) => {
    setFavourites((prev) => {
      const alreadyExists = prev.some((user) => user.username === username);

      if (alreadyExists) return prev;

      return [
        ...prev,
        { avatar_url, username, name, followers, following, repos },
      ];
    });
  };

  const deleteFav = (username) => {
    setFavourites((prev) => prev.filter((user) => user.username !== username));
  };

  useEffect(() => {
    localStorage.setItem("fav", JSON.stringify(favourites));
  }, [favourites]);

  return (
    <FavContextProvider value={{ favourites, addFav, deleteFav }}>
      <Header />
      <Outlet />
      <Footer />
    </FavContextProvider>
  );
}

export default Routes;
