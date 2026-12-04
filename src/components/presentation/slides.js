import SlideBrief from "./slide-brief";
import SlideOpportunity from "./slide-opportunity";
import SlideFeatures from "./slide-features";
import SlideProcess from "./slide-process";
import SlideWireframes from "./slide-wireframes";
import SlideArchitecture from "./slide-architecture";
import SlideTechnologies from "./slide-technologies";
import SlideGemini from "./slide-gemini";
import SlideImpact from "./slide-impact";

export const slides = [
  { id: "brief", label: "Brief", Component: SlideBrief },
  { id: "opportunity", label: "Opportunity", Component: SlideOpportunity },
  { id: "features", label: "Features", Component: SlideFeatures },
  { id: "process", label: "Process", Component: SlideProcess },
  { id: "wireframes", label: "Wireframes", Component: SlideWireframes },
  { id: "architecture", label: "Architecture", Component: SlideArchitecture },
  { id: "technologies", label: "Tech Stack", Component: SlideTechnologies },
  { id: "gemini", label: "Gemini", Component: SlideGemini },
  { id: "impact", label: "Impact", Component: SlideImpact },
];