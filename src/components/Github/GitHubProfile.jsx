import React, { useState } from "react";
import { IoLocationOutline } from "react-icons/io5";
import { BsBuildings } from "react-icons/bs";
import { MdLink } from "react-icons/md";
import { FaExternalLinkAlt } from "react-icons/fa";
import { NavLink } from "react-router-dom";
import { CiStar } from "react-icons/ci";
import { useFav } from "../../contexts/FavouriteContext";
import { MdBookmarkAdded } from "react-icons/md";

function GitHubProfile({ userData }) {
  const { favourites, addFav, deleteFav } = useFav();

  const added = favourites.some((fav) => fav.username === userData.login);

  const handleFav = () => {
    if (added) {
      deleteFav(userData.login);
    } else {
      addFav(
        userData.avatar_url,
        userData.login,
        userData.name,
        userData.followers,
        userData.following,
        userData.public_repos
      );
    }
  };
  return (
    <div className="text-green-200 select-none py-8 px-6 sm:px-8 w-full lg:w-[30%] xl:w-[22%] bg-[#191919] border border-green-100/30 rounded-lg flex flex-col items-center justify-center gap-2 text-center">
      <img
        src={userData.avatar_url}
        alt="avatar"
        className="h-28 w-28 sm:h-32 sm:w-32 object-cover rounded-full border-2 border-green-300"
      />

      <h1 className="text-xl sm:text-2xl font-semibold break-words">
        {userData.name || "No Name"}
      </h1>

      <h1 className="text-sm text-green-300/80 break-words">
        @{userData.login}
      </h1>

      <p className="text-green-100/70 text-sm sm:text-base break-words">
        {userData.bio || "No bio available"}
      </p>

      <div className="py-2 w-full flex items-center justify-center">
        <hr className="border-green-200/20 w-[95%] border" />
      </div>

      <div className="flex items-center justify-center gap-6 sm:gap-10 flex-wrap">
        <div>
          <h1 className="text-green-200 text-xl font-semibold">
            {userData.followers}
          </h1>
          <h1 className="text-green-100/70 text-sm">Followers</h1>
        </div>

        <div>
          <h1 className="text-green-200 text-xl font-semibold">
            {userData.following}
          </h1>
          <h1 className="text-green-100/70 text-sm">Following</h1>
        </div>

        <div>
          <h1 className="text-green-200 text-xl font-semibold">
            {userData.public_repos}
          </h1>
          <h1 className="text-green-100/70 text-sm">Repos</h1>
        </div>
      </div>

      <div className="py-2 w-full flex items-center justify-center">
        <hr className="border-green-200/20 w-[95%] border" />
      </div>

      {userData.location && (
        <div className="flex items-center justify-start gap-2 w-full mt-2">
          <IoLocationOutline className="text-green-200 text-2xl shrink-0" />
          <h1 className="text-md text-green-100/70 break-words text-left">
            {userData.location}
          </h1>
        </div>
      )}

      {userData.company && (
        <div className="flex items-center justify-start gap-2 w-full mt-2">
          <BsBuildings className="text-green-200 text-2xl shrink-0" />
          <h1 className="text-md text-green-100/70 break-words text-left">
            {userData.company}
          </h1>
        </div>
      )}

      {userData.blog && (
        <div className="flex items-center justify-start gap-2 w-full mt-2">
          <MdLink className="text-green-200 text-2xl shrink-0" />
          <a
            href={
              userData.blog.startsWith("http")
                ? userData.blog
                : `https://${userData.blog}`
            }
            target="_blank"
            rel="noreferrer"
            className="text-md text-green-100/70 break-all text-left"
          >
            {userData.blog}
          </a>
        </div>
      )}

      <a
        href={`https://github.com/${userData.login}`}
        target="_blank"
        rel="noreferrer"
        className="w-full text-black/70 transition-all duration-300 mt-4 flex items-center justify-center border hover:bg-green-200/60 border-green-100/30 gap-3 bg-green-200/80 rounded-lg text-base font-semibold px-6 py-4"
      >
        <FaExternalLinkAlt className="text-xl" />
        View on Github
      </a>
      <button
        onClick={handleFav}
        className="w-full mt-1 flex items-center justify-center border border-green-200/80 
  hover:bg-green-200/80 hover:text-[#212121] text-green-200/80 bg-[#212121] 
  font-semibold gap-2 rounded-lg text-base px-6 py-4
  transition-all duration-300 ease-in-out active:scale-99 hover:scale-[1.02]"
      >
        {!added ? (
          <CiStar className="text-3xl" />
        ) : (
          <MdBookmarkAdded className="text-3xl" />
        )}

        {!added ? "Add to favourites" : "Saved to Favourites"}
      </button>
    </div>
  );
}

export default GitHubProfile;
