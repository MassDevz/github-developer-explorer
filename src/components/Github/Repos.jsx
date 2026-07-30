import React, { useState } from "react";
import { FaSearch } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import ReposCard from "./ReposCard";
import ChatModal from "../Chat/ChatModal";

function Repos({ repoData, owner }) {
  const [open, setOpen] = useState(false);
  const [sortBy, setSortBy] = useState("Stars");
  const [query, setQuery] = useState("");
  const [chatRepo, setChatRepo] = useState(null);

  const options = ["Stars", "Latest", "Updated"];

  const filteredRepos = [...repoData]
    .filter((repo) => repo.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "Stars") {
        return b.stargazers_count - a.stargazers_count;
      }

      if (sortBy === "Latest") {
        return new Date(b.created_at) - new Date(a.created_at);
      }

      if (sortBy === "Updated") {
        return new Date(b.updated_at) - new Date(a.updated_at);
      }

      return 0;
    });

  return (
    <div className="w-full lg:w-[70%] xl:w-[65%] h-full px-0 lg:px-6">
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-5">
        <h1 className="text-green-300/90 text-2xl sm:text-3xl w-full font-semibold">
          Popular Repositories
        </h1>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center w-full xl:w-auto justify-end gap-3">
          <div className="w-full sm:w-80 lg:w-96 flex items-center justify-start relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find repositories..."
              className="bg-[#191919] focus:outline focus:outline-green-100 w-full px-10 border border-green-100/30 rounded-lg text-white/80 py-2"
              type="text"
            />

            <FaSearch className="text-white/70 absolute left-3" />
          </div>

          <div className="relative w-full sm:w-36">
            <button
              onClick={() => setOpen(!open)}
              className="w-full flex items-center justify-between text-green-100 bg-[#191919] py-2 px-5 border rounded-lg border-green-100/30 text-left"
            >
              {sortBy}

              <IoIosArrowDown
                className={`duration-200 ${open ? "rotate-180" : ""}`}
              />
            </button>

            {open && (
              <div className="absolute top-12 right-0 w-full bg-[#191919] border border-green-100/30 rounded-lg overflow-hidden z-50">
                {options.map((option) => (
                  <div
                    key={option}
                    onClick={() => {
                      setSortBy(option);
                      setOpen(false);
                    }}
                    className="px-5 py-2 text-green-100 cursor-pointer hover:bg-green-200 hover:text-black duration-150"
                  >
                    {option}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="w-full max-h-[75vh] flex gap-4 overflow-y-auto overflow-x-hidden flex-wrap mt-8 pr-1">
        {filteredRepos.length > 0 ? (
          filteredRepos.map((repo) => (
            <ReposCard
              key={repo.id}
              repoData={repo}
              onChat={(repoData) => setChatRepo(repoData)}
            />
          ))
        ) : (
          <h1 className="text-green-100/70 text-lg">No repositories found.</h1>
        )}
      </div>

      {/* Chat Modal */}
      {chatRepo && (
        <ChatModal
          owner={owner}
          repo={chatRepo.name}
          onClose={() => setChatRepo(null)}
        />
      )}
    </div>
  );
}

export default Repos;

