import { Building2, ChartLine, Globe, Handshake, type LucideIcon } from "lucide-react";

/**
 * The Office of the President's page, in the client's own words (change request, December 2026).
 * The President's name is data: it is the office's head in the portal (Settings, Offices).
 */

export const PRESIDENT_TITLE = "Strategic Planning, International Relations & Business Development";

export const PRESIDENT_OFFICE_FOCUS = [
  "Leadership",
  "Global Partnerships",
  "Institutional Development",
] as const;

export const PRESIDENT_OFFICE_ABOUT =
  "The Office of the President provides strategic leadership and supports the institutional growth, international engagement and sustainable development of OEDF.";

export const PRESIDENT_RESPONSIBILITIES: readonly {
  icon: LucideIcon;
  title: string;
  points: readonly string[];
}[] = [
  {
    icon: Building2,
    title: "Strategic Planning & Institutional Development",
    points: [
      "Long-term institutional planning",
      "Development strategies and organizational goals",
      "Identifying new institutional development opportunities",
    ],
  },
  {
    icon: Globe,
    title: "International Relations & Global Business Development",
    points: [
      "Establishing international business relationships",
      "Exploring global business and revenue opportunities",
      "Developing connections with international companies and organizations",
    ],
  },
  {
    icon: Handshake,
    title: "International Institutional Partnerships",
    points: [
      "Partnerships with international educational institutions",
      "Collaboration with NGOs, foundations, and nonprofit organizations",
      "International educational and welfare cooperation",
      "Developing institutional agreements and MoUs",
    ],
  },
  {
    icon: ChartLine,
    title: "Business Development & Revenue Supervision",
    points: [
      "Strategic supervision of income-generating projects",
      "Reviewing business development proposals",
      "Identifying sustainable and lawful revenue opportunities",
      "Supporting institutional financial development",
    ],
  },
];
