import { createContext, useContext } from "react";

export const FavouriteContext = createContext({
  favourites: [],
  addFav: () => {},
  deleteFav: () => {},
});

export const FavContextProvider = FavouriteContext.Provider;

export const useFav = () => {
  return useContext(FavouriteContext);
};
