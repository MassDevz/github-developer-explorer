import React from "react";
import { useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import GitHubProfile from "./GitHubProfile";
import Repos from "./Repos";
import {
  FaUserSlash,
  FaArrowRotateRight,
  FaTriangleExclamation,
} from "react-icons/fa6";
import { GoHome } from "react-icons/go";
import { MdWifiOff } from "react-icons/md";

function Github() {
  const navigate = useNavigate();
  const revalidator = useRevalidator();

  const { error, username, userData, repoData } = useLoaderData();

  const navigateHome = () => {
    navigate("/");
  };

  const retrySearch = () => {
    revalidator.revalidate();
  };

  const errorContent = {
    NOT_FOUND: {
      icon: <FaUserSlash className="w-[50%] h-[50%] text-[#212121]" />,
      title: "Developer Not Found",
      message: (
        <>
          We scanned the vast reaches of the GitHub nebula but couldn't find a
          profile for{" "}
          <span className="text-green-200 bg-green-200/30 rounded-sm py-0.5 px-2">
            {username}
          </span>
          . Please verify the username or try another search.
        </>
      ),
      retryText: "Retry Search",
    },

    RATE_LIMIT: {
      icon: (
        <FaTriangleExclamation className="w-[50%] h-[50%] text-[#212121]" />
      ),
      title: "GitHub Limit Reached",
      message:
        "GitHub blocked the request because too many API requests were made. Wait for some time or use a GitHub token to increase the limit.",
      retryText: "Retry Again",
    },

    NETWORK_ERROR: {
      icon: <MdWifiOff className="w-[55%] h-[55%] text-[#212121]" />,
      title: "Network Error",
      message:
        "Something went wrong with your internet connection. Please check your network and try again.",
      retryText: "Try Again",
    },

    UNKNOWN_ERROR: {
      icon: (
        <FaTriangleExclamation className="w-[50%] h-[50%] text-[#212121]" />
      ),
      title: "Something Went Wrong",
      message:
        "We could not load this GitHub profile right now. Please try again after some time.",
      retryText: "Retry",
    },
  };

  if (error) {
    const currentError = errorContent[error] || errorContent.UNKNOWN_ERROR;

    return (
      <div className="min-h-screen w-full bg-[#212121] flex items-start justify-center px-15 sm:px-8 py-16 sm:py-20 md:py-24">
        <div className="w-full max-w-2xl text-center flex flex-col items-center gap-6 md:gap-8">
          <div className="flex items-center justify-center border-2 border-white/10 w-36 sm:w-44 md:w-56 aspect-square bg-[#191919] rounded-full shadow-lg">
            {currentError.icon}
          </div>

          <div className="flex flex-col items-center gap-3">
            <h1 className="text-green-300/90 text-3xl sm:text-4xl md:text-5xl font-bold">
              {currentError.title}
            </h1>

            <p className="text-green-200/50 max-w-xl text-sm sm:text-base md:text-lg font-semibold leading-relaxed">
              {currentError.message}
            </p>
          </div>

          <div className="flex flex-row items-center justify-center gap-2 sm:gap-3 w-full">
            <button
              onClick={retrySearch}
              disabled={revalidator.state === "loading"}
              className="flex-1 sm:flex-none bg-[#191919] flex transition-all duration-150 hover:bg-green-200/90 hover:text-[#212121] items-center justify-center gap-2 border border-green-200/90 text-green-200/90 text-xs sm:text-sm md:text-base font-semibold px-3 sm:px-5 md:px-8 py-3.5 md:py-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FaArrowRotateRight
                className={`text-sm sm:text-base md:text-lg ${
                  revalidator.state === "loading" ? "animate-spin" : ""
                }`}
              />
              {revalidator.state === "loading"
                ? "Retrying..."
                : currentError.retryText}
            </button>

            <button
              onClick={navigateHome}
              className="flex-1 sm:flex-none bg-[#191919] flex transition-all duration-150 hover:bg-green-200/90 hover:text-[#212121] items-center justify-center gap-2 border border-green-200/90 text-green-200/90 text-xs sm:text-sm md:text-base font-semibold px-3 sm:px-5 md:px-8 py-3.5 md:py-4 rounded-lg"
            >
              <GoHome className="text-lg sm:text-xl md:text-2xl" />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#212121] px-5 sm:px-8 lg:px-12 py-8 sm:py-12 flex flex-col lg:flex-row items-start justify-center gap-8">
      <GitHubProfile userData={userData} />
      <Repos repoData={repoData} owner={userData.login} />
    </div>
  );
}

export default Github;
