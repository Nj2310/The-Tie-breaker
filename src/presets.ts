import { DecisionInput } from "./types";

export interface PresetsGroup {
  id: string;
  label: string;
  iconName: string;
  topic: string;
  context: string;
  options: { name: string; description: string }[];
  framework: DecisionInput["framework"];
  vibe: DecisionInput["vibe"];
}

export const DECISION_PRESETS: PresetsGroup[] = [
  {
    id: "career_startup",
    label: "Career Choice: Startup vs. Corporate",
    iconName: "Briefcase",
    topic: "Joining a high-growth Series A startup vs. staying at a secure Fortune 500 corporate job.",
    context: "I have 5 years of engineering experience. The startup offers a 15% salary cut but significant equity plus a Tech Lead title. The corporate job is extremely stable, has superb healthcare benefits, but has very slow promotion timelines and higher bureaucracy.",
    options: [
      { name: "Join the Series A Startup", description: "Title upgrade to Tech Lead, fast growth, equity potential, highly dynamic culture, higher chance of overtime." },
      { name: "Stay at Secure Corporate Job", description: "Steady predictable hours, great benefits, stable career path, higher red tape, slower career progression." }
    ],
    framework: "comprehensive",
    vibe: "analyst"
  },
  {
    id: "tech_car",
    label: "Vehicle Upgrade: EV vs. Hybrid",
    iconName: "Car",
    topic: "Buying a Fully Electric Vehicle (EV) vs. a Hybrid SUV.",
    context: "I commute 40 miles a day, with occasional 300-mile road trips to visit family twice a year. I live in a townhouse without a dedicated garage charger, but public chargers are available 1 mile away.",
    options: [
      { name: "All-Electric EV", description: "Zero emissions, cheaper fuel equivalent, high tech features, requires charging stops on long road trips and public fast chargers." },
      { name: "Plug-in Hybrid", description: "Flexibility of gasoline for road trips, partial electric mode for daily commute, double the mechanical complexity, standard maintenance." }
    ],
    framework: "comparison",
    vibe: "devils_advocate"
  },
  {
    id: "marketing_agency",
    label: "Business Growth: Hire Agency vs. DIY",
    iconName: "TrendingUp",
    topic: "Hiring a digital marketing agency vs. doing hands-on growth marketing myself.",
    context: "I run a boutique e-commerce brand selling craft leather goods. Monthly revenue is $12,000. An agency will cost $2,500/month flat rate plus ad spend. Doing it DIY takes about 15 hours a week which takes effort away from product crafting.",
    options: [
      { name: "Hire Professional Marketing Agency", description: "Outsource strategy, access multi-discipline experts, save time but substantial fixed monthly cost." },
      { name: "DIY Custom Growth Marketing", description: "Zero overhead, highly tailored passion, but steep learning curve and takes 15+ hours/week away from production." }
    ],
    framework: "swot",
    vibe: "maverick"
  },
  {
    id: "relocation",
    label: "Life Choice: Moving Cities",
    iconName: "Home",
    topic: "Relocating from San Francisco to a smaller mountain town in Colorado.",
    context: "My partner and I work fully remote. We love hiking and clean air, but all of our close friends are in the SF Bay Area. Colorado is 35% cheaper, but we worry about isolation, finding new local communities, and harsh winter snowstorms.",
    options: [
      { name: "Relocate to Colorado Mountain Town", description: "Acquire acreage, enjoy natural proximity, reduce living expenses, but leave social support network and experience winter." },
      { name: "Stay in San Francisco", description: "Keep active close friend network, rich cultural life, high cost of living, crowded spaces, expensive real estate goals." }
    ],
    framework: "comprehensive",
    vibe: "empathetic"
  }
];
