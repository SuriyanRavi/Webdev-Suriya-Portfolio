"use client";

import React from "react";
import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/Icons";
import EliasHero from "./EliasHero";
import { profile } from "@/content/profile";

export default function Hero() {
  const [, ...restNameParts] = profile.fullName.split(" ");
  const lastName = restNameParts.join(" ") || profile.shortName;

  return (
    <EliasHero
      name={{
        first: "Suriyan",
        last: lastName,
      }}
      intro={{
        roles: [profile.tagline],
        headline: [],
        description:
          profile.heroSubtext ||
          "I design and build clean, responsive, and accessible web experiences with React, Next.js, and TypeScript.",
      }}
      portrait={{
        src: "/avatar-cutout.png",
        alt: `${profile.fullName} portrait`,
        width: 800,
        height: 1000,
      }}
      socialLinks={[
        { label: "GitHub", href: profile.githubUrl, icon: <GithubIcon className="h-5 w-5" /> },
        { label: "LinkedIn", href: profile.linkedinUrl, icon: <LinkedinIcon className="h-5 w-5" /> },
        { label: "Email", href: `mailto:${profile.email}`, icon: <Mail className="h-5 w-5" /> },
      ]}
    />
  );
}
