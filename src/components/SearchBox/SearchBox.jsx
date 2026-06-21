import React, { useRef } from "react";
import { FaSearch } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function SearchBox() {
  const navigate = useNavigate();
  const dataRef = useRef(null);

  const getDetails = () => {
    const username = dataRef.current.value.trim();

    if (!username) return;

    navigate(`/Github/${encodeURIComponent(username)}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      getDetails();
    }
  };

  return (
    <div className="bg-white/20 backdrop-blur-lg border border-white/30 rounded-lg p-5 sm:p-8 lg:p-10 w-full max-w-3xl flex items-center justify-center">
      <div className="w-full flex flex-col sm:flex-row items-center gap-4">
        <div className="relative w-full">
          <FaSearch className="absolute text-lg text-green-100/70 left-4 top-1/2 -translate-y-1/2" />

          <input
            type="text"
            ref={dataRef}
            onKeyDown={handleKeyDown}
            placeholder="Enter GitHub username"
            className="bg-[#212121] rounded-lg w-full duration-150 transition-all outline-none focus:outline-2 focus:outline-green-300/70 text-base sm:text-lg px-12 py-2 border border-white/50 text-white"
          />
        </div>

        <button
          onClick={getDetails}
          className="bg-green-300 hover:bg-green-400 duration-300 transition-all py-2 px-8 text-[#212121] text-lg font-semibold rounded-lg w-full sm:w-auto"
        >
          Search
        </button>
      </div>
    </div>
  );
}

export default SearchBox;

const headers = import.meta.env.VITE_GITHUB_TOKEN
  ? {
      Authorization: `Bearer ${import.meta.env.VITE_GITHUB_TOKEN}`,
    }
  : {};

export const dataInfo = async ({ params }) => {
  const username = params.username;

  try {
    const userResponse = await fetch(
      `https://api.github.com/users/${username}`,
      {
        headers,
      }
    );

    const repoResponse = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`,
      {
        headers,
      }
    );

    if (userResponse.status === 404) {
      return {
        error: "NOT_FOUND",
        username,
        userData: null,
        repoData: null,
      };
    }

    if (userResponse.status === 403 || repoResponse.status === 403) {
      return {
        error: "RATE_LIMIT",
        username,
        userData: null,
        repoData: null,
      };
    }

    if (!userResponse.ok || !repoResponse.ok) {
      return {
        error: "UNKNOWN_ERROR",
        username,
        userData: null,
        repoData: null,
      };
    }

    const userData = await userResponse.json();
    const repoData = await repoResponse.json();

    return {
      error: null,
      username,
      userData,
      repoData,
    };
  } catch (error) {
    return {
      error: "NETWORK_ERROR",
      username,
      userData: null,
      repoData: null,
    };
  }
};
