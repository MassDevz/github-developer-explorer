import React from "react";
import { MdOutlineForkRight, MdOutlineChat } from "react-icons/md";
import { FaStar } from "react-icons/fa";

function ReposCard({ repoData, onChat }) {
  return (
    <div className="w-full sm:w-[calc(50%-8px)] xl:w-[440px] rounded-lg bg-[#191919] border border-white/30 min-h-50 py-8 px-6 sm:px-8 flex justify-between flex-col gap-6 hover:border-green-300/70 transition-all duration-200">
      <a
        href={repoData.html_url}
        target="_blank"
        rel="noreferrer"
        className="flex items-start gap-2 justify-center flex-col min-h-0"
      >
        <h1 className="text-green-200 text-lg sm:text-xl font-semibold line-clamp-1 break-words">
          {repoData.name}
        </h1>

        <p className="text-green-100/70 text-sm sm:text-md font-semibold line-clamp-2 break-words">
          {repoData.description || "No description available"}
        </p>
      </a>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center justify-center gap-6">
          <div className="flex items-center justify-start gap-2">
            <FaStar className="text-green-400/80" />
            <h1 className="text-green-100/70">{repoData.stargazers_count}</h1>
          </div>

          <div className="flex items-center justify-start gap-2">
            <MdOutlineForkRight className="text-green-400/80 text-2xl" />
            <h1 className="text-green-100/70">{repoData.forks_count}</h1>
          </div>
        </div>

        <h1 className="text-green-100/40 text-sm">
          Updated: {repoData.updated_at.slice(0, 10)}
        </h1>
      </div>

      {/* Chat with repo button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onChat?.(repoData);
        }}
        className="w-full flex items-center justify-center gap-2 bg-[#212121] border border-green-200/30 text-green-200/80 hover:bg-green-200/10 hover:text-green-200 hover:border-green-200/60 text-sm font-semibold px-4 py-2.5 rounded-lg transition-all duration-200 active:scale-[0.98]"
      >
        <MdOutlineChat className="text-lg" />
        Chat with this repo
      </button>
    </div>
  );
}

export default ReposCard;
