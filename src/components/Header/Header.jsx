import React, { useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FaSearch } from "react-icons/fa";

function Header() {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const handleSearch = () => {
    const username = search.trim();

    if (!open) {
      setOpen(true);

      setTimeout(() => {
        inputRef.current?.focus();
      }, 200);

      return;
    }

    if (username) {
      navigate(`/Github/${encodeURIComponent(username)}`);
      setSearch("");
      setOpen(false);
      return;
    }

    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && search.trim()) {
      navigate(`/Github/${search.trim()}`);
      setSearch("");
      setOpen(false);
    }

    if (e.key === "Escape") {
      setOpen(false);
      setSearch("");
    }
  };

  return (
    <div className="bg-[#191919] w-full h-auto flex flex-col md:flex-row items-center justify-between gap-5 px-5 sm:px-8 lg:px-20 xl:px-40 py-5">
      <div className="text-green-300 font-semibold text-xl sm:text-2xl text-center">
        Github Developer Explorer
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-10 lg:gap-10">
        <ul className="text-white text-base sm:text-lg font-semibold gap-6 sm:gap-8 flex items-center justify-center">
          <li>
            <NavLink
              to="/"
              className={({ isActive }) =>
                `transition-colors duration-300 ${
                  isActive
                    ? "text-green-300 underline-offset-8 underline"
                    : "hover:text-green-200"
                }`
              }
            >
              Home
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/Favourites"
              className={({ isActive }) =>
                `transition-colors duration-300 ${
                  isActive
                    ? "text-green-300 underline-offset-8 underline"
                    : "hover:text-green-200"
                }`
              }
            >
              Favourites
            </NavLink>
          </li>
        </ul>

        <div className="flex items-center justify-center gap-3">
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            type="text"
            placeholder="Search developer"
            className={`
              bg-[#303030] rounded-md outline-none border border-[#303030]
              focus:border-green-300 text-white text-sm sm:text-base
              transition-all duration-300 ease-in-out
              ${
                open
                  ? "w-44 sm:w-56 opacity-100 px-4 py-1.5"
                  : "w-0 opacity-0 px-0 py-1.5 pointer-events-none"
              }
            `}
          />

          <button
            onClick={handleSearch}
            className="text-white  hover:text-green-300 transition-all duration-300 hover:scale-110 active:scale-95"
          >
            <FaSearch className="text-lg sm:text-xl" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default Header;
