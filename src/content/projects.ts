export type Project = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
  repoUrl?: string;
  thumbnail: string;
  featured?: boolean;
};

export const projects: Project[] = [
  {
    slug: "busytofitdaily",
    title: "BusyToFitDaily",
    summary: "Full-Stack Fitness Membership & Workout Platform targeting 50,000+ members.",
    description:
      "A production-grade fitness membership and workout platform targeting 50,000+ members, built with Next.js, TypeScript, and Supabase (PostgreSQL), featuring automated WhatsApp Cloud API onboarding, Razorpay payments, and an admin management panel.",
    highlights: [
      "Secured workout access and automated onboarding into a five-day Foundation Week flow by integrating WhatsApp Cloud API OTP and notifications.",
      "Enabled online payments and admin management by integrating Razorpay and building an admin panel.",
      "Increased development speed by an estimated 80% using ChatGPT, Claude Code, GitHub Copilot, and Cursor.",
    ],
    stack: [
      "Next.js",
      "React.js",
      "TypeScript",
      "Tailwind CSS",
      "Supabase",
      "PostgreSQL",
      "Razorpay",
      "WhatsApp Cloud API",
      "Vercel",
      "SEO",
      "Google Analytics",
    ],
    liveUrl: "https://busytofitdaily.world/",
    thumbnail: "/projects/busytofitdaily.png",
    featured: true,
  },
  {
    slug: "personal-tracker-app",
    title: "Personal-Tracker-App",
    summary: "Personal Tracker which helps you track consistency and productivity.",
    description: "A comprehensive consistency and productivity tracking platform. Designed to help users set goals, log daily activities, receive reminders, and visualize their productivity through dynamic analytics and detailed activity reports.",
    highlights: [
      "Designed and developed a interactive daily activity logger and tracker dashboard.",
      "Implemented intelligent status indicators and scheduling for daily reminders.",
      "Created visual analytics charts and auto-generated weekly activity reports.",
      "Developed robust backend queries using PLpgSQL to aggregate productivity metrics."
    ],
    stack: ["React", "JavaScript", "PLpgSQL", "HTML", "CSS","Supabase"],
    liveUrl: "https://personal-tracker-app-delta.vercel.app",
    repoUrl: "https://github.com/SuriyanRavi/[TODO:personal-tracker-repo]",
    thumbnail: "/projects/personal-tracker.png",
    featured: true,
  },
  {
    slug: "placeholder-project-2",
    title: "Aznav Technologies",
    summary: "The website represents a software development company offering end-to-end digital solutions for startups, SMEs, and enterprises.",
    description: "A modern software development company website that showcases full-stack engineering capabilities, digital transformation services, and enterprise software solutions.",
    highlights: [
      "Comprehensive Software Services",
      "Professional Business-Oriented Design",
      "Enterprise-Focused Development"
    ],
    stack: ["Next.js", "TypeScript", "CSS","Vercel"],
    liveUrl: "https://aznav-technologies-software.vercel.app",
    repoUrl: "https://github.com/SuriyanRavi",
    thumbnail: "/projects/aznav-technologies.png",
    featured: false,
  },
  {
    slug: "placeholder-project-3",
    title: "Shanthi Construction",
    summary: "Shanthi Construction is a business portfolio website built for a construction company to showcase its services, completed projects, company profile, and contact information.",
    description: "A modern, responsive construction company website designed to showcase infrastructure and construction services, completed projects, industry expertise, and company credibility. The website combines a clean UI, service-oriented architecture, and responsive design to generate leads and provide a professional online presence for the business.",
    highlights: [
      "Professional Business Portfolio",
      "Responsive Modern UI",
      "Service & Project Showcase",
      "Lead Generation Focus"
    ],
    stack: ["React.js","Next.js","Tailwind CSS","TypeScript","Vercel"],
    liveUrl: "https://shanthi-contruction.vercel.app",
    repoUrl: "https://github.com/SuriyanRavi",
    thumbnail: "/projects/shanthi-contruction.png",
    featured: false,
  }
];
