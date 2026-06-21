import React from "react";
import SearchBox from "../SearchBox/SearchBox";

function Home() {
  return (
    <div className="min-h-screen w-full bg-[#212121] flex flex-col items-center justify-start gap-10 sm:gap-14 px-5 sm:px-10 lg:px-30 py-20 sm:py-28 lg:py-35">
      <div className="flex flex-col justify-center items-center gap-6 sm:gap-10 w-full max-w-5xl text-center">
        <h1 className="text-green-100/90 text-4xl sm:text-5xl lg:text-6xl font-semibold">
          Discover GitHub Developers
        </h1>

        <h1 className="text-green-100/70 text-lg sm:text-xl lg:text-2xl max-w-4xl">
          Search any GitHub username and explore their profile, repositories,
          followers, and developer stats.
        </h1>
      </div>

      <SearchBox />
    </div>
  );
}

export default Home;
