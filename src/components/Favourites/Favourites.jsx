import React from "react";
import { useFav } from "../../contexts/FavouriteContext";
import FavCard from "./FavCard";

function Favourites() {
  const { favourites } = useFav();

  return (
    <div className="w-full min-h-screen bg-[#212121] py-14 px-4 sm:px-6 md:px-10">
      <div className="flex items-start md:items-end gap-6 mb-6 md:mb-10 justify-between flex-col md:flex-row">
        <div className="flex flex-col items-start justify-center gap-1">
          <h1 className="text-2xl md:text-4xl text-green-300/90 font-semibold">
            Saved Developers
          </h1>
          <h1 className="text-sm md:text-lg text-green-100/70">
            Manage your curated list of high-performance profiles
          </h1>
        </div>

        <div className="flex items-center justify-center gap-2 text-green-200/90 bg-[#191919] rounded-lg px-4 md:px-6 py-2">
          <h1 className="text-white text-sm md:text-xl font-bold">
            {favourites.length}
          </h1>
          <h1 className="text-xs md:text-sm">PROFILES</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 w-full sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
        {favourites.length > 0 ? (
          favourites.map((user) => (
            <FavCard key={user.username || user.id || user.login} user={user} />
          ))
        ) : (
          <h1 className="col-span-full  text-center text-white/70 w-full text-2xl font-semibold py-6 rounded-lg">
            No saved developer
          </h1>
        )}
      </div>
    </div>
  );
}

export default Favourites;
