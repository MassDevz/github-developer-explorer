import React from "react";
import { MdOutlineArrowOutward } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { FaTrashAlt } from "react-icons/fa";
import { useFav } from "../../contexts/FavouriteContext";

function FavCard({ user }) {
  const navigate = useNavigate();
  const { deleteFav } = useFav();
  const handleClick = () => {
    navigate(`/Github/${user.username}`);
  };
  const handleDelete = () => {
    deleteFav(user.username);
  };
  return (
    <div className="w-full hover:border-green-300/70 transition-all duration-200 text-white rounded-xl h-auto bg-[#191919] p-6 border border-green-100/30">
      <div className="flex items-start justify-between gap-4 pb-8">
        <div className="flex items-center justify-start gap-4">
          <img
            src={user.avatar_url}
            alt={`${user.username} avatar`}
            className="w-20 h-20 rounded-xl border-2 border-green-100/30"
          />
          <div>
            <h1 className="font-semibold text-xl text-green-200">
              {user.name || "No Name"}
            </h1>
            <h1 className="text-sm text-green-300/80">@{user.username}</h1>
          </div>
        </div>
        <FaTrashAlt
          onClick={handleDelete}
          className="text-xl hover:cursor-pointer active:text-red-500 active:scale-99 hover:scale-[1.1] transition-all duration-100 ease-in-out text-white/80 hover:text-white"
        />
      </div>
      <div className="w-full py-4 px-6 xl:px-10 lg:justify-center lg:gap-20 xl:justify-center xl:gap-20 h-20 bg-[#212121] rounded-lg flex items-center justify-between">
        <div className="flex flex-col items-center justify-center gap-1">
          <h1 className="text-xs text-green-200/90">FOLLOWERS</h1>
          <h1 className="text-lg font-bold">{user.followers}</h1>
        </div>
        <div className="flex flex-col items-center justify-center gap-1">
          <h1 className="text-xs text-green-200/90">FOLLOWING</h1>
          <h1 className="text-lg font-bold">{user.following}</h1>
        </div>
        <div className="flex flex-col items-center justify-center gap-1">
          <h1 className="text-xs text-green-200/90">REPOS</h1>
          <h1 className="text-lg font-bold">{user.repos}</h1>
        </div>
      </div>
      <button
        onClick={handleClick}
        className="w-full transition-all border border-[#191919] duration-200 hover:bg-green-200/40 hover:text-green-200 hover:border-green-200 mt-3 px-6 flex items-center justify-center gap-2 font-semibold py-3 rounded-lg text-[#212121] bg-green-200/90"
      >
        <MdOutlineArrowOutward className="text-2xl" />
        Go to Profile
      </button>
    </div>
  );
}

export default FavCard;
