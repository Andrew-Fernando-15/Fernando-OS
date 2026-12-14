// =============================
// AF-OS SHARED PROFILE & EXTERNAL IDENTITY CONFIG
// Single canonical source for developer profile, verified accounts, and contact metadata.
// =============================

(function initFosConfigProfile(globalScope) {
  "use strict";

  const afosProfile = Object.freeze({
    osName: "AF-OS",
    osSubtitle: "Mr.Fernando OS — Web Desktop Environment",
    version: "AF-OS 1.0",
    name: "Andrew Amirtharaj Fernando",
    shortName: "Andrew Fernando",
    role: "Computer Engineering Student | AI Developer | Web Developer",
    status: "Computer Engineering Student",
    location: "Mumbai, Maharashtra, India",
    email: "andrewafdo@gmail.com",
    githubUser: "Fateless-Shadow",
    githubStats: Object.freeze({ repos: 6, followers: 5, following: 5, joined: "2024" }),
    linkedinHandle: "linkedin.com/in/andrewafernando",
    instagramHandle: "andrew__263739",
    instagramStats: Object.freeze({ posts: 0, followers: 176, following: 226 }),
    bio: "I turn ideas into intelligent tools. AI developer exploring where code learns and systems think.",
    skills: Object.freeze([
      "HTML5",
      "CSS3",
      "Vanilla JavaScript",
      "WebGL / GLSL / Three.js",
      "UI & Desktop OS Architecture",
      "AI Tooling"
    ]),
    stack: "HTML5, CSS3, Vanilla JavaScript (Zero frameworks)"
  });

  const afosExternalLinks = Object.freeze({
    github: "https://github.com/Fateless-Shadow",
    linkedin: "https://www.linkedin.com/in/andrewafernando/",
    instagram: "https://instagram.com/andrew__263739"
  });

  globalScope.fosConfigProfile = Object.freeze({
    profile: afosProfile,
    externalLinks: afosExternalLinks
  });

  // Compatibility globals for existing consumers
  globalScope.afosProfile = afosProfile;
  globalScope.afosExternalLinks = afosExternalLinks;
})(window);
