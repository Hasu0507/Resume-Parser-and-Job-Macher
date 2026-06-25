import React from "react";
import { Briefcase, FileCheck, Sparkles, GraduationCap } from "lucide-react";

export default function Navbar() {
  return (
    <header id="app-navbar" className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 text-white p-2.5 rounded-xl shadow-md shadow-blue-100 flex items-center justify-center">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <span className="font-sans font-bold text-xl tracking-tight text-gray-900 flex items-center gap-1.5">
                Campus <span className="text-blue-600">FitMatch</span>
              </span>
              <p className="font-mono text-[10px] text-gray-500 tracking-wider uppercase">
                AI Resume Parser & Placement Matcher
              </p>
            </div>
          </div>

          {/* Placement Drive Status Badge */}
          <div className="hidden sm:flex items-center space-x-6">
            <div className="flex items-center space-x-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></div>
              <span className="font-sans font-medium text-xs text-emerald-800">
                Placement Drive Live
              </span>
            </div>
            <div className="flex items-center space-x-1.5 text-gray-500 text-xs font-medium font-sans">
              <GraduationCap className="h-4 w-4 text-gray-400" />
              <span>Campus Season 2026</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
