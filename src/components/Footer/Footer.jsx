import React from "react";

function Footer() {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-5 sm:px-8 lg:px-20 xl:px-40 py-5 bg-[#191919] text-center">
      <h1 className="text-lg font-semibold text-green-300">
        GitHub Developer Explorer
      </h1>

      <h1 className="text-sm text-green-200">
        © 2026 • Built with curiosity and love
      </h1>
    </div>
  );
}

export default Footer;
