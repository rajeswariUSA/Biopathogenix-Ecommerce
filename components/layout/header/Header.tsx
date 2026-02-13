"use client";

import { useState } from "react";
import Container from "@/components/layout/Container";

import Logo from "./Logo";
import NavLinks from "./NavLinks";
import HeaderIcons from "./HeaderIcons";
// import SearchBar from "./SearchBar";

const Header = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="relative z-50 bg-white shadow-sm">
      <Container>
        <div className="flex h-20 items-center justify-between">
          <Logo />
          <NavLinks />
          <HeaderIcons
            // onSearchToggle={() => setSearchOpen(!searchOpen)}
            // onMobileOpen={() => setMobileOpen(true)}
          />
        </div>
      </Container>

      {/* <SearchBar open={searchOpen} /> */}

      {/* MOBILE OVERLAY (placeholder – expandable) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-white p-4">
          <button onClick={() => setMobileOpen(false)}>Close</button>
        </div>
      )}
    </header>
  );
};

export default Header;

